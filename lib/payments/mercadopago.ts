import { prisma } from "@/lib/db";
import { Prisma, SubscriptionStatus } from "@prisma/client";
import { MercadoPagoConfig, Payment, Preference } from "mercadopago";
import type {
  MercadoPagoPaymentMetadata,
  MercadoPagoPaymentResponse,
  MercadoPagoWebhookPayload,
} from "@/lib/types";

type PreferenceInput = {
  planSlug: string;
  organizationId: string;
  frequency: "monthly" | "yearly";
  userEmail?: string;
};

function getAppUrl() {
  return process.env.NEXT_PUBLIC_APP_URL ?? process.env.APP_URL ?? "http://localhost:3000";
}

function getMpClient() {
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (!token) throw new Error("MERCADOPAGO_ACCESS_TOKEN nao configurado");
  return new MercadoPagoConfig({ accessToken: token });
}

function addMonths(date: Date, months: number) {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

export async function createMercadoPagoPreference({ planSlug, organizationId, frequency, userEmail }: PreferenceInput) {
  const plan = await prisma.subscriptionPlan.findUnique({ where: { slug: planSlug } });
  if (!plan) throw new Error("Plano nao encontrado");

  const amount = frequency === "yearly" ? plan.priceYearly : plan.priceMonthly;
  const currency = plan.currency ?? "BRL";
  const client = getMpClient();
  const preference = new Preference(client);
  const appUrl = getAppUrl();
  const webhookSecret = process.env.MERCADOPAGO_WEBHOOK_SECRET ?? "";

  const subscription = await prisma.subscription.create({
    data: {
      organizationId,
      subscriptionPlanId: plan.id,
      status: SubscriptionStatus.incomplete,
      startedAt: new Date(),
      currentPeriodStart: new Date(),
      currentPeriodEnd: addMonths(new Date(), frequency === "yearly" ? 12 : 1),
    },
  });

  const pref = await preference.create({
    body: {
      items: [
        {
          id: plan.slug,
          title: `OnboardPulse - ${plan.name} (${frequency === "yearly" ? "Anual" : "Mensal"})`,
          quantity: 1,
          currency_id: currency,
          unit_price: amount / 100,
        },
      ],
      payer: {
        email: userEmail,
      },
      metadata: {
        subscriptionId: subscription.id,
        organizationId,
        planSlug,
        frequency,
      },
      back_urls: {
        success: `${appUrl}/billing/success`,
        failure: `${appUrl}/billing?status=failure`,
        pending: `${appUrl}/billing?status=pending`,
      },
      auto_return: "approved",
      notification_url: `${appUrl}/api/payments/mercadopago/webhook?secret=${webhookSecret}`,
    },
  });

  await prisma.subscription.update({
    where: { id: subscription.id },
    data: { mercadoPagoPreapprovalId: pref.id ?? undefined },
  });

  return {
    subscriptionId: subscription.id,
    init_point: pref.init_point,
    preferenceId: pref.id,
    amount,
  };
}

function normalizeStatus(status?: string): SubscriptionStatus {
  if (!status) return SubscriptionStatus.incomplete;
  const value = status.toLowerCase();
  if (value === "approved") return SubscriptionStatus.active;
  if (value === "pending" || value === "in_process") return SubscriptionStatus.past_due;
  if (value === "rejected" || value === "cancelled" || value === "canceled") return SubscriptionStatus.canceled;
  return SubscriptionStatus.incomplete;
}

function toInputJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value ?? null)) as Prisma.InputJsonValue;
}

export async function processMercadoPagoWebhook(
  payload: MercadoPagoWebhookPayload,
  secretParam?: string
) {
  const expectedSecret = process.env.MERCADOPAGO_WEBHOOK_SECRET ?? "";
  if (expectedSecret && expectedSecret !== (secretParam ?? "")) {
    throw new Error("Webhook nao autorizado");
  }

  const dataId = payload?.data?.id ?? payload?.id;
  const eventType = payload?.type ?? payload?.action;
  if (!dataId || !(eventType ?? "").toString().toLowerCase().includes("payment")) {
    console.log("MercadoPago webhook ignored (non-payment)", { eventType, dataId });
    return { ok: false };
  }

  const payment = (await new Payment(getMpClient()).get({
    id: dataId.toString(),
  })) as MercadoPagoPaymentResponse;
  const paymentId = payment?.id?.toString() ?? dataId.toString();
  const metadata: MercadoPagoPaymentMetadata = payment?.metadata ?? {};
  const subscriptionId = metadata.subscriptionId as string | undefined;
  const organizationId = metadata.organizationId as string | undefined;
  const planSlug = metadata.planSlug as string | undefined;
  const frequency = (metadata.frequency as "monthly" | "yearly" | undefined) ?? "monthly";
  const status = normalizeStatus(payment?.status);
  const amount = Math.round((payment?.transaction_amount ?? 0) * 100);
  const currency = payment?.currency_id ?? "BRL";

  console.log("MercadoPago webhook received", { paymentId, subscriptionId, organizationId, planSlug, frequency, status, metadata });

  let subscription = subscriptionId ? await prisma.subscription.findUnique({ where: { id: subscriptionId } }) : null;

  // Ordem de resolucao:
  // 1) subscriptionId da metadata
  if (!subscription && organizationId) {
    // 2) subscription mais recente da mesma org (caso metadata venha incompleta)
    subscription = await prisma.subscription.findFirst({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
    });
  }

  if (!subscription && planSlug && organizationId) {
    // 3) se ainda nao achar, tenta achar plano por slug e cria subscription basica
    const plan = await prisma.subscriptionPlan.findUnique({ where: { slug: planSlug } });
    if (plan) {
      subscription = await prisma.subscription.create({
        data: {
          organizationId,
          subscriptionPlanId: plan.id,
          status: SubscriptionStatus.incomplete,
          startedAt: new Date(),
          currentPeriodStart: new Date(),
          currentPeriodEnd: addMonths(new Date(), frequency === "yearly" ? 12 : 1),
        },
      });
    }
  }

  if (!subscription) {
    console.warn("MercadoPago webhook without subscription context", { paymentId, metadata });
    return { ok: false };
  }

  const duplicateLog = await prisma.paymentLog.findFirst({ where: { mercadoPagoPaymentId: paymentId } });
  if (duplicateLog) {
    console.log("MercadoPago webhook ignored (duplicate payment)", { paymentId });
    return { ok: true, status, duplicated: true };
  }

  // Cada pagamento aprovado renova o periodo conforme a frequencia: mensal +1 mes, anual +12 meses.
  const newPeriodEnd = addMonths(new Date(), frequency === "yearly" ? 12 : 1);

  await prisma.subscription.update({
    where: { id: subscription.id },
    data: {
      status,
      mercadoPagoPreapprovalId: subscription.mercadoPagoPreapprovalId ?? paymentId,
      currentPeriodStart: new Date(),
      currentPeriodEnd: newPeriodEnd,
    },
  });

  await prisma.organization.update({
    where: { id: subscription.organizationId },
    data: { subscriptionStatus: status, currentPlanId: subscription.subscriptionPlanId },
  });

  await prisma.paymentLog.create({
    data: {
      subscriptionId: subscription.id,
      organizationId: subscription.organizationId,
      mercadoPagoPaymentId: paymentId,
      status: payment?.status ?? "unknown",
      amount,
      currency,
      rawPayload: toInputJson(payment ?? payload),
    },
  });

  console.log("MercadoPago subscription updated", { subscriptionId: subscription.id, status, nextBilling: newPeriodEnd });
  return { ok: true, status };
}

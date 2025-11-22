import { describe, it, expect, beforeEach, vi } from "vitest";
import { SubscriptionStatus } from "@prisma/client";

const mockPaymentGet = vi.fn();
const mockPreferenceCreate = vi.fn();

vi.mock("mercadopago", () => {
  class Payment {
    get = mockPaymentGet;
    constructor() {
      return this;
    }
  }
  class Preference {
    create = mockPreferenceCreate;
    constructor() {
      return this;
    }
  }
  return { MercadoPagoConfig: vi.fn(), Payment, Preference };
});

vi.mock("../lib/db", () => {
  const subscriptionPlan = { findUnique: vi.fn() };
  const subscription = { create: vi.fn(), findUnique: vi.fn(), findFirst: vi.fn(), update: vi.fn() };
  const organization = { update: vi.fn() };
  const paymentLog = { findFirst: vi.fn(), create: vi.fn() };
  return { prisma: { subscriptionPlan, subscription, organization, paymentLog } };
});

const { prisma }: any = await import("../lib/db");
const { processMercadoPagoWebhook, createMercadoPagoPreference } = await import("../lib/payments/mercadopago");

describe("mercadopago integration", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    process.env.MERCADOPAGO_ACCESS_TOKEN = "token";
    process.env.MERCADOPAGO_WEBHOOK_SECRET = "secret";
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
  });

  it("creates preference with metadata", async () => {
    prisma.subscriptionPlan.findUnique.mockResolvedValue({
      id: "plan1",
      slug: "starter",
      name: "Starter",
      priceMonthly: 1000,
      priceYearly: 10000,
      currency: "BRL",
    });
    prisma.subscription.create.mockResolvedValue({
      id: "sub1",
      subscriptionPlanId: "plan1",
      organizationId: "org1",
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(),
    });
    mockPreferenceCreate.mockResolvedValue({ id: "pref1", init_point: "http://pay" });

    const pref = await createMercadoPagoPreference({
      planSlug: "starter",
      organizationId: "org1",
      frequency: "monthly",
      userEmail: "user@test.com",
    });

    expect(pref.preferenceId).toBe("pref1");
    const meta = mockPreferenceCreate.mock.calls[0][0].body.metadata;
    expect(meta.subscriptionId).toBe("sub1");
    expect(meta.organizationId).toBe("org1");
  });

  it("processes approved payment and updates status", async () => {
    mockPaymentGet.mockResolvedValue({
      id: "pay1",
      status: "approved",
      transaction_amount: 10,
      currency_id: "BRL",
      metadata: { subscriptionId: "sub1", organizationId: "org1", planSlug: "starter", frequency: "monthly" },
    });
    prisma.subscription.findUnique.mockResolvedValue({
      id: "sub1",
      organizationId: "org1",
      subscriptionPlanId: "plan1",
      mercadoPagoPreapprovalId: null,
    });
    prisma.paymentLog.findFirst.mockResolvedValue(null);

    const result = await processMercadoPagoWebhook({ data: { id: "pay1" }, type: "payment" }, "secret");

    expect(result.status).toBe(SubscriptionStatus.active);
    expect(prisma.subscription.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "sub1" }, data: expect.objectContaining({ status: SubscriptionStatus.active }) })
    );
    expect(prisma.organization.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "org1" }, data: expect.objectContaining({ subscriptionStatus: SubscriptionStatus.active }) })
    );
    expect(prisma.paymentLog.create).toHaveBeenCalledOnce();
  });

  it("ignores duplicate payment events", async () => {
    mockPaymentGet.mockResolvedValue({
      id: "pay1",
      status: "approved",
      transaction_amount: 10,
      currency_id: "BRL",
      metadata: { subscriptionId: "sub1", organizationId: "org1", planSlug: "starter", frequency: "monthly" },
    });
    prisma.subscription.findUnique.mockResolvedValue({
      id: "sub1",
      organizationId: "org1",
      subscriptionPlanId: "plan1",
      mercadoPagoPreapprovalId: null,
    });
    prisma.paymentLog.findFirst.mockResolvedValue({ id: "log1" });

    const result = await processMercadoPagoWebhook({ data: { id: "pay1" }, type: "payment" }, "secret");

    expect(result.duplicated).toBe(true);
    expect(prisma.paymentLog.create).not.toHaveBeenCalled();
  });

  it("maps rejected payment to canceled", async () => {
    mockPaymentGet.mockResolvedValue({
      id: "pay2",
      status: "rejected",
      transaction_amount: 10,
      currency_id: "BRL",
      metadata: { subscriptionId: "sub2", organizationId: "org1", planSlug: "starter", frequency: "monthly" },
    });
    prisma.subscription.findUnique.mockResolvedValue({
      id: "sub2",
      organizationId: "org1",
      subscriptionPlanId: "plan1",
      mercadoPagoPreapprovalId: null,
    });
    prisma.paymentLog.findFirst.mockResolvedValue(null);

    const result = await processMercadoPagoWebhook({ data: { id: "pay2" }, action: "payment.updated" }, "secret");
    expect(result.status).toBe(SubscriptionStatus.canceled);
  });
});

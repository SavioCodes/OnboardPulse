import { prisma } from "./db";
import { SubscriptionStatus } from "@prisma/client";
import { PaymentRequiredError, ValidationError } from "./errors";

function now() {
  return new Date();
}

type TrialState = {
  subscriptionStatus: SubscriptionStatus;
  trialEndsAt: Date | null;
};

function isTrialValid(org: TrialState) {
  return org.subscriptionStatus === SubscriptionStatus.trialing && org.trialEndsAt && org.trialEndsAt > now();
}

export async function requireActiveOrTrial(organizationId: string) {
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    include: {
      currentPlan: true,
    },
  });
  if (!org) throw new ValidationError("Organizacao nao encontrada");
  const active = org.subscriptionStatus === SubscriptionStatus.active;
  const trial = isTrialValid(org);
  if (!active && !trial) {
    throw new PaymentRequiredError("Assinatura inativa. Faca upgrade para continuar.");
  }
  return org;
}

export async function getPlanLimits(organizationId: string) {
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    include: {
      currentPlan: true,
      subscriptions: {
        include: { subscriptionPlan: true },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });
  if (!org) throw new ValidationError("Organizacao nao encontrada");
  const plan = org.currentPlan ?? org.subscriptions[0]?.subscriptionPlan ?? null;
  const hardAiCostLimitUsd =
    plan?.hardAiCostLimitUsd && plan.hardAiCostLimitUsd > 0
      ? plan.hardAiCostLimitUsd
      : Math.max(plan?.includedAiCostUsd ?? 0, 5);
  return {
    organization: org,
    plan,
    maxClients: plan?.maxClients ?? Infinity,
    maxUsers: plan?.maxUsers ?? Infinity,
    includedAiCostUsd: plan?.includedAiCostUsd ?? 0,
    hardAiCostLimitUsd,
  };
}

export async function canCreateClient(organizationId: string) {
  const { organization, maxClients } = await getPlanLimits(organizationId);
  if (organization.subscriptionStatus !== SubscriptionStatus.active && !isTrialValid(organization)) {
    return { allowed: false, reason: "Assinatura inativa ou trial encerrado." };
  }
  if (Number.isFinite(maxClients)) {
    const count = await prisma.client.count({ where: { organizationId } });
    if (count >= (maxClients as number)) {
      return {
        allowed: false,
        reason: `Limite de clientes (${maxClients}) do seu plano foi atingido. Faca upgrade para continuar.`,
      };
    }
  }
  return { allowed: true };
}

export async function canCreateUser(organizationId: string) {
  const { organization, maxUsers } = await getPlanLimits(organizationId);
  if (organization.subscriptionStatus !== SubscriptionStatus.active && !isTrialValid(organization)) {
    return { allowed: false, reason: "Assinatura inativa ou trial encerrado." };
  }
  if (Number.isFinite(maxUsers)) {
    const count = await prisma.user.count({ where: { organizationId } });
    if (count >= (maxUsers as number)) {
      return {
        allowed: false,
        reason: `Limite de usuarios (${maxUsers}) do seu plano foi atingido. Faca upgrade para adicionar mais usuarios.`,
      };
    }
  }
  return { allowed: true };
}

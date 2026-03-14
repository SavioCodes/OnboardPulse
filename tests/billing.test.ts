import { describe, it, expect, beforeEach, vi } from "vitest";
import { canCreateClient, requireActiveOrTrial } from "../lib/billing";
import { SubscriptionStatus } from "@prisma/client";
import { PaymentRequiredError } from "../lib/errors";
import type { Mock } from "vitest";

const orgActive = {
  id: "org1",
  subscriptionStatus: SubscriptionStatus.active,
  trialEndsAt: null,
  currentPlan: { maxClients: 2, maxUsers: 2, includedAiCostUsd: 0, hardAiCostLimitUsd: 0 },
  subscriptions: [],
};

const orgTrial = {
  ...orgActive,
  subscriptionStatus: SubscriptionStatus.trialing,
  trialEndsAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
};

vi.mock("../lib/db", () => {
  const organization = { findUnique: vi.fn() };
  const client = { count: vi.fn() };
  const user = { count: vi.fn() };
  return { prisma: { organization, client, user } };
});

const { prisma } = await import("../lib/db");
const mockedPrisma = prisma as unknown as {
  organization: { findUnique: Mock };
  client: { count: Mock };
  user: { count: Mock };
};

describe("billing helpers", () => {
  beforeEach(() => {
    mockedPrisma.organization.findUnique.mockReset();
    mockedPrisma.client.count.mockReset();
    mockedPrisma.user.count.mockReset();
  });

  it("allows active org", async () => {
    mockedPrisma.organization.findUnique.mockResolvedValue(orgActive);
    const org = await requireActiveOrTrial("org1");
    expect(org.id).toBe("org1");
  });

  it("allows valid trial", async () => {
    mockedPrisma.organization.findUnique.mockResolvedValue(orgTrial);
    const org = await requireActiveOrTrial("org1");
    expect(org.subscriptionStatus).toBe(SubscriptionStatus.trialing);
  });

  it("blocks expired trial", async () => {
    mockedPrisma.organization.findUnique.mockResolvedValue({
      ...orgTrial,
      trialEndsAt: new Date(Date.now() - 1000),
    });
    await expect(requireActiveOrTrial("org1")).rejects.toBeInstanceOf(PaymentRequiredError);
  });

  it("allows creating client under limit", async () => {
    mockedPrisma.organization.findUnique.mockResolvedValue(orgActive);
    mockedPrisma.client.count.mockResolvedValue(0);
    const res = await canCreateClient("org1");
    expect(res.allowed).toBe(true);
  });

  it("blocks when max clients reached", async () => {
    mockedPrisma.organization.findUnique.mockResolvedValue(orgActive);
    mockedPrisma.client.count.mockResolvedValue(2);
    const res = await canCreateClient("org1");
    expect(res.allowed).toBe(false);
    expect(res.reason).toContain("Limite de clientes");
  });
});

import { describe, it, expect, beforeEach, vi } from "vitest";
import type { Mock } from "vitest";

vi.mock("../lib/db", () => {
  const organization = { findUnique: vi.fn() };
  const aiUsage = { aggregate: vi.fn(), create: vi.fn() };
  return { prisma: { organization, aiUsage } };
});

const { prisma } = await import("../lib/db");
const { estimateTokens, estimateCostUsd, generateFollowupSuggestions, AiLimitError } = await import("../lib/ai");

const mockedPrisma = prisma as unknown as {
  organization: { findUnique: Mock };
  aiUsage: { aggregate: Mock; create: Mock };
};

describe("ai helpers", () => {
  beforeEach(() => {
    mockedPrisma.organization.findUnique.mockReset();
    mockedPrisma.aiUsage.aggregate.mockReset();
    mockedPrisma.aiUsage.create.mockReset();
    process.env.GEMINI_API_KEY = "";
    global.fetch = vi.fn().mockResolvedValue({
      json: async () => ({ candidates: [{ content: { parts: [{ text: "ok" }] } }] }),
    }) as unknown as typeof fetch;
  });

  it("estimates tokens from text length", () => {
    expect(estimateTokens("12345678")).toBeGreaterThan(1);
  });

  it("calculates cost for both models", () => {
    const cost25 = estimateCostUsd("gemini-2.5-pro", 1000, 500);
    const cost3 = estimateCostUsd("gemini-3-pro", 1000, 500);
    expect(cost25).toBeGreaterThan(0);
    expect(cost3).toBeGreaterThan(cost25);
  });

  it("allows AI call when under budget", async () => {
    mockedPrisma.organization.findUnique.mockResolvedValue({
      id: "org1",
      currentPlan: { includedAiCostUsd: 10, hardAiCostLimitUsd: 10 },
      subscriptions: [],
    });
    mockedPrisma.aiUsage.aggregate.mockResolvedValue({ _sum: { estimatedCostUsd: 1 } });
    mockedPrisma.aiUsage.create.mockResolvedValue({});

    const message = await generateFollowupSuggestions({
      organizationId: "org1",
      type: "reminder",
      channel: "email",
      clientName: "Cliente",
      organizationName: "Org",
      projectType: "Projeto",
      pendingItems: ["Item"],
      delayDays: 2,
    });
    expect(message.length).toBeGreaterThan(0);
  });

  it("blocks AI when budget exceeded", async () => {
    mockedPrisma.organization.findUnique.mockResolvedValue({
      id: "org1",
      currentPlan: { includedAiCostUsd: 1, hardAiCostLimitUsd: 1 },
      subscriptions: [],
    });
    mockedPrisma.aiUsage.aggregate.mockResolvedValue({ _sum: { estimatedCostUsd: 2 } });
    mockedPrisma.aiUsage.create.mockResolvedValue({});

    await expect(
      generateFollowupSuggestions({
        organizationId: "org1",
        type: "reminder",
        channel: "email",
        clientName: "Cliente",
        organizationName: "Org",
        projectType: "Projeto",
        pendingItems: ["Item"],
        delayDays: 2,
      })
    ).rejects.toBeInstanceOf(AiLimitError);
  });
});

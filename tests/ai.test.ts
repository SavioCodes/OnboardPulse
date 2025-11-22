import { describe, it, expect, beforeEach, vi } from "vitest";

vi.mock("../lib/db", () => {
  const organization = { findUnique: vi.fn() };
  const aiUsage = { aggregate: vi.fn(), create: vi.fn() };
  return { prisma: { organization, aiUsage } };
});

const { prisma }: any = await import("../lib/db");
const { estimateTokens, estimateCostUsd, generateFollowupSuggestions, AiLimitError } = await import("../lib/ai");

describe("ai helpers", () => {
  beforeEach(() => {
    prisma.organization.findUnique.mockReset();
    prisma.aiUsage.aggregate.mockReset();
    prisma.aiUsage.create.mockReset();
    process.env.GEMINI_API_KEY = "";
    global.fetch = vi.fn().mockResolvedValue({
      json: async () => ({ candidates: [{ content: { parts: [{ text: "ok" }] } }] }),
    }) as any;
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
    prisma.organization.findUnique.mockResolvedValue({
      id: "org1",
      currentPlan: { includedAiCostUsd: 10, hardAiCostLimitUsd: 10 },
      subscriptions: [],
    });
    prisma.aiUsage.aggregate.mockResolvedValue({ _sum: { estimatedCostUsd: 1 } });
    prisma.aiUsage.create.mockResolvedValue({});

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
    prisma.organization.findUnique.mockResolvedValue({
      id: "org1",
      currentPlan: { includedAiCostUsd: 1, hardAiCostLimitUsd: 1 },
      subscriptions: [],
    });
    prisma.aiUsage.aggregate.mockResolvedValue({ _sum: { estimatedCostUsd: 2 } });
    prisma.aiUsage.create.mockResolvedValue({});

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

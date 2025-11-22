import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../lib/db", () => {
  const client = { findFirst: vi.fn() };
  return { prisma: { client } };
});

vi.mock("../lib/auth", () => ({ auth: vi.fn() }));

const { prisma }: any = await import("../lib/db");
const { getClientForOrg, assertEntityBelongsToOrg, UnauthorizedError } = await import("../lib/tenant");

describe("multi-tenant guards", () => {
  beforeEach(() => {
    prisma.client.findFirst.mockReset();
  });

  it("scopes client lookup by organizationId", async () => {
    prisma.client.findFirst.mockResolvedValue({ id: "c1", organizationId: "orgA" });
    const result = await getClientForOrg("orgA", "c1");
    expect(prisma.client.findFirst).toHaveBeenCalledWith({
      where: { id: "c1", organizationId: "orgA" },
    });
    expect(result?.organizationId).toBe("orgA");
  });

  it("asserts entity ownership", () => {
    expect(() => assertEntityBelongsToOrg({ id: "c1", organizationId: "orgA" }, "orgB")).toThrow(UnauthorizedError);
    expect(() => assertEntityBelongsToOrg(null, "orgA")).toThrow();
  });
});

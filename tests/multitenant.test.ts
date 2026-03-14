import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Mock } from "vitest";

vi.mock("../lib/db", () => {
  const client = { findFirst: vi.fn() };
  return { prisma: { client } };
});

vi.mock("../lib/auth", () => ({ auth: vi.fn() }));

const { prisma } = await import("../lib/db");
const { getClientForOrg, assertEntityBelongsToOrg, UnauthorizedError } = await import("../lib/tenant");

const mockedPrisma = prisma as unknown as {
  client: { findFirst: Mock };
};

describe("multi-tenant guards", () => {
  beforeEach(() => {
    mockedPrisma.client.findFirst.mockReset();
  });

  it("scopes client lookup by organizationId", async () => {
    mockedPrisma.client.findFirst.mockResolvedValue({ id: "c1", organizationId: "orgA" });
    const result = await getClientForOrg("orgA", "c1");
    expect(mockedPrisma.client.findFirst).toHaveBeenCalledWith({
      where: { id: "c1", organizationId: "orgA" },
    });
    expect(result?.organizationId).toBe("orgA");
  });

  it("asserts entity ownership", () => {
    expect(() => assertEntityBelongsToOrg({ id: "c1", organizationId: "orgA" }, "orgB")).toThrow(UnauthorizedError);
    expect(() => assertEntityBelongsToOrg(null, "orgA")).toThrow();
  });
});

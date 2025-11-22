import { auth } from "./auth";
import { prisma } from "./db";
import { UnauthorizedError, ValidationError } from "./errors";
import { Session } from "next-auth";

export { UnauthorizedError } from "./errors";

export async function requireSession() {
  const session = await auth();
  if (!session?.user) {
    throw new UnauthorizedError();
  }
  return session;
}

export function getOrgIdFromSession(session: Session | null) {
  if (!session?.user?.organizationId) {
    throw new UnauthorizedError();
  }
  return session.user.organizationId;
}

export function assertEntityBelongsToOrg<T extends { organizationId?: string | null }>(
  entity: T | null,
  organizationId: string
) {
  if (!entity) throw new ValidationError("Registro nao encontrado");
  if (entity.organizationId !== organizationId) {
    throw new UnauthorizedError();
  }
  return entity;
}

export async function getClientForOrg(organizationId: string, clientId: string) {
  return prisma.client.findFirst({
    where: { id: clientId, organizationId },
  });
}

import { prisma } from "@/lib/db";
import { NextResponse, NextRequest } from "next/server";
import { ClientStatus } from "@prisma/client";
import { getOrgIdFromSession, requireSession } from "@/lib/tenant";
import { handleApiError, ValidationError } from "@/lib/errors";

export const runtime = "nodejs";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession();
    const organizationId = getOrgIdFromSession(session);
    const { id } = await params;
    const client = await prisma.client.findFirst({
      where: { id, organizationId },
      include: {
        onboardingPortals: {
          include: {
            playbook: true,
            tasks: true,
            formAnswers: true,
            fileUploads: true,
            followupLogs: { orderBy: { sentAt: "desc" } },
          },
        },
      },
    });
    if (!client) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(client);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession();
    const organizationId = getOrgIdFromSession(session);
    const { id } = await params;
    const { status } = await req.json();
    if (!status || !Object.values(ClientStatus).includes(status)) {
      throw new ValidationError("Status invalido");
    }
    const result = await prisma.client.updateMany({
      where: { id, organizationId },
      data: { status },
    });
    if (result.count === 0) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}

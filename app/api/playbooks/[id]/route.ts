import { prisma } from "@/lib/db";
import { NextResponse, NextRequest } from "next/server";
import { assertEntityBelongsToOrg, getOrgIdFromSession, requireSession } from "@/lib/tenant";
import { handleApiError } from "@/lib/errors";

export const runtime = "nodejs";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession();
    const organizationId = getOrgIdFromSession(session);
    const { id } = await params;
    const playbook = await prisma.playbook.findFirst({
      where: { id, organizationId },
      include: { steps: { include: { questions: true }, orderBy: { order: "asc" } } },
    });
    if (!playbook) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(playbook);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession();
    const organizationId = getOrgIdFromSession(session);
    const { id } = await params;
    const existing = await prisma.playbook.findUnique({ where: { id } });
    assertEntityBelongsToOrg(existing, organizationId);

    const body = await req.json();
    const { name, description, type, steps = [] } = body;

    await prisma.playbook.update({
      where: { id },
      data: { name, description, type },
    });

    await prisma.playbookStep.deleteMany({ where: { playbookId: id } });

    for (let index = 0; index < steps.length; index++) {
      const step = steps[index];
      const createdStep = await prisma.playbookStep.create({
        data: {
          playbookId: id,
          order: index,
          title: step.title,
          description: step.description,
          defaultTasks: step.tasks ?? [],
        },
      });

      for (const question of step.questions ?? []) {
        await prisma.playbookQuestion.create({
          data: {
            playbookStepId: createdStep.id,
            label: question.label,
            type: question.type,
            required: question.required ?? false,
            options: question.options ?? null,
          },
        });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession();
    const organizationId = getOrgIdFromSession(session);
    const { id } = await params;
    const existing = await prisma.playbook.findUnique({ where: { id } });
    assertEntityBelongsToOrg(existing, organizationId);
    await prisma.playbook.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}

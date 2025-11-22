import { prisma } from "@/lib/db";
import { NextResponse, NextRequest } from "next/server";
import { getOrgIdFromSession, requireSession } from "@/lib/tenant";
import { handleApiError } from "@/lib/errors";

export const runtime = "nodejs";

export async function GET(_: NextRequest) {
  try {
    const session = await requireSession();
    const organizationId = getOrgIdFromSession(session);
    const playbooks = await prisma.playbook.findMany({
      where: {
        OR: [{ organizationId }, { isGlobalTemplate: true }],
      },
      include: { steps: { include: { questions: true }, orderBy: { order: "asc" } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(playbooks);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession();
    const organizationId = getOrgIdFromSession(session);
    const body = await req.json();
    const { name, description, type, steps = [] } = body;

    const playbook = await prisma.playbook.create({
      data: {
        name,
        description,
        type,
        organizationId,
        isGlobalTemplate: false,
      },
    });

    for (let index = 0; index < steps.length; index++) {
      const step = steps[index];
      const createdStep = await prisma.playbookStep.create({
        data: {
          playbookId: playbook.id,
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

    return NextResponse.json({ playbookId: playbook.id });
  } catch (err) {
    return handleApiError(err);
  }
}

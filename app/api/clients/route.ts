import { prisma } from "@/lib/db";
import { NextResponse, NextRequest } from "next/server";
import { v4 as uuid } from "uuid";
import { PortalStatus, Prisma, TaskType } from "@prisma/client";
import { canCreateClient, requireActiveOrTrial } from "@/lib/billing";
import { getOrgIdFromSession, requireSession } from "@/lib/tenant";
import { handleApiError } from "@/lib/errors";
import type { DefaultTaskInput } from "@/lib/types";

export const runtime = "nodejs";

function isDefaultTaskInput(value: Prisma.JsonValue): value is Prisma.JsonObject & DefaultTaskInput {
  return (
    !!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    typeof value.title === "string" &&
    (value.type === undefined || Object.values(TaskType).includes(value.type as TaskType))
  );
}

function parseDefaultTasks(value: Prisma.JsonValue | null | undefined): DefaultTaskInput[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((item) => {
    if (!isDefaultTaskInput(item)) {
      return [];
    }

    return [
      {
        title: item.title,
        type: item.type as TaskType | undefined,
      },
    ];
  });
}

export async function GET() {
  try {
    const session = await requireSession();
    const organizationId = getOrgIdFromSession(session);
    const clients = await prisma.client.findMany({
      where: { organizationId },
      include: {
        onboardingPortals: {
          include: { playbook: true, tasks: true, formAnswers: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(clients);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession();
    const organizationId = getOrgIdFromSession(session);
    const body = await req.json();
    const { name, companyName, email, phone, whatsappNumber, projectType, playbookId } = body;

    await requireActiveOrTrial(organizationId);
    const canCreate = await canCreateClient(organizationId);
    if (!canCreate.allowed) {
      return NextResponse.json({ error: canCreate.reason }, { status: 402 });
    }

    const client = await prisma.client.create({
      data: {
        organizationId,
        name,
        companyName,
        email,
        phone,
        whatsappNumber,
        projectType,
      },
    });

    if (playbookId) {
      const playbook = await prisma.playbook.findFirst({
        where: {
          id: playbookId,
          OR: [{ organizationId }, { isGlobalTemplate: true }],
        },
        include: { steps: { include: { questions: true } } },
      });
      if (playbook) {
        const portal = await prisma.onboardingPortal.create({
          data: {
            organizationId,
            clientId: client.id,
            playbookId,
            publicHash: uuid(),
            status: PortalStatus.not_started,
          },
        });

        for (const step of playbook.steps) {
          for (const question of step.questions) {
            await prisma.onboardingTask.create({
              data: {
                onboardingPortalId: portal.id,
                playbookStepId: step.id,
                title: question.label,
                type: TaskType.question,
                required: question.required,
              },
            });
          }
          const defaults = parseDefaultTasks(step.defaultTasks);
          for (const task of defaults) {
            await prisma.onboardingTask.create({
              data: {
                onboardingPortalId: portal.id,
                playbookStepId: step.id,
                title: task.title,
                type: task.type ?? TaskType.generic_task,
                required: true,
              },
            });
          }
        }
      }
    }

    return NextResponse.json({ clientId: client.id });
  } catch (err) {
    return handleApiError(err);
  }
}

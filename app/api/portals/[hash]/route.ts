import { prisma } from "@/lib/db";
import { ValidationError, handleApiError } from "@/lib/errors";
import { NextResponse, NextRequest } from "next/server";
import { PortalStatus, Prisma } from "@prisma/client";

export const runtime = "nodejs";

export async function GET(_: NextRequest, { params }: { params: Promise<{ hash: string }> }) {
  try {
    const { hash } = await params;
    const portal = await prisma.onboardingPortal.findUnique({
      where: { publicHash: hash },
      include: {
        organization: {
          select: { name: true },
        },
        client: {
          select: { id: true, name: true, companyName: true, projectType: true, status: true },
        },
        playbook: {
          select: {
            id: true,
            name: true,
            steps: { include: { questions: true }, orderBy: { order: "asc" } },
          },
        },
        tasks: true,
        formAnswers: { include: { playbookQuestion: true } },
        fileUploads: { select: { id: true, fileName: true, url: true, fileSize: true, playbookQuestionId: true, createdAt: true } },
        followupLogs: { orderBy: { sentAt: "desc" }, take: 10 },
      },
    });
    if (!portal) return NextResponse.json({ error: "Not found" }, { status: 404 });

    return NextResponse.json({
      id: portal.id,
      publicHash: portal.publicHash,
      status: portal.status,
      organization: portal.organization,
      client: portal.client,
      playbook: portal.playbook,
      tasks: portal.tasks,
      formAnswers: portal.formAnswers,
      fileUploads: portal.fileUploads,
      followupLogs: portal.followupLogs,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ hash: string }> }) {
  try {
    const body = await req.json();
    const { hash } = await params;
    const portal = await prisma.onboardingPortal.findUnique({
      where: { publicHash: hash },
      include: {
        tasks: true,
        playbook: { include: { steps: { include: { questions: true } } } },
        client: { select: { id: true } },
      },
    });
    if (!portal) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const allowedQuestionIds = new Set(
      portal.playbook.steps.flatMap((step) => step.questions?.map((q) => q.id) ?? [])
    );
    const answers: Record<string, Prisma.InputJsonValue> = body.answers ?? {};
    const completedTasks: string[] = (body.completedTasks ?? []).filter((id: string) =>
      portal.tasks.some((t) => t.id === id)
    );
    const uploads: Array<{ url: string; fileName: string; fileSize: number; playbookQuestionId?: string }> = body.uploads ?? [];

    for (const [questionId, answer] of Object.entries(answers)) {
      if (!allowedQuestionIds.has(questionId)) continue;
      await prisma.formAnswer.upsert({
        where: {
          onboardingPortalId_playbookQuestionId: {
            onboardingPortalId: portal.id,
            playbookQuestionId: questionId,
          },
        },
        update: { answer },
        create: {
          onboardingPortalId: portal.id,
          clientId: portal.clientId,
          playbookQuestionId: questionId,
          answer,
        },
      });
    }

    for (const upload of uploads) {
      if (upload.playbookQuestionId && !allowedQuestionIds.has(upload.playbookQuestionId)) {
        throw new ValidationError("Upload nao corresponde ao portal");
      }
      await prisma.fileUpload.create({
        data: {
          onboardingPortalId: portal.id,
          clientId: portal.clientId,
          playbookQuestionId: upload.playbookQuestionId,
          url: upload.url,
          fileName: upload.fileName,
          fileSize: upload.fileSize,
        },
      });
    }

    await prisma.onboardingTask.updateMany({
      where: { onboardingPortalId: portal.id, id: { in: completedTasks } },
      data: { completedAt: new Date() },
    });

    const totalTasks = portal.tasks.length || 1;
    const done = await prisma.onboardingTask.count({ where: { onboardingPortalId: portal.id, completedAt: { not: null } } });
    const status: PortalStatus =
      done === 0 ? PortalStatus.not_started : done >= totalTasks ? PortalStatus.completed : PortalStatus.in_progress;

    await prisma.onboardingPortal.update({
      where: { id: portal.id },
      data: { status },
    });

    return NextResponse.json({ ok: true, status });
  } catch (err) {
    return handleApiError(err);
  }
}

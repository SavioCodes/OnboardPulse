import { AiLimitError, generateFollowupSuggestions } from "@/lib/ai";
import { prisma } from "@/lib/db";
import { PortalStatus } from "@prisma/client";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

// Endpoint pensado para ser acionado por um scheduler externo (Vercel Cron, Cloud Scheduler, etc.).
// Protegido por segredo simples em ?secret=CRON_SECRET.
export async function POST(req: Request) {
  const url = new URL(req.url);
  const secret = url.searchParams.get("secret") ?? "";
  const expected = process.env.CRON_SECRET ?? "";
  if (expected && secret !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const rules = await prisma.followupRule.findMany({
    where: { isActive: true },
    include: {
      organization: true,
      playbook: true,
    },
  });

  let processed = 0;
  let skippedRecent = 0;
  let skippedFresh = 0;
  let errors = 0;
  let aiBlocked = 0;
  const results: Array<{ portalId: string; ruleId: string }> = [];

  for (const rule of rules) {
    const threshold = new Date(now.getTime() - rule.daysAfterNoProgress * 24 * 60 * 60 * 1000);
    const portals = await prisma.onboardingPortal.findMany({
      where: {
        organizationId: rule.organizationId,
        ...(rule.playbookId ? { playbookId: rule.playbookId } : {}),
        status: { in: [PortalStatus.not_started, PortalStatus.in_progress, PortalStatus.delayed] },
      },
      include: {
        tasks: true,
        client: true,
        playbook: true,
        followupLogs: {
          orderBy: { sentAt: "desc" },
          take: 1,
        },
      },
      take: 50, // limite de seguranca por job
    });

    for (const portal of portals) {
      try {
        const lastCompleted = portal.tasks
          .filter((t) => t.completedAt)
          .sort((a, b) => (b.completedAt?.getTime() ?? 0) - (a.completedAt?.getTime() ?? 0))[0]?.completedAt;
        const lastActivity = lastCompleted ?? portal.createdAt;
        if (lastActivity > threshold) {
          skippedFresh += 1;
          continue;
        }

        const recentLog = await prisma.followupLog.findFirst({
          where: {
            onboardingPortalId: portal.id,
            mode: rule.mode,
            channel: rule.channel,
            sentAt: { gte: new Date(now.getTime() - 12 * 60 * 60 * 1000) }, // 12h cooldown
          },
          orderBy: { sentAt: "desc" },
        });
        if (recentLog) {
          skippedRecent += 1;
          continue;
        }

        const pending = portal.tasks.filter((t) => !t.completedAt).map((t) => t.title).slice(0, 5);

        const message = await generateFollowupSuggestions({
          organizationId: rule.organizationId,
          type: rule.mode,
          channel: rule.channel,
          clientName: portal.client.name,
          organizationName: rule.organization.name,
          projectType: portal.playbook.name,
          pendingItems: pending,
          delayDays: rule.daysAfterNoProgress,
          portalLink: `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/c/${portal.publicHash}`,
          agentName: rule.organization.name,
        });

        const duplicate = await prisma.followupLog.findFirst({
          where: {
            onboardingPortalId: portal.id,
            mode: rule.mode,
            channel: rule.channel,
            sentAt: { gte: new Date(now.getTime() - 6 * 60 * 60 * 1000) },
          },
        });
        if (duplicate) {
          skippedRecent += 1;
          continue;
        }

        await prisma.followupLog.create({
          data: {
            onboardingPortalId: portal.id,
            clientId: portal.clientId,
            channel: rule.channel,
            mode: rule.mode,
            messagePreview: message.slice(0, 500),
          },
        });

        processed += 1;
        results.push({ portalId: portal.id, ruleId: rule.id });
      } catch (err) {
        if (err instanceof AiLimitError) {
          aiBlocked += 1;
          console.warn("Followup skipped by AI limit", { portalId: portal.id, ruleId: rule.id });
        } else {
          errors += 1;
          console.error("Followup job error", { portalId: portal.id, ruleId: rule.id, err });
        }
      }
    }
  }

  console.log("Followup job finished", {
    rules: rules.length,
    processed,
    skippedRecent,
    skippedFresh,
    errors,
    aiBlocked,
  });

  return NextResponse.json({ processed, skippedRecent, skippedFresh, errors, aiBlocked, items: results });
}

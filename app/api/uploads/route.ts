import { NextResponse, NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { recordFileUpload, saveFile } from "@/lib/storage";
import { handleApiError, ValidationError } from "@/lib/errors";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const file = form.get("file");
    const portalHash = form.get("portalHash") as string | null;
    const playbookQuestionId = (form.get("playbookQuestionId") as string) || undefined;

    if (!file || !(file instanceof File)) throw new ValidationError("Arquivo ausente");
    if (!portalHash) throw new ValidationError("Portal invalido");

    const portal = await prisma.onboardingPortal.findUnique({
      where: { publicHash: portalHash },
      include: { client: true, playbook: { include: { steps: { include: { questions: true } } } } },
    });
    if (!portal) return NextResponse.json({ error: "Portal nao encontrado" }, { status: 404 });

    const allowedQuestionIds = new Set(
      portal.playbook.steps.flatMap((step) => step.questions?.map((q) => q.id) ?? [])
    );
    if (playbookQuestionId && !allowedQuestionIds.has(playbookQuestionId)) {
      throw new ValidationError("Pergunta do upload nao pertence ao portal");
    }

    const saved = await saveFile(file, portalHash);
    const upload = await recordFileUpload({
      portalId: portal.id,
      clientId: portal.clientId,
      playbookQuestionId,
      ...saved,
    });
    return NextResponse.json(upload);
  } catch (err) {
    return handleApiError(err);
  }
}

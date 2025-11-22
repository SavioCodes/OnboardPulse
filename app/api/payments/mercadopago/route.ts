import { createMercadoPagoPreference } from "@/lib/payments/mercadopago";
import { NextResponse, NextRequest } from "next/server";
import { getOrgIdFromSession, requireSession } from "@/lib/tenant";
import { handleApiError } from "@/lib/errors";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession();
    const organizationId = getOrgIdFromSession(session);
    const body = await req.json();
    const { planSlug, frequency = "monthly" } = body;
    const pref = await createMercadoPagoPreference({
      planSlug,
      organizationId,
      frequency,
      userEmail: session.user.email ?? undefined,
    });
    return NextResponse.json(pref);
  } catch (err) {
    return handleApiError(err);
  }
}

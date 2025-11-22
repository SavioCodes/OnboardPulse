import { generateFollowupSuggestions } from "@/lib/ai";
import { NextResponse, NextRequest } from "next/server";
import { getOrgIdFromSession, requireSession } from "@/lib/tenant";
import { handleApiError } from "@/lib/errors";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const session = await requireSession();
    const organizationId = getOrgIdFromSession(session);
    const message = await generateFollowupSuggestions({ ...body, organizationId });
    return NextResponse.json({ message });
  } catch (err) {
    return handleApiError(err);
  }
}

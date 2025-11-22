import { processMercadoPagoWebhook } from "@/lib/payments/mercadopago";
import { NextResponse, NextRequest } from "next/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const url = new URL(req.url);
  const secret = url.searchParams.get("secret") ?? undefined;
  const payload = await req.json();
  try {
    const result = await processMercadoPagoWebhook(payload, secret);
    return NextResponse.json(result ?? { received: true });
  } catch (e: any) {
    const status = (e?.message ?? "").includes("nao autorizado") ? 401 : 500;
    console.error("MercadoPago webhook error", e);
    return NextResponse.json(
      { error: status === 401 ? "Unauthorized" : "Algo deu errado. Tente novamente mais tarde." },
      { status }
    );
  }
}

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
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const status = message.includes("nao autorizado") ? 401 : 500;
    console.error("MercadoPago webhook error", error);
    return NextResponse.json(
      { error: status === 401 ? "Unauthorized" : "Algo deu errado. Tente novamente mais tarde." },
      { status }
    );
  }
}

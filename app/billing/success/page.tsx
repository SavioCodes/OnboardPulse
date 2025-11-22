import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function BillingSuccess() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
        <h1 className="text-2xl font-semibold text-gray-900">Pagamento recebido</h1>
        <p className="mt-2 text-sm text-gray-600">Sua assinatura será ativada assim que o webhook do Mercado Pago confirmar.</p>
        <div className="mt-6 flex flex-col gap-3">
          <Button variant="primary">
            <Link href="/dashboard">Voltar ao dashboard</Link>
          </Button>
          <Link href="/billing" className="text-sm text-[#2563eb]">
            Ver billing
          </Link>
        </div>
      </div>
    </div>
  );
}

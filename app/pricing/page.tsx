import { CheckoutButton } from "@/components/checkout-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import Link from "next/link";

const plans = [
  {
    name: "Starter",
    slug: "starter",
    priceMonthly: 8900,
    priceYearly: 89000,
    highlight: false,
    limits: ["Até 10 clientes ativos", "Até 2 usuários", "Playbooks essenciais", "Portal básico por cliente"],
  },
  {
    name: "Growth",
    slug: "growth",
    priceMonthly: 22900,
    priceYearly: 229000,
    highlight: true,
    limits: [
      "Até 50 clientes ativos",
      "Até 5 usuários",
      "Playbooks ilimitados",
      "Follow-ups automáticos",
      "Mensagens IA para WhatsApp/e-mail",
    ],
  },
  {
    name: "Scale",
    slug: "scale",
    priceMonthly: 52900,
    priceYearly: 529000,
    highlight: false,
    limits: ["200+ clientes", "20+ usuários", "White-label e domínio customizado", "SLA e onboarding assistido"],
  },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-[#0b1536] text-white">
      <div className="mx-auto max-w-5xl px-4 py-16">
        <div className="mb-10 space-y-3 text-center">
          <Badge variant="outline" className="border-white/20 text-white">
            Planos transparentes
          </Badge>
          <h1 className="text-4xl font-semibold">Escolha o plano ideal e pague via Mercado Pago</h1>
          <p className="text-gray-300">Trial de 7 dias. Cancelamento simples. Upgrade destacado para Growth.</p>
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          {plans.map((plan) => (
            <Card
              key={plan.slug}
              className={`border ${plan.highlight ? "border-[#2563eb] bg-white text-gray-900 shadow-xl" : "border-white/10 bg-white/5 text-white"}`}
            >
              <CardHeader className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <CardTitle className={plan.highlight ? "text-gray-900" : "text-white"}>{plan.name}</CardTitle>
                  {plan.highlight && <Badge variant="success">Mais popular</Badge>}
                </div>
                <p className={plan.highlight ? "text-gray-500" : "text-gray-200"}>
                  {plan.highlight ? "Melhor custo-benefício para a maioria das agências." : "Recursos ajustados para seu momento."}
                </p>
                <div className="space-y-1">
                  <p className="text-3xl font-semibold">
                    {formatCurrency(plan.priceMonthly)}{" "}
                    <span className="text-sm font-normal text-gray-500">{plan.highlight ? "/mês" : "/mês"}</span>
                  </p>
                  <p className="text-xs text-gray-400">Anual com 2 meses grátis: {formatCurrency(plan.priceYearly)}</p>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className={`space-y-2 ${plan.highlight ? "text-gray-700" : "text-gray-200"}`}>
                  {plan.limits.map((limit) => (
                    <li key={limit}>• {limit}</li>
                  ))}
                </ul>
                <CheckoutButton planSlug={plan.slug} label={plan.highlight ? "Assinar Growth" : "Começar"} />
                <Button variant="ghost" className="w-full text-sm">
                  <Link href="/login">Já tenho conta</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="mt-10 rounded-xl border border-white/10 bg-white/5 p-6 text-sm text-gray-200">
          <p className="font-semibold text-white">Trial e travas de features</p>
          <p className="mt-2">
            Toda nova organização entra em trial de 7 dias (status `trialing`). Depois, bloqueamos novos clientes/portais se a assinatura
            não estiver ativa (status `active`). A página de billing orienta o upgrade e refaz o checkout com Mercado Pago.
          </p>
        </div>
      </div>
    </div>
  );
}

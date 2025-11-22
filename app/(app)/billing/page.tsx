import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { CheckoutButton } from "@/components/checkout-button";
import { Alert } from "@/components/ui/alert";

export default async function BillingPage() {
  const session = await auth();
  if (!session?.user) return null;
  const organizationId = session.user.organizationId;
  const month = new Date().toISOString().slice(0, 7);

  const [organization, plans, subscription, aiUsage] = await Promise.all([
    prisma.organization.findUnique({
      where: { id: organizationId },
      include: { currentPlan: true },
    }),
    prisma.subscriptionPlan.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.subscription.findFirst({ where: { organizationId }, include: { subscriptionPlan: true }, orderBy: { createdAt: "desc" } }),
    prisma.aiUsage.aggregate({
      where: { organizationId, month },
      _sum: { estimatedCostUsd: true },
    }),
  ]);

  const activePlan = organization?.currentPlan ?? subscription?.subscriptionPlan ?? plans[0];
  const aiUsed = aiUsage._sum.estimatedCostUsd ?? 0;
  const aiLimitRaw =
    activePlan?.hardAiCostLimitUsd && activePlan.hardAiCostLimitUsd > 0
      ? activePlan.hardAiCostLimitUsd
      : Math.max(activePlan?.includedAiCostUsd ?? 0, 5);
  const aiPercent = aiLimitRaw ? Math.min(100, Math.round((aiUsed / aiLimitRaw) * 100)) : 0;
  const nearLimit = aiLimitRaw > 0 && aiPercent >= 80;
  const status = organization?.subscriptionStatus ?? "trialing";

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-gray-500">Billing</p>
        <h1 className="text-2xl font-semibold text-gray-900">Planos e faturamento</h1>
      </div>

      <Alert
        type={status === "active" ? "info" : "warning"}
        message={
          status === "past_due"
            ? "Pagamento pendente. Renove para manter o acesso."
            : status === "canceled"
            ? "Assinatura cancelada. Selecione um plano para reativar."
            : nearLimit
            ? "Voce esta perto de atingir o limite de IA do plano."
            : null
        }
      />

      <Card>
        <CardHeader className="flex items-center justify-between">
          <div>
            <CardTitle>Plano atual</CardTitle>
            <p className="text-sm text-gray-500">
              {activePlan?.name ?? "Trial"} - Status: {status}
            </p>
            {organization?.trialEndsAt && (
              <p className="text-xs text-gray-500">
                Trial ate {new Date(organization.trialEndsAt).toLocaleDateString("pt-BR")}
              </p>
            )}
          </div>
          {status === "past_due" || status === "canceled" ? (
            <Badge variant="warning">Pagamento pendente</Badge>
          ) : status === "active" ? (
            <Badge variant="success">Ativo</Badge>
          ) : (
            <Badge variant="outline">Trial</Badge>
          )}
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-gray-700">
          <p>
            Proximo ciclo:{" "}
            {subscription?.currentPeriodEnd ? new Date(subscription.currentPeriodEnd).toLocaleDateString("pt-BR") : "Indefinido"}
          </p>
          <p>
            Limites: {activePlan?.maxClients ?? "sem limite"} clientes - {activePlan?.maxUsers ?? "sem limite"} usuarios
          </p>
          <p>
            IA incluida: {activePlan?.includedAiCostUsd ?? 0} USD - Limite duro: {aiLimitRaw ?? 0} USD
          </p>
          <div className="rounded-lg border border-gray-200 p-3">
            <p className="text-xs text-gray-500">Uso de IA este mes</p>
            <div className="flex items-center gap-3">
              <div className="h-2 w-36 rounded-full bg-gray-200">
                <div className="h-2 rounded-full bg-[#2563eb]" style={{ width: `${aiPercent}%` }} />
              </div>
              <span className="text-sm text-gray-700">
                {aiUsed.toFixed(2)} / {aiLimitRaw || "sem limite"} USD ({aiPercent}%)
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((plan) => (
          <Card key={plan.id}>
            <CardHeader className="flex items-center justify-between">
              <CardTitle>{plan.name}</CardTitle>
              {plan.isHighlighted && <Badge variant="success">Recomendado</Badge>}
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-gray-700">
              <p>
                {formatCurrency(plan.priceMonthly)} / mes - {formatCurrency(plan.priceYearly)} / ano
              </p>
              <p>
                Limites: {plan.maxClients ?? "sem limite"} clientes - {plan.maxUsers ?? "sem limite"} usuarios
              </p>
              <p>
                IA incluida: {plan.includedAiCostUsd} USD - Limite:{" "}
                {plan.hardAiCostLimitUsd && plan.hardAiCostLimitUsd > 0 ? plan.hardAiCostLimitUsd : Math.max(plan.includedAiCostUsd, 5)} USD
              </p>
              <CheckoutButton planSlug={plan.slug} label="Assinar" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

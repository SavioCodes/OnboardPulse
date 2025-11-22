import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import Link from "next/link";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) return null;
  const organizationId = session.user.organizationId;
  const month = new Date().toISOString().slice(0, 7);

  const [clientsCount, portals, playbooks, aiUsage, organization] = await Promise.all([
    prisma.client.count({ where: { organizationId } }),
    prisma.onboardingPortal.findMany({
      where: { organizationId },
      include: { client: true, playbook: true, tasks: true },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.playbook.findMany({
      where: { OR: [{ organizationId }, { isGlobalTemplate: true }] },
      include: { onboardingPortals: true },
    }),
    prisma.aiUsage.aggregate({
      where: { organizationId, month },
      _sum: { estimatedCostUsd: true },
    }),
    prisma.organization.findUnique({ where: { id: organizationId }, include: { currentPlan: true } }),
  ]);

  const completed = portals.filter((p) => p.status === "completed").length;
  const delayed = portals.filter((p) => p.status === "delayed").length;
  const inOnboarding = portals.filter((p) => p.status === "in_progress" || p.status === "not_started").length;

  const aiUsed = aiUsage._sum.estimatedCostUsd ?? 0;
  const aiLimit =
    organization?.currentPlan?.hardAiCostLimitUsd ?? organization?.currentPlan?.includedAiCostUsd ?? undefined;
  const aiPercent = aiLimit ? Math.min(100, Math.round((aiUsed / aiLimit) * 100)) : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">Visão geral</p>
          <h1 className="text-2xl font-semibold text-gray-900">Onboarding em andamento</h1>
        </div>
        <Link
          href="/clients"
          className="inline-flex items-center rounded-lg bg-[#2563eb] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#1d4ed8]"
        >
          Criar cliente/portal
        </Link>
      </div>
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle>Clientes em onboarding</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold text-gray-900">{inOnboarding}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Onboardings concluídos</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold text-gray-900">{completed}</CardContent>
        </Card>
        <Card>
          <CardHeader className="flex items-center justify-between">
            <CardTitle>Onboardings atrasados</CardTitle>
            {delayed > 0 && <Badge variant="warning">{delayed} alerta(s)</Badge>}
          </CardHeader>
          <CardContent className="text-3xl font-semibold text-[#f97316]">{delayed}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Clientes (total)</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold text-gray-900">{clientsCount}</CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Uso de IA (mês)</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center gap-3 text-sm text-gray-700">
          <div className="h-2 w-36 rounded-full bg-gray-200">
            <div className="h-2 rounded-full bg-[#2563eb]" style={{ width: `${aiPercent}%` }} />
          </div>
          <span>
            {aiUsed.toFixed(2)} USD {aiLimit ? `de ${aiLimit} USD` : ""} ({aiPercent}%)
          </span>
          <span className="text-xs text-gray-500">Plano: {organization?.currentPlan?.name ?? "Trial"}</span>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Últimos portais</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {portals.length === 0 && <p className="text-sm text-gray-500">Nenhum portal criado ainda.</p>}
          {portals.map((portal) => {
            const total = portal.tasks.length || 1;
            const done = portal.tasks.filter((t) => t.completedAt).length;
            const progress = Math.round((done / total) * 100);
            return (
              <div
                key={portal.id}
                className="flex flex-col gap-1 rounded-lg border border-gray-200 bg-white p-4 md:flex-row md:items-center md:justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-gray-900">{portal.client.name}</p>
                  <p className="text-xs text-gray-500">
                    Playbook: {portal.playbook.name} · criado em {formatDate(portal.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-2 w-28 rounded-full bg-gray-200">
                    <div className="h-2 rounded-full bg-[#2563eb]" style={{ width: `${progress}%` }} />
                  </div>
                  <span className="text-sm text-gray-700">{progress}%</span>
                  <Badge variant="outline">{portal.status}</Badge>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Playbooks mais usados</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          {playbooks
            .sort((a, b) => b.onboardingPortals.length - a.onboardingPortals.length)
            .slice(0, 4)
            .map((playbook) => (
              <div key={playbook.id} className="rounded-lg border border-gray-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-gray-900">{playbook.name}</p>
                    <p className="text-xs text-gray-500">{playbook.type}</p>
                  </div>
                  <Badge variant="default">{playbook.onboardingPortals.length} portais</Badge>
                </div>
              </div>
            ))}
        </CardContent>
      </Card>
    </div>
  );
}

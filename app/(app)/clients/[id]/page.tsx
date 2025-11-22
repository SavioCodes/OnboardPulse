import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FollowupGenerator } from "@/components/followup-generator";
import { formatDate } from "@/lib/utils";

export default async function ClientDetail({ params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user) return null;

  const client = await prisma.client.findFirst({
    where: { id: params.id, organizationId: session.user.organizationId },
    include: {
      onboardingPortals: {
        include: {
          tasks: true,
          formAnswers: { include: { playbookQuestion: true } },
          playbook: true,
          fileUploads: true,
          followupLogs: { orderBy: { sentAt: "desc" }, take: 5 },
        },
      },
      organization: true,
    },
  });

  if (!client) {
    return <p className="text-gray-600">Cliente nao encontrado.</p>;
  }

  const portal = client.onboardingPortals[0];
  const totalTasks = portal?.tasks.length ?? 1;
  const done = portal?.tasks.filter((t) => t.completedAt).length ?? 0;
  const progress = Math.round((done / totalTasks) * 100);
  const pendingTasks = portal?.tasks.filter((t) => !t.completedAt).map((t) => t.title) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">Cliente</p>
          <h1 className="text-2xl font-semibold text-gray-900">
            {client.name} - {client.companyName}
          </h1>
          <p className="text-sm text-gray-500">{client.projectType}</p>
        </div>
        {portal && <Badge variant="outline">Portal {progress}%</Badge>}
      </div>

      {portal && (
        <Card>
          <CardHeader>
            <CardTitle>Progresso do portal</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="h-2 w-40 rounded-full bg-gray-200">
                <div className="h-2 rounded-full bg-[#2563eb]" style={{ width: `${progress}%` }} />
              </div>
              <span className="text-sm text-gray-700">{progress}% completo</span>
              <Badge variant="default">{portal.status}</Badge>
            </div>
            <p className="text-sm text-gray-600">Playbook: {portal.playbook.name}</p>
            <p className="text-xs text-gray-500">Criado em {formatDate(portal.createdAt)}</p>
          </CardContent>
        </Card>
      )}

      {portal && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Tarefas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {portal.tasks.map((task) => (
                <div key={task.id} className="flex items-center justify-between rounded-lg border border-gray-200 bg-white p-3">
                  <div>
                    <p className="font-semibold text-gray-900">{task.title}</p>
                    <p className="text-xs text-gray-500">{task.type}</p>
                  </div>
                  {task.completedAt ? <Badge variant="success">Concluida</Badge> : <Badge variant="outline">Pendente</Badge>}
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Respostas e uploads</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-gray-700">
              {portal.formAnswers.map((answer) => (
                <div key={answer.id} className="rounded-lg border border-gray-200 bg-white p-3">
                  <p className="font-semibold text-gray-900">{answer.playbookQuestion.label}</p>
                  <p className="text-gray-700">{JSON.stringify(answer.answer)}</p>
                </div>
              ))}
              {portal.fileUploads.map((file) => (
                <div key={file.id} className="rounded-lg border border-gray-200 bg-white p-3">
                  <p className="font-semibold text-gray-900">{file.fileName}</p>
                  <p className="text-xs text-gray-500">{file.url}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {portal && (
        <Card>
          <CardHeader>
            <CardTitle>Follow-ups recentes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {portal.followupLogs.length === 0 && <p className="text-sm text-gray-500">Nenhum follow-up gerado ainda.</p>}
            {portal.followupLogs.map((log) => (
              <div key={log.id} className="rounded-lg border border-gray-200 bg-white p-3 text-sm">
                <p className="text-xs text-gray-500">
                  {log.channel} - {log.mode} - {formatDate(log.sentAt)}
                </p>
                <p className="text-gray-800">{log.messagePreview}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {portal && (
        <FollowupGenerator
          clientName={client.name}
          organizationName={client.organization.name}
          projectType={client.projectType}
          pendingItems={pendingTasks}
          portalLink={`${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/c/${portal.publicHash}`}
        />
      )}
    </div>
  );
}

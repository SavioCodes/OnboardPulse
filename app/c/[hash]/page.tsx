"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

type Portal = any;

export default function PublicPortal() {
  const { hash } = useParams<{ hash: string }>();
  const [portal, setPortal] = useState<Portal | null>(null);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [completed, setCompleted] = useState<Record<string, boolean>>({});
  const [fileUploads, setFileUploads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const load = async () => {
      const res = await fetch(`/api/portals/${hash}`);
      if (res.ok) {
        const data = await res.json();
        setPortal(data);
        setFileUploads(data.fileUploads ?? []);
        const existing: Record<string, any> = {};
        data.formAnswers?.forEach((fa: any) => {
          existing[fa.playbookQuestionId] = fa.answer;
        });
        setAnswers(existing);
        const completedTasks: Record<string, boolean> = {};
        data.tasks?.forEach((t: any) => {
          completedTasks[t.id] = !!t.completedAt;
        });
        setCompleted(completedTasks);
      }
      setLoading(false);
    };
    load();
  }, [hash]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      answers,
      completedTasks: Object.keys(completed).filter((id) => completed[id]),
    };
    await fetch(`/api/portals/${hash}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    alert("Atualizado!");
  };

  const handleUpload = async (file: File, playbookQuestionId?: string) => {
    setUploading(true);
    const form = new FormData();
    form.append("file", file);
    form.append("portalHash", String(hash));
    if (playbookQuestionId) form.append("playbookQuestionId", playbookQuestionId);
    const res = await fetch("/api/uploads", { method: "POST", body: form });
    if (res.ok) {
      const data = await res.json();
      setFileUploads((prev) => [data, ...prev]);
    } else {
      const data = await res.json();
      alert(data.error ?? "Erro ao enviar arquivo");
    }
    setUploading(false);
  };

  if (loading) return <p className="p-6 text-gray-500">Carregando portal...</p>;
  if (!portal) return <p className="p-6 text-gray-500">Portal não encontrado.</p>;

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm text-gray-500">{portal.organization?.name}</p>
              <h1 className="text-3xl font-semibold text-gray-900">{portal.client?.name}</h1>
              <p className="text-sm text-gray-500">{portal.playbook?.name}</p>
            </div>
            <Badge variant="default">{portal.status}</Badge>
          </div>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          {portal.playbook?.steps?.map((step: any) => (
            <Card key={step.id}>
              <CardHeader>
                <CardTitle>{step.title}</CardTitle>
                <p className="text-sm text-gray-600">{step.description}</p>
              </CardHeader>
              <CardContent className="space-y-4">
                {step.questions.map((q: any) => (
                  <div key={q.id} className="space-y-2">
                    <label className="text-sm font-medium text-gray-800">
                      {q.label}
                      {q.required && <span className="text-[#f97316]"> *</span>}
                    </label>
                    {q.type === "textarea" ? (
                      <Textarea
                        value={answers[q.id] ?? ""}
                        onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                        placeholder="Digite sua resposta"
                      />
                    ) : q.type === "file" ? (
                      <input
                        type="file"
                        className="text-sm"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleUpload(file, q.id);
                        }}
                        disabled={uploading}
                      />
                    ) : (
                      <Input
                        value={answers[q.id] ?? ""}
                        onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                        placeholder="Digite sua resposta"
                      />
                    )}
                  </div>
                ))}

                {portal.tasks
                  ?.filter((t: any) => t.playbookStepId === step.id)
                  .map((task: any) => (
                    <div key={task.id} className="flex flex-col gap-2 text-sm text-gray-800">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={completed[task.id] ?? false}
                          onChange={(e) => setCompleted({ ...completed, [task.id]: e.target.checked })}
                        />
                        {task.title}
                      </label>
                      {task.type === "upload" && (
                        <div className="flex flex-col gap-2 rounded-lg bg-gray-50 p-3">
                          <input
                            type="file"
                            className="text-xs"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleUpload(file);
                            }}
                            disabled={uploading}
                          />
                          <div className="space-y-1">
                            {fileUploads.slice(0, 3).map((f: any) => (
                              <p key={f.id ?? f.fileName} className="text-xs text-gray-600">
                                Enviado: {f.fileName}
                              </p>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
              </CardContent>
            </Card>
          ))}
          <Button type="submit" disabled={uploading}>
            {uploading ? "Enviando..." : "Enviar respostas"}
          </Button>
        </form>
      </div>
    </div>
  );
}

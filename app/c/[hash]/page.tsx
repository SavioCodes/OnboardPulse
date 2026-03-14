"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type {
  FileUploadSummary,
  PortalTaskSummary,
  PublicPortalSummary,
} from "@/lib/types";

type AnswerMap = Record<string, string>;

function toAnswerString(value: unknown) {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return "";
}

export default function PublicPortal() {
  const { hash } = useParams<{ hash: string }>();
  const [portal, setPortal] = useState<PublicPortalSummary | null>(null);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [completed, setCompleted] = useState<Record<string, boolean>>({});
  const [fileUploads, setFileUploads] = useState<FileUploadSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const load = async () => {
      const res = await fetch(`/api/portals/${hash}`);
      if (res.ok) {
        const data = (await res.json()) as PublicPortalSummary;
        setPortal(data);
        setFileUploads(data.fileUploads ?? []);

        const existing: AnswerMap = {};
        data.formAnswers?.forEach((formAnswer) => {
          existing[formAnswer.playbookQuestionId] = toAnswerString(formAnswer.answer);
        });
        setAnswers(existing);

        const completedTasks: Record<string, boolean> = {};
        data.tasks?.forEach((task) => {
          completedTasks[task.id] = !!task.completedAt;
        });
        setCompleted(completedTasks);
      }
      setLoading(false);
    };

    load();
  }, [hash]);

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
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
    if (playbookQuestionId) {
      form.append("playbookQuestionId", playbookQuestionId);
    }
    const res = await fetch("/api/uploads", { method: "POST", body: form });
    if (res.ok) {
      const data = (await res.json()) as FileUploadSummary;
      setFileUploads((prev) => [data, ...prev]);
    } else {
      const data = await res.json();
      alert(data.error ?? "Erro ao enviar arquivo");
    }
    setUploading(false);
  };

  if (loading) return <p className="p-6 text-gray-500">Carregando portal...</p>;
  if (!portal) return <p className="p-6 text-gray-500">Portal nao encontrado.</p>;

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
          {portal.playbook?.steps?.map((step) => (
            <Card key={step.id}>
              <CardHeader>
                <CardTitle>{step.title}</CardTitle>
                <p className="text-sm text-gray-600">{step.description}</p>
              </CardHeader>
              <CardContent className="space-y-4">
                {step.questions.map((question) => (
                  <div key={question.id} className="space-y-2">
                    <label className="text-sm font-medium text-gray-800">
                      {question.label}
                      {question.required ? <span className="text-[#f97316]"> *</span> : null}
                    </label>
                    {question.type === "textarea" ? (
                      <Textarea
                        value={answers[question.id] ?? ""}
                        onChange={(e) =>
                          setAnswers({ ...answers, [question.id]: e.target.value })
                        }
                        placeholder="Digite sua resposta"
                      />
                    ) : question.type === "file" ? (
                      <input
                        type="file"
                        className="text-sm"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleUpload(file, question.id);
                        }}
                        disabled={uploading}
                      />
                    ) : (
                      <Input
                        value={answers[question.id] ?? ""}
                        onChange={(e) =>
                          setAnswers({ ...answers, [question.id]: e.target.value })
                        }
                        placeholder="Digite sua resposta"
                      />
                    )}
                  </div>
                ))}

                {portal.tasks
                  ?.filter((task: PortalTaskSummary) => task.playbookStepId === step.id)
                  .map((task) => (
                    <div key={task.id} className="flex flex-col gap-2 text-sm text-gray-800">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={completed[task.id] ?? false}
                          onChange={(e) =>
                            setCompleted({ ...completed, [task.id]: e.target.checked })
                          }
                        />
                        {task.title}
                      </label>
                      {task.type === "upload" ? (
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
                            {fileUploads.slice(0, 3).map((fileUpload) => (
                              <p
                                key={fileUpload.id ?? fileUpload.fileName}
                                className="text-xs text-gray-600"
                              >
                                Enviado: {fileUpload.fileName}
                              </p>
                            ))}
                          </div>
                        </div>
                      ) : null}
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

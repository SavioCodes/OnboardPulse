"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import type { PlaybookStepSummary, PlaybookSummary } from "@/lib/types";

export default function PlaybooksPage() {
  const [playbooks, setPlaybooks] = useState<PlaybookSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: "", type: "custom", description: "" });

  useEffect(() => {
    const load = async () => {
      const res = await fetch("/api/playbooks");
      if (res.ok) {
        setPlaybooks((await res.json()) as PlaybookSummary[]);
      }
      setLoading(false);
    };
    load();
  }, []);

  const refreshPlaybooks = async () => {
    const res = await fetch("/api/playbooks");
    if (res.ok) {
      setPlaybooks((await res.json()) as PlaybookSummary[]);
    }
  };

  const createPlaybook = async (steps?: PlaybookStepSummary[]) => {
    const payload = { ...form, steps: steps ?? defaultSteps() };
    const res = await fetch("/api/playbooks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await refreshPlaybooks();
      setForm({ name: "", type: "custom", description: "" });
    }
  };

  const duplicate = async (playbook: PlaybookSummary) => {
    const payload = {
      name: `${playbook.name} (copy)`,
      type: playbook.type,
      description: playbook.description,
      steps: playbook.steps.map((step) => ({
        title: step.title,
        description: step.description,
        questions: step.questions,
        tasks: step.defaultTasks,
      })),
    };

    await fetch("/api/playbooks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    await refreshPlaybooks();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">Playbooks</p>
          <h1 className="text-2xl font-semibold text-gray-900">Templates de onboarding</h1>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Criar playbook</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          <Input
            placeholder="Nome"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <Input
            placeholder="Tipo (traffic, website...)"
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
          />
          <Input
            placeholder="Descricao"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="md:col-span-3"
          />
          <Button className="md:col-span-3" onClick={() => createPlaybook()}>
            Criar playbook basico
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Meus playbooks</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {loading ? (
            <p className="text-sm text-gray-500">Carregando...</p>
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Nome</TH>
                  <TH>Tipo</TH>
                  <TH>Etapas</TH>
                  <TH>Origem</TH>
                  <TH>Acoes</TH>
                </TR>
              </THead>
              <TBody>
                {playbooks.map((playbook) => (
                  <TR key={playbook.id}>
                    <TD className="font-semibold text-gray-900">{playbook.name}</TD>
                    <TD>{playbook.type}</TD>
                    <TD>{playbook.steps?.length ?? 0}</TD>
                    <TD>{playbook.isGlobalTemplate ? "Template" : "Minha org"}</TD>
                    <TD>
                      <div className="flex gap-2">
                        <button
                          className="text-sm text-[#2563eb]"
                          onClick={() => duplicate(playbook)}
                        >
                          Duplicar
                        </button>
                      </div>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function defaultSteps() {
  return [
    {
      title: "Informacoes principais",
      description: "Coleta rapida para iniciar o onboarding.",
      questions: [
        { label: "Qual o objetivo principal?", type: "textarea", required: true },
        { label: "Links importantes", type: "text" },
      ],
      tasks: [{ title: "Enviar logomarca", type: "upload" }],
    },
  ];
}

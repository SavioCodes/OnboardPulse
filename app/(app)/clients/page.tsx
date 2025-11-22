"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import Link from "next/link";
import { Alert } from "@/components/ui/alert";

type Client = any;

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [playbooks, setPlaybooks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: "",
    companyName: "",
    email: "",
    phone: "",
    whatsappNumber: "",
    projectType: "traffic",
    playbookId: "",
  });

  useEffect(() => {
    const load = async () => {
      try {
        const [clientsRes, playbooksRes] = await Promise.all([fetch("/api/clients"), fetch("/api/playbooks")]);
        if (!clientsRes.ok) {
          const data = await clientsRes.json().catch(() => ({}));
          setError(data.error ?? "Nao foi possivel carregar clientes.");
        } else {
          setClients(await clientsRes.json());
        }
        if (playbooksRes.ok) setPlaybooks(await playbooksRes.json());
      } catch (err: any) {
        setError(err.message ?? "Falha ao carregar dados.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const res = await fetch("/api/clients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setSuccess("Cliente criado com sucesso.");
      const newClients = await (await fetch("/api/clients")).json();
      setClients(newClients);
      setForm({ ...form, name: "", companyName: "", email: "", phone: "", whatsappNumber: "" });
    } else {
      if (res.status === 402) {
        setError("Voce atingiu o limite de clientes do seu plano. Faca upgrade para cadastrar novos clientes.");
      } else {
        setError(data.error ?? "Nao foi possivel criar o cliente.");
      }
    }
  };

  const progressMap = useMemo(() => {
    const map: Record<string, number> = {};
    clients.forEach((c) => {
      const portal = c.onboardingPortals?.[0];
      if (portal) {
        const total = portal.tasks.length || 1;
        const done = portal.tasks.filter((t: any) => t.completedAt).length;
        map[c.id] = Math.round((done / total) * 100);
      }
    });
    return map;
  }, [clients]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div>
          <p className="text-sm text-gray-500">Clientes</p>
          <h1 className="text-2xl font-semibold text-gray-900">Portais e status</h1>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Novo cliente + portal</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Alert type="error" message={error} />
            <Alert type="success" message={success} />
          </div>
          <form onSubmit={handleSubmit} className="mt-3 grid gap-4 md:grid-cols-3">
            <Input placeholder="Nome do cliente" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <Input
              placeholder="Empresa"
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              required
            />
            <Input placeholder="E-mail" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Input placeholder="Telefone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Input
              placeholder="WhatsApp"
              value={form.whatsappNumber}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
            />
            <Input
              placeholder="Tipo de projeto (traffic, website...)"
              value={form.projectType}
              onChange={(e) => setForm({ ...form, projectType: e.target.value })}
            />
            <select
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"
              value={form.playbookId}
              onChange={(e) => setForm({ ...form, playbookId: e.target.value })}
            >
              <option value="">Selecione um playbook</option>
              {playbooks
                .filter((pb) => pb.isGlobalTemplate || pb.organizationId)
                .map((pb) => (
                  <option key={pb.id} value={pb.id}>
                    {pb.name}
                  </option>
                ))}
            </select>
            <Button type="submit" className="md:col-span-3">
              Criar cliente e portal
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Clientes</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {loading ? (
            <p className="text-sm text-gray-500">Carregando...</p>
          ) : clients.length === 0 ? (
            <p className="text-sm text-gray-500">Nenhum cliente ainda.</p>
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Cliente</TH>
                  <TH>Projeto</TH>
                  <TH>Playbook</TH>
                  <TH>Status</TH>
                  <TH>Progresso</TH>
                  <TH>Acoes</TH>
                </TR>
              </THead>
              <TBody>
                {clients.map((client) => {
                  const portal = client.onboardingPortals?.[0];
                  const progress = progressMap[client.id] ?? 0;
                  return (
                    <TR key={client.id}>
                      <TD>
                        <div className="font-semibold text-gray-900">{client.name}</div>
                        <div className="text-xs text-gray-500">{client.companyName}</div>
                      </TD>
                      <TD>{client.projectType}</TD>
                      <TD>{portal?.playbook?.name ?? "Sem portal"}</TD>
                      <TD>{portal?.status ?? client.status}</TD>
                      <TD>{progress}%</TD>
                      <TD>
                        {portal && (
                          <div className="flex gap-2">
                            <Link
                              href={`/clients/${client.id}`}
                              className="text-sm font-medium text-[#2563eb] hover:underline"
                            >
                              Detalhes
                            </Link>
                            <button
                              className="text-sm font-medium text-[#0ea5e9]"
                              onClick={() =>
                                navigator.clipboard.writeText(`${window.location.origin}/c/${portal.publicHash}`)
                              }
                            >
                              Copiar link
                            </button>
                          </div>
                        )}
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

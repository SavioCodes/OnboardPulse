"use client";

import { useState } from "react";
import { Button } from "./ui/button";
import { Alert } from "./ui/alert";

type Props = {
  clientName: string;
  organizationName: string;
  projectType: string;
  pendingItems: string[];
  portalLink?: string;
};

export function FollowupGenerator({ clientName, organizationName, projectType, pendingItems, portalLink }: Props) {
  const followupModes = ["reminder", "curiosity", "escalation"] as const;
  const [mode, setMode] = useState<"reminder" | "curiosity" | "escalation">("reminder");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = async () => {
    setLoading(true);
    setError(null);
    setMessage("");
    const res = await fetch("/api/followups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: mode,
        channel: "whatsapp",
        clientName,
        organizationName,
        projectType,
        pendingItems,
        delayDays: 2,
        portalLink,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 402 || res.status === 429) {
        setError("Seu plano atingiu o limite de uso de IA. Reduza a frequencia ou faca upgrade de plano.");
      } else {
        setError(data.error ?? "Erro ao gerar follow-up (limite de IA?)");
      }
    } else {
      setMessage(data.message);
    }
    setLoading(false);
  };

  return (
    <div className="space-y-2 rounded-lg border border-gray-200 bg-white p-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">Gerar mensagem</div>
      <div className="flex gap-2">
        {followupModes.map((v) => (
          <button
            key={v}
            onClick={() => setMode(v)}
            className={`rounded-lg px-3 py-2 text-sm ${
              mode === v ? "bg-[#2563eb] text-white" : "bg-gray-100 text-gray-700"
            }`}
          >
            {v === "reminder" ? "Lembrete" : v === "curiosity" ? "Curiosidade" : "Escalada"}
          </button>
        ))}
      </div>
      <Button onClick={generate} disabled={loading}>
        {loading ? "Gerando..." : "Gerar mensagem para WhatsApp"}
      </Button>
      <Alert type="warning" message={error} />
      {message && (
        <div className="space-y-2 rounded-lg bg-gray-50 p-3 text-sm text-gray-800">
          <p>{message}</p>
          <button
            className="text-xs font-semibold text-[#2563eb]"
            onClick={() => {
              navigator.clipboard.writeText(message);
            }}
          >
            Copiar mensagem
          </button>
        </div>
      )}
    </div>
  );
}

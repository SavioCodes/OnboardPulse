"use client";

import { useState } from "react";
import { Button } from "./ui/button";

type Props = {
  planSlug: string;
  frequency?: "monthly" | "yearly";
  label?: string;
};

export function CheckoutButton({ planSlug, frequency = "monthly", label = "Comecar" }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClick = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch("/api/payments/mercadopago", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planSlug, frequency }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        window.location.href = `/login?callbackUrl=/billing`;
        return;
      }
      if (!res.ok) {
        if (res.status === 402) {
          setError("Assinatura atual bloqueada. Atualize o plano para prosseguir.");
        } else {
          setError(data.error ?? "Erro ao criar checkout");
        }
        setLoading(false);
        return;
      }
      window.location.href = data.init_point;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Erro ao iniciar checkout";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full space-y-2">
      <Button onClick={handleClick} disabled={loading} className="w-full">
        {loading ? "Redirecionando..." : label}
      </Button>
      {error && <p className="text-xs text-[#f97316]">{error}</p>}
    </div>
  );
}

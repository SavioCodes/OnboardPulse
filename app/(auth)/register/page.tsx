"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signIn } from "next-auth/react";

export default function RegisterPage() {
  const [organizationName, setOrganizationName] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ organizationName, name, email, password }),
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Erro ao registrar");
      setLoading(false);
      return;
    }
    await signIn("credentials", { email, password, callbackUrl: "/dashboard" });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0b1536] px-4">
      <div className="w-full max-w-[480px] rounded-2xl border border-white/10 bg-white/5 p-8 text-white shadow-xl">
        <h1 className="text-2xl font-semibold">Comece o trial gratuito</h1>
        <p className="text-sm text-gray-300">7 dias no plano Growth para testar sem cartão.</p>
        <form className="mt-6 space-y-4" onSubmit={onSubmit}>
          <div>
            <label className="text-sm text-gray-200">Nome da organização</label>
            <Input value={organizationName} onChange={(e) => setOrganizationName(e.target.value)} required className="bg-white/90 text-gray-900" />
          </div>
          <div>
            <label className="text-sm text-gray-200">Seu nome</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} required className="bg-white/90 text-gray-900" />
          </div>
          <div>
            <label className="text-sm text-gray-200">E-mail</label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="bg-white/90 text-gray-900" />
          </div>
          <div>
            <label className="text-sm text-gray-200">Senha</label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="bg-white/90 text-gray-900"
            />
          </div>
          {error && <p className="text-sm text-[#f97316]">{error}</p>}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Criando..." : "Criar conta"}
          </Button>
        </form>
        <p className="mt-4 text-sm text-gray-300">
          Já tem conta?{" "}
          <Link href="/login" className="text-cyan-300">
            Entrar
          </Link>
        </p>
      </div>
    </div>
  );
}

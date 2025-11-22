"use client";

import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-[#0b1536] text-white">Carregando...</div>}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") || "/dashboard";

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await signIn("credentials", { redirect: false, email, password, callbackUrl });
    if (res?.error) {
      setError("Credenciais invalidas");
    } else {
      window.location.href = callbackUrl;
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0b1536] px-4">
      <div className="w-full max-w-[440px] rounded-2xl border border-white/10 bg-white/5 p-8 text-white shadow-xl">
        <h1 className="text-2xl font-semibold">Entrar no OnboardPulse</h1>
        <p className="text-sm text-gray-300">Organize o onboarding dos seus clientes.</p>
        <form className="mt-6 space-y-4" onSubmit={onSubmit}>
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
          <Button type="submit" className="w-full">
            Entrar
          </Button>
        </form>
        <p className="mt-4 text-sm text-gray-300">
          Ainda nao tem conta?{" "}
          <Link href="/register" className="text-cyan-300">
            Criar teste gratuito
          </Link>
        </p>
      </div>
    </div>
  );
}

import Link from "next/link";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";

type Props = {
  variant?: "marketing" | "app";
};

export function SiteHeader({ variant = "marketing" }: Props) {
  return (
    <header
      className={cn(
        "sticky top-0 z-30 w-full border-b border-white/10 backdrop-blur",
        variant === "marketing" ? "bg-white/70" : "bg-[#0f172a]/70 text-white"
      )}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white shadow-sm ring-1 ring-white/20">
            <PulseLogo />
          </div>
          <div className="leading-tight">
            <div className="text-lg font-semibold">OnboardPulse</div>
            <div className="text-xs text-gray-500">Customer Onboarding OS</div>
          </div>
        </div>
        <nav className="flex items-center gap-4 text-sm font-medium">
          <Link href="/pricing" className="text-gray-600 hover:text-gray-900">
            Preços
          </Link>
          <Link href="/#como-funciona" className="text-gray-600 hover:text-gray-900">
            Como funciona
          </Link>
          <Link href="/login" className="text-gray-600 hover:text-gray-900">
            Entrar
          </Link>
          <Button variant="primary" size="sm" className="hidden sm:inline-flex">
            <Link href="/register">Teste gratuito</Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}

export function PulseLogo() {
  return (
    <svg viewBox="0 0 64 64" role="img" aria-label="OnboardPulse logo" className="h-7 w-7 text-[#2563eb]">
      <path
        fill="currentColor"
        d="M6 36c5-10 10-15 14-15 5 0 8 12 10 12s5-20 10-20c4 0 9 13 13 23l5-2 2 6-9 4c-5-12-9-18-11-18-3 0-6 19-12 19-5 0-8-14-10-14-1 0-4 4-8 12l-6-3 2-6 0.9 0.5Z"
      />
    </svg>
  );
}

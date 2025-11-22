import Link from "next/link";
import { auth } from "@/lib/auth";
import { SignOutButton } from "@/components/signout-button";
import { PulseLogo } from "@/components/site-header";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex">
        <aside className="hidden min-h-screen w-64 border-r border-gray-200 bg-white px-4 py-6 md:block">
          <div className="flex items-center gap-2 px-2">
            <PulseLogo />
            <div>
              <p className="text-sm font-semibold text-gray-900">OnboardPulse</p>
              <p className="text-xs text-gray-500">{session?.user?.organizationId ? "Org ativa" : ""}</p>
            </div>
          </div>
          <nav className="mt-8 space-y-2 text-sm font-medium text-gray-700">
            <Link className="block rounded-lg px-3 py-2 hover:bg-gray-100" href="/dashboard">
              Visão geral
            </Link>
            <Link className="block rounded-lg px-3 py-2 hover:bg-gray-100" href="/clients">
              Clientes
            </Link>
            <Link className="block rounded-lg px-3 py-2 hover:bg-gray-100" href="/playbooks">
              Playbooks
            </Link>
            <Link className="block rounded-lg px-3 py-2 hover:bg-gray-100" href="/billing">
              Billing
            </Link>
          </nav>
        </aside>
        <main className="flex-1">
          <header className="flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3">
            <div>
              <p className="text-sm text-gray-500">OnboardPulse</p>
              <p className="text-lg font-semibold text-gray-900">Área logada</p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/pricing"
                className="inline-flex items-center rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
              >
                Planos
              </Link>
              <SignOutButton />
            </div>
          </header>
          <div className="p-6">{children}</div>
        </main>
      </div>
    </div>
  );
}

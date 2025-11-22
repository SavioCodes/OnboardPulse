import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";

const plans = [
  {
    name: "Starter",
    priceMonthly: 8900,
    highlight: false,
    description: "Para quem está começando a organizar o onboarding.",
    limits: ["Até 10 clientes ativos", "Até 2 usuários", "Playbooks essenciais"],
    cta: "Começar agora",
    slug: "starter",
  },
  {
    name: "Growth",
    priceMonthly: 22900,
    highlight: true,
    description: "Ideal para a maioria das agências em crescimento.",
    limits: ["Até 50 clientes ativos", "Até 5 usuários", "Playbooks ilimitados", "Follow-ups inteligentes via WhatsApp"],
    cta: "Plano recomendado",
    slug: "growth",
  },
  {
    name: "Scale",
    priceMonthly: 52900,
    highlight: false,
    description: "Para times estruturados e white-label.",
    limits: ["200+ clientes", "20+ usuários", "White-label", "SLA e onboarding assistido"],
    cta: "Falar com vendas",
    slug: "scale",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0b1536] via-[#0b1536] to-[#0f172a] text-white">
      <SiteHeader variant="app" />
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-16">
        <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm text-cyan-200 ring-1 ring-white/20">
              <Badge variant="warning" className="bg-[#f97316]/20 text-[#f97316]">
                Novo
              </Badge>
              Customer Onboarding OS
            </div>
            <h1 className="text-4xl font-semibold leading-tight md:text-5xl">
              Onboarding sem caos. Follow-up direto no WhatsApp. Clientes prontos mais rápido.
            </h1>
            <p className="text-lg text-gray-200">
              OnboardPulse é o pulso do onboarding para agências, consultorias e SaaS B2B. Portais claros para o cliente + playbooks
              reutilizáveis + mensagens prontas para WhatsApp quando alguém trava.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Button variant="secondary" size="lg">
                <Link href="/register">Começar teste gratuito</Link>
              </Button>
              <Button variant="ghost" size="lg" className="text-white ring-1 ring-white/30">
                <Link href="/pricing">Ver planos</Link>
              </Button>
            </div>
            <div className="flex flex-wrap gap-6 text-sm text-gray-300">
              <div>• Follow-ups automáticos no WhatsApp</div>
              <div>• Portais por cliente com perguntas, arquivos e tarefas</div>
              <div>• Playbooks prontos para tráfego, site, consultoria e SaaS</div>
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-300">Progresso do cliente</p>
                <p className="text-2xl font-semibold">Onboarding – Tráfego Pago</p>
              </div>
              <Badge variant="success">Atrasado 2d</Badge>
            </div>
            <div className="space-y-4 text-sm text-gray-200">
              <div className="flex items-center justify-between">
                <span>Dados do Negócio</span>
                <span className="text-cyan-300">80%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/10">
                <div className="h-2 rounded-full bg-gradient-to-r from-cyan-400 to-blue-500" style={{ width: "80%" }} />
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <p className="text-xs uppercase tracking-wide text-cyan-200">Follow-up pronto</p>
                <p className="mt-2 text-base">
                  Oi, Laura! Estamos quase prontos para iniciar as campanhas, mas ainda faltam: acesso ao BM e criativos. Você pode
                  completar aqui: pulse.onboard/c/abc123. Qualquer coisa, me chama aqui.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-lg bg-white/5 p-3">
                  <p className="text-gray-400">Clientes em onboarding</p>
                  <p className="text-2xl font-semibold text-white">18</p>
                </div>
                <div className="rounded-lg bg-white/5 p-3">
                  <p className="text-gray-400">Atrasos</p>
                  <p className="text-2xl font-semibold text-[#f97316]">5</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="para-quem" className="mt-24 grid gap-6 rounded-2xl bg-white/5 p-8 ring-1 ring-white/10 lg:grid-cols-3">
          {[
            { title: "Agências de marketing", desc: "Onboardings de tráfego, social media e branding com playbooks claros." },
            { title: "Consultorias B2B", desc: "Alinhe metas, colete dados e mantenha follow-ups consistentes." },
            { title: "SaaS/Startups", desc: "Implante o produto no cliente com portais e scripts de mensagens prontos." },
          ].map((item) => (
            <Card key={item.title} className="bg-transparent text-white ring-1 ring-white/10">
              <CardHeader>
                <CardTitle className="text-white">{item.title}</CardTitle>
              </CardHeader>
              <CardContent className="text-gray-200">{item.desc}</CardContent>
            </Card>
          ))}
        </section>

        <section id="como-funciona" className="mt-16">
          <div className="flex flex-col gap-3">
            <Badge variant="outline" className="border-white/20 text-white">
              Como funciona
            </Badge>
            <h2 className="text-3xl font-semibold">3 passos simples</h2>
            <p className="text-gray-300">Do contrato assinado ao cliente ativo — com clareza e ritmo.</p>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {[
              {
                title: "1. Escolha um playbook",
                desc: "Use os templates prontos (tráfego, site, consultoria, SaaS) ou crie o seu.",
              },
              {
                title: "2. Gere o portal do cliente",
                desc: "URL com hash, perguntas, uploads e tarefas. Cliente sabe exatamente o que entregar.",
              },
              {
                title: "3. Follow-ups no WhatsApp",
                desc: "Regras de atraso disparam mensagens prontas. Curiosidade, lembrete ou escalada para áudio.",
              },
            ].map((step, idx) => (
              <Card key={step.title} className="border-white/10 bg-white/5 text-white">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-sm">{idx + 1}</span>
                    {step.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-gray-200">{step.desc}</CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="mt-20 grid gap-6 rounded-2xl bg-white p-8 text-gray-900 lg:grid-cols-2">
          <div className="space-y-3">
            <Badge variant="warning">Por que funciona</Badge>
            <h2 className="text-3xl font-semibold text-gray-900">Mais claro que e-mail + planilha</h2>
            <p className="text-gray-600">
              OnboardPulse elimina o vai-e-volta. Cliente vê o que falta, envia arquivos, responde perguntas e marca tarefas como
              concluídas. Se travar, você tem scripts prontos para WhatsApp, e-mail ou áudio.
            </p>
            <ul className="space-y-2 text-gray-700">
              <li>• Portal com progresso e timeline</li>
              <li>• Perguntas, uploads e tasks por etapa</li>
              <li>• Mensagens geradas via IA (sem inventar dados)</li>
              <li>• Regras de follow-up por atraso</li>
            </ul>
            <div className="flex gap-3 pt-4">
              <Button variant="primary" size="lg">
                <Link href="/register">Criar minha conta</Link>
              </Button>
              <Button variant="outline" size="lg" className="border-gray-300 text-gray-900">
                <Link href="/pricing">Ver planos</Link>
              </Button>
            </div>
          </div>
          <div className="rounded-xl bg-gray-50 p-6 shadow-inner">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Portal público</p>
                <p className="text-xl font-semibold text-gray-900">Cliente: Aurora Ventures</p>
              </div>
              <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">72% completo</span>
            </div>
            <div className="space-y-3">
              <div className="rounded-lg border border-gray-200 bg-white p-4">
                <p className="text-sm font-semibold text-gray-800">Etapa 1 · Dados do negócio</p>
                <p className="text-sm text-gray-600">Site, ticket médio, público prioritário</p>
              </div>
              <div className="rounded-lg border border-gray-200 bg-white p-4">
                <p className="text-sm font-semibold text-gray-800">Etapa 2 · Acessos e ferramentas</p>
                <p className="text-sm text-gray-600">Acesso ao BM e GA4 — faltam 2 itens</p>
              </div>
              <div className="rounded-lg border border-gray-200 bg-white p-4">
                <p className="text-sm font-semibold text-gray-800">Follow-up sugerido</p>
                <p className="text-sm text-gray-700">
                  “Oi, Ana! Para ativarmos as campanhas de {'Tráfego Pago'}, precisamos do acesso ao BM e GA4. Pode completar aqui:
                  pulse.onboard/c/aurora? Qualquer coisa me chama no WhatsApp.”
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-20" id="pricing">
          <div className="flex flex-col gap-2">
            <Badge variant="outline" className="border-white/20 text-white">
              Planos & preços
            </Badge>
            <h2 className="text-3xl font-semibold">Cobre o teste gratuito direto com Mercado Pago</h2>
            <p className="text-gray-300">Upgrade simples, cancelamento fácil, com foco no plano Growth.</p>
          </div>
          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            {plans.map((plan) => (
              <Card
                key={plan.name}
                className={`border ${plan.highlight ? "border-[#2563eb] bg-white text-gray-900 shadow-lg" : "border-white/10 bg-white/5 text-white"}`}
              >
                <CardHeader className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className={plan.highlight ? "text-gray-900" : "text-white"}>{plan.name}</CardTitle>
                    {plan.highlight && <Badge variant="success">Mais popular</Badge>}
                  </div>
                  <p className={plan.highlight ? "text-gray-600" : "text-gray-200"}>{plan.description}</p>
                  <p className="text-3xl font-semibold">
                    {formatCurrency(plan.priceMonthly)} <span className="text-sm font-normal text-gray-500">/mês</span>
                  </p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ul className={`space-y-2 ${plan.highlight ? "text-gray-700" : "text-gray-200"}`}>
                    {plan.limits.map((limit) => (
                      <li key={limit}>• {limit}</li>
                    ))}
                  </ul>
                  <Button variant={plan.highlight ? "primary" : "secondary"} className="w-full">
                    <Link href={`/pricing?plan=${plan.slug}`}>{plan.cta}</Link>
                  </Button>
                  <p className="text-xs text-gray-400">Opção anual: 2 meses grátis</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="mt-20 grid gap-6 rounded-2xl border border-white/10 bg-white/5 p-8 lg:grid-cols-2">
          <div>
            <h3 className="text-2xl font-semibold">FAQ rápido</h3>
            <p className="text-gray-300">Respostas diretas para começar.</p>
          </div>
          <div className="space-y-4 text-gray-200">
            <div>
              <p className="font-semibold text-white">Como funciona o trial?</p>
              <p className="text-gray-300">7 dias gratuitos com todos os recursos do plano Growth.</p>
            </div>
            <div>
              <p className="font-semibold text-white">Preciso integrar WhatsApp agora?</p>
              <p className="text-gray-300">Usamos mensagens prontas com botão de copiar. A API oficial é plugável depois.</p>
            </div>
            <div>
              <p className="font-semibold text-white">Mercado Pago já ativa a assinatura?</p>
              <p className="text-gray-300">
                Sim. Criamos a preferência de pagamento e ouvimos o webhook para ativar/suspender automaticamente.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

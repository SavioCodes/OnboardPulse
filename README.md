# OnboardPulse

## Visao Geral
SaaS multi-tenant de onboarding com Next.js, Prisma, Supabase e billing.

## Status do Projeto
| Item | Valor |
|:--|:--|
| Maturidade | Em evolucao ativa |
| Tipo | SaaS web |
| Ultima atualizacao relevante | 2026-02 |

## Stack
| Camada | Tecnologias |
|:--|:--|
| Frontend/Backend | Next.js + TypeScript |
| Banco | PostgreSQL (Supabase) |
| ORM | Prisma |
| Billing | Mercado Pago |
| Testes | Vitest |

## Estrutura
- `app/`, `components/`, `lib/`: aplicacao principal.
- `prisma/`: schema e seed.
- `tests/`: testes automatizados.
- `docs/`: guias de deploy e operacao.

## Como Executar
```bash
npm install
cp .env.example .env.local
npx prisma migrate dev
npm run dev
```

## Testes
```bash
npm test
```

## CI
Workflow padronizado em `.github/workflows/ci.yml`.

## Deploy
Deploy recomendado em Vercel com variaveis de ambiente configuradas.
Evitar publicar link de producao antes de validacao completa.

## Roadmap
- fortalecer testes de integracao
- ampliar monitoramento de billing
- melhorar operacao multi-tenant em escala

## Licenca
MIT (`LICENSE`).
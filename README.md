# OnboardPulse

SaaS de onboarding multi-tenant com Next.js (App Router) + TypeScript + Prisma + Supabase (Postgres), IA Gemini e billing via Mercado Pago.

## Setup rapido (local)
1) Copie `.env.example` para `.env.local` e preencha, em especial:
   - `DATABASE_URL` apontando para o Postgres do Supabase.
   - `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `NEXT_PUBLIC_APP_URL`.
   - `GEMINI_API_KEY`, `ENABLE_GEMINI_3_PRO` (opcional).
   - `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_WEBHOOK_SECRET`.
   - `CRON_SECRET`, `UPLOAD_DIR`, `MAX_UPLOAD_SIZE_MB`, `ALLOWED_UPLOAD_*`.
   - Storage: `STORAGE_DRIVER=local` (dev) ou `s3` (prod) + `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_ENDPOINT` (R2/compat), `S3_PUBLIC_BASE_URL`.
2) `npm install`
3) Rodar migracoes: `npx prisma migrate dev`
4) Seeds (opcional): `npm run prisma:seed`
5) `npm run dev`

### Migracoes
- Dev: `npx prisma migrate dev`
- Producao (Vercel/Netlify): `npx prisma migrate deploy`

## Banco de dados (Supabase)
- Prisma configurado para Postgres via `DATABASE_URL` do Supabase.
- Multi-tenant protegido por `organizationId` em todas as consultas.
- Caso use APIs do Supabase diretamente, respeite RLS; hoje o app usa apenas Prisma (server-side).

## Deploy
### Vercel (alvo principal)
- Crie um projeto no Vercel e configure as variaveis:
  - `DATABASE_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `NEXT_PUBLIC_APP_URL`
  - `GEMINI_API_KEY`, `ENABLE_GEMINI_3_PRO`
  - `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_WEBHOOK_SECRET`
  - `CRON_SECRET`
  - Storage: `STORAGE_DRIVER` (`s3` recomendado), `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_ENDPOINT` (opcional), `S3_PUBLIC_BASE_URL`
  - `UPLOAD_DIR` apenas se `STORAGE_DRIVER=local` e o ambiente tiver disco persistente (ex.: VPS)
  - Opcional: `SUPABASE_PROJECT_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- Cron Vercel: chame `POST /api/jobs/run-followups?secret=CRON_SECRET` (por exemplo, a cada hora).

### Netlify (alternativo)
- Funciona com as mesmas variaveis de ambiente.
- Use Netlify Scheduled Functions ou um cron externo para `POST /api/jobs/run-followups?secret=CRON_SECRET`.

## Storage (duravel)
- `STORAGE_DRIVER=local` (default) grava em `UPLOAD_DIR` (dev ou servidor com disco persistente). Em Vercel/Netlify, o FS e efemero: use apenas para dev ou VPS.
- `STORAGE_DRIVER=s3` usa um bucket S3-compat (S3/R2/MinIO) e e o recomendado em producao (Vercel):
  - `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_ENDPOINT` (para R2/MinIO), `S3_PUBLIC_BASE_URL` para montar a URL publica.
- Esquecer de configurar S3 em producao serverless pode causar perda de arquivos em cada deploy/restart.
- ACL publica (public-read) facilita URLs diretas; para dados sensiveis, prefira bucket privado + URLs assinadas (ajuste futuro).

## Custos de IA (heuristico)
- Precos usados (USD por 1M tokens): Gemini 2.5 Pro (input 1, output 3), Gemini 3 Pro (input 2, output 12).
- Tokens estimados por heuristica (~4 chars/token). O custo registrado e apenas estimado para limitar gasto, nao e cobranca oficial.
- Limites: `includedAiCostUsd` e `hardAiCostLimitUsd` do plano, ou defaults seguros (3/5 USD) caso a org nao tenha plano.
- Quando o limite e atingido: `AiLimitError` gera HTTP 402/429 nas rotas de IA (followups, perguntas), e o frontend exibe mensagens claras. Confira custos reais no painel do Google.

## Mercado Pago (sandbox)
- Configure `MERCADOPAGO_ACCESS_TOKEN` sandbox e `MERCADOPAGO_WEBHOOK_SECRET`.
- Inicie um checkout via `/billing` (Mercado Pago Preference inclui metadata: subscriptionId, organizationId, planSlug, frequency).
- Pague com cartao de teste; o webhook:
  1) tenta subscriptionId da metadata,
  2) se faltar, tenta a ultima subscription da org,
  3) se ainda faltar e tiver planSlug/org, cria subscription basica.
- Verifique: `Subscription.status` e `Organization.subscriptionStatus` = `active`, `PaymentLog` criado, reenvio do webhook nao duplica log (idempotencia por paymentId). Logs no servidor exibem paymentId + metadata.

## Seguranca e hardening
- Webhooks Mercado Pago exigem `MERCADOPAGO_WEBHOOK_SECRET` e sao idempotentes por `mercadoPagoPaymentId`.
- Todas as rotas logadas exigem sessao e filtram por `organizationId`.
- IA passa por `ensureAiBudget` com limites (default conservador se sem plano).
- Uploads validados por MIME/extension/size e bloqueio de executaveis; use `STORAGE_DRIVER=s3` em producao serverless.
- Headers de seguranca basicos em `next.config.mjs` (CSP bloqueia frame-ancestors; ajuste origins se adicionar novas integracoes).
- Storage S3 hoje usa ACL publica para URLs diretas (adequado para arquivos de baixa sensibilidade). Para dados sensiveis, usar bucket privado + URLs assinadas.

## Testes
- `npm test` (Vitest).

### Cobertura adicionada
- Billing e limites de IA.
- Mercado Pago (mocks) para idempotencia e status.
- Multi-tenant (escopo por organizationId em helpers).

## Checklist de QA manual
- Onboarding/Trial:
  - [ ] Criar org nova via signup -> trial ativo.
  - [ ] Forcar fim do trial (editar `trialEndsAt` no banco) -> criar cliente bloqueia (HTTP 402, mensagem “assinatura inativa ou trial encerrado”).
- Assinaturas (Mercado Pago sandbox):
  - [ ] Configurar `MERCADOPAGO_ACCESS_TOKEN` sandbox + `MERCADOPAGO_WEBHOOK_SECRET`.
  - [ ] Pagar um checkout -> `Subscription.status` e `Organization.subscriptionStatus` = active; `PaymentLog` criado; reenvio do webhook nao duplica log.
- Limites de plano:
  - [ ] Ajustar `maxClients` pequeno e criar clientes ate o limite -> erro 402 + mensagem amigavel.
- IA:
  - [ ] Reduzir `hardAiCostLimitUsd` num plano e gerar follow-ups ate bloquear -> rota retorna 402/429, UI exibe mensagem de limite.
- Follow-up cron:
  - [ ] Configurar `CRON_SECRET`.
  - [ ] POST `/api/jobs/run-followups?secret=CRON_SECRET` -> cria `FollowupLog` apenas para portais atrasados; nao duplica em execucoes proximas.
- Uploads:
  - [ ] Upload permitido (png/jpg/pdf pequeno) ok.
  - [ ] Arquivo > `MAX_UPLOAD_SIZE_MB` -> 400 com mensagem.
  - [ ] Extensao bloqueada (exe/bat/js) -> 400 com mensagem.
- Multi-tenant:
  - [ ] Duas orgs com clientes distintos -> trocar IDs na URL/API nao revela dados da outra org.
  - [ ] CSP nao quebra recursos necessarios (fonts, chamadas de API, etc.).

## Operacao rapida (Vercel)
1) Configurar envs (DB, NextAuth, Gemini, Mercado Pago, cron secret, storage S3, Supabase opcionais).
2) Deploy no Vercel; conferir logs do webhook de Mercado Pago.
3) Criar cron Vercel para `POST /api/jobs/run-followups?secret=CRON_SECRET`.
4) Validar uploads: em Vercel usar bucket S3/R2 (`STORAGE_DRIVER=s3`).
5) Monitorar AI usage pelo dashboard e pelo provedor de IA para custos reais.

## Guia completo de deploy
- Consulte `docs/deploy-vercel.md` para um passo a passo detalhado (Supabase, Vercel, Mercado Pago sandbox, S3/R2, cron e QA).
- Consulte `docs/architecture.md` para visão rápida da arquitetura, segurança, IA, billing e storage.
- Guia rápido de subida (Vercel/Supabase/S3/MP): `docs/launch.md`.

# Guia de Deploy na Vercel (Supabase + Mercado Pago sandbox + S3/R2 + Cron)

## 1) Pre-requisitos
- Node.js e npm instalados.
- Conta no Supabase (Postgres).
- Conta no Mercado Pago (sandbox).
- Conta em um provider S3-compat (AWS S3, Cloudflare R2, etc.).
- Conta na Vercel.

## 2) Setup local
1. Clone o repo.
2. Copie `.env.example` para `.env.local` e preencha:
   - `DATABASE_URL` (Supabase ou Postgres local).
   - `NEXTAUTH_SECRET`, `NEXTAUTH_URL=http://localhost:3000`.
   - `NEXT_PUBLIC_APP_URL=http://localhost:3000`.
   - `GEMINI_API_KEY`.
   - `MERCADOPAGO_ACCESS_TOKEN` sandbox, `MERCADOPAGO_WEBHOOK_SECRET`.
   - `STORAGE_DRIVER=local` (dev), `UPLOAD_DIR`, `MAX_UPLOAD_SIZE_MB`, `ALLOWED_UPLOAD_*`.
   - `CRON_SECRET`.
3. Instale deps: `npm install`.
4. Crie schema: `npx prisma db push` (ou `npx prisma migrate dev`).
5. Rode: `npm run dev`.

## 3) Configurar Supabase (Postgres)
1. Crie um projeto no Supabase.
2. Copie a connection string Postgres e coloque em `DATABASE_URL`.
3. Rode as migracoes com Prisma:
   - Dev: `npx prisma db push` (ou `npx prisma migrate dev`).
   - Prod: `npx prisma migrate deploy`.
4. Verifique no dashboard do Supabase se as tabelas foram criadas.
5. RLS: nao usamos RLS por padrao; a seguranca de tenant esta na app (organizationId). Ative RLS depois se quiser, ajustando consultas/Policies.

## 4) Configurar storage S3/R2
1. Crie um bucket.
2. Pegue `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_REGION`, `S3_ENDPOINT` (se R2/MinIO) e `S3_BUCKET`.
3. Defina `S3_PUBLIC_BASE_URL` se quiser montar URL publica (ex.: `https://<bucket>.<region>.r2.cloudflarestorage.com`).
4. `STORAGE_DRIVER=s3` em producao (Vercel). Em dev pode ser `local`.
5. ACL atual e `public-read` para URLs diretas; para dados sensiveis, use bucket privado + URLs assinadas futuramente.

## 5) Deploy na Vercel
1. Conecte o repo na Vercel.
2. Configure envs de producao:
   - `DATABASE_URL` (Supabase)
   - `NEXTAUTH_SECRET`, `NEXTAUTH_URL=https://SEU_DOMINIO`
   - `NEXT_PUBLIC_APP_URL=https://SEU_DOMINIO`
   - `GEMINI_API_KEY`, `ENABLE_GEMINI_3_PRO` (opcional)
   - `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_WEBHOOK_SECRET`
   - `STORAGE_DRIVER=s3`, `S3_*`
   - `CRON_SECRET`
   - `MAX_UPLOAD_SIZE_MB`, `ALLOWED_UPLOAD_MIME_TYPES`, `ALLOWED_UPLOAD_EXTENSIONS`
   - `SUPABASE_PROJECT_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (se usar)
3. Faça o primeiro deploy e verifique os logs/build da Vercel.

## 6) Configurar Cron na Vercel
1. Crie um job de cron na Vercel apontando para:
   - `POST https://SEU_DOMINIO/api/jobs/run-followups?secret=CRON_SECRET`
2. Frequencia sugerida: a cada 1h ou 2h.
3. Certifique-se de que `CRON_SECRET` do job = env da aplicacao.

## 7) Configurar webhook do Mercado Pago (sandbox)
1. No painel do Mercado Pago, cadastre o webhook:
   - `https://SEU_DOMINIO/api/payments/mercadopago/webhook?secret=MERCADOPAGO_WEBHOOK_SECRET`
2. Use o mesmo valor de `MERCADOPAGO_WEBHOOK_SECRET` do env.
3. Teste pagamento sandbox:
   - Inicie upgrade pelo app (checkout).
   - Pague com cartao de teste.
   - Confirme: `Subscription.status` e `Organization.subscriptionStatus` = `active`; `PaymentLog` criado; reenvio do webhook nao duplica (idempotencia por paymentId).

## 8) Checklist final de QA
- Trial:
  - [ ] Criar conta nova -> trial ativo.
  - [ ] Trial expirado bloqueia criacao de clientes (HTTP 402).
- Billing:
  - [ ] Upgrade Mercado Pago ativa plano e atualiza PaymentLog sem duplicar.
  - [ ] Limite de clientes por plano retorna 402 + mensagem amigavel.
- IA:
  - [ ] Uso aparece no billing; limite de IA bloqueia com mensagem clara (HTTP 402/429).
- Follow-ups:
  - [ ] Manual funciona; cron gera apenas para portais atrasados, sem spam.
- Uploads:
  - [ ] png/jpg/pdf dentro do limite ok.
  - [ ] Arquivo grande ou extensao proibida retorna 400 com mensagem.
- Multi-tenant:
  - [ ] Org A nao ve dados da Org B (mesmo alterando IDs na URL/API).
- CSP:
  - [ ] Fonts, chamadas de API (Gemini/Mercado Pago) e app carregam sem bloqueios.

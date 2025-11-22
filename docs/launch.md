# Guia Rápido de Subida (Vercel + Supabase + S3/R2 + Mercado Pago sandbox)

## 1) Preparar ambiente local
- Clone o repo e copie `.env.example` → `.env.local`.
- Preencha: `DATABASE_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL=http://localhost:3000`, `NEXT_PUBLIC_APP_URL=http://localhost:3000`.
- Gemini/IA: `GEMINI_API_KEY`.
- Mercado Pago: `MERCADOPAGO_ACCESS_TOKEN` (sandbox), `MERCADOPAGO_WEBHOOK_SECRET`.
- Cron: `CRON_SECRET`.
- Storage (dev): `STORAGE_DRIVER=local`, `MAX_UPLOAD_SIZE_MB`, `ALLOWED_UPLOAD_*`, `UPLOAD_DIR`.
- `npm install` → `npx prisma db push` → `npm run dev` e teste login/billing/upload.

## 2) Supabase (Postgres)
- Crie projeto no Supabase, copie a connection string Postgres para `DATABASE_URL`.
- Migração: `npx prisma migrate deploy` (prod) ou `db push` (dev).
- Opcional: rode seed (veja README) para planos/usuário demo.

## 3) Configurar storage S3/R2 (produção)
- Crie bucket S3-compat; obtenha `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_ENDPOINT` (se R2) e `S3_PUBLIC_BASE_URL`.
- Em produção: `STORAGE_DRIVER=s3`. Local em Vercel perde arquivos (FS efêmero).
- ACL atual é `public-read` (bom para arquivos pouco sensíveis); para dados sensíveis, planeje bucket privado + URLs assinadas depois.

## 4) Deploy na Vercel
- Conecte o repo.
- Sete envs de produção no dashboard:
  - `DATABASE_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL=https://seu-dominio`, `NEXT_PUBLIC_APP_URL=https://seu-dominio`
  - `GEMINI_API_KEY`, `ENABLE_GEMINI_3_PRO` (opcional)
  - `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_WEBHOOK_SECRET`
  - `CRON_SECRET`
  - `STORAGE_DRIVER=s3` + `S3_*`, `MAX_UPLOAD_SIZE_MB`, `ALLOWED_UPLOAD_MIME_TYPES`, `ALLOWED_UPLOAD_EXTENSIONS`
- Fazer deploy e checar logs/build.

## 5) Cron (Vercel)
- Criar job apontando para: `POST https://SEU_DOMINIO/api/jobs/run-followups?secret=CRON_SECRET`
- Frequência sugerida: 1h. Confirmar nos logs que processa sem erro.

## 6) Webhook Mercado Pago (sandbox)
- No painel MP, cadastrar: `https://SEU_DOMINIO/api/payments/mercadopago/webhook?secret=MERCADOPAGO_WEBHOOK_SECRET`
- Testar upgrade: `/billing` → Assinar → pagar com cartão teste → conferir `Subscription/Organization` = active e `PaymentLog` único.

## 7) QA rápido (produção)
- [ ] Trial cria org em `trialing`; trial expirado bloqueia cliente (HTTP 402).
- [ ] Limite de clientes por plano retorna 402 + mensagem amigável.
- [ ] Limite de IA bloqueia follow-up/geração com mensagem clara.
- [ ] Reenvio de webhook MP não duplica `PaymentLog`.
- [ ] Cron gera follow-ups apenas para portais atrasados; sem duplicidade.
- [ ] Uploads: png/jpg/pdf ok; oversize/ext proibida retorna 400; grava em bucket + `FileUpload`.
- [ ] Org A não acessa dados da Org B alterando IDs.
- [ ] CSP não bloqueia fontes/MP/Gemini; frame-ancestors = DENY.

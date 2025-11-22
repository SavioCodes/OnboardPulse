# OnboardPulse – Arquitetura e Segurança (Resumo para Devs)

## Stack principal
- **Next.js (App Router) + TypeScript**  
- **Prisma** com **Supabase Postgres** (`DATABASE_URL`)  
- **NextAuth (credentials)** com sessão JWT  
- **Tailwind** para UI  
- **Mercado Pago** (checkout + webhook)  
- **IA Gemini** (2.5 Pro padrão, 3 Pro opcional via flag)  
- **Storage**: `STORAGE_DRIVER=local` (dev) ou `s3` (produção Vercel/R2)  
- **Tests**: Vitest  

## Multi-tenant e Auth
- Toda entidade de domínio carrega `organizationId`; consultas devem sempre filtrar por `organizationId`.
- Helpers em `lib/tenant.ts`:
  - `requireSession()`, `getOrgIdFromSession()`, `assertEntityBelongsToOrg()`, `getClientForOrg()`.
- Rotas privadas chamam `requireSession` e aplicam where com `organizationId`; portal público `/c/[hash]` usa apenas `publicHash`.

## Billing (Mercado Pago)
- `createMercadoPagoPreference`: cria `Subscription` incompleta + preference com metadata (subscriptionId, organizationId, planSlug, frequency).
- `processMercadoPagoWebhook`: valida `MERCADOPAGO_WEBHOOK_SECRET`, aceita apenas eventos de pagamento, resolve subscription por:
  1) `subscriptionId` da metadata,
  2) subscription recente da org,
  3) (planSlug + org) criando se necessário.
- Idempotência via `PaymentLog.mercadoPagoPaymentId` (unique); logs em pontos críticos.

## IA e controle de custo
- Heurística de tokens (~4 chars/token) e preços simplificados: 2.5 Pro (input 1, output 3 USD/milhão), 3 Pro (2/12).
- `ensureAiBudget` usa limites do plano (`includedAiCostUsd` / `hardAiCostLimitUsd`) ou defaults seguros (3/5 USD).
- `AiLimitError` retorna 402/429; frontend mostra mensagens claras. Custos registrados são estimados (budget de segurança).

## Storage
- `saveFileLocally` (dev/VPS) e `saveFileToS3` (prod Vercel).  
- Validação de tamanho/MIME/ext/blocklist antes de gravar.  
- S3 usa `ACL: public-read` para URLs diretas; para dados sensíveis, preferir bucket privado + URLs assinadas.  
- Em Vercel, não usar `STORAGE_DRIVER=local` (FS efêmero) → configure `s3`/R2.

## Segurança Web
- CSP em `next.config.mjs`: `frame-ancestors 'none'`, `connect-src` restrito (self, Gemini, Mercado Pago), `style-src`/`font-src` para Google Fonts, scripts self.
- Headers básicos: `X-Frame-Options=DENY`, `X-Content-Type-Options=nosniff`, `Referrer-Policy=strict-origin-when-cross-origin`.

## Supabase + Prisma
- Usamos apenas Postgres do Supabase via `DATABASE_URL`.  
- RLS não está habilitada; o isolamento de tenant é na aplicação. Pode-se ativar RLS futuramente ajustando policies/consultas.  
- Migrações: `npx prisma db push` (dev) ou `npx prisma migrate deploy` (prod).

## Cron / Follow-ups
- Endpoint `POST /api/jobs/run-followups?secret=CRON_SECRET` (Vercel Cron recomendado).  
- Idempotência básica: evita logs duplicados recentes e respeita limite de IA; registra contadores de processados/pulados/erros.

## QA rápido
- Trial ativo e bloqueio pós-trial (HTTP 402).  
- Upgrade Mercado Pago ativa subscription e não duplica `PaymentLog`.  
- Limite de clientes por plano retorna 402 e mensagem amigável.  
- IA bloqueia quando bate budget; frontend avisa.  
- Uploads aceitam png/jpg/pdf dentro do limite; bloqueiam extensões perigosas e oversize.  
- Org A não acessa dados da Org B alterando IDs.  
- CSP não bloqueia recursos necessários (fonts, Gemini, MP).

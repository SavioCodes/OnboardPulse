import { prisma } from "./db";
import { PaymentRequiredError } from "./errors";
import type { FileUploadSummary } from "./types";

type PlaybookQuestion = { label: string; type?: string; required?: boolean };
type GeminiGenerateContentResponse = {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
};
type ClientContext = {
  name?: string | null;
  companyName?: string | null;
  projectType?: string | null;
};

const MODEL_PRICING = {
  "gemini-2.5-pro": { input: 1, output: 3 }, // USD per 1M tokens
  "gemini-3-pro": { input: 2, output: 12 }, // simplified tier
};

const TOKENS_PER_CHAR = 0.25; // heuristic: ~4 chars per token
const ALLOW_GEMINI_3 = (process.env.ENABLE_GEMINI_3_PRO ?? "").toLowerCase() === "true";
const DEFAULT_INCLUDED_AI = 3; // USD default when no plan is linked
const DEFAULT_HARD_AI = 5; // USD fallback cap when plan has no hard limit

export class AiLimitError extends PaymentRequiredError {
  constructor(message = "Limite de IA do plano atingido. Reduza o uso de IA ou faca upgrade de plano.") {
    super(message);
    this.name = "AiLimitError";
  }
}

export function estimateTokens(text: string) {
  // Heuristica simples (~4 chars por token). Usamos apenas para estimar custo e proteger budget, nao reflete cobranca real do provedor.
  return Math.max(1, Math.ceil(text.length * TOKENS_PER_CHAR));
}

export function estimateCostUsd(model: keyof typeof MODEL_PRICING, inputTokens: number, outputTokens: number) {
  const pricing = MODEL_PRICING[model];
  const inputCost = (inputTokens / 1_000_000) * pricing.input;
  const outputCost = (outputTokens / 1_000_000) * pricing.output;
  return inputCost + outputCost;
}

async function loadPlanForOrg(organizationId: string) {
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    include: {
      currentPlan: true,
      subscriptions: { include: { subscriptionPlan: true }, orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
  const plan = org?.currentPlan ?? org?.subscriptions[0]?.subscriptionPlan ?? null;
  return { org, plan };
}

async function ensureAiBudget(
  organizationId: string,
  model: keyof typeof MODEL_PRICING,
  inputTokens: number,
  outputTokens: number
) {
  const month = new Date().toISOString().slice(0, 7);
  const { org, plan } = await loadPlanForOrg(organizationId);
  if (!org) throw new Error("Organizacao nao encontrada");
  // Se a organizacao nao tiver plano associado, usamos limites conservadores para evitar estouro de custo.
  // Custos sao estimados (heuristica) e funcionam como "budget de seguranca", nao como faturamento real.
  const hardLimit =
    plan?.hardAiCostLimitUsd && plan.hardAiCostLimitUsd > 0
      ? plan.hardAiCostLimitUsd
      : Math.max(plan?.includedAiCostUsd ?? DEFAULT_INCLUDED_AI, DEFAULT_HARD_AI);
  const projectedCost = estimateCostUsd(model, inputTokens, outputTokens);

  const usage = await prisma.aiUsage.aggregate({
    where: { organizationId, model, month },
    _sum: { estimatedCostUsd: true },
  });
  const spent = usage._sum.estimatedCostUsd ?? 0;
  if (hardLimit > 0 && spent + projectedCost > hardLimit) {
    console.debug("AI blocked by budget", { organizationId, model, month, spent, projectedCost, hardLimit });
    throw new AiLimitError();
  }
  return { month, projectedCost, hardLimit, spent };
}

async function recordAiUsage(
  organizationId: string,
  model: keyof typeof MODEL_PRICING,
  month: string,
  inputTokens: number,
  outputTokens: number,
  cost: number
) {
  await prisma.aiUsage.create({
    data: {
      organizationId,
      model,
      month,
      estimatedInputTokens: inputTokens,
      estimatedOutputTokens: outputTokens,
      estimatedCostUsd: cost,
    },
  });
}

async function callGeminiModel({
  model,
  prompt,
  organizationId,
  maxOutputTokens = 400,
}: {
  model: keyof typeof MODEL_PRICING;
  prompt: string;
  organizationId: string;
  maxOutputTokens?: number;
}) {
  // Feature flag: if 3 Pro not enabled, downgrade to 2.5 Pro
  const chosenModel: keyof typeof MODEL_PRICING = model === "gemini-3-pro" && !ALLOW_GEMINI_3 ? "gemini-2.5-pro" : model;

  const safeMaxOutput = Math.min(Math.max(maxOutputTokens ?? 200, 50), 500);
  const inputTokens = estimateTokens(prompt);
  const outputTokens = safeMaxOutput;
  const { month, projectedCost } = await ensureAiBudget(organizationId, chosenModel, inputTokens, outputTokens);

  const apiKey = process.env.GEMINI_API_KEY;
  let text = "";
  if (apiKey) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1/models/${chosenModel}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { maxOutputTokens: safeMaxOutput },
          }),
        }
      );
      const data = (await response.json()) as GeminiGenerateContentResponse;
      text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    } catch {
      console.warn("Gemini call failed, using offline fallback", { organizationId, model: chosenModel });
      text = "";
    }
  }

  if (!text) {
    text = `Resposta sugerida (offline): ${prompt.slice(0, 200)}...`;
  }

  await recordAiUsage(organizationId, chosenModel, month, inputTokens, outputTokens, projectedCost);
  return text;
}

export async function generateOnboardingQuestions(playbookType: string, existingQuestions: PlaybookQuestion[] = [], organizationId: string) {
  const base = {
    traffic: ["Qual o CAC maximo aceitavel?", "Quais regioes priorizar?", "Oferta principal e provas sociais"],
    website: ["Qual o objetivo do site?", "Quais integracoes criticas?", "Referencias visuais que gosta"],
    consulting: ["Principais desafios dos ultimos 90 dias?", "Quais metas de negocio priorizar?", "Stakeholders chave"],
    saas: ["Qual stack atual/CRM?", "Quais times usarao primeiro?", "Criterios de sucesso de go-live"],
  }[playbookType] ?? ["Quais dependencias criticas antes de ativar o projeto?"];

  const prompt = [
    "Sugira novas perguntas objetivas para onboarding do tipo:",
    playbookType,
    "Perguntas atuais:",
    existingQuestions.map((q) => `- ${q.label}`).join("\n") || "Nenhuma",
    "Sugira 3 perguntas adicionais curtas em portugues, sem inventar dados do cliente.",
  ].join("\n");

  const raw = await callGeminiModel({
    model: "gemini-2.5-pro",
    prompt,
    organizationId,
    maxOutputTokens: 200,
  });

  const existingLabels = new Set(existingQuestions.map((q) => q.label.toLowerCase()));
  const suggestions = raw
    .split("\n")
    .map((line) => line.replace(/^-|\*/g, "").trim())
    .filter(Boolean)
    .filter((label) => !existingLabels.has(label.toLowerCase()))
    .slice(0, 5);

  if (suggestions.length === 0) {
    return base.filter((q) => !existingLabels.has(q.toLowerCase())).map((label) => ({ label, type: "text", required: false }));
  }
  return suggestions.map((label) => ({ label, type: "text", required: false }));
}

export async function summarizeClientContext({
  organizationId,
  client,
  answers = [],
  uploads = [],
}: {
  organizationId: string;
  client: ClientContext;
  answers?: unknown[];
  uploads?: FileUploadSummary[];
}) {
  const prompt = `
Resuma em ate 5 frases o contexto do cliente para onboarding.
Cliente: ${client?.name} (${client?.companyName}) tipo ${client?.projectType}
Respostas: ${JSON.stringify(answers).slice(0, 3000)}
Uploads: ${JSON.stringify(uploads).slice(0, 1000)}
Nao invente dados. Seja objetivo.`;

  const text = await callGeminiModel({
    model: "gemini-2.5-pro",
    prompt,
    organizationId,
    maxOutputTokens: 220,
  });
  return text;
}

type FollowupContext = {
  organizationId: string;
  type: "reminder" | "curiosity" | "escalation";
  channel: "whatsapp" | "email" | "internal";
  clientName: string;
  organizationName: string;
  projectType: string;
  pendingItems: string[];
  delayDays: number;
  portalLink?: string;
  agentName?: string;
};

export async function generateFollowupSuggestions(context: FollowupContext) {
  const { organizationId, type, channel, clientName, organizationName, projectType, pendingItems, delayDays, portalLink, agentName } = context;
  const pendingList = pendingItems.length ? pendingItems.join(", ") : "alguns detalhes rapidos";

  const prompt = `
Gere uma mensagem curta em portugues no modo ${type} para o canal ${channel}.
Cliente: ${clientName}
Organizacao: ${organizationName}
Projeto: ${projectType}
Pendencias: ${pendingList}
Dias sem progresso: ${delayDays}
Link do portal: ${portalLink ?? ""}
Agente: ${agentName ?? "atendimento"}
Evite inventar dados. Tom profissional e direto.`;

  const text = await callGeminiModel({
    model: "gemini-2.5-pro",
    prompt,
    organizationId,
    maxOutputTokens: 180,
  });

  if (text.startsWith("Resposta sugerida")) {
    if (type === "curiosity") {
      return `Oi, ${clientName}, preciso alinhar um detalhe rapido sobre o seu projeto de ${projectType}. Consegue me responder aqui rapidinho?`;
    }
    if (type === "escalation") {
      return `Oi, ${clientName}, aqui e ${agentName ?? "seu time"} da ${organizationName}. Assim que voce enviar ${pendingList}, iniciamos ${projectType}. Posso te guiar em 2 minutos pelo que falta.`;
    }
    const opening = channel === "whatsapp" ? "Oi" : "Ola";
    return `${opening}, ${clientName}! Estamos quase prontos para ${projectType}, mas faltam: ${pendingList}. Estamos sem progresso ha ${delayDays} dias. Complete aqui: ${portalLink ?? "link do portal"}.`;
  }
  return text;
}

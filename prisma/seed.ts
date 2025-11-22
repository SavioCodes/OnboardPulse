import { PrismaClient, SubscriptionStatus, UserRole, PortalStatus, TaskType, FollowupMode, FollowupChannel } from "@prisma/client";
import { hashSync } from "bcryptjs";
import { v4 as uuid } from "uuid";

const prisma = new PrismaClient();

async function main() {
  const plans = [
    {
      name: "Starter",
      slug: "starter",
      description: "Para freelancers e micro-agências organizarem os primeiros onboardings.",
      priceMonthly: 8900,
      priceYearly: 89000,
      maxClients: 10,
      maxUsers: 2,
      isHighlighted: false,
      sortOrder: 1,
      includedAiCostUsd: 2,
      hardAiCostLimitUsd: 5,
      features: {
        include: [
          "Portais básicos de onboarding",
          "Até 10 clientes ativos",
          "Até 2 usuários",
          "Playbooks essenciais"
        ]
      }
    },
    {
      name: "Growth",
      slug: "growth",
      description: "Mais popular: automações de follow-up para agências em crescimento.",
      priceMonthly: 22900,
      priceYearly: 229000,
      maxClients: 50,
      maxUsers: 5,
      isHighlighted: true,
      sortOrder: 0,
      includedAiCostUsd: 8,
      hardAiCostLimitUsd: 20,
      features: {
        include: [
          "Follow-ups inteligentes via WhatsApp",
          "Playbooks ilimitados",
          "Até 50 clientes ativos",
          "Usuários colaborando em tempo real"
        ]
      }
    },
    {
      name: "Scale",
      slug: "scale",
      description: "Para times estruturados, com white-label e suporte prioritário.",
      priceMonthly: 52900,
      priceYearly: 529000,
      maxClients: 200,
      maxUsers: 20,
      isHighlighted: false,
      sortOrder: 2,
      includedAiCostUsd: 20,
      hardAiCostLimitUsd: 50,
      features: {
        include: [
          "White-label e domínio customizado",
          "Limite elevado de clientes e usuários",
          "Playbooks avançados e SLAs"
        ]
      }
    }
  ];

  for (const plan of plans) {
    await prisma.subscriptionPlan.upsert({
      where: { slug: plan.slug },
      update: plan,
      create: plan
    });
  }

  const org = await prisma.organization.upsert({
    where: { slug: "demo-agencia" },
    update: {},
    create: {
      id: uuid(),
      name: "Agência Demo",
      slug: "demo-agencia",
      logoUrl: null,
      subscriptionStatus: SubscriptionStatus.trialing,
      trialEndsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      primaryColor: "#2563EB",
      secondaryColor: "#0EA5E9",
      currentPlan: { connect: { slug: "growth" } }
    }
  });

  await prisma.user.upsert({
    where: { email_organizationId: { email: "founder@demo.com", organizationId: org.id } },
    update: {},
    create: {
      name: "Founder Demo",
      email: "founder@demo.com",
      passwordHash: hashSync("demo123", 10),
      role: UserRole.admin,
      organizationId: org.id
    }
  });

  const playbooks = [
    {
      name: "Onboarding – Cliente de Tráfego Pago",
      type: "traffic",
      description: "Coleta dados para campanhas e acessos essenciais.",
      isGlobalTemplate: true,
      steps: [
        {
          title: "Dados do Negócio",
          description: "Informações básicas e público.",
          questions: [
            { label: "Site principal", type: "url", required: true },
            { label: "Ticket médio", type: "number", required: false },
            { label: "Públicos prioritários", type: "textarea", required: true }
          ],
          tasks: [
            { title: "Enviar logomarca vetorizada", type: TaskType.upload },
            { title: "Compartilhar personas existentes", type: TaskType.generic_task }
          ]
        },
        {
          title: "Acessos e Ferramentas",
          description: "Conceder acessos aos ativos.",
          questions: [
            { label: "E-mail administrador do BM", type: "text", required: true }
          ],
          tasks: [
            { title: "Conceder acesso ao BM", type: TaskType.generic_task },
            { title: "Adicionar conta de anúncios", type: TaskType.generic_task }
          ]
        },
        {
          title: "Objetivos e Metas",
          description: "Definir KPIs principais.",
          questions: [
            { label: "Meta de CAC", type: "number", required: false },
            { label: "Meta de ROAS", type: "number", required: false }
          ],
          tasks: [{ title: "Validar meta de leads por mês", type: TaskType.generic_task }]
        },
        {
          title: "Materiais de Marca",
          description: "Criativos e referências.",
          questions: [{ label: "Referências de criativos", type: "textarea", required: false }],
          tasks: [{ title: "Enviar pastas de criativos", type: TaskType.upload }]
        }
      ]
    },
    {
      name: "Onboarding – Desenvolvimento de Site",
      type: "website",
      description: "Coleta conteúdo e acessos para desenvolvimento de site.",
      isGlobalTemplate: true,
      steps: [
        {
          title: "Inventário de páginas",
          description: "Quais páginas precisarão existir?",
          questions: [{ label: "Estrutura desejada", type: "textarea", required: true }],
          tasks: [{ title: "Enviar wireframe ou referências", type: TaskType.upload }]
        },
        {
          title: "Domínio e DNS",
          description: "Informações de domínio.",
          questions: [{ label: "Registrar domínio em", type: "text", required: true }],
          tasks: [{ title: "Compartilhar acesso ao registrador", type: TaskType.generic_task }]
        },
        {
          title: "Conteúdo",
          description: "Textos e imagens essenciais.",
          questions: [{ label: "Textos principais", type: "textarea", required: true }],
          tasks: [{ title: "Enviar banco de imagens", type: TaskType.upload }]
        }
      ]
    },
    {
      name: "Onboarding – Consultoria Estratégica",
      type: "consulting",
      description: "Alinhamento de metas e status atual.",
      isGlobalTemplate: true,
      steps: [
        {
          title: "Contexto atual",
          description: "Onde estamos?",
          questions: [{ label: "Principais dores", type: "textarea", required: true }],
          tasks: [{ title: "Enviar último relatório de resultados", type: TaskType.upload }]
        },
        {
          title: "Metas",
          description: "O que queremos alcançar?",
          questions: [{ label: "Metas trimestrais", type: "textarea", required: true }],
          tasks: [{ title: "Validar metas em call", type: TaskType.generic_task }]
        },
        {
          title: "Stakeholders",
          description: "Quem decide?",
          questions: [{ label: "Quem aprova o quê?", type: "textarea", required: false }],
          tasks: [{ title: "Apresentar squad responsável", type: TaskType.generic_task }]
        }
      ]
    },
    {
      name: "Onboarding – Implementação de SaaS B2B",
      type: "saas",
      description: "Checklist para colocar o SaaS para rodar.",
      isGlobalTemplate: true,
      steps: [
        {
          title: "Dados da conta",
          description: "Configurações iniciais.",
          questions: [{ label: "Subdomínio desejado", type: "text", required: true }],
          tasks: [{ title: "Configurar DNS para o subdomínio", type: TaskType.generic_task }]
        },
        {
          title: "Integrações",
          description: "Conectar ferramentas.",
          questions: [{ label: "CRM atual", type: "text", required: false }],
          tasks: [{ title: "Criar integração principal", type: TaskType.generic_task }]
        },
        {
          title: "Treinamento",
          description: "Habilitar time.",
          questions: [{ label: "Equipe que participará do treinamento", type: "textarea", required: false }],
          tasks: [{ title: "Agendar sessão de kick-off", type: TaskType.generic_task }]
        }
      ]
    }
  ];

  for (const pb of playbooks) {
    const playbook = await prisma.playbook.upsert({
      where: { name_type: { name: pb.name, type: pb.type } },
      update: {},
      create: {
        name: pb.name,
        type: pb.type,
        organizationId: null,
        description: pb.description,
        isGlobalTemplate: pb.isGlobalTemplate
      }
    });

    for (let index = 0; index < pb.steps.length; index++) {
      const step = pb.steps[index];
      const createdStep = await prisma.playbookStep.create({
        data: {
          playbookId: playbook.id,
          order: index,
          title: step.title,
          description: step.description,
          defaultTasks: step.tasks ?? []
        }
      });

      for (const q of step.questions ?? []) {
        await prisma.playbookQuestion.create({
          data: {
            playbookStepId: createdStep.id,
            label: q.label,
            type: q.type,
            required: q.required
          }
        });
      }
    }
  }

  await prisma.followupRule.createMany({
    data: [
      {
        organizationId: org.id,
        playbookId: null,
        daysAfterNoProgress: 3,
        channel: FollowupChannel.whatsapp,
        mode: FollowupMode.reminder,
        isActive: true
      },
      {
        organizationId: org.id,
        playbookId: null,
        daysAfterNoProgress: 5,
        channel: FollowupChannel.whatsapp,
        mode: FollowupMode.curiosity,
        isActive: true
      },
      {
        organizationId: org.id,
        playbookId: null,
        daysAfterNoProgress: 7,
        channel: FollowupChannel.internal,
        mode: FollowupMode.escalation,
        isActive: true
      }
    ],
    skipDuplicates: true
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

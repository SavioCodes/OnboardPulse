import type {
  FollowupChannel,
  FollowupMode,
  PortalStatus,
  TaskType,
} from "@prisma/client";

export type DefaultTaskInput = {
  title: string;
  type?: TaskType;
};

export type PlaybookQuestionSummary = {
  id: string;
  label: string;
  type: string;
  required: boolean;
  options?: unknown;
};

export type PlaybookStepSummary = {
  id: string;
  title: string;
  description: string | null;
  questions: PlaybookQuestionSummary[];
  defaultTasks?: DefaultTaskInput[] | null;
};

export type PlaybookSummary = {
  id: string;
  name: string;
  description: string | null;
  type: string;
  isGlobalTemplate: boolean;
  organizationId: string | null;
  steps: PlaybookStepSummary[];
};

export type PortalTaskSummary = {
  id: string;
  title: string;
  type: TaskType | string;
  completedAt: string | Date | null;
  playbookStepId?: string | null;
};

export type FormAnswerSummary = {
  playbookQuestionId: string;
  answer: unknown;
};

export type FileUploadSummary = {
  id?: string;
  fileName: string;
  url: string;
  fileSize: number;
  playbookQuestionId?: string | null;
  createdAt?: string | Date;
};

export type PortalSummary = {
  id: string;
  publicHash: string;
  status: PortalStatus | string;
  playbook?: {
    name: string;
  } | null;
  tasks: PortalTaskSummary[];
};

export type ClientSummary = {
  id: string;
  name: string;
  companyName: string;
  projectType: string;
  status: string;
  onboardingPortals?: PortalSummary[];
};

export type PublicPortalSummary = {
  id: string;
  publicHash: string;
  status: PortalStatus | string;
  organization?: {
    name: string;
  } | null;
  client?: {
    id: string;
    name: string;
    companyName: string;
    projectType: string;
    status: string;
  } | null;
  playbook?: {
    id: string;
    name: string;
    steps: PlaybookStepSummary[];
  } | null;
  tasks?: PortalTaskSummary[];
  formAnswers?: FormAnswerSummary[];
  fileUploads?: FileUploadSummary[];
  followupLogs?: Array<{
    id: string;
    channel: FollowupChannel | string;
    mode: FollowupMode | string;
    messagePreview: string;
    sentAt: string | Date;
  }>;
};

export type AuthorizedUser = {
  id: string;
  name?: string | null;
  email?: string | null;
  organizationId: string;
  role: string;
};

export type MercadoPagoWebhookPayload = {
  id?: string | number;
  type?: string;
  action?: string;
  data?: {
    id?: string | number;
  };
};

export type MercadoPagoPaymentMetadata = {
  subscriptionId?: string;
  organizationId?: string;
  planSlug?: string;
  frequency?: "monthly" | "yearly";
};

export type MercadoPagoPaymentResponse = {
  id?: string | number;
  status?: string;
  transaction_amount?: number;
  currency_id?: string;
  metadata?: MercadoPagoPaymentMetadata;
};

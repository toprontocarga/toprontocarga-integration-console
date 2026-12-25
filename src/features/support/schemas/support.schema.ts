import { z } from "zod";
import { SUPPORT_MESSAGE_MAX_LENGTH, SUPPORT_STATUS_IDS } from "../constants";

// Shapes of `admin/support/conversations` (UC-ADM-22) and of the `/support` gateway events.
// Enum values stay plain strings: the backend sends a Portuguese label next to each one, so a new
// value shows up with its label instead of breaking the page.

export const supportMessageSchema = z.object({
  id: z.string(),
  conversationId: z.string(),
  /** DRIVER, CUSTOMER, COMPANY_MEMBER or ADMIN. */
  senderRole: z.string(),
  senderUserId: z.string(),
  senderDisplayName: z.string(),
  text: z.string().nullable(),
  photoUrls: z.array(z.string()),
  location: z.object({ latitude: z.number(), longitude: z.number() }).nullable(),
  createdAt: z.string(),
});

export const supportConversationSummarySchema = z.object({
  id: z.string(),
  code: z.string(),
  origin: z.string(),
  originLabel: z.string(),
  requesterUserId: z.string(),
  driverId: z.string().nullable(),
  freightId: z.string().nullable(),
  topic: z.string(),
  topicLabel: z.string(),
  /** HIGH when the requester has a freight in progress. */
  priority: z.string(),
  priorityLabel: z.string(),
  status: z.string(),
  statusLabel: z.string(),
  assignedAdminId: z.string().nullable(),
  closedAt: z.string().nullable(),
  lastMessageAt: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  messagesCount: z.number(),
  lastMessagePreview: z.string().nullable(),
});

export const supportConversationDetailSchema = supportConversationSummarySchema.extend({
  messages: z.array(supportMessageSchema),
});

/**
 * Whole body of `GET admin/support/conversations`: the list keeps `meta` (total and pages) next to
 * `data`, so it is read without the envelope.
 */
export const supportQueueBodySchema = z.object({
  message: z.string().default(""),
  data: z.array(supportConversationSummarySchema),
  meta: z
    .object({ total: z.number(), page: z.number(), limit: z.number(), totalPages: z.number() })
    .optional(),
});

/** `support:message`: a message of any side, for the queue room of the admin API. */
export const supportRealtimeMessageSchema = z.object({
  conversationId: z.string(),
  conversationCode: z.string(),
  freightId: z.string().nullable(),
  recipientUserId: z.string(),
  message: supportMessageSchema,
});

export const supportQueueFilterSchema = z.object({
  status: z.enum(SUPPORT_STATUS_IDS).optional(),
});

/** The console's reply (UC-ADM-22 steps 4 and 6): text, or closing without text. */
export const supportReplyFormSchema = z
  .object({
    message: z
      .string()
      .trim()
      .max(
        SUPPORT_MESSAGE_MAX_LENGTH,
        `A mensagem não pode ter mais de ${SUPPORT_MESSAGE_MAX_LENGTH} caracteres.`,
      )
      .optional(),
    closeConversation: z.boolean(),
  })
  .refine((form) => form.closeConversation || Boolean(form.message), {
    message: "Escreve a resposta, ou marca para encerrar a conversa.",
    path: ["message"],
  });

import { z } from "zod";
import { DRIVER_SUPPORT_MESSAGE_MAX_LENGTH, DRIVER_SUPPORT_TOPICS } from "../constants";

const topicIds = DRIVER_SUPPORT_TOPICS.map((topic) => topic.id) as [string, ...string[]];

/** What the simulated driver writes to support: a new conversation needs a topic. */
export const driverSupportFormSchema = z.object({
  topic: z.enum(topicIds, { error: "Escolhe o assunto." }).optional(),
  message: z
    .string({ error: "Escreve a mensagem para o suporte." })
    .trim()
    .min(1, "Escreve a mensagem para o suporte.")
    .max(
      DRIVER_SUPPORT_MESSAGE_MAX_LENGTH,
      `A mensagem não pode ter mais de ${DRIVER_SUPPORT_MESSAGE_MAX_LENGTH} caracteres.`,
    ),
});

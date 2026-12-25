import { z } from "zod";

// Forms the simulators send as a persona: a chat line and a rating (same limits as the backend).

export const chatMessageFormSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Escreve a mensagem.")
    .max(1000, "A mensagem não pode ter mais de 1000 caracteres."),
});

export const ratingFormSchema = z.object({
  stars: z.coerce
    .number({ error: "Escolhe de 1 a 5 estrelas." })
    .int("Escolhe de 1 a 5 estrelas.")
    .min(1, "Escolhe de 1 a 5 estrelas.")
    .max(5, "Escolhe de 1 a 5 estrelas."),
  comment: z.string().trim().max(500, "O comentário vai até 500 caracteres.").optional(),
});

/** `GET /api/freights/:ref/status`: what the page polls to know the freight moved. */
export const freightStatusSnapshotSchema = z.object({
  status: z.string(),
  updatedAt: z.string(),
});

export const freightStatusFailureSchema = z.object({ message: z.string() });

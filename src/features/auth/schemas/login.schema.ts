import { z } from "zod";

/** The login form. The username is case-insensitive; the password is taken exactly as typed. */
export const loginFormSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, { message: "Indica o utilizador." })
    .max(40, { message: "O utilizador tem no máximo 40 caracteres." }),
  password: z
    .string()
    .min(1, { message: "Indica a senha." })
    .max(200, { message: "A senha tem no máximo 200 caracteres." }),
  next: z.string().optional(),
});

export type LoginForm = z.infer<typeof loginFormSchema>;

import { z } from "zod";

/** `POST admin/auth/login`: first factor accepted, second factor pending. */
export const adminLoginChallengeSchema = z.object({
  challengeToken: z.string().min(1),
  nextStep: z.enum(["VERIFY_SECOND_FACTOR", "SETUP_SECOND_FACTOR"]),
  method: z.string().nullable().optional(),
});

export const adminUserSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  email: z.string(),
  adminRole: z.string().nullable(),
});

const tokensSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
});

/** `POST admin/auth/login/verify`: the session is open. */
export const adminSessionSchema = z.object({
  user: adminUserSchema,
  tokens: tokensSchema,
  session: z.object({ idleTimeoutMinutes: z.number() }),
});

/** `POST admin/auth/refresh`: new pair of tokens (the old refresh token is spent). */
export const adminRefreshSchema = tokensSchema;

export type AdminUser = z.infer<typeof adminUserSchema>;
export type AdminLoginChallenge = z.infer<typeof adminLoginChallengeSchema>;
export type AdminSessionResponse = z.infer<typeof adminSessionSchema>;

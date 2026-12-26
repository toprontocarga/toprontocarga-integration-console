import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";
import { DEFAULT_API_DOCS_URLS } from "@/constants/api-docs";
import { API_URL_GUARD_MESSAGE, isAllowedApiUrl } from "@/lib/api-url-guard";
import { consoleUsersSchema } from "@/lib/auth/console-users";

/** Backend origin; any path is dropped because the HTTP client adds `/api/v1`. */
const apiUrl = z
  .url()
  .refine(isAllowedApiUrl, { message: API_URL_GUARD_MESSAGE })
  .transform((value) => new URL(value).origin);

/** Public page a browser opens (the guides link to the API reference of each API). */
const publicPageUrl = z.url({ protocol: /^https?$/ });

/** Base32 TOTP secret as the backend shows it on setup (spaces allowed, at least 128 bits). */
const totpSecret = z
  .string()
  .transform((value) => value.replace(/\s/g, "").toUpperCase())
  .pipe(
    z.string().regex(/^[A-Z2-7]{26,}=*$/, {
      message: "Segredo TOTP inválido: usa o segredo base32 mostrado na configuração do 2FA.",
    }),
  );

/**
 * Environment variables, validated once at boot (src/instrumentation.ts). Import `env` instead of
 * reading `process.env`: a missing or malformed value fails fast with a clear message, and
 * reading a server-only variable from client code throws.
 */
export const env = createEnv({
  server: {
    ADMIN_API_URL: apiUrl,
    CUSTOMER_API_URL: apiUrl,
    DRIVER_API_URL: apiUrl,
    BUSINESS_API_URL: apiUrl,
    CONSOLE_ADMIN_EMAIL: z.email().transform((value) => value.toLowerCase()),
    CONSOLE_ADMIN_PASSWORD: z.string().min(12),
    CONSOLE_ADMIN_TOTP_SECRET: totpSecret,
    // Who can log in to the console: `user:hash` pairs (hashes from `pnpm hash-password`)
    CONSOLE_USERS: consoleUsersSchema,
    // Signs the session cookie; changing it logs everybody out
    CONSOLE_SESSION_SECRET: z
      .string()
      .min(32, { message: "CONSOLE_SESSION_SECRET precisa de 32 caracteres ou mais." }),
    API_MOCKING: z.enum(["enabled", "disabled"]).default("disabled"),
    // Optional: the hml API reference is the default (see src/constants/api-docs.ts)
    CUSTOMER_API_DOCS_URL: publicPageUrl.default(DEFAULT_API_DOCS_URLS.customer),
    DRIVER_API_DOCS_URL: publicPageUrl.default(DEFAULT_API_DOCS_URLS.driver),
    BUSINESS_API_DOCS_URL: publicPageUrl.default(DEFAULT_API_DOCS_URLS.business),
    ADMIN_API_DOCS_URL: publicPageUrl.default(DEFAULT_API_DOCS_URLS.admin),
  },
  client: {
    NEXT_PUBLIC_ENVIRONMENT_LABEL: z.string().trim().min(1).max(12).default("LOCAL"),
  },
  shared: {
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  },
  // Next.js only inlines client variables that are referenced literally
  runtimeEnv: {
    ADMIN_API_URL: process.env.ADMIN_API_URL,
    CUSTOMER_API_URL: process.env.CUSTOMER_API_URL,
    DRIVER_API_URL: process.env.DRIVER_API_URL,
    BUSINESS_API_URL: process.env.BUSINESS_API_URL,
    CONSOLE_ADMIN_EMAIL: process.env.CONSOLE_ADMIN_EMAIL,
    CONSOLE_ADMIN_PASSWORD: process.env.CONSOLE_ADMIN_PASSWORD,
    CONSOLE_ADMIN_TOTP_SECRET: process.env.CONSOLE_ADMIN_TOTP_SECRET,
    CONSOLE_USERS: process.env.CONSOLE_USERS,
    CONSOLE_SESSION_SECRET: process.env.CONSOLE_SESSION_SECRET,
    API_MOCKING: process.env.API_MOCKING,
    CUSTOMER_API_DOCS_URL: process.env.CUSTOMER_API_DOCS_URL,
    DRIVER_API_DOCS_URL: process.env.DRIVER_API_DOCS_URL,
    BUSINESS_API_DOCS_URL: process.env.BUSINESS_API_DOCS_URL,
    ADMIN_API_DOCS_URL: process.env.ADMIN_API_DOCS_URL,
    NEXT_PUBLIC_ENVIRONMENT_LABEL: process.env.NEXT_PUBLIC_ENVIRONMENT_LABEL,
    NODE_ENV: process.env.NODE_ENV,
  },
  // `next build` (CI and Docker) has no secrets; the running server validates them at start
  skipValidation: process.env.SKIP_ENV_VALIDATION === "true",
  // An empty value in .env counts as unset, so the defaults apply
  emptyStringAsUndefined: true,
});

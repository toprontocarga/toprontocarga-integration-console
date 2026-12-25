import "server-only";
import { DEFAULT_API_DOCS_URLS, type ApiDocsId } from "@/constants/api-docs";
import { env } from "@/lib/env";
import { API_DOCS_INFO } from "../constants";
import type { ApiDocsLink } from "../types";

/**
 * Public API reference of each API, from the optional *_API_DOCS_URL variables. The hml pages are
 * the fallback too: env validation (and so its defaults) is skipped when `next build` runs.
 */
export function getApiDocsLinks(): ApiDocsLink[] {
  const configured: Partial<Record<ApiDocsId, string>> = {
    customer: env.CUSTOMER_API_DOCS_URL,
    driver: env.DRIVER_API_DOCS_URL,
    business: env.BUSINESS_API_DOCS_URL,
    admin: env.ADMIN_API_DOCS_URL,
  };
  return API_DOCS_INFO.map((info) => ({
    ...info,
    url: configured[info.id] ?? DEFAULT_API_DOCS_URLS[info.id],
  }));
}

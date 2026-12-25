/**
 * Public API reference (Scalar) of each backend API in hml. The *_API_URL variables are the
 * addresses the console server calls (Docker service names in hml), which a browser cannot open,
 * so the guides link to these public pages instead. Overridable through the *_API_DOCS_URL
 * variables of src/lib/env.ts.
 */
export const DEFAULT_API_DOCS_URLS = {
  customer: "https://api-customer.hml.toprontocarga.com/reference",
  driver: "https://api-driver.hml.toprontocarga.com/reference",
  business: "https://api-business.hml.toprontocarga.com/reference",
  admin: "https://api-admin.hml.toprontocarga.com/reference",
} as const;

export type ApiDocsId = keyof typeof DEFAULT_API_DOCS_URLS;

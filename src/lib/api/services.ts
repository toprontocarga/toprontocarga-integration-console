/** The four backend APIs the console talks to (one NestJS app each). */
export const API_SERVICES = ["customer", "driver", "business", "admin"] as const;

export type ApiService = (typeof API_SERVICES)[number];

/** Global prefix of every backend route. */
export const API_PREFIX = "/api/v1";

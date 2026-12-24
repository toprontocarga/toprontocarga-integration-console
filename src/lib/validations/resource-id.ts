import { z } from "zod";

/**
 * Id of a backend resource that goes into a URL path (`admin/companies/:id/review`). Ids bound to a
 * Server Action travel through the browser, so they are checked before reaching the path: letters,
 * digits and hyphens only, which covers the backend's UUIDs and rules out `../` and query strings.
 */
export const resourceIdSchema = z.string().regex(/^[A-Za-z0-9-]{1,64}$/, "Identificador inválido.");

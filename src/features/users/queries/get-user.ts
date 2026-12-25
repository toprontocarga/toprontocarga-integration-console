import "server-only";
import { z } from "zod";
import { adminRequest } from "@/lib/api/admin-client";
import { getErrorMessage } from "@/lib/api/errors";
import { devUserListSchema } from "../schemas/dev-user.schema";
import type { UserLookupResult } from "../types";

// Any 8-4-4-4-12 hex id, as the search box accepts (z.uuid() would also check the version)
const userIdSchema = z.guid();

/**
 * One test account by id, through `GET admin/dev/users?userId=` (dev tools). An id that is not a
 * UUID is answered as not found, without a request: the backend only has UUIDs.
 */
export async function getUser(userId: string): Promise<UserLookupResult> {
  const parsed = userIdSchema.safeParse(userId);
  if (!parsed.success) return { status: "not-found" };

  const params = new URLSearchParams({ userId: parsed.data.toLowerCase(), limit: "1" });
  try {
    const { data } = await adminRequest({
      path: `admin/dev/users?${params.toString()}`,
      schema: devUserListSchema,
    });
    const [user] = data;
    return user ? { status: "ok", user } : { status: "not-found" };
  } catch (error) {
    return { status: "error", message: getErrorMessage(error) };
  }
}

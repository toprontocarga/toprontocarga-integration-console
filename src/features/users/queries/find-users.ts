import "server-only";
import { adminRequest } from "@/lib/api/admin-client";
import { getErrorMessage } from "@/lib/api/errors";
import { devUserListSchema } from "../schemas/dev-user.schema";
import type { UserSearchResult } from "../types";
import { parseUserSearch, USER_SEARCH_HINT } from "../utils";

/** The backend caps the search at 20; the screens never need more than this. */
const SEARCH_LIMIT = 10;

/**
 * Finds test accounts by phone, email or id through `GET admin/dev/users` (dev tools). A blank term
 * is "no search yet"; a term the backend would refuse is answered here, without a request.
 */
export async function findUsers(term: string | undefined): Promise<UserSearchResult> {
  const value = term?.trim() ?? "";
  if (value === "") return { status: "idle" };

  const filter = parseUserSearch(value);
  if (!filter) return { status: "invalid", term: value, message: USER_SEARCH_HINT };

  const params = new URLSearchParams({ ...filter, limit: String(SEARCH_LIMIT) });
  try {
    const { data } = await adminRequest({
      path: `admin/dev/users?${params.toString()}`,
      schema: devUserListSchema,
    });
    return { status: "ok", term: value, users: data };
  } catch (error) {
    return { status: "error", term: value, message: getErrorMessage(error) };
  }
}

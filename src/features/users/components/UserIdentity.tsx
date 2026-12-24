import { Badge } from "@/components/ui/Badge";
import { BodyText, MutedText } from "@/components/ui/Typography";
import { ROLE_LABELS } from "../constants";
import type { DevUser } from "../types";
import { fullName } from "../utils";

export interface UserIdentityProps {
  user: Pick<DevUser, "id" | "firstName" | "lastName" | "email" | "phone" | "role">;
}

/** Who the account is: name, role and the ways the team finds it again. */
export function UserIdentity({ user }: Readonly<UserIdentityProps>) {
  const contacts = [user.phone, user.email].filter(Boolean).join(" · ");
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <BodyText className="font-semibold">{fullName(user)}</BodyText>
        <Badge variant="outline">{ROLE_LABELS[user.role]}</Badge>
      </div>
      {contacts && <MutedText>{contacts}</MutedText>}
      <MutedText className="font-mono text-[11px] break-all">{user.id}</MutedText>
    </div>
  );
}

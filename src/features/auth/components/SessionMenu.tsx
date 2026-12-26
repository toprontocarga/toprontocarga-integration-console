import { LogOut, UserRound } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { logout } from "../actions/logout";

export interface SessionMenuProps {
  username: string;
}

/** Who is logged in and the way out, in the top bar. */
export function SessionMenu({ username }: Readonly<SessionMenuProps>) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-text-muted hidden items-center gap-1.5 text-[13px] font-medium sm:inline-flex">
        <UserRound className="size-4" aria-hidden />
        <span className="sr-only">Sessão de </span>
        {username}
      </span>
      <form action={logout}>
        <Button
          type="submit"
          variant="outline"
          size="sm"
          fullWidth={false}
          leftIcon={<LogOut className="size-4" aria-hidden />}
        >
          Sair
        </Button>
      </form>
    </div>
  );
}

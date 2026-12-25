import { CircleCheck, CircleX, Clock, Info, type LucideIcon } from "lucide-react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { BodyText, MutedText } from "@/components/ui/Typography";
import type { AccountCheck, AccountCheckTone } from "../types";
import { checkIconVariants, userStyles } from "./users.styles";

const TONE_ICON: Record<AccountCheckTone, LucideIcon> = {
  ok: CircleCheck,
  pending: Clock,
  blocked: CircleX,
  info: Info,
};

/** Read by screen readers before each line, since the colour alone says nothing. */
const TONE_LABEL: Record<AccountCheckTone, string> = {
  ok: "Em ordem",
  pending: "Pendente",
  blocked: "Bloqueado",
  info: "Informação",
};

export interface AccountChecklistProps {
  checks: readonly AccountCheck[];
}

/** The account state line by line, each problem with the console page that solves it. */
export function AccountChecklist({ checks }: Readonly<AccountChecklistProps>) {
  return (
    <ul className={userStyles.checks} aria-label="Estado da conta">
      {checks.map((check) => {
        const Icon = TONE_ICON[check.tone];
        return (
          <li key={check.id} className={userStyles.check} data-tone={check.tone}>
            <div className={userStyles.checkBody}>
              <Icon className={checkIconVariants({ tone: check.tone })} aria-hidden="true" />
              <div className="flex min-w-0 flex-col gap-0.5">
                <BodyText className="font-medium">
                  <span className="sr-only">{TONE_LABEL[check.tone]}: </span>
                  {check.title}
                </BodyText>
                {check.description && <MutedText>{check.description}</MutedText>}
              </div>
            </div>
            {check.action && (
              <ButtonLink
                href={check.action.href}
                // Starts with the visible text; the rest tells the actions apart
                aria-label={`${check.action.label}: ${check.title}`}
                variant="outline"
                size="sm"
                rounded="md"
                fullWidth={false}
                className="shrink-0 self-start"
              >
                {check.action.label}
              </ButtonLink>
            )}
          </li>
        );
      })}
    </ul>
  );
}

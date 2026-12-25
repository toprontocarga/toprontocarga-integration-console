import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Card } from "@/components/ui/Card";
import { MutedText, SectionTitle } from "@/components/ui/Typography";
import { formatDateTime } from "@/lib/utils";
import { accountChecks, accountSummary } from "../account-checks";
import { accountActions } from "../links";
import type { DevUser } from "../types";
import { AccountChecklist } from "./AccountChecklist";
import { CompanyMemberships } from "./CompanyMemberships";
import { DriverProfile } from "./DriverProfile";
import { UserIdentity } from "./UserIdentity";
import { VerificationTable } from "./VerificationTable";
import { WalletSummary } from "./WalletSummary";
import { userStyles } from "./users.styles";

function ProfileSection({
  id,
  title,
  children,
}: Readonly<{ id: string; title: string; children: React.ReactNode }>) {
  return (
    <Card className={userStyles.profileCard}>
      <section className={userStyles.section} aria-labelledby={id}>
        <SectionTitle id={id}>{title}</SectionTitle>
        {children}
      </section>
    </Card>
  );
}

/**
 * Everything the console knows about one test account: what blocks it (with the page that solves
 * each problem), its documents, the driver profile, the wallet and the companies.
 */
export function UserProfileView({ user }: Readonly<{ user: DevUser }>) {
  const checks = accountChecks(user);
  const { blocked, pending } = accountSummary(checks);

  return (
    <div className="flex flex-col gap-4">
      <Card className={userStyles.profileCard}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <UserIdentity user={user} />
          <MutedText>Criada em {formatDateTime(user.createdAt)}</MutedText>
        </div>
        <nav aria-label="Ações sobre a conta" className={userStyles.actions}>
          {accountActions(user).map((action) => (
            <ButtonLink
              key={action.label}
              href={action.href}
              variant="secondary"
              size="sm"
              rounded="md"
              fullWidth={false}
            >
              {action.label}
            </ButtonLink>
          ))}
        </nav>
      </Card>

      <ProfileSection id="account-state-title" title="Estado da conta">
        <div className={userStyles.summary}>
          {blocked === 0 && pending === 0 ? (
            <Badge variant="success">Nada bloqueia esta conta</Badge>
          ) : (
            <>
              {blocked > 0 && <Badge variant="error">Bloqueios: {blocked}</Badge>}
              {pending > 0 && <Badge variant="warning">Pendentes: {pending}</Badge>}
            </>
          )}
        </div>
        <AccountChecklist checks={checks} />
      </ProfileSection>

      {user.role !== "COMPANY_MEMBER" && (
        <ProfileSection id="verifications-title" title="Verificações de identidade">
          <VerificationTable verifications={user.identityVerifications} />
        </ProfileSection>
      )}

      {user.driver && (
        <ProfileSection id="driver-title" title="Motorista">
          <DriverProfile driver={user.driver} />
        </ProfileSection>
      )}

      {user.wallet && (
        <ProfileSection id="wallet-title" title="Carteira">
          <WalletSummary userId={user.id} wallet={user.wallet} />
        </ProfileSection>
      )}

      {user.companies.length > 0 && (
        <ProfileSection id="companies-title" title="Empresas">
          <CompanyMemberships companies={user.companies} />
        </ProfileSection>
      )}
    </div>
  );
}

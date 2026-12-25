import { formatCurrency, formatDateTime } from "@/lib/utils";
import { WALLET_STATUS_LABELS } from "./constants";
import { accountOutboxHref, approvalsHref, paymentsHref } from "./links";
import type { AccountCheck, DevUser, DevUserDriver, DevUserWallet } from "./types";
import { latestVerification } from "./utils";

function plural(count: number, singular: string, pluralForm: string): string {
  return count === 1 ? `1 ${singular}` : `${count} ${pluralForm}`;
}

function registrationChecks(user: DevUser): AccountCheck[] {
  const checks: AccountCheck[] = [];
  if (user.phoneVerifiedAt) {
    checks.push({ id: "phone", tone: "ok", title: "Telefone confirmado" });
  } else {
    checks.push({
      id: "phone",
      tone: "blocked",
      title: "Telefone por confirmar",
      description: "O registo não terminou: a app tem de enviar o código que o backend mandou.",
      action:
        user.phone || user.email
          ? { label: "Ver o código", href: accountOutboxHref(user) }
          : undefined,
    });
  }
  if (!user.termsAcceptedAt) {
    checks.push({
      id: "terms",
      tone: "pending",
      title: "Termos por aceitar",
      description: "A app ainda não registou a aceitação dos termos.",
    });
  }
  return checks;
}

function kycAction(user: DevUser): AccountCheck["action"] {
  return user.role === "DRIVER"
    ? { label: "Abrir a fila", href: approvalsHref("driver-kyc", user.id) }
    : { label: "Abrir a fila", href: approvalsHref("customer-kyc") };
}

/** Identity verification (KYC). Company members have none of their own: the company has documents. */
function kycCheck(user: DevUser): AccountCheck | null {
  if (user.role === "COMPANY_MEMBER") return null;
  const verification = latestVerification(user);
  if (!verification) {
    return {
      id: "kyc",
      tone: "pending",
      title: "KYC não submetido",
      description:
        user.role === "DRIVER"
          ? "A app tem de enviar os documentos do motorista e a verificação facial."
          : "A carteira só abre com o KYC aprovado: a app tem de enviar o documento e a selfie.",
    };
  }
  switch (verification.status) {
    case "APPROVED":
      return { id: "kyc", tone: "ok", title: `KYC aprovado (${verification.documentTypeName})` };
    case "IN_REVIEW":
      return {
        id: "kyc",
        tone: "pending",
        title: verification.requiresManualReview
          ? "KYC em revisão manual"
          : "KYC à espera de revisão",
        description:
          verification.manualReviewReason ??
          (verification.hasSelfie
            ? "Documento e selfie recebidos: falta a decisão."
            : "Documento recebido: falta a selfie da verificação facial."),
        action: kycAction(user),
      };
    case "REJECTED":
      return {
        id: "kyc",
        tone: "blocked",
        title: "KYC recusado",
        description: `${verification.rejectionReason ?? "Sem motivo registado."} A app tem de enviar o documento de novo.`,
      };
    case "EXPIRED":
      return {
        id: "kyc",
        tone: "blocked",
        title: "Documento de identidade expirado",
        description: "A app tem de enviar um documento válido.",
      };
    default:
      return { id: "kyc", tone: "info", title: `KYC: ${verification.status}` };
  }
}

function vehicleCheck(user: DevUser, driver: DevUserDriver): AccountCheck {
  const verified = driver.vehicles.find((vehicle) => vehicle.verified);
  if (verified) {
    return {
      id: "vehicle",
      tone: "ok",
      title: `Veículo verificado: ${verified.plate} (${verified.vehicleTypeName})`,
    };
  }
  if (driver.vehicles.length === 0) {
    return {
      id: "vehicle",
      tone: "blocked",
      title: "Sem veículo registado",
      description: "Sem um veículo verificado o motorista não fica online.",
    };
  }
  return {
    id: "vehicle",
    tone: "blocked",
    title: `${plural(driver.vehicles.length, "veículo", "veículos")} por verificar`,
    description: "Enquanto nenhum estiver verificado, o motorista não fica online.",
    action: { label: "Verificar", href: approvalsHref("vehicles", user.id) },
  };
}

function driverChecks(user: DevUser, driver: DevUserDriver): AccountCheck[] {
  const checks: AccountCheck[] = [];
  checks.push(
    driver.isVerified
      ? { id: "driver-approval", tone: "ok", title: "Conta de motorista aprovada" }
      : {
          id: "driver-approval",
          tone: "blocked",
          title: "Conta de motorista por aprovar",
          description: "Sem o KYC aprovado o motorista não fica online.",
          action: { label: "Aprovar", href: approvalsHref("driver-kyc", user.id) },
        },
  );
  if (driver.isSuspended) {
    const until = driver.suspendedUntil
      ? `até ${formatDateTime(driver.suspendedUntil)}`
      : "sem data de fim";
    checks.push({
      id: "suspension",
      tone: "blocked",
      title: `Motorista suspenso ${until}`,
      description: driver.suspensionReason ?? "Sem motivo registado.",
    });
  }
  checks.push(vehicleCheck(user, driver));
  if (!driver.position) {
    checks.push({
      id: "position",
      tone: "pending",
      title: "Sem localização",
      description: "A app ainda não enviou a posição: sem ela o motorista não recebe ofertas.",
    });
  }
  return checks;
}

function walletChecks(user: DevUser, wallet: DevUserWallet | null): AccountCheck[] {
  if (!wallet) {
    // Company wallets belong to the company, not to the member
    if (user.role === "COMPANY_MEMBER") return [];
    return [
      {
        id: "wallet",
        tone: "pending",
        title: "Carteira por abrir",
        description: "A carteira abre quando o KYC é aprovado.",
      },
    ];
  }

  const checks: AccountCheck[] = [];
  const label = WALLET_STATUS_LABELS[wallet.status] ?? wallet.status;
  checks.push(
    wallet.status === "ACTIVE"
      ? {
          id: "wallet",
          tone: "ok",
          title: "Carteira ativa",
          description: `Disponível: ${formatCurrency(wallet.availableCents)}.`,
        }
      : { id: "wallet", tone: "blocked", title: `Carteira ${label.toLowerCase()}` },
  );

  const pendingDeposits = wallet.recentDeposits.filter(
    (deposit) => deposit.status === "PENDING" && deposit.reference,
  ).length;
  if (pendingDeposits > 0) {
    checks.push({
      id: "deposits",
      tone: "pending",
      title: `${plural(pendingDeposits, "carregamento", "carregamentos")} à espera de pagamento`,
      action: { label: "Simular pagamento", href: paymentsHref(user.id) },
    });
  }

  const awaitingApproval = wallet.recentWithdrawals.filter(
    (withdrawal) => withdrawal.status === "PENDING_APPROVAL",
  ).length;
  if (awaitingApproval > 0) {
    checks.push({
      id: "withdrawals-approval",
      tone: "pending",
      title: `${plural(awaitingApproval, "levantamento", "levantamentos")} à espera de aprovação`,
      action: { label: "Aprovar", href: approvalsHref("withdrawals") },
    });
  }

  const processing = wallet.recentWithdrawals.filter(
    (withdrawal) => withdrawal.status === "PROCESSING",
  ).length;
  if (processing > 0) {
    checks.push({
      id: "withdrawals-processing",
      tone: "pending",
      title: `${plural(processing, "levantamento", "levantamentos")} em processamento`,
      description: "Falta a transferência, que a consola simula.",
      action: { label: "Simular transferência", href: paymentsHref(user.id) },
    });
  }
  return checks;
}

function companyChecks(user: DevUser): AccountCheck[] {
  return user.companies.flatMap((company): AccountCheck[] => {
    const checks: AccountCheck[] = [];
    if (company.memberStatus === "INVITED") {
      checks.push({
        id: `company-${company.companyId}-invite`,
        tone: "pending",
        title: `Convite por aceitar em ${company.name}`,
      });
    }
    const pendingDocuments = company.documents.filter((doc) => doc.status === "PENDING").length;
    if (pendingDocuments > 0) {
      checks.push({
        id: `company-${company.companyId}-documents`,
        tone: "pending",
        title: `${company.name}: ${plural(pendingDocuments, "documento", "documentos")} por rever`,
        action: { label: "Rever empresa", href: approvalsHref("companies") },
      });
    }
    return checks;
  });
}

/**
 * State of a test account, line by line, with the console page that unblocks each problem:
 * registration, KYC, driver profile (approval, suspension, vehicle, position), wallet and companies.
 * It only reads what the backend returned; the rules themselves stay in the backend.
 */
export function accountChecks(user: DevUser): AccountCheck[] {
  const kyc = kycCheck(user);
  return [
    ...registrationChecks(user),
    ...(kyc ? [kyc] : []),
    ...(user.driver ? driverChecks(user, user.driver) : []),
    ...walletChecks(user, user.wallet),
    ...companyChecks(user),
  ];
}

/** Whether anything stops the account; the list page shows it next to each account. */
export function accountSummary(checks: readonly AccountCheck[]): {
  blocked: number;
  pending: number;
} {
  return {
    blocked: checks.filter((check) => check.tone === "blocked").length,
    pending: checks.filter((check) => check.tone === "pending").length,
  };
}

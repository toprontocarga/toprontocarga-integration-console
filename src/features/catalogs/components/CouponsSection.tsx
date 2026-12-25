import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { MutedText } from "@/components/ui/Typography";
import type { LoadResult } from "@/lib/api/load-result";
import { formatDateTime } from "@/lib/utils";
import { createCoupon } from "../actions/create-coupon";
import { setCouponActive } from "../actions/set-coupon-active";
import { updateCoupon } from "../actions/update-coupon";
import { COUPON_AVAILABILITY, COUPON_SEGMENTS, COUPON_VISIBILITY } from "../constants";
import type { CouponItem } from "../types";
import {
  countText,
  couponValueText,
  describeCouponConditions,
  formatCouponDiscount,
  isCouponExpired,
  isoToLuandaInput,
  wholeKwanzasText,
} from "../utils";
import { catalogStyles } from "./catalog.styles";
import { CatalogDisclosure, CatalogItemCard } from "./CatalogItemCard";
import { CatalogStateButton } from "./CatalogStateButton";
import { LoadErrorState } from "./CatalogStates";
import { CouponForm } from "./CouponForm";
import { CouponUsageTable } from "./CouponUsageTable";

const NEW_COUPON_VALUES = {
  code: "",
  description: "",
  visibility: false,
  segment: "ALL",
  discountType: "PERCENT",
  value: "",
  validFrom: "",
  validUntil: "",
  maxDiscountAoa: "",
  minOrderValueAoa: "",
  maxTotalUses: "",
  maxUsesPerCustomer: "",
  companyId: "",
  firstOrderOnly: false,
};

function editValues(coupon: CouponItem) {
  return {
    description: coupon.description ?? "",
    visibility: coupon.visibility === "PUBLIC",
    segment: coupon.segment,
    discountType: coupon.discountType,
    value: couponValueText(coupon),
    validFrom: isoToLuandaInput(coupon.validFrom),
    validUntil: isoToLuandaInput(coupon.validUntil),
    maxDiscountAoa: wholeKwanzasText(coupon.maxDiscountCents),
    minOrderValueAoa: wholeKwanzasText(coupon.minOrderValueCents),
    maxTotalUses: countText(coupon.maxTotalUses),
    maxUsesPerCustomer: countText(coupon.maxUsesPerCustomer),
    companyId: coupon.companyId ?? "",
    firstOrderOnly: coupon.firstOrderOnly,
  };
}

/** UC-ADM-17: the coupons of the apps, listed (PUBLIC) or typed by their code (PRIVATE). */
export function CouponsSection({
  result,
  readAt,
}: Readonly<{ result: LoadResult<CouponItem[]>; readAt: number }>) {
  if (result.status === "error") {
    return <LoadErrorState title="Não foi possível carregar os cupões" message={result.message} />;
  }
  return (
    <div className={catalogStyles.section}>
      <Card variant="muted" className={catalogStyles.intro}>
        <MutedText as="p">
          Um cupão nasce ativo e, sem mais nada, só por código e para todos os clientes. As
          alterações valem para as cotações e os pedidos novos; os pedidos já confirmados mantêm o
          desconto. Um cupão expirado já não se edita nem se ativa: crie um novo. O custo é o
          desconto dado nos pedidos confirmados.
        </MutedText>
      </Card>
      <CatalogDisclosure summary="Novo cupão">
        <CouponForm
          action={createCoupon}
          mode="create"
          initialValues={NEW_COUPON_VALUES}
          label="Novo cupão"
        />
      </CatalogDisclosure>
      {result.value.length === 0 ? (
        <EmptyState title="Sem cupões" description="Crie o primeiro acima." />
      ) : (
        <div className={catalogStyles.list}>
          {result.value.map((coupon) => (
            <CouponCard
              key={coupon.code}
              coupon={coupon}
              expired={isCouponExpired(coupon, readAt)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function CouponCard({ coupon, expired }: Readonly<{ coupon: CouponItem; expired: boolean }>) {
  const availability = COUPON_AVAILABILITY[coupon.availability];
  const visibility = COUPON_VISIBILITY[coupon.visibility];
  const segment = COUPON_SEGMENTS.find((item) => item.id === coupon.segment)?.label;
  const values = editValues(coupon);
  const uses =
    coupon.maxTotalUses === null
      ? `${coupon.confirmedUses} utilização(ões)`
      : `${coupon.confirmedUses} de ${coupon.maxTotalUses} utilizações`;

  return (
    <CatalogItemCard
      title={coupon.code}
      badges={
        <>
          <Badge variant={availability.variant}>{availability.label}</Badge>
          <Badge variant={visibility.variant}>{visibility.label}</Badge>
          <Badge variant="info">{segment}</Badge>
        </>
      }
      facts={[
        `Desconto: ${formatCouponDiscount(coupon)}`,
        `De ${formatDateTime(coupon.validFrom)} a ${formatDateTime(coupon.validUntil)}`,
        uses,
        ...describeCouponConditions(coupon),
      ]}
      actions={
        // Expired: can still be deactivated, never activated
        expired && !coupon.isActive ? undefined : (
          <CatalogStateButton
            action={setCouponActive.bind(null, coupon.code, !coupon.isActive)}
            isActive={coupon.isActive}
            subject={coupon.code}
          />
        )
      }
    >
      {coupon.description ? <MutedText as="p">{coupon.description}</MutedText> : null}
      <CouponUsageTable coupon={coupon} />
      {expired ? (
        <MutedText as="p">Expirado: já não se edita nem se ativa. Crie um cupão novo.</MutedText>
      ) : (
        <CatalogDisclosure summary="Editar condições">
          <CouponForm
            key={JSON.stringify(values)}
            action={updateCoupon.bind(null, coupon.code)}
            mode="edit"
            initialValues={values}
            label={`Editar ${coupon.code}`}
          />
        </CatalogDisclosure>
      )}
    </CatalogItemCard>
  );
}

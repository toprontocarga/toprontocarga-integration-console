import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { MutedText } from "@/components/ui/Typography";
import type { LoadResult } from "@/lib/api/load-result";
import { formatCurrency } from "@/lib/utils";
import { createVehicleType } from "../actions/create-vehicle-type";
import { setVehicleTypeActive } from "../actions/set-vehicle-type-active";
import { setVehicleTypeTariff } from "../actions/set-vehicle-type-tariff";
import { updateVehicleType } from "../actions/update-vehicle-type";
import type { VehicleTypeItem } from "../types";
import { decimalText, formatDecimal, wholeKwanzasText } from "../utils";
import { catalogStyles } from "./catalog.styles";
import {
  emptyValues,
  NEW_VEHICLE_TYPE_FIELDS,
  VEHICLE_TARIFF_FIELDS,
  VEHICLE_TYPE_FIELDS,
} from "./catalog-fields";
import { CatalogDisclosure, CatalogItemCard } from "./CatalogItemCard";
import { CatalogItemForm } from "./CatalogItemForm";
import { CatalogStateButton } from "./CatalogStateButton";
import { ActiveBadge, LoadErrorState } from "./CatalogStates";

/** UC-ADM-09 and UC-ADM-11: the vehicle types the apps offer, with their tariff. */
export function VehicleTypesSection({
  result,
}: Readonly<{ result: LoadResult<VehicleTypeItem[]> }>) {
  if (result.status === "error") {
    return (
      <LoadErrorState
        title="Não foi possível carregar os tipos de veículo"
        message={result.message}
      />
    );
  }
  return (
    <div className={catalogStyles.section}>
      <Card variant="muted" className={catalogStyles.intro}>
        <MutedText as="p">
          Um tipo novo nasce inativo e sem tarifa: só chega às apps depois de ter tarifa e de ser
          ativado. Defina também os documentos que o motorista desse tipo tem de enviar, no
          separador «Documentos exigidos». A tarifa vale para as cotações novas; desativar não muda
          veículos nem fretes existentes.
        </MutedText>
      </Card>
      <CatalogDisclosure summary="Novo tipo de veículo">
        <CatalogItemForm
          action={createVehicleType}
          fields={NEW_VEHICLE_TYPE_FIELDS}
          initialValues={emptyValues(NEW_VEHICLE_TYPE_FIELDS)}
          label="Novo tipo de veículo"
          submitLabel="Criar tipo de veículo"
          resetOnSuccess
        />
      </CatalogDisclosure>
      {result.value.length === 0 ? (
        <EmptyState title="Sem tipos de veículo" description="Crie o primeiro acima." />
      ) : (
        <div className={catalogStyles.list}>
          {result.value.map((vehicleType) => (
            <VehicleTypeCard key={vehicleType.code} vehicleType={vehicleType} />
          ))}
        </div>
      )}
    </div>
  );
}

function usageFacts({ usage }: VehicleTypeItem): string[] {
  return [
    `${usage.vehicleCount} veículo(s)`,
    `${usage.activeFreightCount} frete(s) em curso`,
    `${usage.documentRuleCount} regra(s) de documentos`,
  ];
}

function VehicleTypeCard({ vehicleType }: Readonly<{ vehicleType: VehicleTypeItem }>) {
  const { code, name, isActive, hasTariff, usage } = vehicleType;
  const editValues = {
    name,
    description: vehicleType.description ?? "",
    iconUrl: vehicleType.iconUrl ?? "",
    maxCapacityKg: decimalText(vehicleType.maxCapacityKg),
    maxVolumeM3: decimalText(vehicleType.maxVolumeM3),
    isHeavyFreight: vehicleType.isHeavyFreight,
    isTruckCategory: vehicleType.isTruckCategory,
  };
  const tariffValues = {
    basePriceAoa: wholeKwanzasText(vehicleType.basePriceCents),
    pricePerKmAoa: wholeKwanzasText(vehicleType.pricePerKmCents),
  };
  const facts = [
    `Até ${formatDecimal(vehicleType.maxCapacityKg)} kg`,
    ...(vehicleType.maxVolumeM3 === null ? [] : [`${formatDecimal(vehicleType.maxVolumeM3)} m³`]),
    hasTariff
      ? `${formatCurrency(vehicleType.basePriceCents)} + ${formatCurrency(vehicleType.pricePerKmCents)}/km`
      : "Sem tarifa",
    ...usageFacts(vehicleType),
  ];
  const lastCompatibleOf = usage.onlyCompatibleForCargoTypeCodes;

  return (
    <CatalogItemCard
      title={name}
      code={code}
      badges={
        <>
          <ActiveBadge isActive={isActive} />
          {!hasTariff && <Badge variant="warning">Sem tarifa</Badge>}
          {vehicleType.isHeavyFreight && <Badge>Frete pesado</Badge>}
          {vehicleType.isTruckCategory && <Badge>Camião</Badge>}
        </>
      }
      facts={facts}
      actions={
        !isActive && !hasTariff ? (
          <MutedText>Defina a tarifa para o poder ativar.</MutedText>
        ) : (
          <CatalogStateButton
            action={setVehicleTypeActive.bind(null, code, !isActive)}
            isActive={isActive}
            subject={name}
            deactivationWarning={
              lastCompatibleOf.length > 0
                ? `É o único tipo de veículo ativo para: ${lastCompatibleOf.join(", ")}. Essas cargas ficam sem veículo até ativar outro compatível.`
                : undefined
            }
          />
        )
      }
    >
      <CatalogDisclosure summary="Editar dados">
        <CatalogItemForm
          key={JSON.stringify(editValues)}
          action={updateVehicleType.bind(null, code)}
          fields={VEHICLE_TYPE_FIELDS}
          initialValues={editValues}
          label={`Editar ${name}`}
          submitLabel="Gravar alterações"
        />
      </CatalogDisclosure>
      <CatalogDisclosure summary="Tarifa">
        <MutedText as="p">
          Em kwanzas inteiros. Vale para as cotações novas; as já emitidas mantêm o preço.
        </MutedText>
        <CatalogItemForm
          key={JSON.stringify(tariffValues)}
          action={setVehicleTypeTariff.bind(null, code)}
          fields={VEHICLE_TARIFF_FIELDS}
          initialValues={tariffValues}
          label={`Tarifa de ${name}`}
          submitLabel="Gravar tarifa"
        />
      </CatalogDisclosure>
    </CatalogItemCard>
  );
}

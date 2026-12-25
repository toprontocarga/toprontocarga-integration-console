import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { MutedText } from "@/components/ui/Typography";
import type { LoadResult } from "@/lib/api/load-result";
import { createCargoType } from "../actions/create-cargo-type";
import { setCargoTypeActive } from "../actions/set-cargo-type-active";
import { setCargoTypeCompatibleVehicleTypes } from "../actions/set-cargo-type-compatible-vehicle-types";
import { updateCargoType } from "../actions/update-cargo-type";
import type { CargoTypeItem, VehicleTypeItem } from "../types";
import { decimalText, formatDecimal } from "../utils";
import { catalogStyles } from "./catalog.styles";
import { CARGO_TYPE_FIELDS, emptyValues, NEW_CARGO_TYPE_FIELDS } from "./catalog-fields";
import { CatalogDisclosure, CatalogItemCard } from "./CatalogItemCard";
import { CatalogItemForm } from "./CatalogItemForm";
import { CatalogStateButton } from "./CatalogStateButton";
import { ActiveBadge, LoadErrorState, SystemCodeBadge } from "./CatalogStates";
import { CompatibleVehicleTypesForm } from "./CompatibleVehicleTypesForm";

export interface CargoTypesSectionProps {
  cargoTypes: LoadResult<CargoTypeItem[]>;
  vehicleTypes: LoadResult<VehicleTypeItem[]>;
}

/** UC-ADM-24: the kinds of cargo the customer picks, and which vehicles can carry each. */
export function CargoTypesSection({ cargoTypes, vehicleTypes }: Readonly<CargoTypesSectionProps>) {
  if (cargoTypes.status === "error") {
    return (
      <LoadErrorState
        title="Não foi possível carregar os tipos de carga"
        message={cargoTypes.message}
      />
    );
  }
  return (
    <div className={catalogStyles.section}>
      <Card variant="muted" className={catalogStyles.intro}>
        <MutedText as="p">
          Um tipo de carga nasce ativo e aceita qualquer veículo com capacidade suficiente até
          escolher os veículos compatíveis. Desativar não muda os pedidos existentes; os tipos
          usados pelo sistema não se desativam.
        </MutedText>
      </Card>
      <CatalogDisclosure summary="Novo tipo de carga">
        <CatalogItemForm
          action={createCargoType}
          fields={NEW_CARGO_TYPE_FIELDS}
          initialValues={emptyValues(NEW_CARGO_TYPE_FIELDS)}
          label="Novo tipo de carga"
          submitLabel="Criar tipo de carga"
          resetOnSuccess
        />
      </CatalogDisclosure>
      {cargoTypes.value.length === 0 ? (
        <EmptyState title="Sem tipos de carga" description="Crie o primeiro acima." />
      ) : (
        <div className={catalogStyles.list}>
          {cargoTypes.value.map((cargoType) => (
            <CargoTypeCard key={cargoType.code} cargoType={cargoType} vehicleTypes={vehicleTypes} />
          ))}
        </div>
      )}
    </div>
  );
}

function vehiclesFact(cargoType: CargoTypeItem): string {
  if (!cargoType.restrictsVehicleTypes) return "Qualquer veículo com capacidade";
  const names = cargoType.compatibleVehicleTypes.map((vehicle) =>
    vehicle.isActive ? vehicle.name : `${vehicle.name} (inativo)`,
  );
  return `Veículos: ${names.join(", ")}`;
}

function CargoTypeCard({
  cargoType,
  vehicleTypes,
}: Readonly<{ cargoType: CargoTypeItem; vehicleTypes: LoadResult<VehicleTypeItem[]> }>) {
  const { code, name, isActive, isSystemCode } = cargoType;
  const editValues = {
    name,
    description: cargoType.description ?? "",
    maxWeightKg: decimalText(cargoType.maxWeightKg),
  };
  const selected = cargoType.compatibleVehicleTypes.map((vehicle) => vehicle.code);

  return (
    <CatalogItemCard
      title={name}
      code={code}
      badges={
        <>
          <ActiveBadge isActive={isActive} />
          {isSystemCode && <SystemCodeBadge />}
          {!cargoType.hasActiveVehicleType && (
            <Badge variant="warning">Nenhum veículo ativo a pode levar</Badge>
          )}
        </>
      }
      facts={[`Até ${formatDecimal(cargoType.maxWeightKg)} kg`, vehiclesFact(cargoType)]}
      actions={
        isSystemCode && isActive ? undefined : (
          <CatalogStateButton
            action={setCargoTypeActive.bind(null, code, !isActive)}
            isActive={isActive}
            subject={name}
          />
        )
      }
    >
      <CatalogDisclosure summary="Editar dados">
        <CatalogItemForm
          key={JSON.stringify(editValues)}
          action={updateCargoType.bind(null, code)}
          fields={CARGO_TYPE_FIELDS}
          initialValues={editValues}
          label={`Editar ${name}`}
          submitLabel="Gravar alterações"
        />
      </CatalogDisclosure>
      <CatalogDisclosure summary="Veículos compatíveis">
        {vehicleTypes.status === "error" ? (
          <LoadErrorState
            title="Não foi possível carregar os tipos de veículo"
            message={vehicleTypes.message}
          />
        ) : (
          <CompatibleVehicleTypesForm
            key={selected.join(",")}
            action={setCargoTypeCompatibleVehicleTypes.bind(null, code)}
            options={vehicleTypes.value
              .filter((vehicle) => vehicle.isActive)
              .map((vehicle) => ({ code: vehicle.code, name: vehicle.name }))}
            selected={selected}
            cargoName={name}
          />
        )}
      </CatalogDisclosure>
    </CatalogItemCard>
  );
}

import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { MutedText } from "@/components/ui/Typography";
import type { LoadResult } from "@/lib/api/load-result";
import { createShipmentType } from "../actions/create-shipment-type";
import { setShipmentTypeActive } from "../actions/set-shipment-type-active";
import { updateShipmentType } from "../actions/update-shipment-type";
import type { ShipmentTypeItem } from "../types";
import { catalogStyles } from "./catalog.styles";
import { emptyValues, NEW_SHIPMENT_TYPE_FIELDS, SHIPMENT_TYPE_FIELDS } from "./catalog-fields";
import { CatalogDisclosure, CatalogItemCard } from "./CatalogItemCard";
import { CatalogItemForm } from "./CatalogItemForm";
import { CatalogStateButton } from "./CatalogStateButton";
import { ActiveBadge, LoadErrorState, SystemCodeBadge } from "./CatalogStates";

/** Decision DC1: the shipment types of the quote (urban, interprovincial...). */
export function ShipmentTypesSection({
  result,
}: Readonly<{ result: LoadResult<ShipmentTypeItem[]> }>) {
  if (result.status === "error") {
    return (
      <LoadErrorState
        title="Não foi possível carregar os tipos de envio"
        message={result.message}
      />
    );
  }
  return (
    <div className={catalogStyles.section}>
      <Card variant="muted" className={catalogStyles.intro}>
        <MutedText as="p">
          Um tipo novo nasce ativo, mas não muda o preço: o motor de preços só tem taxas próprias
          para o interprovincial. Um tipo inativo deixa de servir para cotações e pedidos novos.
        </MutedText>
      </Card>
      <CatalogDisclosure summary="Novo tipo de envio">
        <CatalogItemForm
          action={createShipmentType}
          fields={NEW_SHIPMENT_TYPE_FIELDS}
          initialValues={emptyValues(NEW_SHIPMENT_TYPE_FIELDS)}
          label="Novo tipo de envio"
          submitLabel="Criar tipo de envio"
          resetOnSuccess
        />
      </CatalogDisclosure>
      {result.value.length === 0 ? (
        <EmptyState title="Sem tipos de envio" description="Crie o primeiro acima." />
      ) : (
        <div className={catalogStyles.list}>
          {result.value.map((shipmentType) => {
            const { code, name, isActive, isSystemCode } = shipmentType;
            const editValues = { name, description: shipmentType.description ?? "" };
            return (
              <CatalogItemCard
                key={code}
                title={name}
                code={code}
                badges={
                  <>
                    <ActiveBadge isActive={isActive} />
                    {isSystemCode && <SystemCodeBadge />}
                  </>
                }
                facts={shipmentType.description ? [shipmentType.description] : []}
                actions={
                  isSystemCode && isActive ? undefined : (
                    <CatalogStateButton
                      action={setShipmentTypeActive.bind(null, code, !isActive)}
                      isActive={isActive}
                      subject={name}
                    />
                  )
                }
              >
                <CatalogDisclosure summary="Editar dados">
                  <CatalogItemForm
                    key={JSON.stringify(editValues)}
                    action={updateShipmentType.bind(null, code)}
                    fields={SHIPMENT_TYPE_FIELDS}
                    initialValues={editValues}
                    label={`Editar ${name}`}
                    submitLabel="Gravar alterações"
                  />
                </CatalogDisclosure>
              </CatalogItemCard>
            );
          })}
        </div>
      )}
    </div>
  );
}

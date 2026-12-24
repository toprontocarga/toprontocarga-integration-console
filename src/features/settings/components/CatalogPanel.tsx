import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import { BodyText, MutedText, SectionTitle } from "@/components/ui/Typography";
import { formatCurrency } from "@/lib/utils";
import type { LoadResult, PricingCatalog } from "../types";
import { settingsStyles } from "./settings.styles";
import { LoadErrorState } from "./SettingsStates";

export interface CatalogPanelProps {
  result: LoadResult<PricingCatalog>;
}

const kg = new Intl.NumberFormat("pt-AO", { maximumFractionDigits: 2 });
const multiplier = new Intl.NumberFormat("pt-AO", { minimumFractionDigits: 2 });

function CatalogTable({
  title,
  columns,
  children,
}: Readonly<{ title: string; columns: readonly string[]; children: ReactNode }>) {
  return (
    <div className="flex flex-col gap-2">
      <SectionTitle>{title}</SectionTitle>
      <div className={settingsStyles.tableWrapper}>
        <table className={settingsStyles.table}>
          <caption className="sr-only">{title}</caption>
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column} scope="col" className={settingsStyles.th}>
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      </div>
    </div>
  );
}

const yesNo = (value: boolean) => (value ? "Sim" : "Não");

/**
 * The catalogs the customer app receives, read-only: creating or changing vehicle, cargo,
 * shipment or document types needs admin routes the backend does not have yet.
 */
export function CatalogPanel({ result }: Readonly<CatalogPanelProps>) {
  if (result.status === "error") {
    return (
      <LoadErrorState title="Não foi possível carregar os catálogos" message={result.message} />
    );
  }
  const { vehicleTypes, cargoTypes, shipmentTypes, serviceLevels } = result.value;

  return (
    <div className={settingsStyles.panel}>
      <Card variant="muted" className={settingsStyles.card}>
        <BodyText as="h2" className="font-semibold">
          Só leitura, por agora
        </BodyText>
        <MutedText as="p">
          São os itens ativos que a app do cliente recebe de GET customer/pricing/catalog. As
          migrações da base já os criam, por isso uma base nova funciona sem passos manuais. Criar,
          alterar e desativar tipos de veículo e tarifas, tipos de carga e de envio,
          compatibilidades e documentos exigidos precisa de rotas de admin novas no backend
          (docs/plano-backend-catalogos-admin.md, no repositório do backend). Os tipos de documento
          ainda não têm nenhuma rota de leitura para a consola.
        </MutedText>
      </Card>

      <CatalogTable
        title="Tipos de veículo"
        columns={[
          "Código",
          "Nome",
          "Capacidade máxima",
          "Preço base",
          "Preço por km",
          "Frete pesado",
          "Camião",
        ]}
      >
        {vehicleTypes.map((vehicle) => (
          <tr key={vehicle.code}>
            <td className={settingsStyles.td}>
              <code className={settingsStyles.mono}>{vehicle.code}</code>
            </td>
            <td className={settingsStyles.td}>{vehicle.name}</td>
            <td className={settingsStyles.td}>{kg.format(vehicle.maxCapacityKg)} kg</td>
            <td className={settingsStyles.td}>{formatCurrency(vehicle.basePriceCents)}</td>
            <td className={settingsStyles.td}>{formatCurrency(vehicle.pricePerKmCents)}</td>
            <td className={settingsStyles.td}>{yesNo(vehicle.isHeavyFreight)}</td>
            <td className={settingsStyles.td}>{yesNo(vehicle.isTruckCategory)}</td>
          </tr>
        ))}
      </CatalogTable>

      <CatalogTable
        title="Tipos de carga"
        columns={["Código", "Nome", "Peso máximo", "Veículos aceites"]}
      >
        {cargoTypes.map((cargo) => (
          <tr key={cargo.code}>
            <td className={settingsStyles.td}>
              <code className={settingsStyles.mono}>{cargo.code}</code>
            </td>
            <td className={settingsStyles.td}>{cargo.name}</td>
            <td className={settingsStyles.td}>{kg.format(cargo.maxWeightKg)} kg</td>
            <td className={settingsStyles.td}>
              {cargo.restrictsVehicleTypes
                ? cargo.compatibleVehicleTypeCodes.join(", ") || "Nenhum ativo"
                : "Qualquer um com capacidade"}
            </td>
          </tr>
        ))}
      </CatalogTable>

      <CatalogTable title="Tipos de envio" columns={["Código", "Nome", "Descrição"]}>
        {shipmentTypes.map((shipment) => (
          <tr key={shipment.code}>
            <td className={settingsStyles.td}>
              <code className={settingsStyles.mono}>{shipment.code}</code>
            </td>
            <td className={settingsStyles.td}>{shipment.name}</td>
            <td className={settingsStyles.td}>{shipment.description ?? "—"}</td>
          </tr>
        ))}
      </CatalogTable>

      <CatalogTable title="Níveis de serviço" columns={["Código", "Nome", "Multiplicador"]}>
        {serviceLevels.map((level) => (
          <tr key={level.code}>
            <td className={settingsStyles.td}>
              <code className={settingsStyles.mono}>{level.code}</code>
            </td>
            <td className={settingsStyles.td}>{level.name}</td>
            <td className={settingsStyles.td}>{multiplier.format(level.multiplier)}</td>
          </tr>
        ))}
      </CatalogTable>
      <MutedText as="p">
        Os níveis de serviço estão fixos no código. O motor de preços não aplica estes
        multiplicadores (fica em 1,0); cobra uma taxa fixa de urgência.
      </MutedText>
    </div>
  );
}

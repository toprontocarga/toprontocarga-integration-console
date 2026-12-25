import { MutedText } from "@/components/ui/Typography";
import { formatCurrency } from "@/lib/utils";
import type { CouponItem } from "../types";
import { catalogStyles } from "./catalog.styles";

/**
 * UC-ADM-17 step 4: confirmed uses and the discount given (the platform's cost), split by
 * individual customers and companies.
 */
export function CouponUsageTable({ coupon }: Readonly<{ coupon: CouponItem }>) {
  const { usage } = coupon;
  if (!usage) {
    return (
      <MutedText as="p">
        Este backend ainda não separa as utilizações e o custo por particulares e empresas.
      </MutedText>
    );
  }
  const rows = [
    { label: "Clientes particulares", ...usage.individuals },
    { label: "Empresas", ...usage.companies },
  ];
  return (
    <div className={catalogStyles.tableWrapper}>
      <table className={catalogStyles.usageTable}>
        <caption className="sr-only">Utilizações de {coupon.code}</caption>
        <thead>
          <tr>
            {["Quem usou", "Utilizações", "Custo (desconto dado)"].map((column) => (
              <th key={column} scope="col" className={catalogStyles.th}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label}>
              <th scope="row" className={catalogStyles.rowHeader}>
                {row.label}
              </th>
              <td className={catalogStyles.td}>{row.confirmedUses}</td>
              <td className={catalogStyles.td}>{formatCurrency(row.costCents)}</td>
            </tr>
          ))}
          <tr>
            <th scope="row" className={catalogStyles.rowHeader}>
              Total
            </th>
            <td className={catalogStyles.td}>{coupon.confirmedUses}</td>
            <td className={catalogStyles.td}>{formatCurrency(usage.totalCostCents)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

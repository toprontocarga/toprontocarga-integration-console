"use client";

import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { CATALOG_LIMITS, COUPON_SEGMENTS, DISCOUNT_TYPES } from "../constants";
import { useCatalogForm } from "../hooks/useCatalogForm";
import { useFieldValues, type FieldValue } from "../hooks/useFieldValues";
import { catalogStyles } from "./catalog.styles";
import type { CatalogFormAction } from "./catalog.types";
import { FormError } from "./CatalogStates";

export interface CouponFormProps<T> {
  action: CatalogFormAction<T>;
  /** Creation asks for the code and lets the start be blank (= now). */
  mode: "create" | "edit";
  initialValues: Readonly<Record<string, FieldValue>>;
  label: string;
}

const VALUE_LABELS = {
  PERCENT: "Percentagem (%)",
  FIXED: "Valor (Kz inteiros)",
  FREE_SHIPPING: "Valor",
} as const;

/**
 * Creates or edits a coupon; the value field follows the discount type. A company id moves the
 * segment to "Empresas", as the backend does when the segment is left out.
 */
export function CouponForm<T>({
  action,
  mode,
  initialValues,
  label,
}: Readonly<CouponFormProps<T>>) {
  const { values, setValue, changed, reset } = useFieldValues(initialValues);
  const { errors, formAction, isPending } = useCatalogForm(action, {
    onSuccess: () => {
      if (mode === "create") reset();
    },
  });
  const discountType = (values.discountType as keyof typeof VALUE_LABELS | undefined) ?? "PERCENT";
  const isFreeShipping = discountType === "FREE_SHIPPING";
  const textOf = (name: string) =>
    typeof values[name] === "string" ? (values[name] as string) : "";

  function text(name: string, fieldLabel: string, extra: { hint?: string; type?: string } = {}) {
    return (
      <div>
        <Input
          name={name}
          label={fieldLabel}
          type={extra.type ?? "text"}
          inputMode={extra.type ? undefined : "numeric"}
          autoComplete="off"
          value={typeof values[name] === "string" ? (values[name] as string) : ""}
          onChange={(event) => setValue(name, event.target.value)}
          error={errors?.[name]?.[0]}
        />
        {extra.hint ? <span className={catalogStyles.hint}>{extra.hint}</span> : null}
      </div>
    );
  }

  return (
    <form action={formAction} aria-label={label} className={catalogStyles.form}>
      <div className={catalogStyles.fieldGrid}>
        {mode === "create" && (
          <div className="md:col-span-2 md:max-w-sm">
            <Input
              name="code"
              label="Código"
              required
              maxLength={30}
              autoComplete="off"
              placeholder="BEMVINDO10"
              value={typeof values.code === "string" ? values.code : ""}
              onChange={(event) => setValue("code", event.target.value.toUpperCase())}
              error={errors?.code?.[0]}
            />
            <span className={catalogStyles.hint}>
              O que o cliente escreve na app. Letras, algarismos, _ e -; fica em maiúsculas.
            </span>
          </div>
        )}
        <div className={catalogStyles.wideField}>
          <Textarea
            name="description"
            label="Descrição"
            maxLength={CATALOG_LIMITS.descriptionMax}
            minRows={2}
            placeholder="10 % no primeiro frete, até 1 500 Kz"
            value={textOf("description")}
            onChange={(event) => setValue("description", event.target.value)}
            error={errors?.description?.[0]}
          />
          <span className={catalogStyles.hint}>
            Opcional. O texto que a lista de cupões das apps mostra; em branco apaga-o.
          </span>
        </div>
        <Select
          name="discountType"
          label="Tipo de desconto"
          options={DISCOUNT_TYPES.map((type) => ({ value: type.id, label: type.label }))}
          value={discountType}
          onChange={(event) => setValue("discountType", event.target.value)}
          error={errors?.discountType?.[0]}
        />
        <div>
          <Input
            name="value"
            label={VALUE_LABELS[discountType]}
            inputMode="decimal"
            autoComplete="off"
            disabled={isFreeShipping}
            value={isFreeShipping ? "" : typeof values.value === "string" ? values.value : ""}
            onChange={(event) => setValue("value", event.target.value)}
            error={errors?.value?.[0]}
          />
          {isFreeShipping && (
            <span className={catalogStyles.hint}>
              Sem valor: o desconto é o preço do frete, limitado pelo teto se houver.
            </span>
          )}
        </div>
        {text("validFrom", "Início (hora de Luanda)", {
          type: "datetime-local",
          hint: mode === "create" ? "Em branco = agora." : undefined,
        })}
        {text("validUntil", "Fim (hora de Luanda)", { type: "datetime-local" })}
        {text("maxDiscountAoa", "Teto do desconto (Kz)", { hint: "Em branco = sem teto." })}
        {text("minOrderValueAoa", "Pedido mínimo (Kz)", { hint: "Em branco = sem mínimo." })}
        {text("maxTotalUses", "Limite total de utilizações", { hint: "Em branco = sem limite." })}
        {text("maxUsesPerCustomer", "Limite por cliente", { hint: "Em branco = sem limite." })}
        <div>
          <Select
            name="segment"
            label="Segmento"
            options={COUPON_SEGMENTS.map((segment) => ({
              value: segment.id,
              label: segment.label,
            }))}
            value={textOf("segment") || "ALL"}
            onChange={(event) => setValue("segment", event.target.value)}
            error={errors?.segment?.[0]}
          />
          <span className={catalogStyles.hint}>
            Quem o pode usar: todos, só clientes particulares ou só empresas.
          </span>
        </div>
        <div>
          <Input
            name="companyId"
            label="Só para a empresa (id)"
            autoComplete="off"
            placeholder="Em branco = sem empresa específica"
            value={textOf("companyId")}
            onChange={(event) => {
              setValue("companyId", event.target.value);
              if (event.target.value.trim() !== "") setValue("segment", "COMPANIES");
            }}
            error={errors?.companyId?.[0]}
          />
          <span className={catalogStyles.hint}>Com uma empresa, o segmento é Empresas.</span>
        </div>
        <div className={catalogStyles.checkboxGroup}>
          <Checkbox
            name="visibility"
            label="Visível na lista de cupões das apps"
            description="Sem esta opção, o cupão só funciona escrevendo o código."
            checked={values.visibility === true}
            onChange={(event) => setValue("visibility", event.target.checked)}
            error={errors?.visibility?.[0]}
          />
          <Checkbox
            name="firstOrderOnly"
            label="Só no primeiro pedido"
            checked={values.firstOrderOnly === true}
            onChange={(event) => setValue("firstOrderOnly", event.target.checked)}
            error={errors?.firstOrderOnly?.[0]}
          />
        </div>
      </div>
      <FormError message={errors?.general?.[0]} />
      <div className={catalogStyles.footer}>
        <Button
          type="submit"
          size="sm"
          rounded="md"
          fullWidth={false}
          disabled={!changed}
          isLoading={isPending}
          loadingText="A gravar..."
        >
          {mode === "create" ? "Criar cupão" : "Gravar alterações"}
        </Button>
      </div>
    </form>
  );
}

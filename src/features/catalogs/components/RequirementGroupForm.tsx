"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { MutedText } from "@/components/ui/Typography";
import { useCatalogForm } from "../hooks/useCatalogForm";
import { REQUIRED_FIELD_PREFIX } from "../schemas/document-requirements.schema";
import type { CatalogChange, DocumentRequirementRole, RequirementGroupView } from "../types";
import { catalogStyles } from "./catalog.styles";
import type { CatalogFormAction } from "./catalog.types";
import { FormError } from "./CatalogStates";

export interface RequirementGroupFormProps {
  action: CatalogFormAction<CatalogChange>;
  role: DocumentRequirementRole;
  group: RequirementGroupView;
  /** Active document types: the only ones the backend accepts in a set. */
  documentTypes: readonly { code: string; name: string }[];
}

type Selection = Record<string, { included: boolean; required: boolean }>;

function initialSelection(group: RequirementGroupView): Selection {
  return Object.fromEntries(
    group.documents
      .filter((document) => document.documentTypeIsActive)
      .map((document) => [
        document.documentTypeCode,
        { included: true, required: document.isRequired },
      ]),
  );
}

function sameSelection(a: Selection, b: Selection, codes: readonly string[]): boolean {
  return codes.every((code) => {
    const left = a[code];
    const right = b[code];
    if (!left?.included || !right?.included)
      return Boolean(left?.included) === Boolean(right?.included);
    return left.required === right.required;
  });
}

/** Replaces one document set: which documents it asks for and which of them are mandatory. */
export function RequirementGroupForm({
  action,
  role,
  group,
  documentTypes,
}: Readonly<RequirementGroupFormProps>) {
  const initial = initialSelection(group);
  const [selection, setSelection] = useState<Selection>(initial);
  const { errors, formAction, isPending } = useCatalogForm(action);
  const inactive = group.documents.filter((document) => !document.documentTypeIsActive);
  const changed =
    inactive.length > 0 ||
    !sameSelection(
      selection,
      initial,
      documentTypes.map((type) => type.code),
    );

  function update(code: string, patch: Partial<{ included: boolean; required: boolean }>) {
    setSelection((current) => {
      const previous = current[code] ?? { included: false, required: true };
      return { ...current, [code]: { ...previous, ...patch } };
    });
  }

  return (
    <form
      action={formAction}
      aria-label={`Documentos de ${group.title}`}
      className={catalogStyles.form}
    >
      <input type="hidden" name="role" value={role} />
      <input type="hidden" name="vehicleTypeCode" value={group.vehicleTypeCode ?? ""} />
      <div className="flex flex-col gap-3">
        {documentTypes.map((documentType) => {
          const state = selection[documentType.code];
          const included = state?.included === true;
          return (
            <div key={documentType.code} className={catalogStyles.documentRow}>
              <Checkbox
                name="documents"
                value={documentType.code}
                label={documentType.name}
                description={documentType.code}
                checked={included}
                onChange={(event) => update(documentType.code, { included: event.target.checked })}
              />
              <Checkbox
                name={`${REQUIRED_FIELD_PREFIX}${documentType.code}`}
                label="Obrigatório"
                checked={included && state.required}
                disabled={!included}
                onChange={(event) => update(documentType.code, { required: event.target.checked })}
              />
            </div>
          );
        })}
      </div>
      {inactive.length > 0 && (
        <MutedText as="p">
          Saem do conjunto ao gravar, porque estão inativos:{" "}
          {inactive.map((document) => document.documentTypeName).join(", ")}.
        </MutedText>
      )}
      <FormError message={errors?.documents?.[0] ?? errors?.general?.[0]} />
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
          Gravar documentos
        </Button>
      </div>
    </form>
  );
}

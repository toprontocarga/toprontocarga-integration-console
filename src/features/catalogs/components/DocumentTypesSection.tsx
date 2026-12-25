import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { MutedText } from "@/components/ui/Typography";
import type { LoadResult } from "@/lib/api/load-result";
import { createDocumentType } from "../actions/create-document-type";
import { setDocumentTypeActive } from "../actions/set-document-type-active";
import { updateDocumentType } from "../actions/update-document-type";
import type { DocumentTypeItem } from "../types";
import { catalogStyles } from "./catalog.styles";
import { DOCUMENT_TYPE_FIELDS, emptyValues, NEW_DOCUMENT_TYPE_FIELDS } from "./catalog-fields";
import { CatalogDisclosure, CatalogItemCard } from "./CatalogItemCard";
import { CatalogItemForm } from "./CatalogItemForm";
import { CatalogStateButton } from "./CatalogStateButton";
import { ActiveBadge, LoadErrorState, SystemCodeBadge } from "./CatalogStates";

function metadataFacts(documentType: DocumentTypeItem): string[] {
  const facts: string[] = [];
  if (documentType.requiresBackPhoto) facts.push("Frente e verso");
  if (documentType.requiresExpirationDate) facts.push("Com validade");
  if (documentType.requiresCategory) facts.push("Com categoria de carta");
  facts.push(
    `${documentType.usage.driverRuleCount} regra(s) de motorista`,
    documentType.usage.customerRuleCount > 0
      ? "Aceite no KYC do cliente"
      : "Fora do KYC do cliente",
  );
  return facts;
}

/** UC-ADM-10: the documents the apps can ask for, with what each upload needs. */
export function DocumentTypesSection({
  result,
}: Readonly<{ result: LoadResult<DocumentTypeItem[]> }>) {
  if (result.status === "error") {
    return (
      <LoadErrorState
        title="Não foi possível carregar os tipos de documento"
        message={result.message}
      />
    );
  }
  return (
    <div className={catalogStyles.section}>
      <Card variant="muted" className={catalogStyles.intro}>
        <MutedText as="p">
          Um tipo novo só é pedido depois de entrar num conjunto, no separador «Documentos
          exigidos». As alterações valem para os envios novos. Desativar deixa de o pedir e de o
          aceitar; o KYC do cliente precisa sempre de pelo menos um documento ativo.
        </MutedText>
      </Card>
      <CatalogDisclosure summary="Novo tipo de documento">
        <CatalogItemForm
          action={createDocumentType}
          fields={NEW_DOCUMENT_TYPE_FIELDS}
          initialValues={emptyValues(NEW_DOCUMENT_TYPE_FIELDS)}
          label="Novo tipo de documento"
          submitLabel="Criar tipo de documento"
          resetOnSuccess
        />
      </CatalogDisclosure>
      {result.value.length === 0 ? (
        <EmptyState title="Sem tipos de documento" description="Crie o primeiro acima." />
      ) : (
        <div className={catalogStyles.list}>
          {result.value.map((documentType) => {
            const { code, name, isActive, isSystemCode } = documentType;
            const editValues = {
              name,
              description: documentType.description ?? "",
              requiresBackPhoto: documentType.requiresBackPhoto,
              requiresExpirationDate: documentType.requiresExpirationDate,
              requiresCategory: documentType.requiresCategory,
            };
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
                facts={metadataFacts(documentType)}
                actions={
                  isSystemCode && isActive ? undefined : (
                    <CatalogStateButton
                      action={setDocumentTypeActive.bind(null, code, !isActive)}
                      isActive={isActive}
                      subject={name}
                    />
                  )
                }
              >
                <CatalogDisclosure summary="Editar dados">
                  <CatalogItemForm
                    key={JSON.stringify(editValues)}
                    action={updateDocumentType.bind(null, code)}
                    fields={DOCUMENT_TYPE_FIELDS}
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

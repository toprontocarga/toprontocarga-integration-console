import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { LinkTabs } from "@/components/ui/LinkTabs";
import { MutedText } from "@/components/ui/Typography";
import { ROUTES } from "@/constants/routes";
import type { LoadResult } from "@/lib/api/load-result";
import { replaceDocumentRequirements } from "../actions/replace-document-requirements";
import { REQUIREMENT_ROLES } from "../constants";
import type {
  DocumentRequirementRole,
  DocumentRequirements,
  DocumentTypeItem,
  RequirementGroupView,
  VehicleTypeItem,
} from "../types";
import { buildRequirementGroups } from "../utils";
import { catalogStyles } from "./catalog.styles";
import { CatalogDisclosure, CatalogItemCard } from "./CatalogItemCard";
import { LoadErrorState } from "./CatalogStates";
import { RequirementGroupForm } from "./RequirementGroupForm";

export interface DocumentRequirementsSectionProps {
  role: DocumentRequirementRole;
  requirements: LoadResult<DocumentRequirements>;
  documentTypes: LoadResult<DocumentTypeItem[]>;
  vehicleTypes: LoadResult<VehicleTypeItem[]>;
}

function documentsFact(group: RequirementGroupView): string {
  if (group.documents.length === 0) return "Sem documentos";
  return group.documents
    .map((document) => {
      const marks = [
        document.isRequired ? "" : "opcional",
        document.documentTypeIsActive ? "" : "inativo",
      ].filter(Boolean);
      return marks.length > 0
        ? `${document.documentTypeName} (${marks.join(", ")})`
        : document.documentTypeName;
    })
    .join(", ");
}

/** UC-ADM-10: what each profile has to send, per vehicle type for drivers. */
export function DocumentRequirementsSection({
  role,
  requirements,
  documentTypes,
  vehicleTypes,
}: Readonly<DocumentRequirementsSectionProps>) {
  const tabs = REQUIREMENT_ROLES.map((item) => ({
    id: item.id,
    label: item.label,
    href: `${ROUTES.settings}?tab=catalog&catalog=document-requirements&role=${item.id}`,
  }));
  const failed = [requirements, documentTypes].find((result) => result.status === "error");

  return (
    <div className={catalogStyles.section}>
      <LinkTabs tabs={tabs} activeTab={role} label="Perfil" variant="segmented" />
      <Card variant="muted" className={catalogStyles.intro}>
        <MutedText as="p">
          {role === "DRIVER"
            ? "O conjunto «Todos os motoristas» vale para todos; o de cada tipo de veículo junta-se a ele. Os tipos de veículo inativos também aparecem, para se definirem os documentos antes de os ativar."
            : "Os documentos que o cliente pode enviar no KYC da carteira. O conjunto não pode ficar vazio."}{" "}
          Só se escolhem tipos de documento ativos; as alterações valem para os registos e as
          verificações novos.
        </MutedText>
      </Card>
      {failed?.status === "error" ? (
        <LoadErrorState
          title="Não foi possível carregar os documentos exigidos"
          message={failed.message}
        />
      ) : (
        <RequirementGroups
          role={role}
          requirements={requirements.status === "ok" ? requirements.value : { role, groups: [] }}
          documentTypes={documentTypes.status === "ok" ? documentTypes.value : []}
          vehicleTypes={vehicleTypes}
        />
      )}
    </div>
  );
}

function RequirementGroups({
  role,
  requirements,
  documentTypes,
  vehicleTypes,
}: Readonly<{
  role: DocumentRequirementRole;
  requirements: DocumentRequirements;
  documentTypes: readonly DocumentTypeItem[];
  vehicleTypes: LoadResult<VehicleTypeItem[]>;
}>) {
  const groups = buildRequirementGroups(
    role,
    requirements,
    vehicleTypes.status === "ok" ? vehicleTypes.value : [],
  );
  const options = documentTypes
    .filter((documentType) => documentType.isActive)
    .map((documentType) => ({ code: documentType.code, name: documentType.name }));

  return (
    <div className={catalogStyles.list}>
      {vehicleTypes.status === "error" && (
        <LoadErrorState
          title="Não foi possível carregar os tipos de veículo"
          message={vehicleTypes.message}
        />
      )}
      {groups.map((group) => (
        <CatalogItemCard
          key={group.vehicleTypeCode ?? "general"}
          title={group.title}
          code={group.vehicleTypeCode ?? (role === "CUSTOMER" ? "CUSTOMER" : "todos")}
          badges={
            group.vehicleTypeIsActive === false ? <Badge>Tipo de veículo inativo</Badge> : undefined
          }
          facts={[documentsFact(group)]}
        >
          <CatalogDisclosure summary="Editar documentos">
            <RequirementGroupForm
              key={JSON.stringify(group.documents)}
              action={replaceDocumentRequirements}
              role={role}
              group={group}
              documentTypes={options}
            />
          </CatalogDisclosure>
        </CatalogItemCard>
      ))}
    </div>
  );
}

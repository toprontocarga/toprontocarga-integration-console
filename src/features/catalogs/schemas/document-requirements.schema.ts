import { z } from "zod";
import { CODE_PATTERNS } from "../constants";

/** `admin/catalog/document-requirements` (PR-C3, UC-ADM-10). */

export const documentRequirementRoleSchema = z.enum(["DRIVER", "CUSTOMER"]);

const documentRequirementGroupSchema = z.object({
  /** `null` = every driver, or the customer KYC. */
  vehicleTypeCode: z.string().nullable(),
  vehicleTypeName: z.string().nullable(),
  /** `null` in the general group; `false` when the vehicle type is inactive or gone. */
  vehicleTypeIsActive: z.boolean().nullable(),
  documents: z.array(
    z.object({
      documentTypeCode: z.string(),
      documentTypeName: z.string(),
      isRequired: z.boolean(),
      /** A deactivated type stays in the rule but is not asked for. */
      documentTypeIsActive: z.boolean(),
    }),
  ),
});

export const documentRequirementsSchema = z.object({
  role: documentRequirementRoleSchema,
  groups: z.array(documentRequirementGroupSchema),
});

/** `PUT`: what the new set added as mandatory and what it removed. */
export const replaceDocumentRequirementsResultSchema = z.object({
  addedRequiredDocumentCodes: z.array(z.string()),
  removedDocumentCodes: z.array(z.string()),
});

/** Prefix of the "Obrigatório" checkbox of each document: `required:carta_conducao`. */
export const REQUIRED_FIELD_PREFIX = "required:";

/**
 * Body of `PUT admin/catalog/document-requirements`: replaces one set. An empty driver set falls
 * back to the general one; the customer set cannot be empty (the backend answers 422).
 */
export const documentRequirementsFormSchema = z
  .object({
    role: documentRequirementRoleSchema,
    vehicleTypeCode: z
      .string()
      .trim()
      .refine((code) => code === "" || CODE_PATTERNS.lowercase.test(code), {
        message: "Código de tipo de veículo inválido.",
      })
      .transform((code) => (code === "" ? null : code)),
    documents: z
      .array(
        z.object({
          documentTypeCode: z
            .string()
            .regex(CODE_PATTERNS.lowercase, "Código de tipo de documento inválido."),
          isRequired: z.boolean(),
        }),
      )
      .max(30, "No máximo 30 documentos."),
  })
  .superRefine((body, ctx) => {
    if (body.role === "CUSTOMER" && body.vehicleTypeCode !== null) {
      ctx.addIssue({
        code: "custom",
        path: ["vehicleTypeCode"],
        message: "O KYC do cliente não depende do tipo de veículo.",
      });
    }
    if (body.role === "CUSTOMER" && body.documents.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["documents"],
        message: "O KYC do cliente precisa de pelo menos um documento.",
      });
    }
  });

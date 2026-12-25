import Form from "next/form";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { MutedText } from "@/components/ui/Typography";
import { PERSONA_KIND_LABELS } from "../constants";
import type { PersonaKind, PersonaListResult } from "../types";
import { personaOption, personasHref } from "../utils";
import { personaStyles } from "./personas.styles";

export interface PersonaPickerProps {
  /** Page the choice goes to (`?persona=`). */
  action: string;
  kind: PersonaKind;
  result: PersonaListResult;
  selectedId?: string;
  /** Other query values to keep, e.g. the target driver of the customer simulator. */
  keep?: Readonly<Record<string, string | undefined>>;
}

/** Choose the persona a simulator acts as. The choice lives in the URL. */
export function PersonaPicker({
  action,
  kind,
  result,
  selectedId,
  keep = {},
}: Readonly<PersonaPickerProps>) {
  const label = kind === "DRIVER" ? "Persona de motorista" : "Persona de cliente";
  if (result.status === "error") {
    return (
      <MutedText as="p" role="alert" className="text-error">
        Não foi possível carregar as personas: {result.message}
      </MutedText>
    );
  }
  if (result.personas.length === 0) {
    return (
      <MutedText as="p">
        Ainda não há personas de {PERSONA_KIND_LABELS[kind].toLowerCase()}.{" "}
        <Link href={personasHref(kind)} className={personaStyles.link}>
          Criar uma persona
        </Link>
      </MutedText>
    );
  }
  return (
    <Form action={action} className={personaStyles.picker}>
      {Object.entries(keep).map(([name, value]) =>
        value ? <input key={name} type="hidden" name={name} value={value} /> : null,
      )}
      <Select
        name="persona"
        label={label}
        placeholder="Escolhe uma persona"
        defaultValue={selectedId ?? ""}
        options={result.personas.map(personaOption)}
        wrapperClassName="sm:max-w-md"
        required
      />
      <Button type="submit" size="md" fullWidth={false}>
        Usar
      </Button>
    </Form>
  );
}

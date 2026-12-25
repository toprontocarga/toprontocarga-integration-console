import Form from "next/form";
import { Filter } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { ROUTES } from "@/constants/routes";
import {
  INCIDENT_EMERGENCY_OPTIONS,
  INCIDENT_SEVERITY_IDS,
  INCIDENT_SEVERITY_LABELS,
  INCIDENT_STATUS_IDS,
  INCIDENT_STATUS_LABELS,
} from "../constants";
import type { IncidentFilter } from "../types";

/** State, severity and emergency: a GET form, so the filter lives in the URL. */
export function IncidentFilters({ filter }: Readonly<{ filter: IncidentFilter }>) {
  return (
    <Form
      action={ROUTES.incidents}
      className="flex flex-col gap-3 sm:flex-row sm:items-start"
      aria-label="Filtrar incidentes"
    >
      <Select
        name="status"
        label="Estado"
        placeholder="Todos"
        options={INCIDENT_STATUS_IDS.map((id) => ({
          value: id,
          label: INCIDENT_STATUS_LABELS[id] ?? id,
        }))}
        defaultValue={filter.status ?? ""}
        wrapperClassName="sm:max-w-48"
      />
      <Select
        name="severity"
        label="Gravidade"
        placeholder="Todas"
        options={INCIDENT_SEVERITY_IDS.map((id) => ({
          value: id,
          label: INCIDENT_SEVERITY_LABELS[id] ?? id,
        }))}
        defaultValue={filter.severity ?? ""}
        wrapperClassName="sm:max-w-48"
      />
      <Select
        name="emergency"
        label="Emergência"
        options={INCIDENT_EMERGENCY_OPTIONS}
        defaultValue={filter.emergency ?? ""}
        wrapperClassName="sm:max-w-48"
      />
      <Button
        type="submit"
        size="md"
        fullWidth={false}
        className="sm:mt-5.5"
        leftIcon={<Filter className="size-4" aria-hidden="true" />}
      >
        Filtrar
      </Button>
    </Form>
  );
}

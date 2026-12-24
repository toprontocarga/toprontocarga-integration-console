"use client";

import { useActionState, useId, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { BodyText, MutedText } from "@/components/ui/Typography";
import type { ActionState } from "@/lib/actions/action-result";
import { formatDateTime } from "@/lib/utils";
import type { OperationalSettingsUpdate } from "../actions/update-operational-settings";
import { SETTING_FIELD_PREFIX } from "../schemas/operational-settings.schema";
import type { OperationalSetting, OperationalSettingGroup } from "../types";
import { isUnchangedSetting } from "../utils";
import { settingsStyles } from "./settings.styles";
import type { SettingsFormAction } from "./settings.types";
import { FormError, SourceBadge } from "./SettingsStates";

export interface OperationalSettingsGroupFormProps {
  group: OperationalSettingGroup;
  action: SettingsFormAction<OperationalSettingsUpdate>;
}

function initialValues(settings: readonly OperationalSetting[]): Record<string, string> {
  return Object.fromEntries(settings.map((setting) => [setting.name, String(setting.value)]));
}

/**
 * One group of operational parameters, saved together. Only the changed fields reach the
 * backend: an unchanged one would be stored and stop following the `.env` or the code default.
 */
export function OperationalSettingsGroupForm({
  group,
  action,
}: Readonly<OperationalSettingsGroupFormProps>) {
  const headingId = useId();
  const [values, setValues] = useState(() => initialValues(group.settings));
  const [state, formAction, isPending] = useActionState<
    ActionState<OperationalSettingsUpdate>,
    FormData
  >(async (previous, formData) => {
    for (const setting of group.settings) {
      const field = `${SETTING_FIELD_PREFIX}${setting.name}`;
      const value = formData.get(field);
      if (typeof value === "string" && isUnchangedSetting(setting, value)) formData.delete(field);
    }
    const result = await action(previous, formData);
    if (!result.error) toast.success(result.message);
    return result;
  }, null);

  const errors = state?.error;
  const changed = group.settings.filter(
    (setting) => !isUnchangedSetting(setting, values[setting.name] ?? ""),
  ).length;

  return (
    <Card className={settingsStyles.card}>
      <form action={formAction} aria-labelledby={headingId} className="flex flex-col gap-4">
        <div className={settingsStyles.cardHeader}>
          <BodyText as="h2" id={headingId} className="font-semibold">
            {group.label}
          </BodyText>
          {group.note && <MutedText>{group.note}</MutedText>}
        </div>

        {group.settings.map((setting) => {
          const inputId = `${headingId}-${setting.name}`;
          return (
            <div key={setting.name} className={settingsStyles.settingRow}>
              <div className="flex flex-col gap-1.5">
                <label htmlFor={inputId} className={settingsStyles.settingLabel}>
                  {setting.description}
                </label>
                <div className={settingsStyles.meta}>
                  <code className={settingsStyles.mono}>{setting.name}</code>
                  <SourceBadge source={setting.source} />
                  <MutedText>{setting.usedIn}</MutedText>
                </div>
                {setting.updatedAt && (
                  <MutedText>Gravado em {formatDateTime(setting.updatedAt)}</MutedText>
                )}
              </div>
              <div className="flex flex-col gap-1">
                <Input
                  id={inputId}
                  name={`${SETTING_FIELD_PREFIX}${setting.name}`}
                  type="number"
                  inputMode="numeric"
                  step={1}
                  min={setting.min}
                  max={setting.max}
                  required
                  value={values[setting.name] ?? ""}
                  onChange={(event) =>
                    setValues((current) => ({ ...current, [setting.name]: event.target.value }))
                  }
                  error={errors?.[setting.name]?.[0]}
                  className={settingsStyles.numberInput}
                />
                <MutedText>
                  Entre {setting.min} e {setting.max}
                </MutedText>
              </div>
            </div>
          );
        })}

        <FormError message={errors?.general?.[0]} />
        <div className={settingsStyles.footer}>
          <Button
            type="submit"
            size="sm"
            rounded="md"
            fullWidth={false}
            disabled={changed === 0}
            isLoading={isPending}
            loadingText="A gravar..."
          >
            Gravar alterações
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            rounded="md"
            fullWidth={false}
            disabled={changed === 0 || isPending}
            onClick={() => setValues(initialValues(group.settings))}
          >
            Repor
          </Button>
          {changed > 0 && (
            <MutedText>
              {changed === 1 ? "1 parâmetro alterado" : `${changed} parâmetros alterados`}
            </MutedText>
          )}
        </div>
      </form>
    </Card>
  );
}

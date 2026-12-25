"use client";

import { useState } from "react";

export type FieldValue = string | boolean;

export interface FieldValues {
  values: Readonly<Record<string, FieldValue>>;
  setValue: (name: string, value: FieldValue) => void;
  /** Some field differs from where it started (blanks around text do not count). */
  changed: boolean;
  reset: () => void;
}

const normalize = (value: FieldValue | undefined) =>
  typeof value === "string" ? value.trim() : value;

/**
 * The values of a form, held in state: React resets uncontrolled fields after every action, which
 * would wipe what the admin typed when the backend refuses it.
 */
export function useFieldValues(initial: Readonly<Record<string, FieldValue>>): FieldValues {
  const [values, setValues] = useState<Record<string, FieldValue>>(() => ({ ...initial }));
  const changed = Object.keys(initial).some(
    (name) => normalize(values[name]) !== normalize(initial[name]),
  );
  return {
    values,
    setValue: (name, value) => setValues((current) => ({ ...current, [name]: value })),
    changed,
    reset: () => setValues({ ...initial }),
  };
}

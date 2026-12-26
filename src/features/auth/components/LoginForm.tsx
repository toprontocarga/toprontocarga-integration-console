"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { LoginFormState } from "../types";

export interface LoginFormProps {
  action: (previous: LoginFormState, formData: FormData) => Promise<LoginFormState>;
  /** Page to open after the login (already checked by `safeNextPath`). */
  nextPath: string;
}

/** Username and password of one of the console users; works without JavaScript too. */
export function LoginForm({ action, nextPath }: Readonly<LoginFormProps>) {
  const [state, formAction, isPending] = useActionState(action, null);
  const errors = state?.error;

  return (
    <form action={formAction} className="flex flex-col gap-4" aria-label="Entrar na consola">
      <input type="hidden" name="next" value={nextPath} />
      <Input
        name="username"
        label="Utilizador"
        placeholder="equipa-cliente"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={40}
        // Not `value`: React resets a form after its action, and only a default survives it
        defaultValue={state?.username}
        error={errors?.username?.[0]}
        required
      />
      <Input
        name="password"
        label="Senha"
        isPassword
        autoComplete="current-password"
        maxLength={200}
        error={errors?.password?.[0]}
        required
      />
      {errors?.general && (
        <p role="alert" className="text-error text-sm">
          {errors.general[0]}
        </p>
      )}
      <Button type="submit" isLoading={isPending} loadingText="A entrar…">
        Entrar
      </Button>
    </form>
  );
}

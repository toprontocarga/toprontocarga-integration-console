import type { Metadata } from "next";
import { LoginView } from "@/features/auth";
import { safeNextPath } from "@/lib/auth/safe-next-path";
import { env } from "@/lib/env";

export const metadata: Metadata = {
  title: "Entrar",
  description: "Entrada na consola de integração",
};

interface Props {
  searchParams: Promise<{ next?: string | string[] }>;
}

export default async function LoginPage({ searchParams }: Props) {
  const { next } = await searchParams;
  return (
    <LoginView
      environmentLabel={env.NEXT_PUBLIC_ENVIRONMENT_LABEL}
      nextPath={safeNextPath(Array.isArray(next) ? next[0] : next)}
    />
  );
}

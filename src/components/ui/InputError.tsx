import { cn } from "@/lib/utils";
export interface InputErrorProps {
  message?: string;
  className?: string;
}

export function InputError({ message, className = "" }: Readonly<InputErrorProps>) {
  if (!message) return null;

  return <p className={cn("text-error mt-1.5 text-[12px]", className)}>{message}</p>;
}

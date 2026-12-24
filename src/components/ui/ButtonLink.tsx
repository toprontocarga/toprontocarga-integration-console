import Link from "next/link";
import { cn } from "@/lib/utils";
import { buttonClassName, type ButtonStyleOptions } from "./Button.styles";

export type ButtonLinkProps = React.ComponentProps<typeof Link> & ButtonStyleOptions;

/** Navigation link that looks like a Button (same variants, sizes and shapes). */
export function ButtonLink({
  variant,
  size,
  rounded,
  fullWidth = false,
  isActive,
  className,
  ...props
}: Readonly<ButtonLinkProps>) {
  return (
    <Link
      className={cn(buttonClassName({ variant, size, rounded, fullWidth, isActive }), className)}
      {...props}
    />
  );
}

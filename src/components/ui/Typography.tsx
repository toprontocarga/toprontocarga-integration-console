import React from "react";
import { cn } from "@/lib/utils";

// ─── Shared helper ────────────────────────────────────────────────────────────

type AsProp<E extends React.ElementType> = { as?: E };

type PolymorphicProps<E extends React.ElementType, P = object> = AsProp<E> &
  Omit<React.ComponentPropsWithRef<E>, keyof AsProp<E>> &
  P;

// ─── PageTitle ────────────────────────────────────────────────────────────────
// Use: principal heading of a wizard step or page (h1 / h2 level)
// CSS: body-large-semibold + color-text-base

export type PageTitleProps<E extends React.ElementType = "h1"> = PolymorphicProps<
  E,
  { className?: string }
>;

export function PageTitle<E extends React.ElementType = "h1">({
  as,
  className = "",
  children,
  ...props
}: PageTitleProps<E>) {
  const Tag = (as ?? "h1") as React.ElementType;
  return (
    <Tag
      className={cn("body-large-semibold text-text-base tracking-[-0.02em]", className)}
      {...props}
    >
      {children}
    </Tag>
  );
}

// ─── PageDescription ──────────────────────────────────────────────────────────
// Use: subtitle / helper text below a PageTitle
// CSS: body-xsmall-regular + color-text-muted

export type PageDescriptionProps<E extends React.ElementType = "p"> = PolymorphicProps<
  E,
  { className?: string }
>;

export function PageDescription<E extends React.ElementType = "p">({
  as,
  className = "",
  children,
  ...props
}: PageDescriptionProps<E>) {
  const Tag = (as ?? "p") as React.ElementType;
  return (
    <Tag className={cn("body-xsmall-regular text-text-muted leading-5", className)} {...props}>
      {children}
    </Tag>
  );
}

// ─── SectionTitle ─────────────────────────────────────────────────────────────
// Use: uppercase label above a group of fields / info rows
// CSS: label-xsmall-semibold uppercase + color-text-subtle

export type SectionTitleProps<E extends React.ElementType = "h2"> = PolymorphicProps<
  E,
  { className?: string }
>;

export function SectionTitle<E extends React.ElementType = "h2">({
  as,
  className = "",
  children,
  ...props
}: SectionTitleProps<E>) {
  const Tag = (as ?? "h2") as React.ElementType;
  return (
    <Tag
      className={cn(
        "label-xsmall-semibold text-text-subtle tracking-[0.12em] uppercase",
        className,
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}

// ─── FormLabel ────────────────────────────────────────────────────────────────
// Use: label for every form field
// CSS: form-label (13px / 600 / color-text-base) from globals.css

export interface FormLabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean;
  className?: string;
}

export function FormLabel({
  required = false,
  className = "",
  children,
  ...props
}: FormLabelProps) {
  return (
    <label className={cn("form-label mb-2 block", className)} {...props}>
      {children}
      {required && <span className="text-error ml-0.5">*</span>}
    </label>
  );
}

// ─── BodyText ─────────────────────────────────────────────────────────────────
// Use: general body copy
// CSS: body-small-regular + color-text-base

export type BodyTextProps<E extends React.ElementType = "p"> = PolymorphicProps<
  E,
  { className?: string }
>;

export function BodyText<E extends React.ElementType = "p">({
  as,
  className = "",
  children,
  ...props
}: BodyTextProps<E>) {
  const Tag = (as ?? "p") as React.ElementType;
  return (
    <Tag className={cn("body-small-regular text-text-base", className)} {...props}>
      {children}
    </Tag>
  );
}

// ─── MutedText ────────────────────────────────────────────────────────────────
// Use: hints, helper notes, secondary information
// CSS: body-xsmall-regular + color-text-muted

export type MutedTextProps<E extends React.ElementType = "span"> = PolymorphicProps<
  E,
  { className?: string }
>;

export function MutedText<E extends React.ElementType = "span">({
  as,
  className = "",
  children,
  ...props
}: MutedTextProps<E>) {
  const Tag = (as ?? "span") as React.ElementType;
  return (
    <Tag className={cn("body-xsmall-regular text-text-muted", className)} {...props}>
      {children}
    </Tag>
  );
}

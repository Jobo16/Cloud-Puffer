"use client";
import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "@/lib/cn";
import type { ComponentProps } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "outline";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary:
    "bg-accent text-accent-ink hover:bg-accent/90 active:bg-accent/80",
  secondary:
    "bg-surface-2 text-ink hover:bg-surface-3 active:bg-surface-3",
  ghost: "text-muted hover:bg-surface-2 hover:text-ink",
  danger: "bg-danger text-white hover:bg-danger/90 active:bg-danger/80",
  outline:
    "border border-line-strong bg-transparent text-ink hover:bg-surface-2",
};

const sizes: Record<Size, string> = {
  sm: "h-8 gap-1.5 px-3 text-xs",
  md: "h-9 gap-2 px-4 text-sm",
  lg: "h-11 gap-2 px-5 text-[15px]",
  icon: "h-9 w-9 justify-center p-0",
};

/** The one button primitive: Base UI behaviour + Tailwind variants. */
export function Button({
  variant = "secondary",
  size = "md",
  className,
  ...props
}: ComponentProps<typeof BaseButton> & {
  variant?: Variant;
  size?: Size;
}) {
  return (
    <BaseButton
      className={cn(
        "inline-flex cursor-pointer select-none items-center justify-center rounded-lg font-medium tracking-[-0.005em] whitespace-nowrap transition-colors outline-none",
        "focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
        "disabled:pointer-events-none disabled:opacity-45",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}

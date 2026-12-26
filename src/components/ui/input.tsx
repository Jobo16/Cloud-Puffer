import { cn } from "@/lib/cn";
import type { ComponentProps } from "react";

export const inputClass =
  "w-full rounded-lg border border-line bg-surface-1 px-3 text-sm text-ink placeholder:text-faint outline-none transition-colors focus:border-accent/60 focus-visible:ring-2 focus-visible:ring-accent/30 disabled:opacity-50";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(inputClass, "h-9", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(inputClass, "min-h-[72px] resize-y py-2 leading-relaxed", className)}
      {...props}
    />
  );
}

/** Field wrapper: a visible label, hint, optional error, and the control. */
import { cn } from "@/lib/cn";
import type { ReactNode } from "react";

export function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-xs font-medium text-muted">{label}</span>
      {children}
      {hint && !error && (
        <span className="mt-1.5 block text-xs leading-relaxed text-faint">{hint}</span>
      )}
      {error && (
        <span className="mt-1.5 block text-xs leading-relaxed text-danger" role="alert">
          {error}
        </span>
      )}
    </label>
  );
}

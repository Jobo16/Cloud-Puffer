import { cn } from "@/lib/cn";
import type { ReactNode } from "react";

/** Centered empty-state block. */
export function EmptyState({
  icon,
  title,
  body,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  body?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-panel border border-dashed border-line px-6 py-14 text-center",
        className,
      )}
    >
      {icon && <span className="text-faint">{icon}</span>}
      <p className="text-sm font-medium text-ink">{title}</p>
      {body && <p className="max-w-xs text-xs leading-relaxed text-muted">{body}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

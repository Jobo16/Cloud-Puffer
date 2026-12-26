import { cn } from "@/lib/cn";
import type { ComponentProps } from "react";

/** A bordered surface. `panel` is the large rounded container, `card` the compact one. */
export function Card({
  className,
  tone = "card",
  ...props
}: ComponentProps<"div"> & { tone?: "card" | "panel" | "flat" }) {
  return (
    <div
      className={cn(
        "border border-line",
        tone === "panel" && "rounded-panel bg-surface-1",
        tone === "card" && "rounded-card bg-surface-1",
        tone === "flat" && "rounded-card bg-surface-2",
        className,
      )}
      {...props}
    />
  );
}

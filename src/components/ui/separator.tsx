import { cn } from "@/lib/cn";
import type { ComponentProps } from "react";

/** Horizontal hairline divider. */
export function Separator({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      role="separator"
      className={cn("h-px w-full bg-line", className)}
      {...props}
    />
  );
}

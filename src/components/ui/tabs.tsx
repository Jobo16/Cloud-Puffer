"use client";
import { Tabs } from "@base-ui/react/tabs";
import { cn } from "@/lib/cn";

/** Segmented control on Base UI Tabs. */
export function TabsBar({
  value,
  onValueChange,
  items,
  className,
  ariaLabel,
}: {
  value: string;
  onValueChange: (value: string) => void;
  items: readonly { value: string; label: string }[];
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <Tabs.Root
      value={value}
      onValueChange={(next) => onValueChange(String(next))}
      className={cn("w-fit", className)}
    >
      <Tabs.List
        aria-label={ariaLabel}
        className="inline-flex items-center gap-0.5 rounded-lg bg-surface-2 p-0.5"
      >
        {items.map((item) => (
          <Tabs.Tab
            key={item.value}
            value={item.value}
            className="cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium text-muted transition-colors outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/50 data-[selected]:bg-surface-1 data-[selected]:text-ink data-[selected]:shadow-sm"
          >
            {item.label}
          </Tabs.Tab>
        ))}
      </Tabs.List>
    </Tabs.Root>
  );
}

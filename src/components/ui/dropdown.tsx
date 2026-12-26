"use client";
import { Menu } from "@base-ui/react/menu";
import { cn } from "@/lib/cn";
import type { ReactNode } from "react";

/** A dropdown menu on Base UI, anchored to its trigger. */
export function Dropdown({
  trigger,
  children,
  align = "start",
  className,
}: {
  trigger: ReactNode;
  children: ReactNode;
  align?: "start" | "end";
  className?: string;
}) {
  return (
    <Menu.Root>
      <Menu.Trigger className="cursor-pointer outline-none">{trigger}</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={6} align={align} className="z-50">
          <Menu.Popup
            className={cn(
              "min-w-[200px] rounded-xl border border-line bg-surface-1 p-1.5 shadow-[0_18px_48px_-18px_rgb(0_0_0/0.45)] outline-none",
              className,
            )}
          >
            {children}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

export function DropdownItem({
  className,
  ...props
}: React.ComponentProps<typeof Menu.Item>) {
  return (
    <Menu.Item
      className={cn(
        "flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-ink outline-none transition-colors data-[highlighted]:bg-surface-2",
        className,
      )}
      {...props}
    />
  );
}

export function DropdownSeparator() {
  return <div className="my-1.5 h-px bg-line" />;
}

"use client";
import { Menu, Trash2 } from "lucide-react";
import { Button } from "../ui";
import { LanguageToggle, useText } from "../language";
import { ThemeToggle } from "../theme-toggle";
import { navigation, type Page } from "./sidebar";

/**
 * Page header. Desktop shows the title plus actions; on narrow screens only the drawer
 * toggle and the centered title remain, because clear-chat, theme and language live
 * inside the mobile sheet.
 */
export function Topbar({
  page,
  connected,
  onOpenDrawer,
  onClearChat,
}: {
  page: Page;
  connected: boolean;
  onOpenDrawer: () => void;
  onClearChat: () => void;
}) {
  const t = useText();
  const current = navigation.find((item) => item.id === page) ?? navigation[0];
  return (
    <header className="relative flex min-h-16 shrink-0 items-center justify-center gap-3 px-4 py-2 min-[760px]:min-h-[72px] min-[760px]:justify-between min-[760px]:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          className="absolute top-1/2 left-4 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-ink transition-colors hover:bg-surface-2 outline-none focus-visible:ring-2 focus-visible:ring-accent/60 min-[760px]:hidden"
          aria-label={t("打开菜单", "Open menu")}
          onClick={onOpenDrawer}
        >
          <Menu size={20} />
        </button>
        <h1 className="truncate text-base font-medium tracking-[-0.01em] min-[760px]:text-lg">
          {t(current.label, current.english)}
        </h1>
      </div>
      <div className="absolute top-1/2 right-4 flex -translate-y-1/2 items-center gap-1 min-[760px]:static min-[760px]:translate-y-0">
        {!connected && (
          <span
            className="flex items-center gap-1.5 text-[11px] text-muted"
            role="status"
          >
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-warn" />
            <span className="sr-only">{t("正在重连", "Reconnecting")}</span>
          </span>
        )}
        {page === "chat" && (
          <Button
            variant="ghost"
            size="sm"
            className="hidden min-[760px]:inline-flex"
            onClick={onClearChat}
          >
            <Trash2 size={15} />
            <span>{t("清空对话", "Clear chat")}</span>
          </Button>
        )}
        <span className="hidden min-[760px]:contents">
          <ThemeToggle />
          <LanguageToggle />
        </span>
      </div>
    </header>
  );
}

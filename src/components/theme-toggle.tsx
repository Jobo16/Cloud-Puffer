"use client";
import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/cn";
import type { SiteLanguage } from "@/lib/site-language";
import { useLanguage, useText } from "./language";

const STORAGE_KEY = "cloud-puffer-theme";
const SYNC_EVENT = "cloud-puffer:theme";

// 真值只存在 <html data-theme> 里；多个入口同时挂载时靠事件互相通知
function isDark() {
  return document.documentElement.dataset.theme === "dark";
}
function subscribe(onChange: () => void) {
  // 没手动选过时跟随系统；选过就固定
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const onSystemChange = (event: MediaQueryListEvent) => {
    try {
      if (localStorage.getItem(STORAGE_KEY)) return;
    } catch {
      // 隐私模式下读不到 localStorage，按未选择处理
    }
    document.documentElement.dataset.theme = event.matches ? "dark" : "light";
    onChange();
  };
  window.addEventListener(SYNC_EVENT, onChange);
  media.addEventListener("change", onSystemChange);
  return () => {
    window.removeEventListener(SYNC_EVENT, onChange);
    media.removeEventListener("change", onSystemChange);
  };
}

function useTheme() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);
  const toggle = () => {
    const next = isDark() ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // 存不下也能切换，只是刷新后回到系统偏好
    }
    window.dispatchEvent(new Event(SYNC_EVENT));
  };
  return { dark, toggle };
}

export function ThemeToggle({
  className,
  language: override,
}: {
  className?: string;
  language?: SiteLanguage;
}) {
  const { toggle } = useTheme();
  const language = useLanguage();
  const label =
    (override ?? language) === "en"
      ? "Switch light / dark theme"
      : "切换深色 / 浅色模式";
  return (
    <button
      type="button"
      className={cn(
        "inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/50",
        className,
      )}
      onClick={toggle}
      aria-label={label}
      title={label}
    >
      <Moon className="theme-icon-moon h-[17px] w-[17px]" />
      <Sun className="theme-icon-sun h-[17px] w-[17px]" />
    </button>
  );
}

// 菜单行里没有图标位置，写成一句动作更直接
export function ThemeRow({ className }: { className?: string }) {
  const { dark, toggle } = useTheme();
  const t = useText();
  return (
    <button
      type="button"
      className={cn(
        "flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-ink",
        className,
      )}
      onClick={toggle}
      aria-pressed={dark}
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
      <span>
        {dark
          ? t("切到浅色", "Switch to light")
          : t("切到深色", "Switch to dark")}
      </span>
    </button>
  );
}

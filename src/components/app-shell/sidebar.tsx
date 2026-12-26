"use client";
import Link from "next/link";
import {
  Brain,
  ListTodo,
  MessageCircle,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { Dialog } from "@base-ui/react/dialog";
import type { AppState } from "@/server/state";
import { cn } from "@/lib/cn";
import { AccountMenu } from "../account-menu";
import { Mark } from "../brand";
import { LanguageToggle, useLanguage, useText } from "../language";
import { ThemeRow } from "../theme-toggle";

export type Page = "chat" | "tasks" | "memories" | "assistant";

// 按发生的频率排：每天用的在前，一个月动一次的在后
export const navigation = [
  { id: "chat", label: "对话", english: "Chat", icon: MessageCircle },
  { id: "tasks", label: "事项", english: "Tasks", icon: ListTodo },
  { id: "memories", label: "记忆", english: "Memory", icon: Brain },
  {
    id: "assistant",
    label: "助手",
    english: "Assistant",
    icon: SlidersHorizontal,
  },
] as const;

type SidebarProps = {
  page: Page;
  pendingCount: number;
  onNavigate: (page: Page) => void;
  onClearChat: () => void;
  user: { name: string; email: string };
  quota: AppState["quota"];
  onError: (message: string) => void;
};

const actionClass =
  "flex min-h-10 w-full items-center justify-start gap-3 rounded-lg px-3 py-2 text-left text-sm text-muted transition-colors hover:bg-surface-2 hover:text-ink";

// 导航、底部动作和账号入口在桌面侧栏与手机抽屉里共用同一份内容。
function SidebarContent({
  page,
  pendingCount,
  onNavigate,
  onClearChat,
  user,
  quota,
  onError,
}: SidebarProps) {
  const t = useText();
  return (
    <>
      <nav
        aria-label={t("主导航", "Main navigation")}
        className="flex flex-col gap-1"
      >
        {navigation.map(({ id, label, english, icon: Icon }) => {
          const active = page === id;
          const name = t(label, english);
          return (
            <button
              key={id}
              type="button"
              aria-label={name}
              title={name}
              aria-current={active ? "page" : undefined}
              onClick={() => onNavigate(id)}
              className={cn(
                "flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent/60",
                active
                  ? "bg-accent-soft font-medium text-accent"
                  : "text-muted hover:bg-surface-2 hover:text-ink",
              )}
            >
              <Icon size={18} />
              <span>{name}</span>
              {id === "tasks" && pendingCount > 0 && (
                <span
                  className={cn(
                    "ml-auto rounded-full px-2 py-0.5 text-[11px] leading-4 font-medium tabular-nums",
                    active
                      ? "bg-surface-1 text-accent"
                      : "bg-surface-2 text-muted",
                  )}
                >
                  {pendingCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
      <div className="mt-auto flex flex-col gap-2 pt-4">
        <div className="flex flex-col gap-0.5 border-b border-line pb-3">
          <button type="button" onClick={onClearChat} className={actionClass}>
            <Trash2 size={17} />
            <span>{t("清空对话", "Clear chat")}</span>
          </button>
          <ThemeRow className={actionClass} />
          <LanguageToggle className={actionClass} />
        </div>
        <AccountMenu
          user={user}
          quota={quota}
          direction="up"
          onError={onError}
        />
      </div>
    </>
  );
}

/** Fixed desktop sidebar. Hidden below 760px, where MobileSidebar takes over. */
export function Sidebar(props: SidebarProps) {
  const language = useLanguage();
  return (
    <aside className="hidden w-[212px] shrink-0 flex-col rounded-panel border border-line bg-surface-1 p-3 min-[760px]:flex">
      <Link
        className="flex items-center gap-2.5 px-3 pt-2 pb-6 text-base font-semibold tracking-[-0.01em] text-ink"
        href={language === "en" ? "/en" : "/"}
      >
        <Mark />
        <span>Cloud Puffer</span>
      </Link>
      <SidebarContent {...props} />
    </aside>
  );
}

/** Slide-over navigation sheet for narrow screens. Base UI Dialog traps focus and closes on Escape. */
export function MobileSidebar({
  open,
  onClose,
  ...props
}: SidebarProps & { open: boolean; onClose: () => void }) {
  const t = useText();
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/45 transition-opacity duration-200 data-[starting-style]:opacity-0 data-[ending-style]:opacity-0" />
        <Dialog.Popup className="fixed inset-y-0 left-0 z-50 flex h-dvh w-[min(84vw,330px)] flex-col rounded-r-panel border-r border-line bg-surface-1 px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] outline-none transition-transform duration-200 ease-out data-[starting-style]:-translate-x-full data-[ending-style]:-translate-x-full">
          <Dialog.Close
            className="absolute top-4 right-4 grid h-8 w-8 place-items-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-ink"
            aria-label={t("关闭菜单", "Close menu")}
          >
            <X size={18} />
          </Dialog.Close>
          <Dialog.Title className="flex items-center gap-2.5 px-3 pb-6 text-base font-semibold tracking-[-0.01em] text-ink">
            <Mark />
            <span>Cloud Puffer</span>
          </Dialog.Title>
          <SidebarContent {...props} />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

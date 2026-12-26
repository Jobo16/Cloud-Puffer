"use client";
import { useState } from "react";
import { Menu } from "@base-ui/react/menu";
import {
  ArrowUpRight,
  AtSign,
  KeyRound,
  LogOut,
  MoreHorizontal,
} from "lucide-react";
import type { AppState } from "@/server/state";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/cn";
import { Button, DialogBox, Field, Input } from "./ui";
import { useLanguage, useText } from "./language";

const repository = "https://github.com/Jobo16/Cloud-Puffer";

// 身份、用量和账号动作都收在这一个浮层里，不需要为它们再开一页。
export function AccountMenu({
  user,
  quota,
  direction = "up",
  compact = false,
  className,
  onError,
}: {
  user: { name: string; email: string };
  quota: AppState["quota"];
  direction?: "up" | "down";
  compact?: boolean;
  className?: string;
  onError: (message: string) => void;
}) {
  const t = useText();
  const language = useLanguage();
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const percent = quota.limit
    ? Math.min(100, Math.round((quota.used / quota.limit) * 100))
    : 0;
  const initials = user.name.slice(0, 1).toUpperCase();

  return (
    <div className={cn("relative", className)}>
      <Menu.Root>
        <Menu.Trigger
          aria-label={
            compact
              ? t(`${user.name} 的账号`, `${user.name}'s account`)
              : undefined
          }
          title={compact ? user.name : undefined}
          className={cn(
            "flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors outline-none hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-accent/50",
            compact && "justify-center",
          )}
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent">
            {initials}
          </span>
          {!compact && (
            <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
              {user.name}
            </span>
          )}
          {!compact && <MoreHorizontal size={16} className="shrink-0 text-muted" />}
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner
            side={direction === "up" ? "top" : "bottom"}
            align="start"
            sideOffset={8}
            className="z-50"
          >
            <Menu.Popup
              aria-label={t("账号", "Account")}
              className="w-[268px] rounded-panel border border-line bg-surface-1 p-1.5 shadow-[0_18px_48px_-18px_rgb(0_0_0/0.5)] outline-none"
            >
              <div className="flex items-center gap-3 px-2.5 py-2">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent">
                  {initials}
                </span>
                <div className="min-w-0">
                  <strong className="block truncate text-sm font-medium text-ink">
                    {user.name}
                  </strong>
                  <span className="block truncate text-xs text-muted">
                    {user.email}
                  </span>
                </div>
              </div>
              <div className="mx-1 my-1.5 h-px bg-line" />
              <div className="px-2.5 py-1.5">
                <div className="flex items-center justify-between text-xs text-muted">
                  <span>{t("今日积分", "Today's points")}</span>
                  <span className="tabular-nums">
                    <strong className="font-semibold text-ink">{quota.used}</strong>{" "}
                    / {quota.limit}
                  </span>
                </div>
                <div
                  className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-3"
                  role="progressbar"
                  aria-label={t("今日积分用量", "Today's points used")}
                  aria-valuenow={quota.used}
                  aria-valuemin={0}
                  aria-valuemax={quota.limit}
                >
                  <div
                    className="h-full rounded-full bg-accent transition-[width]"
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>
              <div className="mx-1 my-1.5 h-px bg-line" />
              <Menu.Item
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink outline-none transition-colors data-[highlighted]:bg-surface-2"
                onClick={() => {
                  setError("");
                  setPasswordOpen(true);
                }}
              >
                <KeyRound size={16} className="text-muted" />
                {t("修改密码", "Change password")}
              </Menu.Item>
              <Menu.LinkItem
                href={repository}
                target="_blank"
                rel="noopener noreferrer"
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink outline-none transition-colors data-[highlighted]:bg-surface-2"
              >
                <ArrowUpRight size={16} className="text-muted" />
                {t("关于与代码", "About and source")}
                <span className="ml-auto text-[11px] text-faint">GitHub</span>
              </Menu.LinkItem>
              <Menu.LinkItem
                href="https://jobo.ink"
                target="_blank"
                rel="noopener noreferrer"
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink outline-none transition-colors data-[highlighted]:bg-surface-2"
              >
                <AtSign size={16} className="text-muted" />
                {t("联系作者", "Contact the maintainer")}
                <span className="ml-auto text-[11px] text-faint">jobo.ink</span>
              </Menu.LinkItem>
              <div className="mx-1 my-1.5 h-px bg-line" />
              <Menu.Item
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-danger outline-none transition-colors data-[highlighted]:bg-danger-soft"
                onClick={async () => {
                  const result = await authClient.signOut();
                  if (result.error)
                    onError(
                      t(
                        "退出失败，请重试。",
                        "Could not sign out. Please try again.",
                      ),
                    );
                  else window.location.assign(language === "en" ? "/en" : "/");
                }}
              >
                <LogOut size={16} />
                {t("退出登录", "Sign out")}
              </Menu.Item>
              <p className="px-2.5 pt-2 pb-1 text-[11px] text-faint">
                {t("开发预览版", "Development preview")}
              </p>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      {passwordOpen && (
        <DialogBox
          title={t("修改密码", "Change password")}
          description={t(
            "更新后，其他设备需要重新登录。",
            "Other devices will need to sign in again.",
          )}
          onClose={() => {
            if (!busy) setPasswordOpen(false);
          }}
        >
          <form
            className="flex flex-col gap-3.5"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setError("");
              try {
                const result = await authClient.changePassword({
                  currentPassword: oldPassword,
                  newPassword,
                  revokeOtherSessions: true,
                });
                if (result.error)
                  setError(
                    t(
                      "修改失败，请检查当前密码后重试。",
                      "Could not change your password. Check the current password and try again.",
                    ),
                  );
                else {
                  setPasswordOpen(false);
                  setOldPassword("");
                  setNewPassword("");
                }
              } catch {
                setError(
                  t(
                    "连接失败，请稍后重试。",
                    "Connection failed. Please try again later.",
                  ),
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            <Field label={t("当前密码", "Current password")}>
              <Input
                type="password"
                autoComplete="current-password"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                required
              />
            </Field>
            <Field label={t("新密码", "New password")}>
              <Input
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={10}
                maxLength={128}
                required
              />
            </Field>
            {error && (
              <p
                role="alert"
                className="rounded-lg bg-danger-soft px-3 py-2 text-xs leading-relaxed text-danger"
              >
                {error}
              </p>
            )}
            <Button variant="primary" disabled={busy} type="submit">
              {busy
                ? t("更新中…", "Updating…")
                : t("更新密码", "Update password")}
            </Button>
          </form>
        </DialogBox>
      )}
    </div>
  );
}

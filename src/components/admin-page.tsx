"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";
import { Button, Card, EmptyState, Field, Input } from "@/components/ui/index";
import { LanguageToggle, useLanguage, useText } from "./language";
import type { SiteLanguage } from "@/lib/site-language";
import { localizeError } from "@/lib/client-copy";

type Account = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  dailyPointLimit: number | null;
  pointLimit: number;
  usedPoints: number;
};
type Listing = { total: number; users: Account[] };

async function adminApi<T>(
  method: "GET" | "PATCH",
  search = "",
  body?: unknown,
  language: SiteLanguage = "zh",
) {
  const response = await fetch(
    `/api/admin${search ? `?search=${encodeURIComponent(search)}` : ""}`,
    {
      method,
      cache: "no-store",
      credentials: "same-origin",
      headers:
        body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    },
  );
  if (response.status === 401) {
    window.location.assign(`${language === "en" ? "/en" : ""}/?auth=login`);
    throw new Error(
      language === "en" ? "Please sign in again." : "请重新登录。",
    );
  }
  const data = await response.json();
  if (!response.ok) throw new Error(localizeError(data, language));
  return data as T;
}

function UserRow({
  account,
  onSaved,
}: {
  account: Account;
  onSaved: () => Promise<void>;
}) {
  const t = useText();
  const language = useLanguage();
  const [value, setValue] = useState(account.dailyPointLimit?.toString() ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const current = account.dailyPointLimit?.toString() ?? "";
  async function save() {
    setSaving(true);
    setError("");
    try {
      await adminApi(
        "PATCH",
        "",
        {
          userId: account.id,
          dailyPointLimit: value === "" ? null : Number(value),
        },
        language,
      );
      await onSaved();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : t("保存失败，请重试。", "Could not save. Please try again."),
      );
    } finally {
      setSaving(false);
    }
  }
  return (
    <Card className="flex flex-col gap-3 p-4 lg:grid lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:items-end">
      <div className="grid min-w-0 gap-0.5">
        <strong className="truncate text-sm font-medium text-ink">
          {account.name}
        </strong>
        <span className="text-sm wrap-anywhere text-muted">{account.email}</span>
      </div>
      <span className="text-sm text-muted lg:pb-2">
        {t("今日", "Today")} {account.usedPoints} / {account.pointLimit}{" "}
        {t("分", "points")}
      </span>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <Field
          className="sm:w-[220px]"
          label={t(
            "每日额度（空为默认，0 暂停对话）",
            "Daily limit (blank for default, 0 to pause chat)",
          )}
        >
          <Input
            type="number"
            min={0}
            max={1000000}
            step={1}
            value={value}
            placeholder={t("默认额度", "Default limit")}
            onChange={(event) => setValue(event.target.value)}
          />
        </Field>
        <Button
          className="shrink-0"
          disabled={
            saving ||
            value === current ||
            (value !== "" &&
              (!Number.isInteger(Number(value)) ||
                Number(value) < 0 ||
                Number(value) > 1000000))
          }
          onClick={save}
        >
          {saving ? t("保存中…", "Saving…") : t("保存", "Save")}
        </Button>
      </div>
      {error && (
        <p
          className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger lg:col-span-3"
          role="alert"
        >
          {error}
        </p>
      )}
    </Card>
  );
}

export function AdminPage({ initial }: { initial: Listing }) {
  const t = useText();
  const language = useLanguage();
  const [listing, setListing] = useState(initial);
  const [search, setSearch] = useState("");
  const [applied, setApplied] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function load(query: string) {
    setLoading(true);
    setError("");
    try {
      setListing(await adminApi<Listing>("GET", query, undefined, language));
      setApplied(query);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : t("加载失败，请重试。", "Could not load. Please try again."),
      );
    } finally {
      setLoading(false);
    }
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    void load(search);
  }
  return (
    <main className="min-h-dvh bg-canvas px-4 py-8 sm:px-6">
      <div className="mx-auto flex w-full max-w-[760px] flex-col gap-5">
        <header className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <Link
              className="inline-flex items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-ink"
              href="/app"
            >
              <ArrowLeft size={18} /> {t("返回工作区", "Back to workspace")}
            </Link>
            <LanguageToggle />
          </div>
          <h1 className="text-2xl font-medium tracking-[-0.025em] text-ink">
            {t("后台管理", "Admin")}
          </h1>
        </header>
        <Card className="flex items-center justify-between gap-3 px-4 py-3">
          <span className="text-sm text-muted">
            {t("账号总数", "Accounts")}
          </span>
          <strong className="text-base font-medium text-ink">
            {listing?.total ?? "—"}
          </strong>
        </Card>
        <form className="flex items-center gap-2" onSubmit={submit}>
          <Input
            type="search"
            aria-label={t("搜索邮箱", "Search email")}
            placeholder={t("搜索邮箱", "Search email")}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            maxLength={100}
          />
          <Button className="shrink-0" type="submit" disabled={loading}>
            <Search size={16} /> {t("搜索", "Search")}
          </Button>
        </form>
        {error && (
          <p
            className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger"
            role="alert"
          >
            {error}
          </p>
        )}
        <div className="flex flex-col gap-2">
          {listing.users.length === 0 ? (
            <EmptyState title={t("没有找到账号。", "No accounts found.")} />
          ) : (
            listing.users.map((account) => (
              <UserRow
                key={`${account.id}:${account.dailyPointLimit}`}
                account={account}
                onSaved={() => load(applied)}
              />
            ))
          )}
        </div>
        {!applied && listing.total > listing.users.length && (
          <p className="text-sm text-muted">
            {t(
              "只显示最近 50 个账号。可按邮箱搜索其他账号。",
              "Showing the 50 most recent accounts. Search by email to find others.",
            )}
          </p>
        )}
      </div>
    </main>
  );
}

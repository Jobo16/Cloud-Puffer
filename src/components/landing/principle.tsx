"use client";
import { useState } from "react";
import { Laptop, MessageCircle, Monitor, Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";
import type { LandingCopy, PrincipleMode } from "./copy";

const icons = {
  web: Monitor,
  wechat: MessageCircle,
  cloud: Sparkles,
  local: Laptop,
} as const;

function Node({
  label,
  icon: iconKey,
  active,
}: {
  label: string;
  icon: keyof typeof icons;
  active: boolean;
}) {
  const Icon = icons[iconKey];
  return (
    <div
      className={cn(
        "flex items-center gap-2.5 rounded-card border px-3.5 py-3 text-sm transition-colors",
        active
          ? "border-ink bg-ink text-[var(--t-canvas)]"
          : "border-line bg-surface-2/60 text-muted",
      )}
    >
      <Icon size={16} aria-hidden="true" className="shrink-0" />
      <span className="min-w-0 truncate">{label}</span>
    </div>
  );
}

/** UI-designed principle diagram: entries, one shared conversation, and runtime. */
export function Principle({ c }: { c: LandingCopy }) {
  const [active, setActive] = useState<PrincipleMode["id"]>("web");
  const mode = c.principleModes.find((m) => m.id === active) ?? c.principleModes[0];
  const entries = c.principleModes.filter((m) => m.id === "web" || m.id === "wechat");
  const runtimes = c.principleModes.filter((m) => m.id === "cloud" || m.id === "local");

  return (
    <section
      aria-labelledby="principle-title"
      className="border-t border-line bg-surface-2/40"
    >
      <div className="mx-auto max-w-[1080px] px-4 py-14 sm:px-6 sm:py-16">
        <h2
          id="principle-title"
          className="text-[clamp(1.35rem,2.6vw,1.9rem)] leading-[1.2] font-medium tracking-[-0.025em] text-ink"
        >
          {c.principleTitle}
        </h2>
        <p className="mt-3 max-w-[40rem] text-sm leading-[1.85] text-pretty text-muted">
          {c.principleBody}
        </p>

        <div className="mt-8 rounded-panel border border-line bg-surface-1 p-5 sm:p-7">
          <div
            role="tablist"
            aria-label={c.principleTitle}
            className="flex flex-wrap items-center gap-1 rounded-xl border border-line bg-surface-2 p-1"
          >
            {c.principleModes.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active === item.id}
                onClick={() => setActive(item.id)}
                className={cn(
                  "cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent/50 sm:px-4 sm:text-sm",
                  active === item.id
                    ? "bg-surface-1 text-ink shadow-sm"
                    : "text-muted hover:text-ink",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted sm:text-sm">
            {mode.detail}
          </p>

          <div className="mt-7 grid items-center gap-4 md:grid-cols-[minmax(0,0.8fr)_auto_minmax(0,1.15fr)_auto_minmax(0,0.9fr)] md:gap-3">
            <div>
              <p className="mb-2 text-[11px] font-medium tracking-[0.08em] text-faint uppercase">
                {c.principleSource}
              </p>
              <div className="flex flex-col gap-2">
                {entries.map((entry) => (
                  <Node
                    key={entry.id}
                    label={entry.label}
                    icon={entry.id}
                    active={active === entry.id}
                  />
                ))}
              </div>
            </div>
            <div className="hidden h-px border-t border-dashed border-line-strong md:block md:w-8" />
            <div>
              <p className="mb-2 text-[11px] font-medium tracking-[0.08em] text-faint uppercase">
                {c.principleHub}
              </p>
              <div className="rounded-card border-[1.5px] border-ink bg-surface-2/80 p-4 text-sm font-medium text-ink">
                {c.principleHub}
                <p className="mt-1.5 text-xs font-normal text-muted">
                  {c.principleStore}
                </p>
              </div>
            </div>
            <div className="hidden h-px border-t border-dashed border-line-strong md:block md:w-8" />
            <div>
              <p className="mb-2 text-[11px] font-medium tracking-[0.08em] text-faint uppercase">
                {c.principleRuntime}
              </p>
              <div className="flex flex-col gap-2">
                {runtimes.map((item) => (
                  <Node
                    key={item.id}
                    label={item.label}
                    icon={item.id}
                    active={active === item.id}
                  />
                ))}
              </div>
            </div>
          </div>

          <p className="mt-7 border-t border-line pt-4 text-xs text-muted">
            {c.principleFooter}
          </p>
        </div>
      </div>
    </section>
  );
}

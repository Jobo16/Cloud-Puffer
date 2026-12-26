"use client";
import { useState } from "react";
import {
  Brain,
  Check,
  CircleCheck,
  ListTodo,
  LoaderCircle,
  MessageSquare,
  SlidersHorizontal,
} from "lucide-react";
import { cn } from "@/lib/cn";
import type { LandingCopy, ShowcaseTab } from "./copy";

const tabIcons = {
  chat: MessageSquare,
  tasks: ListTodo,
  memory: Brain,
  assistant: SlidersHorizontal,
} as const;

/** The mock app chrome shared by every showcase tab. */
function WindowChrome({
  c,
  active,
  onSelect,
}: {
  c: LandingCopy;
  active: ShowcaseTab["id"];
  onSelect: (id: ShowcaseTab["id"]) => void;
}) {
  return (
    <div className="flex items-center gap-2 border-b border-line bg-surface-2 px-3 py-2.5 sm:px-4">
      <span className="flex gap-1.5" aria-hidden="true">
        <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
        <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
        <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
      </span>
      <span className="ml-2 hidden text-xs font-medium text-muted sm:inline">
        {c.previewName}
      </span>
      <div
        role="tablist"
        aria-label={c.showcaseKicker}
        className="ml-auto flex items-center gap-0.5 rounded-lg bg-surface-1 p-0.5"
      >
        {c.showcaseTabs.map((tab) => {
          const Icon = tabIcons[tab.id];
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active === tab.id}
              onClick={() => onSelect(tab.id)}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent/50 sm:px-2.5 sm:text-xs",
                active === tab.id
                  ? "bg-surface-2 text-ink"
                  : "text-muted hover:text-ink",
              )}
            >
              <Icon size={13} aria-hidden="true" className="hidden sm:block" />
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ChatPane({ c }: { c: LandingCopy }) {
  return (
    <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
      <p className="max-w-[85%] self-end rounded-xl rounded-br-[4px] bg-bubble px-3.5 py-2 text-[13px] leading-relaxed text-ink">
        {c.demoUser}
      </p>
      <div className="flex flex-col gap-2">
        <p className="max-w-[92%] text-[13px] leading-relaxed text-ink">
          {c.demoReply}
        </p>
        <div className="flex max-w-[92%] items-center gap-3 self-start rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-[13px]">
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 shrink-0 rounded-full border-[1.5px] border-line-strong"
          />
          <span className="min-w-0 flex-1 text-ink">{c.demoTask}</span>
          <span className="shrink-0 text-[10px] tracking-[0.08em] text-faint uppercase">
            {c.demoTag}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-chip px-2.5 py-1 text-[11px] text-muted">
            <Check size={12} aria-hidden="true" className="text-ok" />
            {c.demoSummary}
          </span>
        </div>
        <p className="flex items-center gap-2 text-xs text-muted">
          <LoaderCircle
            size={13}
            aria-hidden="true"
            className="animate-spin text-accent"
          />
          <span className="min-w-0 truncate">{c.demoLive}</span>
        </p>
      </div>
      <div className="mt-auto flex items-center gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2 text-xs text-faint">
        <span className="min-w-0 flex-1 truncate">
          Message {c.brand}…
        </span>
        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-accent text-accent-ink">
          <span aria-hidden="true" className="text-[11px] leading-none">
            ↑
          </span>
        </span>
      </div>
    </div>
  );
}

function TasksPane({ c }: { c: LandingCopy }) {
  const rows = [
    { title: c.demoTask, tag: c.demoTag, done: false },
    { title: c.demoMemory, tag: c.demoMemoryTag, done: true },
  ];
  return (
    <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-ink">{c.showcaseTabs[1].title}</h3>
        <span className="rounded-lg bg-accent px-2.5 py-1 text-[11px] font-medium text-accent-ink">
          + {c.demoTag}
        </span>
      </div>
      <div className="flex flex-col gap-2">
        {rows.map((row) => (
          <div
            key={row.title}
            className="flex items-center gap-3 rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-[13px]"
          >
            <span
              aria-hidden="true"
              className={cn(
                "grid h-4 w-4 shrink-0 place-items-center rounded-full border-[1.5px]",
                row.done
                  ? "border-ok bg-ok text-white"
                  : "border-line-strong",
              )}
            >
              {row.done && <Check size={10} />}
            </span>
            <span
              className={cn(
                "min-w-0 flex-1 truncate",
                row.done ? "text-muted line-through" : "text-ink",
              )}
            >
              {row.title}
            </span>
            <span className="shrink-0 text-[10px] tracking-[0.08em] text-faint uppercase">
              {row.tag}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-auto text-xs leading-relaxed text-muted">
        {c.showcaseTabs[1].caption}
      </p>
    </div>
  );
}

function MemoryPane({ c }: { c: LandingCopy }) {
  return (
    <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
      <div className="flex items-center gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2 text-xs text-faint">
        <span className="min-w-0 flex-1">query</span>
        <span className="rounded-md bg-surface-3 px-1.5 py-0.5 text-[10px] text-muted">
          ⌘K
        </span>
      </div>
      <div className="flex items-center gap-3 rounded-xl border border-line bg-surface-2 px-3.5 py-3 text-[13px]">
        <Brain size={15} aria-hidden="true" className="shrink-0 text-accent" />
        <span className="min-w-0 flex-1 text-ink">{c.demoMemory}</span>
        <span className="shrink-0 text-[10px] tracking-[0.08em] text-faint uppercase">
          {c.demoMemoryTag}
        </span>
      </div>
      <p className="text-xs leading-relaxed text-muted">
        {c.showcaseTabs[2].body}
      </p>
    </div>
  );
}

function AssistantPane({ c }: { c: LandingCopy }) {
  return (
    <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
      <h3 className="text-sm font-medium text-ink">{c.demoAssistantTitle}</h3>
      <p className="text-xs leading-relaxed text-muted">{c.demoAssistantHint}</p>
      <div className="flex flex-col gap-2">
        {c.demoSwitches.map((label, index) => (
          <div
            key={label}
            className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-[13px]"
          >
            <span className="text-ink">{label}</span>
            <span
              aria-hidden="true"
              className={cn(
                "relative inline-flex h-4.5 w-8 shrink-0 items-center rounded-full",
                index === 1 ? "bg-surface-3" : "bg-accent",
              )}
            >
              <span
                className={cn(
                  "block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform",
                  index === 1 ? "translate-x-0.5" : "translate-x-[17px]",
                )}
              />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Sidebar({ c, active }: { c: LandingCopy; active: ShowcaseTab["id"] }) {
  return (
    <aside className="hidden w-36 shrink-0 flex-col gap-0.5 border-r border-line bg-surface-2/60 p-2.5 sm:flex">
      <span className="mb-2 flex items-center gap-2 px-1.5 text-xs font-semibold text-ink">
        <span className="h-4 w-4 rounded-[28%] bg-accent" aria-hidden="true" />
        {c.brand}
      </span>
      {c.showcaseTabs.map((tab) => {
        const Icon = tabIcons[tab.id];
        return (
          <span
            key={tab.id}
            className={cn(
              "flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs",
              active === tab.id
                ? "bg-surface-1 font-medium text-ink"
                : "text-muted",
            )}
          >
            <Icon size={14} aria-hidden="true" />
            {tab.label}
          </span>
        );
      })}
    </aside>
  );
}

function Pane({ id, c }: { id: ShowcaseTab["id"]; c: LandingCopy }) {
  if (id === "tasks") return <TasksPane c={c} />;
  if (id === "memory") return <MemoryPane c={c} />;
  if (id === "assistant") return <AssistantPane c={c} />;
  return <ChatPane c={c} />;
}

/** A large product window with tabs, used in the hero and the showcase section. */
export function ProductWindow({
  c,
  active,
  onSelect,
  className,
  caption,
}: {
  c: LandingCopy;
  active: ShowcaseTab["id"];
  onSelect: (id: ShowcaseTab["id"]) => void;
  className?: string;
  caption?: boolean;
}) {
  const tab = c.showcaseTabs.find((entry) => entry.id === active) ?? c.showcaseTabs[0];
  return (
    <figure
      aria-label={c.previewLabel}
      className={cn(
        "m-0 overflow-hidden rounded-panel border border-line bg-surface-1 shadow-[0_36px_90px_-50px_rgb(0_0_0/0.6)]",
        className,
      )}
    >
      <WindowChrome c={c} active={active} onSelect={onSelect} />
      <div className="flex min-h-[300px] sm:min-h-[340px]">
        <Sidebar c={c} active={active} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Pane id={active} c={c} />
        </div>
      </div>
      {caption && (
        <figcaption className="flex items-center gap-2 border-t border-line bg-surface-2/60 px-4 py-2.5 text-xs text-muted">
          <CircleCheck size={13} aria-hidden="true" className="text-ok" />
          <span className="min-w-0 truncate">{tab.caption}</span>
        </figcaption>
      )}
    </figure>
  );
}

/** Stateful wrapper so the window can be used without a parent tab state. */
export function InteractiveProductWindow({
  c,
  className,
  caption,
}: {
  c: LandingCopy;
  className?: string;
  caption?: boolean;
}) {
  const [active, setActive] = useState<ShowcaseTab["id"]>("chat");
  return (
    <ProductWindow
      c={c}
      active={active}
      onSelect={setActive}
      className={className}
      caption={caption}
    />
  );
}

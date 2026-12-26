"use client";
import {
  Brain,
  Cloud,
  Laptop,
  ListTodo,
  MessageSquare,
} from "lucide-react";
import { cn } from "@/lib/cn";
import type { LandingCopy } from "./copy";

const blockTone = [
  "bg-block-1 border-block-1/40",
  "bg-block-2 border-block-2/40",
  "bg-block-3 border-block-3/40",
  "bg-block-4 border-block-4/40",
] as const;

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full bg-surface-1/70 px-2 py-0.5 text-[11px] font-medium text-muted">
      {children}
    </span>
  );
}

function ConversationFragment({ c }: { c: LandingCopy }) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <Pill>{c.fragmentWeb}</Pill>
        <span aria-hidden="true" className="text-faint">
          →
        </span>
        <Pill>{c.fragmentWechat}</Pill>
      </div>
      <p className="max-w-[85%] self-end rounded-xl rounded-br-[4px] bg-surface-1 px-3 py-1.5 text-xs leading-relaxed text-ink shadow-sm">
        {c.demoUser}
      </p>
      <p className="text-xs leading-relaxed text-ink/80">{c.demoReply}</p>
    </div>
  );
}

function TasksFragment({ c }: { c: LandingCopy }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2.5 rounded-xl bg-surface-1/80 px-3 py-2 text-xs">
        <ListTodo size={14} aria-hidden="true" className="text-faint" />
        <span className="min-w-0 flex-1 truncate text-ink">{c.demoTask}</span>
        <span className="shrink-0 text-[10px] tracking-[0.08em] text-faint uppercase">
          {c.demoTag}
        </span>
      </div>
      <div className="flex items-center gap-2.5 rounded-xl bg-surface-1/80 px-3 py-2 text-xs">
        <Brain size={14} aria-hidden="true" className="text-faint" />
        <span className="min-w-0 flex-1 truncate text-ink">
          {c.fragmentMemory}
        </span>
        <span className="shrink-0 text-[10px] tracking-[0.08em] text-faint uppercase">
          {c.fragmentMemoryTag}
        </span>
      </div>
    </div>
  );
}

function RuntimeFragment({ c }: { c: LandingCopy }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2.5 rounded-xl border border-accent/30 bg-surface-1/85 px-3 py-2 text-xs">
        <Cloud size={14} aria-hidden="true" className="text-accent" />
        <span className="min-w-0 flex-1 truncate text-ink">
          {c.fragmentCloud}
        </span>
        <span className="shrink-0 text-[10px] text-accent">
          {c.fragmentCloudTag}
        </span>
      </div>
      <div className="flex items-center gap-2.5 rounded-xl bg-surface-1/80 px-3 py-2 text-xs">
        <Laptop size={14} aria-hidden="true" className="text-faint" />
        <span className="min-w-0 flex-1 truncate text-ink">
          {c.fragmentLocal}
        </span>
        <span className="shrink-0 text-[10px] text-faint">
          {c.fragmentLocalTag}
        </span>
      </div>
    </div>
  );
}

function ControlFragment({ c }: { c: LandingCopy }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-1.5">
        {[
          c.fragmentTasksPanel,
          c.fragmentMemoryPanel,
          c.fragmentAssistantPanel,
        ].map((label) => (
          <span
            key={label}
            className="rounded-lg bg-surface-1/80 px-2.5 py-1 text-xs text-ink"
          >
            {label}
          </span>
        ))}
      </div>
      <p className="text-xs leading-relaxed text-ink/70">
        {c.fragmentControlHint}
      </p>
    </div>
  );
}

function fragmentFor(id: LandingCopy["features"][number]["id"], c: LandingCopy) {
  if (id === "conversation") return <ConversationFragment c={c} />;
  if (id === "tasks") return <TasksFragment c={c} />;
  if (id === "runtime") return <RuntimeFragment c={c} />;
  return <ControlFragment c={c} />;
}

const iconFor = {
  conversation: MessageSquare,
  tasks: Brain,
  runtime: Cloud,
  control: ListTodo,
} as const;

/** Capabilities: four saturated colour-blocked cards (Alma-style). */
export function Features({ c }: { c: LandingCopy }) {
  return (
    <section
      id="what"
      aria-labelledby="features-title"
      className="scroll-mt-20 border-t border-line"
    >
      <div className="mx-auto max-w-[1080px] px-4 py-14 sm:px-6 sm:py-16">
        <h2
          id="features-title"
          className="text-[clamp(1.35rem,2.6vw,1.9rem)] leading-[1.2] font-medium tracking-[-0.025em] text-ink"
        >
          {c.featuresTitle}
        </h2>
        <div className="mt-8 grid gap-4 sm:gap-5 md:grid-cols-2">
          {c.features.map((feature, index) => {
            const Icon = iconFor[feature.id];
            return (
              <article
                key={feature.id}
                className={cn(
                  "flex flex-col gap-4 rounded-panel border p-5 sm:p-6",
                  blockTone[index % blockTone.length],
                )}
              >
                <div className="flex items-center gap-3">
                  <span className="grid h-8 w-8 place-items-center rounded-xl bg-surface-1/80 text-ink">
                    <Icon size={16} aria-hidden="true" />
                  </span>
                  <span className="text-[11px] font-semibold tracking-[0.12em] text-ink/60">
                    {feature.step}
                  </span>
                  <span className="ml-auto rounded-full bg-surface-1/80 px-2.5 py-1 text-[11px] font-medium text-ink/70">
                    {feature.label}
                  </span>
                </div>
                <div className="min-w-0">
                  <h3 className="text-lg leading-snug font-medium tracking-[-0.015em] text-ink">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-pretty text-ink/75">
                    {feature.body}
                  </p>
                </div>
                <div className="mt-auto rounded-card bg-surface-1/50 p-3.5 backdrop-blur-sm">
                  {fragmentFor(feature.id, c)}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

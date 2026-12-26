"use client";
import { Brain, Cloud, Laptop, ListTodo } from "lucide-react";
import { Card } from "@/components/ui";
import type { LandingCopy } from "./copy";

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full bg-chip px-2 py-0.5 text-[11px] font-medium text-muted">
      {children}
    </span>
  );
}

/** Small UI fragment for the shared-conversation claim. */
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
      <p className="max-w-[85%] self-end rounded-xl rounded-br-[4px] bg-bubble px-3 py-1.5 text-xs leading-relaxed text-ink">
        {c.demoUser}
      </p>
      <p className="text-xs leading-relaxed text-muted">{c.demoReply}</p>
    </div>
  );
}

/** Task + memory cards, matching the workspace records view. */
function TasksFragment({ c }: { c: LandingCopy }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2.5 rounded-xl border border-line bg-surface-2 px-3 py-2 text-xs">
        <ListTodo size={14} aria-hidden="true" className="text-faint" />
        <span className="min-w-0 flex-1 truncate text-ink">{c.demoTask}</span>
        <span className="shrink-0 text-[10px] tracking-[0.08em] text-faint uppercase">
          {c.demoTag}
        </span>
      </div>
      <div className="flex items-center gap-2.5 rounded-xl border border-line bg-surface-2 px-3 py-2 text-xs">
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

/** Cloud vs. local choice, drawn as two radio rows. */
function RuntimeFragment({ c }: { c: LandingCopy }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2.5 rounded-xl border border-accent/40 bg-accent-soft px-3 py-2 text-xs">
        <Cloud size={14} aria-hidden="true" className="text-accent" />
        <span className="min-w-0 flex-1 truncate text-ink">
          {c.fragmentCloud}
        </span>
        <span className="shrink-0 text-[10px] text-accent">
          {c.fragmentCloudTag}
        </span>
      </div>
      <div className="flex items-center gap-2.5 rounded-xl border border-line bg-surface-2 px-3 py-2 text-xs">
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

/** Workspace sections the user can open, edit, and delete from. */
function ControlFragment({ c }: { c: LandingCopy }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-1.5">
        {[c.fragmentTasksPanel, c.fragmentMemoryPanel, c.fragmentAssistantPanel].map(
          (label) => (
            <span
              key={label}
              className="rounded-lg border border-line bg-surface-2 px-2.5 py-1 text-xs text-ink"
            >
              {label}
            </span>
          ),
        )}
      </div>
      <p className="text-xs leading-relaxed text-muted">{c.fragmentControlHint}</p>
    </div>
  );
}

function fragmentFor(id: LandingCopy["features"][number]["id"], c: LandingCopy) {
  if (id === "conversation") return <ConversationFragment c={c} />;
  if (id === "tasks") return <TasksFragment c={c} />;
  if (id === "runtime") return <RuntimeFragment c={c} />;
  return <ControlFragment c={c} />;
}

/** Capabilities section: two columns of larger cards, each with a real UI fragment. */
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
          className="text-[clamp(1.3rem,2.4vw,1.75rem)] font-medium tracking-[-0.02em] text-ink"
        >
          {c.featuresTitle}
        </h2>
        <div className="mt-8 grid gap-4 sm:gap-5 md:grid-cols-2">
          {c.features.map((feature) => (
            <Card
              key={feature.id}
              tone="panel"
              className="flex flex-col gap-4 p-5 sm:p-6"
            >
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-[11px] font-medium text-accent">
                {feature.label}
              </span>
              <div className="min-w-0">
                <h3 className="text-base font-medium tracking-[-0.01em] text-ink">
                  {feature.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-pretty text-muted">
                  {feature.body}
                </p>
              </div>
              <div className="mt-auto rounded-card border border-line bg-surface-1 p-3.5">
                {fragmentFor(feature.id, c)}
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

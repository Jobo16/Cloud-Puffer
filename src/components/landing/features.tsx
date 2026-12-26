"use client";
import { Brain, Cloud, ListTodo, MessageSquare } from "lucide-react";
import type { LandingCopy } from "./copy";

const iconFor = {
  conversation: MessageSquare,
  tasks: ListTodo,
  runtime: Cloud,
  control: Brain,
} as const;

/** Capabilities: four clean monochrome cards. */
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
          {c.features.map((feature) => {
            const Icon = iconFor[feature.id];
            return (
              <article
                key={feature.id}
                className="flex flex-col gap-4 rounded-panel border border-line bg-surface-2/40 p-5 sm:p-6"
              >
                <div className="flex items-center gap-3">
                  <span className="grid h-8 w-8 place-items-center rounded-xl border border-line bg-surface-1 text-ink">
                    <Icon size={16} aria-hidden="true" />
                  </span>
                  <span className="text-[11px] font-semibold tracking-[0.12em] text-faint">
                    {feature.step}
                  </span>
                  <span className="ml-auto rounded-full border border-line bg-surface-1 px-2.5 py-1 text-[11px] font-medium text-muted">
                    {feature.label}
                  </span>
                </div>
                <div>
                  <h3 className="text-lg leading-snug font-medium tracking-[-0.015em] text-ink">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-pretty text-muted">
                    {feature.body}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

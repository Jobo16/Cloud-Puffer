"use client";
import { CircleCheck, CircleMinus, Clock } from "lucide-react";
import { Card } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { LandingCopy } from "./copy";

const tones = [
  {
    icon: CircleCheck,
    chip: "bg-ok/10 text-ok",
    ring: "border-ok/25",
  },
  {
    icon: Clock,
    chip: "bg-warn/10 text-warn",
    ring: "border-warn/25",
  },
  {
    icon: CircleMinus,
    chip: "bg-surface-3 text-muted",
    ring: "border-line",
  },
] as const;

/** Progress: implemented / being verified / not available yet. */
export function Status({ c }: { c: LandingCopy }) {
  return (
    <section
      id="status"
      aria-labelledby="status-title"
      className="scroll-mt-20 border-t border-line"
    >
      <div className="mx-auto max-w-[1080px] px-4 py-14 sm:px-6 sm:py-16">
        <h2
          id="status-title"
          className="text-[clamp(1.3rem,2.4vw,1.75rem)] font-medium tracking-[-0.02em] text-ink"
        >
          {c.statusTitle}
        </h2>
        <p className="mt-3 max-w-[34rem] text-sm leading-[1.85] text-pretty text-muted">
          {c.statusIntro}
        </p>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {c.status.map((item, index) => {
            const tone = tones[index] ?? tones[2];
            const Icon = tone.icon;
            return (
              <Card
                key={item.title}
                tone="card"
                className={cn("flex flex-col gap-3 p-5 sm:p-6", tone.ring)}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "grid h-7 w-7 place-items-center rounded-full",
                      tone.chip,
                    )}
                  >
                    <Icon size={15} aria-hidden="true" />
                  </span>
                  <h3 className="text-sm font-medium text-ink">{item.title}</h3>
                </div>
                <p className="text-[13px] leading-[1.85] text-pretty text-muted">
                  {item.body}
                </p>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}

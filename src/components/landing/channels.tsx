"use client";
import { Check, Clock } from "lucide-react";
import { cn } from "@/lib/cn";
import type { LandingCopy } from "./copy";

/** Channel row: what is connected today and what still needs verifying. */
export function Channels({ c }: { c: LandingCopy }) {
  return (
    <section
      aria-labelledby="channels-title"
      className="border-t border-line bg-surface-2/40"
    >
      <div className="mx-auto max-w-[1080px] px-4 py-12 sm:px-6 sm:py-14">
        <h2
          id="channels-title"
          className="text-[clamp(1.2rem,2.1vw,1.5rem)] font-medium tracking-[-0.02em] text-ink"
        >
          {c.channelsTitle}
        </h2>
        <ul className="mt-6 grid list-none gap-2 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {c.channels.map((channel) => (
            <li
              key={channel.name}
              className={cn(
                "flex items-center gap-3 rounded-card border px-3.5 py-3 text-sm",
                channel.verified
                  ? "border-ok/30 bg-ok/8"
                  : "border-line bg-surface-1",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "grid h-7 w-7 shrink-0 place-items-center rounded-full",
                  channel.verified
                    ? "bg-ok/15 text-ok"
                    : "bg-surface-3 text-muted",
                )}
              >
                {channel.verified ? (
                  <Check size={14} />
                ) : (
                  <Clock size={14} />
                )}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-ink">
                  {channel.name}
                </span>
                <span className="block text-xs text-muted">
                  {channel.note}
                </span>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-4 max-w-[46rem] text-xs leading-relaxed text-pretty text-muted">
          {c.channelsNote}
        </p>
      </div>
    </section>
  );
}

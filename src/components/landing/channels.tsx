"use client";
import { Check, Clock } from "lucide-react";
import { Badge } from "@/components/ui";
import type { LandingCopy } from "./copy";

/** Channel row: what can be connected today, with the honest verification note. */
export function Channels({ c }: { c: LandingCopy }) {
  return (
    <section
      aria-labelledby="channels-title"
      className="border-t border-line bg-surface-1/60"
    >
      <div className="mx-auto max-w-[1080px] px-4 py-10 sm:px-6 sm:py-12">
        <h2
          id="channels-title"
          className="text-[clamp(1.15rem,2vw,1.4rem)] font-medium tracking-[-0.02em] text-ink"
        >
          {c.channelsTitle}
        </h2>
        <ul className="mt-4 flex list-none flex-wrap gap-2 p-0">
          {c.channels.map((channel) => (
            <li key={channel.name}>
              <Badge
                tone={channel.verified ? "ok" : "neutral"}
                className="gap-1.5 px-2.5 py-1 text-xs"
              >
                {channel.verified ? (
                  <Check size={12} aria-hidden="true" />
                ) : (
                  <Clock size={12} aria-hidden="true" />
                )}
                {channel.name}
              </Badge>
            </li>
          ))}
        </ul>
        <p className="mt-3 max-w-[44rem] text-sm leading-relaxed text-pretty text-muted">
          {c.channelsNote}
        </p>
      </div>
    </section>
  );
}

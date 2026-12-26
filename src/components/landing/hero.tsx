"use client";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui";
import { repository } from "./copy";
import type { LandingCopy } from "./copy";

/** Hero: big centred headline over a glow, then the product window. */
export function Hero({
  c,
  signedIn,
  onEnter,
}: {
  c: LandingCopy;
  signedIn: boolean;
  onEnter: () => void;
}) {
  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(60% 50% at 50% 0%, var(--t-accent-soft), transparent 70%)",
        }}
      />
      <div className="relative mx-auto flex max-w-[1080px] flex-col items-center px-4 pt-14 pb-10 text-center sm:px-6 sm:pt-20 sm:pb-14">
        <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-1/70 px-3 py-1 text-[11px] font-medium text-muted sm:text-xs">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-ok"
          />
          {c.heroEyebrow}
        </span>
        <h1 className="mt-6 max-w-[16ch] text-[clamp(2.6rem,7vw,4.25rem)] leading-[1.04] font-medium tracking-[-0.035em] text-balance text-ink">
          {c.heroTop}
          <br />
          <span className="text-accent">{c.heroBottom}</span>
        </h1>
        <p className="mt-5 max-w-[34rem] text-[15px] leading-[1.85] text-pretty text-muted sm:mt-6 sm:text-base">
          {c.intro}
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-3 sm:mt-8">
          <Button variant="primary" size="lg" onClick={onEnter}>
            {signedIn ? c.enter : c.start}
          </Button>
          <a
            href={repository}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg text-sm text-muted transition-colors hover:text-ink"
          >
            {c.source}
            <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>
        <ul className="mt-7 flex list-none flex-wrap items-center justify-center gap-x-5 gap-y-1.5 p-0 text-xs text-faint sm:text-[13px]">
          {c.heroMeta.map((item) => (
            <li key={item} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-1 w-1 rounded-full bg-line-strong"
              />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

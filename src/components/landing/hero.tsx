"use client";
import { ArrowUpRight, Check, LoaderCircle } from "lucide-react";
import { Mark } from "@/components/brand";
import { Button } from "@/components/ui";
import { repository, type LandingCopy } from "./copy";

/** Hero: headline + entry actions on the left, a live product slice on the right. */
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
            "radial-gradient(52% 46% at 76% 28%, var(--t-accent-soft), transparent 72%)",
        }}
      />
      <div className="relative mx-auto grid max-w-[1080px] items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[minmax(0,1.06fr)_minmax(0,0.94fr)] lg:gap-14 lg:py-24">
        <div className="min-w-0">
          <h1 className="text-[clamp(2.25rem,5.4vw,3.6rem)] leading-[1.12] font-medium tracking-[-0.03em] text-ink">
            {c.heroTop}
            <br />
            <span className="text-accent">{c.heroBottom}</span>
          </h1>
          <p className="mt-5 max-w-[26rem] text-[15px] leading-[1.9] text-pretty text-muted sm:mt-6">
            {c.intro}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3 sm:mt-8">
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
        </div>
        <figure
          aria-label={c.previewLabel}
          className="m-0 min-w-0 lg:justify-self-end"
        >
          <div className="mx-auto flex w-full max-w-[460px] -rotate-[0.8deg] flex-col gap-4 rounded-panel border border-line bg-surface-1 p-4 shadow-[0_28px_70px_-40px_rgb(0_0_0/0.45)] sm:p-5">
            <div className="flex items-center gap-2 border-b border-line pb-3 text-xs text-muted">
              <Mark />
              <span className="font-medium text-ink">{c.previewName}</span>
              <span className="ml-auto rounded-full bg-chip px-2 py-0.5">
                {c.previewSurface}
              </span>
            </div>
            <div className="flex flex-col gap-3">
              <p className="max-w-[88%] self-end rounded-[14px] rounded-br-[4px] bg-bubble px-3.5 py-2 text-[13px] leading-relaxed text-ink">
                {c.demoUser}
              </p>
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
              <div className="flex flex-wrap items-center gap-2 pt-1">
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
          </div>
        </figure>
      </div>
    </section>
  );
}

"use client";
import { useState } from "react";
import { cn } from "@/lib/cn";
import type { SiteLanguage } from "@/lib/site-language";
import type { LandingCopy, ShowcaseTab } from "./copy";
import { DesktopScreenshot, MobileScreenshot } from "./screenshots";

/** Real product screenshots: switchable desktop pages plus the mobile views. */
export function Showcase({
  language,
  c,
}: {
  language: SiteLanguage;
  c: LandingCopy;
}) {
  const [active, setActive] = useState<ShowcaseTab["id"]>("chat");
  const activeIndex = c.showcaseTabs.findIndex((entry) => entry.id === active);
  const index = activeIndex < 0 ? 0 : activeIndex;
  const tab = c.showcaseTabs[index] ?? c.showcaseTabs[0];

  return (
    <section
      id="interface"
      aria-labelledby="showcase-title"
      className="scroll-mt-20"
    >
      <div className="mx-auto max-w-[1080px] px-4 pb-16 sm:px-6 sm:pb-20">
        <div
          role="tablist"
          aria-label={c.showcaseKicker}
          className="mb-4 flex flex-wrap items-center gap-1 rounded-xl border border-line bg-surface-2 p-1"
        >
          {c.showcaseTabs.map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="tab"
              aria-selected={active === entry.id}
              onClick={() => setActive(entry.id)}
              className={cn(
                "cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent/50 sm:px-4 sm:text-sm",
                active === entry.id
                  ? "bg-surface-1 text-ink shadow-sm"
                  : "text-muted hover:text-ink",
              )}
            >
              {entry.label}
            </button>
          ))}
        </div>

        <div className="hidden sm:block">
          <DesktopScreenshot
            language={language}
            page={active}
            c={c}
            alt={`${c.previewLabel} · ${tab.label}`}
            caption={tab.caption}
            priority={active === "chat"}
          />
        </div>
        <div className="mb-4 sm:hidden">
          <h2 className="text-lg font-medium tracking-[-0.02em] text-ink">
            {c.mobileTitle}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            {c.mobileBody}
          </p>
        </div>
        <div className="flex justify-center sm:hidden">
          <MobileScreenshot
            language={language}
            page={active}
            alt={c.mobileAlt[index]}
            caption={c.mobileCaptions[index]}
          />
        </div>

        <div className="mt-10 grid items-start gap-4 sm:mt-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:gap-10">
          <h2
            id="showcase-title"
            className="text-[clamp(1.35rem,2.6vw,1.9rem)] leading-[1.2] font-medium tracking-[-0.025em] text-ink"
          >
            {tab.title}
          </h2>
          <div className="min-w-0">
            <p className="text-sm leading-[1.85] text-pretty text-muted sm:text-[15px]">
              {tab.body}
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {c.showcaseTabs.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setActive(entry.id)}
                  className={cn(
                    "cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                    active === entry.id
                      ? "border-accent bg-accent text-accent-ink"
                      : "border-line text-muted hover:text-ink",
                  )}
                >
                  {entry.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-14 hidden border-t border-line pt-10 sm:mt-16 sm:block sm:pt-12">
          <div className="max-w-[38rem]">
            <h3 className="text-[clamp(1.2rem,2.2vw,1.55rem)] leading-snug font-medium tracking-[-0.02em] text-ink">
              {c.mobileTitle}
            </h3>
            <p className="mt-2 text-sm leading-[1.8] text-pretty text-muted">
              {c.mobileBody}
            </p>
          </div>
          <div className="mt-8 grid grid-cols-4 gap-4 md:gap-6">
            {c.showcaseTabs.map((entry, i) => (
              <MobileScreenshot
                key={entry.id}
                language={language}
                page={entry.id}
                alt={c.mobileAlt[i]}
                caption={c.mobileCaptions[i]}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";
import { useState } from "react";
import { cn } from "@/lib/cn";
import type { LandingCopy, ShowcaseTab } from "./copy";
import { ProductWindow } from "./product-window";

/** The large product window that sits right under the hero. */
export function Showcase({ c }: { c: LandingCopy }) {
  const [active, setActive] = useState<ShowcaseTab["id"]>("chat");
  const tab =
    c.showcaseTabs.find((entry) => entry.id === active) ?? c.showcaseTabs[0];
  return (
    <section
      id="interface"
      aria-labelledby="showcase-title"
      className="scroll-mt-20"
    >
      <div className="mx-auto max-w-[1080px] px-4 pb-16 sm:px-6 sm:pb-20">
        <ProductWindow
          c={c}
          active={active}
          onSelect={setActive}
          caption
          className="-rotate-[0.35deg]"
        />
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
                      ? "border-accent/40 bg-accent-soft text-accent"
                      : "border-line text-muted hover:text-ink",
                  )}
                >
                  {entry.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

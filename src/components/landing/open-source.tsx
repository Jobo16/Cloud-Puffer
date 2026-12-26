"use client";
import { ArrowUpRight, Code2 } from "lucide-react";
import { docsHref, repository, type LandingCopy } from "./copy";
import type { SiteLanguage } from "@/lib/site-language";

/** Open-source block: repo + docs links, honest note about account isolation. */
export function OpenSource({
  language,
  c,
}: {
  language: SiteLanguage;
  c: LandingCopy;
}) {
  return (
    <section
      id="open-source"
      aria-labelledby="open-source-title"
      className="scroll-mt-20 border-t border-line"
    >
      <div className="mx-auto flex max-w-[1080px] flex-col gap-6 px-4 py-14 sm:px-6 sm:py-16 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h2
            id="open-source-title"
            className="text-[clamp(1.3rem,2.4vw,1.75rem)] font-medium tracking-[-0.02em] text-ink"
          >
            {c.openSourceTitle}
          </h2>
          <p className="mt-3 max-w-[34rem] text-sm leading-[1.85] text-pretty text-muted">
            {c.openSourceBody}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 md:shrink-0">
          <a
            href={docsHref(language)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg text-sm font-medium text-accent transition-colors hover:text-accent/80"
          >
            {c.docs}
            <ArrowUpRight size={15} aria-hidden="true" />
          </a>
          <a
            href={repository}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg text-sm text-muted transition-colors hover:text-ink"
          >
            <Code2 size={15} aria-hidden="true" />
            <span>GitHub</span>
          </a>
        </div>
      </div>
    </section>
  );
}

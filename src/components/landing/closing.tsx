"use client";
import { ArrowUpRight } from "lucide-react";
import { Button, Card } from "@/components/ui";
import { cn } from "@/lib/cn";
import { docsHref, repository, type LandingCopy } from "./copy";

/** Closing CTA + open-source block in one band. */
export function Closing({
  language,
  c,
  signedIn,
  onEnter,
}: {
  language: "zh" | "en";
  c: LandingCopy;
  signedIn: boolean;
  onEnter: () => void;
}) {
  return (
    <section
      aria-labelledby="cta-title"
      className="border-t border-line"
    >
      <div className="mx-auto grid max-w-[1080px] gap-4 px-4 py-14 sm:px-6 sm:py-16 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Card
          tone="panel"
          className="flex flex-col justify-between gap-6 border-accent/30 bg-accent-soft/60 p-6 sm:p-8"
        >
          <div>
            <h2
              id="cta-title"
              className="text-[clamp(1.6rem,3.2vw,2.2rem)] leading-[1.12] font-medium tracking-[-0.03em] text-ink"
            >
              {c.ctaTitle}
            </h2>
            <p className="mt-3 max-w-[30rem] text-sm leading-relaxed text-pretty text-muted">
              {c.ctaBody}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Button variant="primary" size="lg" onClick={onEnter}>
              {signedIn ? c.enter : c.ctaButton}
            </Button>
            <a
              href={docsHref(language)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg text-sm font-medium text-accent transition-colors hover:text-accent/80"
            >
              {c.docs}
              <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </div>
        </Card>
        <Card
          tone="panel"
          className={cn("flex flex-col justify-between gap-5 p-6 sm:p-7")}
        >
          <div>
            <h2 className="text-base font-medium tracking-[-0.015em] text-ink">
              {c.openSourceTitle}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-pretty text-muted">
              {c.openSourceBody}
            </p>
          </div>
          <a
            href={repository}
            target="_blank"
            rel="noreferrer"
            className="inline-flex w-fit items-center gap-1.5 rounded-lg text-sm text-muted transition-colors hover:text-ink"
          >
            <span className="font-mono text-xs">github.com/Jobo16/Cloud-Puffer</span>
            <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </Card>
      </div>
    </section>
  );
}

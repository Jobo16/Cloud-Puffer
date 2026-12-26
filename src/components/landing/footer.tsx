"use client";
import { Code2 } from "lucide-react";
import { docsHref, repository, type LandingCopy } from "./copy";
import type { SiteLanguage } from "@/lib/site-language";

const footerLinkClass =
  "rounded-lg text-muted transition-colors hover:text-ink";

/** Footer: repo, issues, license, docs, and the honest copyright line. */
export function Footer({
  language,
  c,
}: {
  language: SiteLanguage;
  c: LandingCopy;
}) {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-[1080px] flex-col gap-4 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between">
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted">
          <span>© 2026 {c.brand}</span>
          <span aria-hidden="true" className="opacity-55">
            ·
          </span>
          <span>{c.footer}</span>
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
          <a
            href={`${repository}/issues`}
            target="_blank"
            rel="noreferrer"
            className={footerLinkClass}
          >
            {c.issues}
          </a>
          <a
            href={`${repository}/blob/main/LICENSE`}
            target="_blank"
            rel="noreferrer"
            className={footerLinkClass}
          >
            {c.license}
          </a>
          <a
            href={docsHref(language)}
            target="_blank"
            rel="noreferrer"
            className={footerLinkClass}
          >
            {c.docs}
          </a>
          <a
            href={repository}
            target="_blank"
            rel="noreferrer"
            aria-label={c.githubLabel}
            className="inline-flex text-faint transition-colors hover:text-ink"
          >
            <Code2 size={16} aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}

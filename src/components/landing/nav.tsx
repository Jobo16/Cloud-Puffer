"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Code2, Menu, X } from "lucide-react";
import { Mark } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { SiteLanguage } from "@/lib/site-language";
import {
  alternateLanguageHref,
  homeHref,
  repository,
  type LandingCopy,
} from "./copy";

const sectionIds = ["what", "interface", "status"] as const;

/** Tracks which in-page section is under the sticky bar so the nav can mark it. */
function useActiveSection() {
  const [active, setActive] = useState<(typeof sectionIds)[number] | null>(
    null,
  );
  useEffect(() => {
    const update = () => {
      let current: (typeof sectionIds)[number] | null = null;
      for (const id of sectionIds) {
        const element = document.getElementById(id);
        if (!element) continue;
        const rect = element.getBoundingClientRect();
        if (rect.top <= 140 && rect.bottom > 140) current = id;
      }
      setActive(current);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  return active;
}

const navLinkClass =
  "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-ink";

function linkClass(active: boolean) {
  return cn(navLinkClass, active && "text-ink");
}

export function Nav({
  language,
  c,
  signedIn,
  onEnter,
}: {
  language: SiteLanguage;
  c: LandingCopy;
  signedIn: boolean;
  onEnter: () => void;
}) {
  const [open, setOpen] = useState(false);
  const active = useActiveSection();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const links = [
    { href: "#interface", id: "interface" as const, label: c.showcaseLink },
    { href: "#what", id: "what" as const, label: c.featuresLink },
    { href: "#status", id: "status" as const, label: c.progressLink },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/70 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-[1080px] items-center justify-between gap-2 px-4 sm:px-6">
        <Link
          href={homeHref(language)}
          aria-current="page"
          className="flex items-center gap-2.5 rounded-lg text-[15px] font-medium tracking-[-0.01em] whitespace-nowrap text-ink"
        >
          <Mark />
          <span>{c.brand}</span>
        </Link>
        <nav
          aria-label={c.navigation}
          className="hidden items-center gap-0.5 md:flex"
        >
          {links.map((link) => (
            <a
              key={link.id}
              href={link.href}
              aria-current={active === link.id ? "location" : undefined}
              className={linkClass(active === link.id)}
            >
              {link.label}
            </a>
          ))}
          <a
            href={repository}
            target="_blank"
            rel="noreferrer"
            className={navLinkClass}
          >
            <Code2 size={15} aria-hidden="true" />
            <span>GitHub</span>
          </a>
        </nav>
        <div className="flex items-center gap-1.5">
          <Link
            href={alternateLanguageHref(language)}
            hrefLang={language === "en" ? "zh-CN" : "en"}
            aria-label={c.languageLabel}
            className="hidden h-9 items-center rounded-lg px-2.5 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-ink sm:inline-flex"
          >
            {c.language}
          </Link>
          <ThemeToggle language={language} />
          <Button
            variant="primary"
            size="sm"
            className="h-9 px-3 sm:px-3.5"
            onClick={onEnter}
          >
            <span className="hidden sm:inline">
              {signedIn ? c.account : c.login}
            </span>
            <span className="sm:hidden">
              {signedIn ? c.accountShort : c.loginShort}
            </span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label={open ? c.menuClose : c.menuOpen}
            aria-expanded={open}
            aria-controls="landing-mobile-nav"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? (
              <X size={18} aria-hidden="true" />
            ) : (
              <Menu size={18} aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>
      {open && (
        <div
          id="landing-mobile-nav"
          className="border-t border-line bg-surface-1 md:hidden"
        >
          <nav
            aria-label={c.navigation}
            className="mx-auto flex max-w-[1080px] flex-col gap-0.5 px-4 py-3 sm:px-6"
          >
            {links.map((link) => (
              <a
                key={link.id}
                href={link.href}
                aria-current={active === link.id ? "location" : undefined}
                onClick={() => setOpen(false)}
                className={cn(
                  linkClass(active === link.id),
                  "h-10 justify-between px-2 text-[15px]",
                )}
              >
                {link.label}
              </a>
            ))}
            <a
              href={repository}
              target="_blank"
              rel="noreferrer"
              onClick={() => setOpen(false)}
              className={cn(navLinkClass, "h-10 px-2 text-[15px]")}
            >
              <Code2 size={16} aria-hidden="true" />
              <span>GitHub</span>
            </a>
            <Link
              href={alternateLanguageHref(language)}
              hrefLang={language === "en" ? "zh-CN" : "en"}
              aria-label={c.languageLabel}
              onClick={() => setOpen(false)}
              className={cn(navLinkClass, "h-10 px-2 text-[15px] sm:hidden")}
            >
              {c.language}
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}

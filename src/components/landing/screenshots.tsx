import Image from "next/image";
import { cn } from "@/lib/cn";
import type { SiteLanguage } from "@/lib/site-language";
import type { LandingCopy, ShowcaseTab } from "./copy";

/** Real desktop screenshot of the workspace, framed like an app window. */
export function DesktopScreenshot({
  language,
  page,
  c,
  alt,
  caption,
  className,
  priority,
}: {
  language: SiteLanguage;
  page: ShowcaseTab["id"];
  c: LandingCopy;
  alt: string;
  caption?: string;
  className?: string;
  priority?: boolean;
}) {
  return (
    <figure className={cn("m-0", className)}>
      <div className="overflow-hidden rounded-panel border border-line bg-surface-1 shadow-[0_32px_80px_-56px_rgb(0_0_0/0.55)]">
        <div className="flex h-9 items-center gap-2 border-b border-line bg-surface-2 px-3.5">
          <span className="flex gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
            <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
            <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
          </span>
          <span className="ml-2 text-[11px] font-medium text-muted">
            {c.previewName}
          </span>
        </div>
        <Image
          src={`/screenshots/desktop-${language}-${page}.webp`}
          alt={alt}
          width={1440}
          height={900}
          unoptimized
          priority={priority}
          className="block h-auto w-full"
        />
      </div>
      {caption && (
        <figcaption className="mt-3 text-center text-xs text-muted">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

/** Real mobile screenshot, framed as a phone screen. */
export function MobileScreenshot({
  language,
  page,
  alt,
  caption,
}: {
  language: SiteLanguage;
  page: ShowcaseTab["id"];
  alt: string;
  caption: string;
}) {
  return (
    <figure className="m-0 flex flex-col items-center gap-3">
      <div className="w-full max-w-[270px] overflow-hidden rounded-[32px] border-[5px] border-ink/85 bg-surface-1 shadow-[0_24px_56px_-36px_rgb(0_0_0/0.55)]">
        <Image
          src={`/screenshots/mobile-${language}-${page}.webp`}
          alt={alt}
          width={390}
          height={844}
          unoptimized
          className="block h-auto w-full"
        />
      </div>
      <figcaption className="text-xs text-muted">{caption}</figcaption>
    </figure>
  );
}

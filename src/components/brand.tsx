"use client";
import { clsx } from "clsx";
import Image from "next/image";

/** Brand mark. Kept in the legacy path until every caller moves to components/ui. */
export function Mark({ large = false }: { large?: boolean }) {
  return (
    <span
      className={clsx(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[28%]",
        large ? "h-12 w-12" : "h-7 w-7",
      )}
      aria-hidden="true"
    >
      <Image
        src="/brand-avatar.webp"
        alt=""
        width={64}
        height={64}
        className="h-full w-full object-cover"
      />
    </span>
  );
}

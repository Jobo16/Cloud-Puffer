"use client";
import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useText } from "../language";
import type { ReactNode } from "react";

/** Modal dialog on Base UI. `bare` keeps only the close button (used by the auth dialog). */
export function DialogBox({
  title,
  description,
  children,
  onClose,
  bare = false,
  wide = false,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  onClose: () => void;
  bare?: boolean;
  wide?: boolean;
}) {
  const t = useText();
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px]" />
        <Dialog.Popup
          className={cn(
            "fixed top-1/2 left-1/2 z-50 max-h-[min(88dvh,720px)] w-[min(92vw,460px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-panel border border-line bg-surface-1 p-6 shadow-[0_24px_64px_-24px_rgb(0_0_0/0.45)] outline-none",
            wide && "w-[min(92vw,580px)]",
            bare && "p-0",
          )}
        >
          {bare ? (
            <>
              <Dialog.Title className="sr-only">{title}</Dialog.Title>
              <Dialog.Close
                className="absolute top-3.5 right-3.5 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                aria-label={t("关闭", "Close")}
              >
                <X size={16} />
              </Dialog.Close>
              {children}
            </>
          ) : (
            <>
              <div className="mb-4 flex items-start justify-between gap-4">
                <div>
                  <Dialog.Title className="text-base font-semibold tracking-[-0.01em]">
                    {title}
                  </Dialog.Title>
                  <Dialog.Description
                    className={cn(
                      "mt-1 text-sm leading-relaxed",
                      description ? "text-muted" : "sr-only",
                    )}
                  >
                    {description ?? title}
                  </Dialog.Description>
                </div>
                <Dialog.Close
                  className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                  aria-label={t("关闭", "Close")}
                >
                  <X size={18} />
                </Dialog.Close>
              </div>
              {children}
            </>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

"use client";
import { DialogBox } from "./dialog";
import { Button } from "./button";
import type { ReactNode } from "react";

/** Legacy `Modal` – delegates to the Base UI DialogBox. */
export function Modal({
  title,
  description,
  children,
  onClose,
  bare = false,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  onClose: () => void;
  bare?: boolean;
}) {
  return (
    <DialogBox title={title} description={description} onClose={onClose} bare={bare}>
      {children}
    </DialogBox>
  );
}

/** Legacy `Button` – the new variant-aware Button (defaults to secondary). */
export { Button };

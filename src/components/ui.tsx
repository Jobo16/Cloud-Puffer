"use client";
import { Button as BaseButton } from "@base-ui/react/button";
import { clsx } from "clsx";
import type { ComponentProps } from "react";
import { Mark } from "./brand";
import { DialogBox } from "./ui/dialog";

/** Legacy re-export kept while callers migrate to components/ui. */
export { Mark };
export function Button({
  className,
  ...props
}: ComponentProps<typeof BaseButton>) {
  return <BaseButton className={clsx("button", className)} {...props} />;
}
export function Modal({
  title,
  description,
  children,
  onClose,
  bare = false,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  onClose: () => void;
  bare?: boolean;
}) {
  return (
    <DialogBox title={title} description={description} onClose={onClose} bare={bare}>
      {children}
    </DialogBox>
  );
}

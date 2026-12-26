"use client";
import { useState } from "react";
import { Button, DialogBox } from "../ui";
import { useText } from "../language";

export type Confirmation = {
  title: string;
  description: string;
  action: () => Promise<boolean>;
};

/** Shared confirmation dialog: destructive actions ask here before mutating. */
export function ConfirmDialog({
  confirmation,
  error,
  onClose,
}: {
  confirmation: Confirmation;
  error: string;
  onClose: () => void;
}) {
  const t = useText();
  const [confirming, setConfirming] = useState(false);
  return (
    <DialogBox
      title={confirmation.title}
      description={confirmation.description}
      onClose={() => {
        if (!confirming) onClose();
      }}
    >
      {error && (
        <p
          className="mb-3 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger"
          role="alert"
        >
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button
          variant="secondary"
          disabled={confirming}
          onClick={onClose}
        >
          {t("取消", "Cancel")}
        </Button>
        <Button
          variant="danger"
          disabled={confirming}
          onClick={async () => {
            setConfirming(true);
            if (await confirmation.action()) onClose();
            setConfirming(false);
          }}
        >
          {confirming ? t("处理中…", "Working…") : t("确认", "Confirm")}
        </Button>
      </div>
    </DialogBox>
  );
}

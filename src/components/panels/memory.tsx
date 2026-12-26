"use client";
import { useState } from "react";
import { Brain, Pencil, Plus, Trash2 } from "lucide-react";
import type { AppState } from "@/server/state";
import {
  Button,
  Card,
  DialogBox,
  EmptyState,
  Field,
  Textarea,
} from "@/components/ui/index";
import type { Confirm, Mutate } from "@/components/workspace";
import { useText } from "../language";

type Memory = AppState["memories"][number];
type PanelProps = { mutate: Mutate; confirm: Confirm };

function MemoryForm({
  memory,
  agentName,
  onSave,
  onClose,
}: {
  memory?: Memory;
  agentName: string;
  onSave: (content: string) => Promise<boolean>;
  onClose: () => void;
}) {
  const t = useText();
  const [content, setContent] = useState(memory?.content ?? "");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <DialogBox
      title={
        memory
          ? t("编辑记忆", "Edit memory")
          : t(`让${agentName}记住`, `Ask ${agentName} to remember`)
      }
      description={t(
        `保存后，${agentName}会在之后的对话中参考这条信息。`,
        `${agentName} may use this information in later conversations.`,
      )}
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <form
        className="mt-4 flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setFailed(false);
          if (await onSave(content)) onClose();
          else setFailed(true);
          setBusy(false);
        }}
      >
        <Field label={t("希望记住的事", "What to remember")}>
          <Textarea
            autoFocus
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={4}
            required
            maxLength={1000}
            placeholder={t(
              "例如：我喜欢简短、直接的回答。",
              "For example: I prefer short, direct answers.",
            )}
          />
        </Field>
        {failed && (
          <p
            className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger"
            role="alert"
          >
            {t(
              "保存未完成，输入已保留。请重试；若记录已更新，请关闭后重新打开。",
              "Could not save. Your input is still here. Try again, or reopen this form if the record has changed.",
            )}
          </p>
        )}
        <Button variant="primary" type="submit" disabled={busy || !content.trim()}>
          {busy ? t("保存中…", "Saving…") : t("保存记忆", "Save memory")}
        </Button>
      </form>
    </DialogBox>
  );
}

export function MemoryPanel({
  memories,
  agentName,
  mutate,
  confirm,
}: { memories: Memory[]; agentName: string } & PanelProps) {
  const t = useText();
  const [editor, setEditor] = useState<{ memory?: Memory; key: string } | null>(
    null,
  );
  return (
    <section className="mx-auto w-full max-w-[760px]">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <h2 className="m-0 text-[27px] leading-tight font-medium tracking-[-0.025em] text-ink">
          {t("被记住的，是你在意的。", "Keep what matters to you.")}
        </h2>
        <Button
          variant="primary"
          onClick={() => setEditor({ key: crypto.randomUUID() })}
        >
          <Plus size={17} />
          {t("添加记忆", "Add memory")}
        </Button>
      </div>
      <div className="mb-5 flex flex-col gap-2">
        {memories.length === 0 ? (
          <EmptyState
            icon={<Brain size={32} />}
            title={t("从认识你开始", "Start with what matters")}
            body={t(
              "你的习惯、偏好，由你决定留下哪些。",
              "You decide which preferences to keep.",
            )}
          />
        ) : (
          memories.map((memory) => (
            <Card
              key={memory.id}
              className="flex items-start gap-3 p-4"
            >
              <span className="mt-0.5 shrink-0 text-faint">
                <Brain size={19} />
              </span>
              <p className="min-w-0 flex-1 text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere text-ink">
                {memory.content}
              </p>
              <div className="flex shrink-0 flex-col items-center gap-0.5 sm:flex-row">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t("编辑记忆", "Edit memory")}
                  onClick={() =>
                    setEditor({ memory, key: crypto.randomUUID() })
                  }
                >
                  <Pencil size={16} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t("忘记这条记忆", "Forget this memory")}
                  onClick={() =>
                    confirm(
                      t("忘记这条记忆？", "Forget this memory?"),
                      t(
                        "之后的对话不再引用这条记忆。过去的聊天记录仍然保留。",
                        "Future conversations will no longer use it. Earlier chat history remains.",
                      ),
                      () =>
                        mutate(`memories/${memory.id}`, "DELETE", {
                          version: memory.version,
                        }),
                    )
                  }
                >
                  <Trash2 size={16} />
                </Button>
              </div>
            </Card>
          ))
        )}
      </div>
      <p className="text-sm text-muted">
        {memories.length} / 100 {t("条记忆", "memories")}
      </p>
      {editor && (
        <MemoryForm
          key={editor.key}
          memory={editor.memory}
          agentName={agentName}
          onClose={() => setEditor(null)}
          onSave={(content) =>
            editor.memory
              ? mutate(`memories/${editor.memory.id}`, "PATCH", {
                  content,
                  version: editor.memory.version,
                })
              : mutate("memories", "POST", { content, requestKey: editor.key })
          }
        />
      )}
    </section>
  );
}

"use client";
import { useState, type FormEvent } from "react";
import { Circle, CircleCheck, Pencil, Plus, Trash2 } from "lucide-react";
import type { AppState } from "@/server/state";
import { Badge, Button, Card, DialogBox, EmptyState, Field, Input, TabsBar, Textarea } from "@/components/ui/index";
import type { Confirm, Mutate } from "@/components/workspace";
import { useLanguage, useText } from "../language";

type Task = AppState["tasks"][number];
type PanelProps = { mutate: Mutate; confirm: Confirm };

const taskFilters = [
  { value: "pending", label: ["待完成", "To do"] as const },
  { value: "done", label: ["已完成", "Done"] as const },
  { value: "all", label: ["全部", "All"] as const },
] as const;

function localTime(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

function TaskForm({
  task,
  onSave,
  onClose,
}: {
  task?: Task;
  onSave: (data: {
    title: string;
    notes: string;
    dueAt: string | null;
  }) => Promise<boolean>;
  onClose: () => void;
}) {
  const t = useText();
  const [title, setTitle] = useState(task?.title ?? "");
  const [notes, setNotes] = useState(task?.notes ?? "");
  const [due, setDue] = useState(localTime(task?.dueAt ?? null));
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFailed(false);
    if (
      await onSave({
        title,
        notes,
        dueAt: due ? new Date(due).toISOString() : null,
      })
    )
      onClose();
    else setFailed(true);
    setBusy(false);
  }
  return (
    <DialogBox
      title={task ? t("编辑待办", "Edit task") : t("记下一个待办", "New task")}
      description={t(
        "截止时间仅用于记录，定时提醒仍在开发中。",
        "Due dates are for reference. Scheduled reminders are still in development.",
      )}
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <form className="mt-4 flex flex-col gap-4" onSubmit={submit}>
        <Field label={t("要做什么", "What needs doing")}>
          <Input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            maxLength={200}
            placeholder={t("一件小事也可以", "Even a small task counts")}
          />
        </Field>
        <Field label={t("补充说明", "Notes")}>
          <Textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={4000}
            placeholder={t("可选", "Optional")}
          />
        </Field>
        <Field label={t("截止时间（本地时区）", "Due date (local time)")}>
          <Input
            type="datetime-local"
            value={due}
            onChange={(e) => setDue(e.target.value)}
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
        <Button
          variant="primary"
          disabled={busy || !title.trim()}
          type="submit"
        >
          {busy ? t("保存中…", "Saving…") : t("保存待办", "Save task")}
        </Button>
      </form>
    </DialogBox>
  );
}

export function TasksPanel({
  tasks,
  mutate,
  confirm,
}: { tasks: Task[] } & PanelProps) {
  const t = useText();
  const language = useLanguage();
  const [editor, setEditor] = useState<{ task?: Task; key: string } | null>(
    null,
  );
  const [filter, setFilter] = useState("pending");
  const [working, setWorking] = useState<string | null>(null);
  const visible = tasks.filter(
    (t) => filter === "all" || (filter === "done" ? t.completed : !t.completed),
  );
  const filters = taskFilters.map(({ value, label }) => ({
    value,
    label: t(label[0], label[1]),
  }));
  return (
    <section className="mx-auto w-full max-w-[760px]">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <h2 className="m-0 text-[27px] leading-tight font-medium tracking-[-0.025em] text-ink">
          {t("慢慢来，一件一件。", "One thing at a time.")}
        </h2>
        <Button
          variant="primary"
          onClick={() => setEditor({ key: crypto.randomUUID() })}
        >
          <Plus size={17} />
          {t("新待办", "New task")}
        </Button>
      </div>
      <TabsBar
        value={filter}
        onValueChange={setFilter}
        items={filters}
        ariaLabel={t("筛选待办", "Filter tasks")}
        className="mb-5"
      />
      <div className="mb-5 flex flex-col gap-2">
        {visible.length === 0 ? (
          <EmptyState
            icon={<CircleCheck size={32} />}
            title={
              filter === "done"
                ? t("完成的小事，会留在这里", "Completed tasks stay here")
                : t("给自己留点余地", "Make room for what matters")
            }
            body={t(
              "想到要做的事，就随手记下来。",
              "Add a task whenever something comes to mind.",
            )}
          />
        ) : (
          visible.map((task) => (
            <Card
              key={task.id}
              tone={task.completed ? "flat" : "card"}
              className="flex items-start gap-3 p-4"
            >
              <button
                type="button"
                className="mt-0.5 inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-faint transition-colors outline-none hover:bg-surface-2 hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/60 disabled:pointer-events-none disabled:opacity-45"
                aria-label={`${task.completed ? t("取消完成", "Mark incomplete") : t("完成", "Complete")}: ${task.title}`}
                disabled={working === task.id}
                onClick={async () => {
                  setWorking(task.id);
                  await mutate(`tasks/${task.id}`, "PATCH", {
                    version: task.version,
                    completed: !task.completed,
                  });
                  setWorking(null);
                }}
              >
                {task.completed ? (
                  <CircleCheck size={23} />
                ) : (
                  <Circle size={23} />
                )}
              </button>
              <div className="min-w-0 flex-1 whitespace-pre-wrap wrap-anywhere">
                <strong
                  className={
                    task.completed
                      ? "block text-base font-medium text-muted line-through"
                      : "block text-base font-medium text-ink"
                  }
                >
                  {task.title}
                </strong>
                {task.notes && (
                  <p className="mt-1 text-sm text-muted">{task.notes}</p>
                )}
                {task.dueAt && (
                  <div className="mt-2">
                    <Badge tone="neutral">
                      {new Date(task.dueAt).toLocaleString(
                        language === "en" ? "en-US" : "zh-CN",
                        {
                          month: "long",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        },
                      )}{" "}
                      {t("截止", "due")}
                    </Badge>
                  </div>
                )}
              </div>
              <div className="flex shrink-0 flex-col items-center gap-0.5 sm:flex-row">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`${t("编辑", "Edit")}: ${task.title}`}
                  onClick={() => setEditor({ task, key: crypto.randomUUID() })}
                >
                  <Pencil size={16} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`${t("删除", "Delete")}: ${task.title}`}
                  onClick={() =>
                    confirm(
                      t("删除这条待办？", "Delete this task?"),
                      task.title,
                      () =>
                        mutate(`tasks/${task.id}`, "DELETE", {
                          version: task.version,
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
      {tasks.length >= 200 && (
        <p className="text-sm text-muted">
          {t(
            "当前展示最近的 200 条事项。",
            "Showing the 200 most recent tasks.",
          )}
        </p>
      )}
      {editor && (
        <TaskForm
          key={editor.key}
          task={editor.task}
          onClose={() => setEditor(null)}
          onSave={(data) =>
            editor.task
              ? mutate(`tasks/${editor.task.id}`, "PATCH", {
                  ...data,
                  version: editor.task.version,
                })
              : mutate("tasks", "POST", { ...data, requestKey: editor.key })
          }
        />
      )}
    </section>
  );
}

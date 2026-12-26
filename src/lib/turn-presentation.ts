import type { SiteLanguage } from "./site-language";
import { localizeActivity } from "./client-copy";
import { activityCounts } from "./agent-activity";

/**
 * Framework-free presentation rules for one chat turn.
 *
 * Orca's principle: a running turn says what it is doing at its tail, a settled turn
 * collapses to one summary row above the answer, and a turn nobody observed ending
 * never claims a duration. Everything here is pure so it stays testable without a DOM.
 */

export type TurnActivity = {
  id: string;
  name: string;
  label: string;
  status: "running" | "completed" | "failed";
  input?: string;
  output?: string;
  interrupted?: boolean;
  startedAt?: number;
  endedAt?: number;
  result?: unknown;
};

export type TurnReasoning = {
  id: string;
  text: string;
  state: "running" | "completed";
  startedAt?: number;
  endedAt?: number;
};

export type TurnStateValue =
  | "running"
  | "completed"
  | "failed"
  | "interrupted"
  | "unverifiable";

/** The fields of a run that turn presentation reads; `AppState["runs"][number]` satisfies it. */
export type TurnRun = {
  status: "queued" | "running" | "completed" | "failed" | "cancelled";
  activities?: readonly TurnActivity[];
  reasoning?: readonly TurnReasoning[];
  turnState?: TurnStateValue | null;
  startedAt?: string | Date | null;
  completedAt?: string | Date | null;
  endInferred?: boolean | null;
};

export type TurnSummary = {
  /** Settled counts after internal tools are filtered out. */
  counts: { completed: number; failed: number; interrupted: number };
  /** Localized summary wording, e.g. "已完成 3 个操作 · 1 个失败" / "3 actions · 1 failed". */
  label: string;
  /** Whether a duration can be claimed; false for running, unobserved, or inferred ends. */
  showDuration: boolean;
  /** Whole seconds from startedAt to completedAt, or null when not claimed. */
  durationSeconds: number | null;
};

export type LiveLine =
  | { kind: "activity"; label: string; input?: string }
  | { kind: "thinking" }
  | { kind: "working" };

/** `choose_sticker` is an internal flourish, never a human-facing activity row. */
export function visibleTurnActivities(
  activities: readonly TurnActivity[] | undefined,
): TurnActivity[] {
  return (activities ?? []).filter(
    (activity) => activity.name !== "choose_sticker",
  );
}

function toMillis(value: string | Date | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const time = value instanceof Date ? value.getTime() : Date.parse(value);
  return Number.isFinite(time) ? time : null;
}

/** Whether a run has anything worth collapsing into a summary row. */
export function hasVisibleWork(run: TurnRun): boolean {
  return (
    visibleTurnActivities(run.activities).length > 0 ||
    (run.reasoning ?? []).length > 0
  );
}

function countsLabel(
  counts: TurnSummary["counts"],
  language: SiteLanguage,
): string {
  const parts: string[] = [];
  if (counts.completed > 0)
    parts.push(
      language === "en"
        ? `${counts.completed} ${counts.completed === 1 ? "action" : "actions"}`
        : `已完成 ${counts.completed} 个操作`,
    );
  if (counts.failed > 0)
    parts.push(
      language === "en"
        ? `${counts.failed} failed`
        : `${counts.failed} 个失败`,
    );
  if (counts.interrupted > 0)
    parts.push(
      language === "en"
        ? `${counts.interrupted} interrupted`
        : `${counts.interrupted} 个被中断`,
    );
  return parts.join(" · ");
}

/**
 * The collapsed summary of a settled turn (completed, failed, cancelled, interrupted).
 * Running and queued turns live at their tail instead and return null; a turn with no
 * visible activities and no reasoning returns null so nothing extra is rendered.
 */
export function describeTurnSummary(
  run: TurnRun,
  language: SiteLanguage,
): TurnSummary | null {
  if (run.status === "running" || run.status === "queued") return null;
  if (!hasVisibleWork(run)) return null;

  const counts = activityCounts(visibleTurnActivities(run.activities));
  const reasoning = run.reasoning ?? [];
  let label = countsLabel(counts, language);
  if (!label && reasoning.length > 0)
    label = language === "en" ? "Thinking" : "思考过程";
  if (!label)
    label =
      language === "en"
        ? `${counts.running} in progress`
        : `${counts.running} 个进行中`;

  const startedAt = toMillis(run.startedAt);
  const completedAt = toMillis(run.completedAt);
  const durationSeconds =
    !run.endInferred &&
    run.turnState !== "unverifiable" &&
    startedAt !== null &&
    completedAt !== null &&
    completedAt >= startedAt
      ? Math.max(0, Math.round((completedAt - startedAt) / 1000))
      : null;

  return {
    counts: {
      completed: counts.completed,
      failed: counts.failed,
      interrupted: counts.interrupted,
    },
    label,
    showDuration: durationSeconds !== null,
    durationSeconds,
  };
}

/** English wording for the running verbs `agent-activity.ts` emits, keyed by the stored label. */
const RUNNING_LABELS_EN: Record<string, string> = {
  正在添加待办: "Adding task",
  正在更新待办: "Updating task",
  正在删除待办: "Deleting task",
  正在查看待办: "Checking tasks",
  正在记住: "Saving memory",
  正在更新记忆: "Updating memory",
  正在忘记记忆: "Removing memory",
  正在查找记忆: "Searching memory",
  正在选择表情: "Choosing sticker",
};

/** Localized wording for a running activity label; unknown tools keep their name. */
export function localizeRunningLabel(
  label: string,
  language: SiteLanguage,
): string {
  return language === "en" ? (RUNNING_LABELS_EN[label] ?? label) : label;
}

/** The single live line a running turn shows at its tail. */
export function describeLiveLine(run: TurnRun): LiveLine | null {
  if (run.status !== "running") return null;
  const visible = visibleTurnActivities(run.activities);
  for (let index = visible.length - 1; index >= 0; index -= 1) {
    const activity = visible[index];
    if (activity.status !== "running") continue;
    return {
      kind: "activity",
      // The server stores the reader-facing running label; fall back to its name.
      label: activity.label || activity.name,
      ...(activity.input ? { input: activity.input } : {}),
    };
  }
  if ((run.reasoning ?? []).some((block) => block.state === "running"))
    return { kind: "thinking" };
  return { kind: "working" };
}

/** How an activity row ended, for choosing its icon and wording. */
export function activityEnding(
  activity: Pick<TurnActivity, "status" | "interrupted">,
): "completed" | "failed" | "interrupted" | "running" {
  if (activity.status === "running") return "running";
  if (activity.interrupted) return "interrupted";
  return activity.status === "failed" ? "failed" : "completed";
}

/**
 * Reader-facing label for a settled activity row. The streaming writer records the
 * running form ("正在添加待办"), so settled rows switch to the past form before
 * localization. Failed and interrupted rows drop the progressive prefix.
 */
export function describeActivityLabel(
  activity: Pick<TurnActivity, "label" | "name" | "status" | "interrupted">,
  language: SiteLanguage,
): string {
  const stored = activity.label || activity.name;
  const ending = activityEnding(activity);
  const settled =
    ending === "running" || !stored.startsWith("正在")
      ? stored
      : ending === "completed"
        ? `已${stored.slice(2)}`
        : stored.slice(2);
  return localizeActivity(settled, language);
}

/** Localized wording for a stopped or unverifiable turn; null when neither applies. */
export function endingNotice(
  run: Pick<TurnRun, "status" | "turnState" | "endInferred">,
  language: SiteLanguage,
): string | null {
  // A service restart we never observed ending is the only case that claims a restart; an
  // ordinary model failure is reported by the server's error message instead.
  if (run.turnState === "unverifiable" || run.endInferred)
    return language === "en"
      ? "This reply was interrupted by a service restart. Completed actions were kept."
      : "这次回复被服务重启中断，已完成的操作保留";
  if (run.turnState === "interrupted" || run.status === "cancelled")
    return language === "en"
      ? "Stopped · Completed actions remain saved"
      : "已停止 · 已完成的操作仍然保留";
  return null;
}

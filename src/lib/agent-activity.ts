/**
 * Shared presentation rules for tool activity and turn lifecycle.
 *
 * Ported in spirit from Orca's `connector-turn-activity-line.ts`,
 * `native-chat-tool-summary.ts` and `native-chat-tool-activity.ts` (MIT). The rules:
 * - a tool is named by the action a reader follows, never by its internal call name;
 * - every piece of text is bounded before it leaves the server;
 * - a running call says what it is doing; a settled run collapses to one row;
 * - a call cut short by a stop is `interrupted`, never `failed`;
 * - a turn nobody observed ending carries no duration.
 */

export const TOOL_ACTIVITY_LIMITS = {
  maxActivityTextChars: 120,
  maxLabelChars: 40,
  maxInputPreviewChars: 160,
  maxOutputHeadChars: 400,
  maxReasoningChars: 4000,
  /** Running calls keep only a preview; settled calls keep the full output. */
  maxRunningOutputHeadChars: 160,
  /** Completed calls keep a bounded head; the full value stays in `result` when present. */
  maxSettledOutputHeadChars: 4000,
} as const;

function clip(value: string, limit: number) {
  const text = value.replace(/\s+/g, " ").trim();
  return text.length <= limit ? text : `${text.slice(0, limit - 1)}…`;
}

/** Reader-facing wording while a call runs; keys are lowercase with separators dropped. */
const RUNNING_VERBS = new Map<string, string>([
  ["createtask", "正在添加待办"],
  ["updatetask", "正在更新待办"],
  ["deletetask", "正在删除待办"],
  ["listtasks", "正在查看待办"],
  ["savememory", "正在记住"],
  ["updatememory", "正在更新记忆"],
  ["forgetmemory", "正在忘记记忆"],
  ["listmemories", "正在查找记忆"],
  ["choosesticker", "正在选择表情"],
]);

/** Label shown while a tool call is running. Unknown tools keep their name. */
export function runningActivityLabel(name: string): string {
  const verb = RUNNING_VERBS.get(name.toLowerCase().replace(/[^a-z0-9]/g, ""));
  return (verb ?? name).slice(0, TOOL_ACTIVITY_LIMITS.maxLabelChars);
}

/** Argument keys a reader understands first, in order of usefulness. */
const PRIMARY_ARG_KEYS = [
  "title",
  "content",
  "query",
  "id",
  "version",
  "completed",
] as const;

/** One-line argument summary for a tool call, bounded to MAX_INPUT_PREVIEW_CHARS. */
export function summarizeToolInput(input: unknown): string | undefined {
  if (input === null || input === undefined) return undefined;
  if (typeof input === "string") return clip(input, TOOL_ACTIVITY_LIMITS.maxInputPreviewChars);
  if (typeof input !== "object" || Array.isArray(input)) return undefined;
  const record = input as Record<string, unknown>;
  for (const key of PRIMARY_ARG_KEYS) {
    const value = record[key];
    if (typeof value === "string" && value.trim())
      return clip(value, TOOL_ACTIVITY_LIMITS.maxInputPreviewChars);
    if (typeof value === "number" || typeof value === "boolean")
      return `${key}=${String(value)}`;
  }
  return undefined;
}

/** Head of a tool result, never the full payload; running calls keep a shorter preview. */
export function clipToolOutput(
  output: unknown,
  state: "running" | "completed" = "completed",
): string | undefined {
  if (output === null || output === undefined) return undefined;
  let text: string;
  try {
    text = typeof output === "string" ? output : (JSON.stringify(output) ?? "");
  } catch {
    return undefined;
  }
  if (!text) return undefined;
  const limit =
    state === "running"
      ? TOOL_ACTIVITY_LIMITS.maxRunningOutputHeadChars
      : TOOL_ACTIVITY_LIMITS.maxSettledOutputHeadChars;
  return text.length <= limit ? text : `${text.slice(0, limit - 1)}…`;
}

/** Bounded reasoning text; keeps the tail because a model's newest thought is the relevant one. */
export function clipReasoning(text: string): string {
  if (text.length <= TOOL_ACTIVITY_LIMITS.maxReasoningChars) return text;
  const limit = TOOL_ACTIVITY_LIMITS.maxReasoningChars;
  return `…${text.slice(-(limit - 1))}`;
}

export type ActivityEnding = "completed" | "failed" | "interrupted";

/** The activity-row wording for a turn's collapsed summary. */
export function activityCounts(
  activities: readonly { status: "running" | "completed" | "failed"; interrupted?: boolean }[],
) {
  let completed = 0;
  let failed = 0;
  let interrupted = 0;
  let running = 0;
  for (const activity of activities) {
    if (activity.status === "running") running += 1;
    else if (activity.interrupted) interrupted += 1;
    else if (activity.status === "failed") failed += 1;
    else completed += 1;
  }
  return { completed, failed, interrupted, running, total: activities.length };
}

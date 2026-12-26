/**
 * Turn lifecycle and streaming state for one run.
 *
 * Mirrors Orca's journal row facts (`AgentJournalTurnLifecycle` +
 * `AgentJournalToolCallItem`): a turn is `running`, `completed`, `interrupted` or
 * `unverifiable`, and a turn nobody observed ending never claims a duration.
 */
import type { ReasoningBlock, ToolActivity, TurnState } from "../db/schema";
import {
  TOOL_ACTIVITY_LIMITS,
  activityCounts,
  clipReasoning,
  clipToolOutput,
  summarizeToolInput,
} from "../lib/agent-activity";

/**
 * Merge two activity lists by id, preferring the settled row. Two writers touch `runs.activities`:
 * the streaming loop (in-memory `running` rows) and `ownedWrite` (a completed row committed inside
 * the business transaction). A later streaming flush must never demote a settled row back to
 * `running`; a settled row with a later `endedAt` wins over an earlier one.
 */
export function mergeActivities(
  stored: readonly ToolActivity[],
  memory: readonly ToolActivity[],
): ToolActivity[] {
  const byId = new Map<string, ToolActivity>();
  for (const row of memory) byId.set(row.id, row);
  for (const row of stored) {
    const existing = byId.get(row.id);
    if (!existing) {
      byId.set(row.id, row);
      continue;
    }
    const existingSettled = existing.status !== "running";
    const rowSettled = row.status !== "running";
    if (existingSettled && !rowSettled) continue;
    if (existingSettled && rowSettled) {
      if ((row.endedAt ?? 0) > (existing.endedAt ?? 0)) byId.set(row.id, row);
      continue;
    }
    byId.set(row.id, row);
  }
  return [...byId.values()];
}

/** One stable key for a tool call within a run, shared by the streaming writer and `ownedWrite`. */
export function activityId(runId: string, toolCallId: string) {
  return `${runId}:${toolCallId}`;
}

/** Start a fresh activity row for a tool call as soon as the model announces it. */
export function startActivity(
  runId: string,
  toolCallId: string,
  name: string,
  label: string,
  input: unknown,
): ToolActivity {
  const summary = summarizeToolInput(input);
  return {
    id: activityId(runId, toolCallId),
    name,
    label,
    status: "running",
    ...(summary ? { input: summary } : {}),
    startedAt: Date.now(),
  };
}

/** Merge a `ownedWrite` (business mutation) settle into the activity list without losing
 *  the running row's input/start time or duplicating a row. */
export function settleOwnedWriteActivity(
  runId: string,
  activities: ToolActivity[],
  toolCallId: string,
  name: string,
  label: string,
  result: unknown,
): ToolActivity[] {
  const key = activityId(runId, toolCallId);
  return finishActivity(activities, key, "completed", result, { name, label });
}

function upsert(activities: ToolActivity[], row: ToolActivity): ToolActivity[] {
  const next = activities.filter((entry) => entry.id !== row.id);
  next.push(row);
  return next;
}

/** Mark a call settled with its bounded output; keeps the earlier input preview. */
export function finishActivity(
  activities: ToolActivity[],
  key: string,
  ending: "completed" | "failed" | "interrupted",
  result?: unknown,
  fallback?: { name: string; label: string },
): ToolActivity[] {
  const existing = activities.find((entry) => entry.id === key);
  const base: ToolActivity = existing ?? {
    id: key,
    name: fallback?.name ?? "action",
    label: fallback?.label ?? fallback?.name ?? "action",
    status: "running",
  };
  const row: ToolActivity = {
    ...base,
    status: ending === "completed" ? "completed" : "failed",
    ...(ending === "interrupted" ? { interrupted: true } : {}),
    output: clipToolOutput(result),
    result,
    endedAt: Date.now(),
  };
  return upsert(activities, row);
}

/** A live activity that a running turn shows at its tail, newest first. */
export function activeActivity(activities: readonly ToolActivity[]) {
  for (let index = activities.length - 1; index >= 0; index -= 1) {
    if (activities[index].status === "running") return activities[index];
  }
  return undefined;
}

/** Rows the transcript shows; `choose_sticker` stays out of the human activity list. */
export function visibleActivities(activities: readonly ToolActivity[]) {
  return activities.filter((activity) => activity.name !== "choose_sticker");
}

export function summarizeActivities(activities: readonly ToolActivity[]) {
  return activityCounts(visibleActivities(activities));
}

/** Streaming reasoning blocks: a model may interleave thinking with tool calls. */
export function appendReasoning(
  reasoning: ReasoningBlock[],
  id: string,
  delta: string,
): ReasoningBlock[] {
  const existing = reasoning.find((block) => block.id === id);
  if (!existing) {
    return [
      ...reasoning,
      {
        id,
        text: clipReasoning(delta),
        state: "running",
        startedAt: Date.now(),
      },
    ];
  }
  return reasoning.map((block) =>
    block.id === id
      ? { ...block, text: clipReasoning(block.text + delta), state: "running" }
      : block,
  );
}

export function endReasoning(
  reasoning: ReasoningBlock[],
  id: string,
): ReasoningBlock[] {
  return reasoning.map((block) =>
    block.id === id
      ? { ...block, state: "completed", endedAt: Date.now() }
      : block,
  );
}

export const REASONING_LIMITS = TOOL_ACTIVITY_LIMITS;

/** A completed turn cannot leave a call `running`; a call with no result is marked failed
 *  without claiming the user interrupted it. */
export function interruptOpenActivities(activities: ToolActivity[]): ToolActivity[] {
  return activities.map((activity) =>
    activity.status === "running"
      ? { ...activity, status: "failed" as const, endedAt: Date.now() }
      : activity,
  );
}

/** A turn that stopped mid-way records its open calls as interrupted, not failed. */
export function settleOpenActivities(
  activities: ToolActivity[],
  ending: "interrupted" | "failed",
): ToolActivity[] {
  return activities.map((activity) =>
    activity.status === "running"
      ? {
          ...activity,
          status: "failed" as const,
          ...(ending === "interrupted" ? { interrupted: true } : {}),
          endedAt: Date.now(),
        }
      : activity,
  );
}

/** A turn state a rerun observes. A `running` row on redelivery means the process died
 *  mid-turn: the end was never observed, so the turn is `unverifiable`, not `failed`. */
export function interruptedTurnState(previous: TurnState | null | undefined): TurnState {
  return previous === "running" ? "unverifiable" : "interrupted";
}

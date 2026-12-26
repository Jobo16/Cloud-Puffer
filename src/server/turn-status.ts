/**
 * Channel-agnostic live turn status: one bounded line from the current tool
 * activity, throttled so chat channels are not flooded.
 *
 * Modeled on Orca's `LocalTurnUi` (`turn-ui.ts`): readers see what the turn is
 * doing now, never raw tool payloads or results.
 */
import type { ToolActivity } from "../db/schema";
import {
  TOOL_ACTIVITY_LIMITS,
  runningActivityLabel,
  summarizeToolInput,
} from "../lib/agent-activity";

function bound(text: string) {
  const limit = TOOL_ACTIVITY_LIMITS.maxActivityTextChars;
  return text.length <= limit ? text : `${text.slice(0, limit - 1)}…`;
}

/** One short line for the running activity, else the last settled one. */
export function formatTurnStatus(
  activities: readonly ToolActivity[] | null | undefined,
): string | undefined {
  if (!activities?.length) return undefined;
  let activity = activities[activities.length - 1];
  for (let index = activities.length - 1; index >= 0; index -= 1) {
    if (activities[index].status === "running") {
      activity = activities[index];
      break;
    }
  }
  const label = runningActivityLabel(activity.name) || activity.label;
  const input = summarizeToolInput(activity.input);
  return bound(input ? `${label}「${input}」` : label);
}

/** Suppresses duplicate or too-frequent status text per key. */
export class TurnStatusThrottle {
  private readonly minIntervalMs: number;
  private readonly now: () => number;
  private readonly last = new Map<string, { text: string; at: number }>();

  constructor(opts: { minIntervalMs?: number; now?: () => number } = {}) {
    this.minIntervalMs = opts.minIntervalMs ?? 2500;
    this.now = opts.now ?? Date.now;
  }

  shouldUpdate(key: string, text: string): boolean {
    const now = this.now();
    const previous = this.last.get(key);
    if (previous) {
      if (previous.text === text) return false;
      if (now - previous.at < this.minIntervalMs) return false;
    }
    this.last.set(key, { text, at: now });
    return true;
  }
}

/** Reader-facing wording when a turn did not end on its own. */
export function interruptedNotice(
  turnState: string | null | undefined,
  errorCode: string | null | undefined,
): string | undefined {
  if (turnState === "unverifiable")
    return "这次回复被服务重启中断，已完成的操作保留。";
  if (turnState === "interrupted" || errorCode === "INTERRUPTED")
    return "这次回复已停止，已完成的操作仍然保留。";
  return undefined;
}

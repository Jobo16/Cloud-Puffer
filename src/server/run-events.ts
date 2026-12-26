/**
 * Per-user run event feed for `GET /api/app/events`.
 *
 * Two notification paths feed one SSE stream:
 * 1. An in-process bus (`publishRun` / `publishState`) for changes made by this web
 *    process, delivered immediately.
 * 2. A cheap DB digest polled at most every 2s, because the agent worker runs in a
 *    separate Node process and never touches this process's bus.
 *
 * The digest is one indexed query per user; it only carries counts and timestamps and is
 * never sent to the client. Message bodies stay out of the stream: the client fetches
 * `GET state` or `GET runs/:id` when told something changed.
 */
import { setTimeout as delay } from "node:timers/promises";
import { pool } from "../db";
import { requireUser } from "./http";

export type StateKey =
  | "tasks"
  | "memories"
  | "preferences"
  | "channels"
  | "all";

export type RunFeedEvent =
  | { type: "run"; runId: string }
  | { type: "state"; keys: StateKey[] };

type Listener = (event: RunFeedEvent) => void;

const listeners = new Map<string, Set<Listener>>();

function emit(userId: string, event: RunFeedEvent) {
  for (const listener of listeners.get(userId) ?? []) listener(event);
}

/** Instant notification that a run row for this user changed (new, updated or cancelled). */
export function publishRun(userId: string, runId: string) {
  emit(userId, { type: "run", runId });
}

/** Instant notification that non-run state changed; the client refetches `GET state`. */
export function publishState(userId: string, keys: StateKey[] = ["all"]) {
  emit(userId, { type: "state", keys });
}

export function subscribe(userId: string, listener: Listener) {
  let set = listeners.get(userId);
  if (!set) listeners.set(userId, (set = new Set()));
  set.add(listener);
  return () => {
    set.delete(listener);
    if (!set.size && listeners.get(userId) === set) listeners.delete(userId);
  };
}

export type StateDigest = {
  /** `count:max(updated_at):max(active updated_at)` over the user's runs. */
  runs: string;
  lastRunUpdated: string | null;
  tasks: string | null;
  memories: string | null;
  preferences: string | null;
  channels: string | null;
};

/** One small query per check: run aggregates plus the latest change in each non-run table. */
export async function readStateDigest(userId: string): Promise<StateDigest> {
  const { rows } = await pool().query<{
    run_count: number;
    run_updated: Date | null;
    run_active: Date | null;
    task_updated: Date | null;
    memory_updated: Date | null;
    preferences: string | null;
    channel_updated: Date | null;
  }>(
    `SELECT
       (SELECT count(*)::int FROM runs WHERE user_id = $1) AS run_count,
       (SELECT max(updated_at) FROM runs WHERE user_id = $1) AS run_updated,
       (SELECT max(updated_at) FROM runs
          WHERE user_id = $1 AND status IN ('queued', 'running')) AS run_active,
       (SELECT max(updated_at) FROM tasks WHERE user_id = $1) AS task_updated,
       (SELECT max(updated_at) FROM memories WHERE user_id = $1) AS memory_updated,
       (SELECT coalesce(
            (SELECT md5(concat_ws('|', agent_name, system_prompt, tasks_enabled, memory_enabled,
                     stickers_enabled, agent_device_id))
               FROM user_preferences WHERE user_id = $1),
            '')::text) AS preferences,
       (SELECT max(updated_at) FROM channels WHERE user_id = $1) AS channel_updated`,
    [userId],
  );
  const row = rows[0];
  const iso = (value: Date | null) => (value ? value.toISOString() : null);
  const runUpdated = iso(row?.run_updated ?? null);
  return {
    runs: `${row?.run_count ?? 0}:${runUpdated}:${iso(row?.run_active ?? null)}`,
    lastRunUpdated: runUpdated,
    tasks: iso(row?.task_updated ?? null),
    memories: iso(row?.memory_updated ?? null),
    preferences: row?.preferences ?? null,
    channels: iso(row?.channel_updated ?? null),
  };
}

export function stateKeysChanged(
  previous: StateDigest,
  next: StateDigest,
): StateKey[] {
  const keys: StateKey[] = [];
  if (previous.tasks !== next.tasks) keys.push("tasks");
  if (previous.memories !== next.memories) keys.push("memories");
  if (previous.preferences !== next.preferences) keys.push("preferences");
  if (previous.channels !== next.channels) keys.push("channels");
  return keys;
}

/** Runs touched at or after `since`; ties are re-sent because the client refetch is idempotent.
 *  A truncated answer tells the caller to fall back to a full state reload instead of
 *  silently dropping the overflow. */
async function changedRunIds(userId: string, since: string | null) {
  const limit = 200;
  const { rows } = await pool().query<{ id: string }>(
    since
      ? `SELECT id FROM runs
           WHERE user_id = $1 AND updated_at >= $2::timestamptz
           ORDER BY updated_at DESC LIMIT ${limit + 1}`
      : `SELECT id FROM runs WHERE user_id = $1
           ORDER BY updated_at DESC LIMIT ${limit + 1}`,
    since ? [userId, since] : [userId],
  );
  const truncated = rows.length > limit;
  return {
    ids: rows.slice(0, limit).map((row) => row.id),
    truncated,
  };
}

const POLL_MS = 2000;
const KEEPALIVE_MS = 15000;
/** Session revalidation is cheap but not free; the SSE loop runs every 2s, so check less often. */
const SESSION_RECHECK_MS = 10000;

/**
 * SSE stream for one signed-in user.
 *
 * Client contract (`text/event-stream`):
 * - `event: state`, `data: {"keys":["all"]}` on connect -> fetch `GET state`.
 * - `event: state`, `data: {"keys":["tasks"|"memories"|"preferences"|"channels"|"all"]}`
 *   when non-run state changed -> refetch `GET state`.
 * - `event: run`, `data: {"runId":"<uuid>"}` when a run is new or changed -> fetch
 *   `GET runs/:id` and merge it into the list.
 * - `: keepalive` comment every ~15s; ignored by EventSource.
 * The stream closes on sign-out or session revocation; EventSource reconnects and the
 * initial `state` event reloads everything.
 */
export function runEventStream(userId: string, request: Request): Response {
  const encoder = new TextEncoder();
  const stop = new AbortController();
  const signal = AbortSignal.any([request.signal, stop.signal]);
  const stream = new ReadableStream({
    async start(controller) {
      const pending: RunFeedEvent[] = [];
      let wake: (() => void) | null = null;
      const unsubscribe = subscribe(userId, (event) => {
        pending.push(event);
        wake?.();
      });
      let lastWrite = Date.now();
      let lastSessionCheck = Date.now();
      const write = (event: string, data: unknown) => {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`),
        );
        lastWrite = Date.now();
      };
      try {
        let digest = await readStateDigest(userId);
        write("state", { keys: ["all"] });
        while (!signal.aborted) {
          if (!pending.length) {
            const notified = new Promise<void>((resolve) => {
              wake = resolve;
            });
            const timer = delay(POLL_MS, undefined, { signal }).catch(
              () => undefined,
            );
            await Promise.race([notified, timer]);
            wake = null;
          }
          if (signal.aborted) break;
          // Recheck the database session so sign-out/reset also closes existing streams.
          if (Date.now() - lastSessionCheck >= SESSION_RECHECK_MS) {
            await requireUser(request);
            lastSessionCheck = Date.now();
          }
          const emittedRuns = new Set<string>();
          const stateKeys = new Set<StateKey>();
          for (const event of pending.splice(0)) {
            if (event.type === "run") emittedRuns.add(event.runId);
            else for (const key of event.keys) stateKeys.add(key);
          }
          for (const runId of emittedRuns) write("run", { runId });
          const next = await readStateDigest(userId);
          if (next.runs !== digest.runs) {
            const changed = await changedRunIds(
              userId,
              digest.lastRunUpdated,
            );
            for (const runId of changed.ids) {
              if (!emittedRuns.has(runId)) write("run", { runId });
            }
            // Too many changed runs to announce one by one: ask for a full snapshot instead.
            if (changed.truncated) stateKeys.add("all");
          }
          for (const key of stateKeysChanged(digest, next))
            stateKeys.add(key);
          if (stateKeys.size) write("state", { keys: [...stateKeys] });
          digest = next;
          if (Date.now() - lastWrite >= KEEPALIVE_MS) {
            controller.enqueue(encoder.encode(": keepalive\n\n"));
            lastWrite = Date.now();
          }
        }
      } catch {
        /* Reconnect performs normal authentication and database checks. */
      } finally {
        unsubscribe();
        if (!signal.aborted) controller.close();
      }
    },
    cancel() {
      stop.abort();
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "private, no-store",
      "X-Accel-Buffering": "no",
    },
  });
}

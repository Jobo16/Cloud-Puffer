"use client";
import {
  useCallback,
  useEffect,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import type { AppState } from "@/server/state";
import { api } from "@/lib/api";

export type AppEvents = {
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
  connected: boolean;
  refresh: () => Promise<void>;
};

/**
 * Owns the workspace snapshot and keeps it fresh from `/api/app/events`.
 *
 * The event stream carries change notifications, not full state:
 * - `event: state` (also sent on connect) means refetch the workspace snapshot.
 * - `event: run` carries one `runId`; runs are coalesced for 120ms and then fetched
 *   individually, so a turn streaming tool activity does not reload the whole snapshot.
 * - `onerror` marks the connection as degraded and refetches once, so the UI recovers
 *   even if the stream dropped between two changes.
 *
 * See `src/server/run-events.ts` for the server contract.
 */
export function useAppEvents(initial: AppState): AppEvents {
  const [state, setState] = useState(initial);
  const [connected, setConnected] = useState(true);

  useEffect(() => {
    const events = new EventSource("/api/app/events");
    let closed = false;
    let pendingRuns = new Set<string>();
    let flushTimer: ReturnType<typeof setTimeout> | undefined;

    const refreshState = () => {
      void api<AppState>("state")
        .then((next) => {
          if (!closed) setState(next);
        })
        .catch(() => undefined);
    };

    // Runs arrive one event per row change; batch the burst into one round of fetches.
    const flushRuns = () => {
      flushTimer = undefined;
      const ids = [...pendingRuns];
      pendingRuns = new Set();
      void Promise.all(
        ids.map((id) =>
          api<AppState["runs"][number]>(`runs/${id}`).catch(() => null),
        ),
      ).then((fetched) => {
        if (closed) return;
        const byId = new Map(
          fetched
            .filter((run): run is AppState["runs"][number] => Boolean(run))
            .map((run) => [run.id, run]),
        );
        if (!byId.size) return;
        setState((previous) => {
          const runs = previous.runs.map((run) => byId.get(run.id) ?? run);
          const known = new Set(runs.map((run) => run.id));
          // A run created after the last snapshot has no slot yet; append it in arrival order.
          for (const run of byId.values())
            if (!known.has(run.id)) runs.push(run);
          return { ...previous, runs };
        });
      });
    };

    events.addEventListener("state", () => {
      setConnected(true);
      refreshState();
    });

    events.addEventListener("run", (event) => {
      setConnected(true);
      try {
        const data = JSON.parse((event as MessageEvent<string>).data) as {
          runId?: string;
        };
        if (!data.runId) return;
        pendingRuns.add(data.runId);
        if (!flushTimer) flushTimer = setTimeout(flushRuns, 120);
      } catch {
        // A malformed run event is treated like a state change: reload the snapshot.
        refreshState();
      }
    });

    events.onerror = () => {
      setConnected(false);
      // EventSource reconnects on its own; refetch now so the UI is not stale meanwhile.
      refreshState();
    };

    return () => {
      closed = true;
      if (flushTimer) clearTimeout(flushTimer);
      events.close();
    };
  }, []);

  const refresh = useCallback(async () => {
    setState(await api<AppState>("state"));
  }, []);

  return { state, setState, connected, refresh };
}

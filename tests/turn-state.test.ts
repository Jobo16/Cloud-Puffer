import { describe, expect, it } from "vitest";
import type { ToolActivity } from "../src/db/schema";
import {
  activityId,
  interruptOpenActivities,
  mergeActivities,
  settleOpenActivities,
  startActivity,
} from "../src/server/turn-state";

const base = (overrides: Partial<ToolActivity> = {}): ToolActivity => ({
  id: "run:call",
  name: "create_task",
  label: "正在添加待办",
  status: "running",
  startedAt: 10,
  ...overrides,
});

describe("mergeActivities", () => {
  it("never demotes a row ownedWrite already settled back to running", () => {
    const running = base();
    const settled = base({ status: "completed", output: "ok", endedAt: 20 });
    const merged = mergeActivities([settled], [running]);
    expect(merged).toEqual([settled]);
  });

  it("keeps a streaming row that has no stored counterpart and accepts a newer settle", () => {
    const running = base();
    expect(mergeActivities([], [running])).toEqual([running]);
    const older = base({ status: "completed", endedAt: 10 });
    const newer = base({ status: "failed", interrupted: true, endedAt: 30 });
    expect(mergeActivities([older], [newer])).toEqual([newer]);
    expect(mergeActivities([newer], [older])).toEqual([newer]);
  });

  it("keeps both rows when they are different calls", () => {
    const first = base({ id: "run:a" });
    const second = base({ id: "run:b", name: "save_memory" });
    const merged = mergeActivities([first], [second]);
    expect(merged.map((row) => row.id).sort()).toEqual(["run:a", "run:b"]);
  });
});

describe("activity ids and endings", () => {
  it("shares runId:toolCallId between the streaming writer and ownedWrite", () => {
    const row = startActivity("run-1", "call-1", "create_task", "正在添加待办", {
      title: "整理书桌",
    });
    expect(row.id).toBe(activityId("run-1", "call-1"));
    expect(row.input).toBe("整理书桌");
  });

  it("does not call a leftover running call interrupted on a completed turn", () => {
    const settled = interruptOpenActivities([
      base({ status: "running" }),
      base({ id: "run:done", status: "completed" }),
    ]);
    expect(settled[0]).toMatchObject({ status: "failed" });
    expect(settled[0].interrupted).toBeUndefined();
    expect(settled[1].status).toBe("completed");
  });

  it("marks open calls interrupted only when the turn itself stopped", () => {
    const stopped = settleOpenActivities([base()], "interrupted");
    expect(stopped[0]).toMatchObject({ status: "failed", interrupted: true });
    const failed = settleOpenActivities([base()], "failed");
    expect(failed[0].status).toBe("failed");
    expect(failed[0].interrupted).toBeUndefined();
  });
});

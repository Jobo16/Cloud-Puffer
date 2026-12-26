import { describe, expect, it } from "vitest";
import {
  describeActivityLabel,
  describeLiveLine,
  describeTurnSummary,
  endingNotice,
  visibleTurnActivities,
  type TurnRun,
} from "../src/lib/turn-presentation";

const startedAt = "2026-01-01T00:00:00.000Z";
const completedAt = "2026-01-01T00:00:12.000Z";

describe("describeTurnSummary", () => {
  it("counts completed and failed actions for a settled turn", () => {
    const run: TurnRun = {
      status: "completed",
      startedAt,
      completedAt,
      turnState: "completed",
      activities: [
        { id: "a", name: "create_task", label: "正在添加待办", status: "completed" },
        { id: "b", name: "update_task", label: "正在更新待办", status: "completed" },
        { id: "c", name: "delete_task", label: "正在删除待办", status: "failed" },
      ],
    };
    const summary = describeTurnSummary(run, "zh");
    expect(summary).not.toBeNull();
    expect(summary?.counts).toEqual({ completed: 2, failed: 1, interrupted: 0 });
    expect(summary?.label).toBe("已完成 2 个操作 · 1 个失败");
    expect(summary?.showDuration).toBe(true);
    expect(summary?.durationSeconds).toBe(12);
    expect(describeTurnSummary(run, "en")?.label).toBe("2 actions · 1 failed");
  });

  it("counts an interrupted call separately from a failed one", () => {
    const run: TurnRun = {
      status: "cancelled",
      turnState: "interrupted",
      activities: [
        {
          id: "a",
          name: "create_task",
          label: "正在添加待办",
          status: "failed",
          interrupted: true,
        },
      ],
    };
    const summary = describeTurnSummary(run, "zh");
    expect(summary?.counts).toEqual({ completed: 0, failed: 0, interrupted: 1 });
    expect(summary?.label).toBe("1 个被中断");
    expect(describeTurnSummary(run, "en")?.label).toBe("1 interrupted");
  });

  it("suppresses the duration when the end was inferred", () => {
    const run: TurnRun = {
      status: "failed",
      turnState: "unverifiable",
      endInferred: true,
      startedAt,
      completedAt,
      activities: [
        { id: "a", name: "create_task", label: "正在添加待办", status: "completed" },
      ],
    };
    const summary = describeTurnSummary(run, "zh");
    expect(summary?.showDuration).toBe(false);
    expect(summary?.durationSeconds).toBeNull();
    expect(endingNotice(run, "zh")).toBe(
      "这次回复被服务重启中断，已完成的操作保留",
    );
    expect(endingNotice(run, "zh")).not.toContain("用时");
  });

  it("omits the duration when the host never observed both ends", () => {
    const run: TurnRun = {
      status: "completed",
      turnState: "completed",
      startedAt,
      completedAt: null,
      activities: [
        { id: "a", name: "create_task", label: "正在添加待办", status: "completed" },
      ],
    };
    expect(describeTurnSummary(run, "zh")?.durationSeconds).toBeNull();
  });

  it("returns null when there is nothing to collapse", () => {
    expect(
      describeTurnSummary(
        { status: "completed", turnState: "completed", activities: [], reasoning: [] },
        "zh",
      ),
    ).toBeNull();
    expect(describeTurnSummary({ status: "completed" }, "en")).toBeNull();
  });

  it("filters out choose_sticker activities", () => {
    const run: TurnRun = {
      status: "completed",
      turnState: "completed",
      activities: [
        { id: "a", name: "choose_sticker", label: "正在选择表情", status: "completed" },
      ],
    };
    expect(visibleTurnActivities(run.activities)).toEqual([]);
    expect(describeTurnSummary(run, "zh")).toBeNull();

    const mixed: TurnRun = {
      ...run,
      activities: [
        { id: "a", name: "choose_sticker", label: "正在选择表情", status: "completed" },
        { id: "b", name: "create_task", label: "正在添加待办", status: "completed" },
      ],
    };
    expect(describeTurnSummary(mixed, "zh")?.counts).toEqual({
      completed: 1,
      failed: 0,
      interrupted: 0,
    });
  });

  it("summarizes reasoning-only turns without a count", () => {
    const run: TurnRun = {
      status: "completed",
      turnState: "completed",
      reasoning: [{ id: "r", text: "thinking it through", state: "completed" }],
    };
    expect(describeTurnSummary(run, "zh")?.label).toBe("思考过程");
    expect(describeTurnSummary(run, "en")?.label).toBe("Thinking");
  });

  it("returns null for a running turn, which lives at its tail instead", () => {
    expect(
      describeTurnSummary(
        {
          status: "running",
          activities: [
            { id: "a", name: "create_task", label: "正在添加待办", status: "running" },
          ],
        },
        "zh",
      ),
    ).toBeNull();
  });
});

describe("describeLiveLine", () => {
  it("shows the running tool label with its input preview", () => {
    const run: TurnRun = {
      status: "running",
      activities: [
        { id: "a", name: "create_task", label: "正在添加待办", status: "running", input: "买牛奶" },
      ],
    };
    expect(describeLiveLine(run)).toEqual({
      kind: "activity",
      label: "正在添加待办",
      input: "买牛奶",
    });
  });

  it("shows the newest running call when several activities exist", () => {
    const run: TurnRun = {
      status: "running",
      activities: [
        { id: "a", name: "create_task", label: "正在添加待办", status: "completed" },
        { id: "b", name: "list_tasks", label: "正在查看待办", status: "running" },
      ],
    };
    expect(describeLiveLine(run)).toEqual({
      kind: "activity",
      label: "正在查看待办",
    });
  });

  it("shows thinking while reasoning streams with no running call", () => {
    const run: TurnRun = {
      status: "running",
      activities: [
        { id: "a", name: "create_task", label: "正在添加待办", status: "completed" },
      ],
      reasoning: [{ id: "r", text: "let me think", state: "running" }],
    };
    expect(describeLiveLine(run)).toEqual({ kind: "thinking" });
  });

  it("shows working when a run has started but nothing else is live", () => {
    expect(
      describeLiveLine({
        status: "running",
        activities: [
          { id: "a", name: "choose_sticker", label: "正在选择表情", status: "running" },
        ],
        reasoning: [{ id: "r", text: "done", state: "completed" }],
      }),
    ).toEqual({ kind: "working" });
  });

  it("returns null for a settled or queued turn", () => {
    expect(describeLiveLine({ status: "completed" })).toBeNull();
    expect(describeLiveLine({ status: "queued" })).toBeNull();
  });
});

describe("activity wording", () => {
  it("turns the running verb into the settled form and localizes it", () => {
    expect(
      describeActivityLabel(
        { name: "create_task", label: "正在添加待办", status: "completed" },
        "zh",
      ),
    ).toBe("已添加待办");
    expect(
      describeActivityLabel(
        { name: "create_task", label: "正在添加待办", status: "completed" },
        "en",
      ),
    ).toBe("Task added");
  });

  it("drops the progressive prefix for failed and interrupted rows", () => {
    expect(
      describeActivityLabel(
        { name: "create_task", label: "正在添加待办", status: "failed" },
        "zh",
      ),
    ).toBe("添加待办");
    expect(
      describeActivityLabel(
        {
          name: "create_task",
          label: "正在添加待办",
          status: "failed",
          interrupted: true,
        },
        "zh",
      ),
    ).toBe("添加待办");
  });

  it("keeps the stopped wording for an interrupted turn", () => {
    expect(endingNotice({ status: "cancelled" }, "zh")).toBe(
      "已停止 · 已完成的操作仍然保留",
    );
    expect(endingNotice({ status: "failed", turnState: "interrupted" }, "en")).toBe(
      "Stopped · Completed actions remain saved",
    );
    expect(endingNotice({ status: "completed", turnState: "completed" }, "zh")).toBeNull();
  });
});

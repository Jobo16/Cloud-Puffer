import { describe, expect, it } from "vitest";
import {
  describeTurnSummary,
  endingNotice,
  describeLiveLine,
  type TurnRun,
} from "../src/lib/turn-presentation";

const settled = (overrides: Partial<TurnRun> = {}): TurnRun => ({
  status: "failed",
  turnState: "failed",
  startedAt: "2026-01-01T00:00:00.000Z",
  completedAt: "2026-01-01T00:00:03.000Z",
  activities: [],
  reasoning: [],
  ...overrides,
});

describe("turnState wording", () => {
  it("does not claim a service restart for an ordinary model failure", () => {
    expect(endingNotice(settled(), "zh")).toBeNull();
    expect(endingNotice(settled(), "en")).toBeNull();
  });

  it("reports a restart only when the end was inferred or unverifiable", () => {
    expect(
      endingNotice(settled({ turnState: "unverifiable" }), "zh"),
    ).toContain("服务重启");
    expect(
      endingNotice(
        settled({ turnState: "completed", endInferred: true }),
        "en",
      ),
    ).toContain("service restart");
  });

  it("keeps the stopped wording for interruptions", () => {
    expect(endingNotice(settled({ status: "cancelled" }), "zh")).toContain(
      "已停止",
    );
    expect(endingNotice(settled({ turnState: "interrupted" }), "zh")).toContain(
      "已停止",
    );
  });

  it("shows duration for an observed end and omits it when the end was inferred", () => {
    const activity = {
      id: "a",
      name: "create_task",
      label: "正在添加待办",
      status: "failed" as const,
    };
    const summary = describeTurnSummary(
      settled({ activities: [activity] }),
      "zh",
    );
    expect(summary?.showDuration).toBe(true);
    const inferred = describeTurnSummary(
      settled({
        activities: [activity],
        endInferred: true,
        turnState: "unverifiable",
      }),
      "zh",
    );
    expect(inferred?.showDuration).toBe(false);
    expect(inferred?.durationSeconds).toBeNull();
  });
});

describe("live line", () => {
  it("prefers the running tool and its input over plain thinking", () => {
    const run: TurnRun = {
      status: "running",
      activities: [
        {
          id: "a",
          name: "create_task",
          label: "正在添加待办",
          status: "running",
          input: "整理书桌",
        },
      ],
      reasoning: [{ id: "r", text: "hmm", state: "running" }],
    };
    expect(describeLiveLine(run)).toEqual({
      kind: "activity",
      label: "正在添加待办",
      input: "整理书桌",
    });
  });

  it("returns thinking while only reasoning streams", () => {
    expect(
      describeLiveLine({
        status: "running",
        activities: [],
        reasoning: [{ id: "r", text: "x", state: "running" }],
      }),
    ).toEqual({ kind: "thinking" });
  });
});

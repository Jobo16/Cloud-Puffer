import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { GrammyError } from "grammy";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db, pool } from "../src/db";
import {
  conversations,
  runs,
  telegramConnections,
  user,
} from "../src/db/schema";
import { startChannelStatusWatcher } from "../src/server/channel-status";
import {
  clearTelegramStatus,
  sendTelegramStatus,
  updateTelegramStatus,
  type TelegramSender,
} from "../src/server/telegram";
import {
  TurnStatusThrottle,
  formatTurnStatus,
  interruptedNotice,
} from "../src/server/turn-status";
import { TOOL_ACTIVITY_LIMITS } from "../src/lib/agent-activity";
import type { ToolActivity } from "../src/db/schema";

let owner: string;
const botId = "123456";
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const notModified = () =>
  new GrammyError(
    "Call to 'editMessageText' failed! (400: Bad Request: message is not modified)",
    {
      ok: false,
      error_code: 400,
      description: "Bad Request: message is not modified",
    },
    "editMessageText",
    {},
  );

const api = () => ({
  sendMessage: vi.fn().mockResolvedValue({ message_id: 7 }),
  editMessageText: vi.fn().mockResolvedValue(true),
  deleteMessage: vi.fn().mockResolvedValue(true),
});
type MockApi = ReturnType<typeof api>;
const asSender = (mock: MockApi) => mock as unknown as TelegramSender;

const activity = (overrides: Partial<ToolActivity> = {}): ToolActivity => ({
  id: "a1",
  name: "create_task",
  label: "正在添加待办",
  status: "running",
  ...overrides,
});

beforeEach(async () => {
  owner = randomUUID();
  await db().insert(user).values({
    id: owner,
    name: "Test",
    email: `${owner}@puffer.test`,
    emailVerified: true,
  });
});
afterEach(async () => {
  await db().delete(user).where(eq(user.id, owner));
});
afterAll(async () => {
  await pool().end();
});

async function seedTelegramRun(values: Partial<typeof runs.$inferInsert> = {}) {
  const [connection] = await db()
    .insert(telegramConnections)
    .values({
      userId: owner,
      botId,
      peerId: `peer-${owner}`,
      chatId: `chat-${owner}`,
    })
    .returning();
  await db().insert(conversations).values({ userId: owner }).onConflictDoNothing();
  const [conversation] = await db()
    .select()
    .from(conversations)
    .where(eq(conversations.userId, owner));
  const [run] = await db()
    .insert(runs)
    .values({
      userId: owner,
      conversationId: conversation.id,
      source: "telegram",
      requestKey: randomUUID(),
      input: "test",
      status: "running",
      turnState: "running",
      channelId: connection.id,
      deliveryStatus: "pending",
      ...values,
    })
    .returning();
  return { connection, conversation, run };
}

describe("TurnStatusThrottle", () => {
  it("passes the first update, then suppresses repeats and rapid changes", () => {
    let now = 1000;
    const throttle = new TurnStatusThrottle({ minIntervalMs: 100, now: () => now });
    expect(throttle.shouldUpdate("run-1", "a")).toBe(true);
    expect(throttle.shouldUpdate("run-1", "a")).toBe(false);
    now += 10;
    expect(throttle.shouldUpdate("run-1", "b")).toBe(false);
    now += 100;
    expect(throttle.shouldUpdate("run-1", "b")).toBe(true);
    expect(throttle.shouldUpdate("run-1", "b")).toBe(false);
  });

  it("keeps per-key state isolated", () => {
    const throttle = new TurnStatusThrottle({ minIntervalMs: 100, now: () => 0 });
    expect(throttle.shouldUpdate("first", "a")).toBe(true);
    expect(throttle.shouldUpdate("second", "a")).toBe(true);
    expect(throttle.shouldUpdate("first", "a")).toBe(false);
  });
});

describe("formatTurnStatus", () => {
  it("produces a bounded single line from the running activity input", () => {
    const text = formatTurnStatus([
      activity({ input: `整理书桌${"长".repeat(300)}` }),
    ]);
    expect(text).toBeDefined();
    expect(text).not.toContain("\n");
    expect(text!.length).toBeLessThanOrEqual(
      TOOL_ACTIVITY_LIMITS.maxActivityTextChars,
    );
    expect(text).toContain("正在添加待办");
    expect(text).toContain("整理书桌");
  });

  it("returns undefined with no activity and never leaks output", () => {
    expect(formatTurnStatus([])).toBeUndefined();
    expect(formatTurnStatus(undefined)).toBeUndefined();
    const text = formatTurnStatus([
      activity({ input: "整理书桌", output: "SECRET_RESULT" }),
    ]);
    expect(text).toBeDefined();
    expect(text).not.toContain("SECRET_RESULT");
  });
});

describe("interruptedNotice", () => {
  it("localizes restart and stop notices", () => {
    expect(interruptedNotice("unverifiable", null)).toContain("服务重启");
    expect(interruptedNotice("interrupted", null)).toContain("已停止");
    expect(interruptedNotice("completed", "INTERRUPTED")).toContain("已停止");
    expect(interruptedNotice("completed", null)).toBeUndefined();
  });
});

describe("Telegram status helpers", () => {
  it("calls the right API methods and swallows errors", async () => {
    const mock = api();
    await expect(sendTelegramStatus(asSender(mock), "42", "正在处理…")).resolves.toBe(
      7,
    );
    expect(mock.sendMessage).toHaveBeenCalledWith("42", "正在处理…", {
      link_preview_options: { is_disabled: true },
    });
    mock.sendMessage.mockRejectedValueOnce(new Error("boom"));
    await expect(sendTelegramStatus(asSender(mock), "42", "x")).resolves.toBeUndefined();

    await updateTelegramStatus(asSender(mock), "42", 7, "next");
    expect(mock.editMessageText).toHaveBeenCalledWith("42", 7, "next");
    mock.editMessageText.mockRejectedValueOnce(notModified());
    await expect(
      updateTelegramStatus(asSender(mock), "42", 7, "same"),
    ).resolves.toBeUndefined();

    await clearTelegramStatus(asSender(mock), "42", 7);
    expect(mock.deleteMessage).toHaveBeenCalledWith("42", 7);
    mock.deleteMessage.mockRejectedValueOnce(new Error("delete failed"));
    await expect(clearTelegramStatus(asSender(mock), "42", 7)).resolves.toBeUndefined();
  });

  it("tolerates senders without optional methods", async () => {
    const minimal = { sendMessage: vi.fn().mockResolvedValue({ message_id: 1 }) };
    await expect(
      updateTelegramStatus(minimal as unknown as TelegramSender, "42", 1, "x"),
    ).resolves.toBeUndefined();
    await expect(
      clearTelegramStatus(minimal as unknown as TelegramSender, "42", 1),
    ).resolves.toBeUndefined();
  });
});

describe("startChannelStatusWatcher", () => {
  it("sends one status message and clears it when the run settles", async () => {
    const { run } = await seedTelegramRun({
      activities: [activity({ input: "整理书桌" })],
    });
    const mock = api();
    const watcher = startChannelStatusWatcher({
      intervalMs: 50,
      api: asSender(mock),
    });
    try {
      watcher.watchRun(run.id);
      await sleep(200);
      expect(mock.sendMessage).toHaveBeenCalledOnce();
      await db()
        .update(runs)
        .set({ status: "completed", turnState: "completed" })
        .where(eq(runs.id, run.id));
      await sleep(200);
      expect(mock.deleteMessage).toHaveBeenCalledWith(`chat-${owner}`, 7);
      await db()
        .update(runs)
        .set({ activities: [activity({ input: "新的待办" })] })
        .where(eq(runs.id, run.id));
      await sleep(150);
      expect(mock.sendMessage).toHaveBeenCalledOnce();
    } finally {
      await watcher.stop();
    }
  });
});

import { Api } from "grammy";
import { and, eq } from "drizzle-orm";
import { db } from "../db";
import { runs, telegramConnections } from "../db/schema";
import { config } from "./config";
import {
  clearTelegramStatus,
  sendTelegramStatus,
  updateTelegramStatus,
  type TelegramSender,
} from "./telegram";
import { TurnStatusThrottle, formatTurnStatus } from "./turn-status";

const DEFAULT_INTERVAL_MS = 1500;
const DEFAULT_MAX_WATCHES = 4;
const STATUS_PLACEHOLDER = "正在处理…";

type Watch = {
  runId: string;
  active: boolean;
  chatId?: string;
  api?: TelegramSender;
  messageId?: number;
  timer?: ReturnType<typeof setTimeout>;
  throttle: TurnStatusThrottle;
  inflight?: Promise<void>;
};

/**
 * Drives one live Telegram status message per running Telegram turn.
 *
 * Polls the run row (the worker writes activities as it goes); the status
 * message is sent once, edited through `TurnStatusThrottle`, and cleared when
 * the run settles. Watchers are capped and cleaned up by `stop()`.
 */
export function startChannelStatusWatcher(
  deps: {
    intervalMs?: number;
    api?: TelegramSender;
    /** Watches allowed at once; the worker passes its agent concurrency so every
     *  concurrent Telegram turn can show a status. */
    maxConcurrent?: number;
  } = {},
) {
  const intervalMs = deps.intervalMs ?? DEFAULT_INTERVAL_MS;
  const maxConcurrent = deps.maxConcurrent ?? DEFAULT_MAX_WATCHES;
  const watches = new Map<string, Watch>();
  let stopped = false;

  const clearStatus = async (watch: Watch) => {
    if (watch.messageId === undefined || !watch.api || !watch.chatId) return;
    const { api, chatId, messageId } = {
      api: watch.api,
      chatId: watch.chatId,
      messageId: watch.messageId,
    };
    watch.messageId = undefined;
    await clearTelegramStatus(api, chatId, messageId);
  };

  const drop = async (watch: Watch) => {
    watch.active = false;
    if (watch.timer) clearTimeout(watch.timer);
    watches.delete(watch.runId);
    await clearStatus(watch);
  };

  const resolveChatId = async (run: {
    userId: string;
    channelId: string | null;
  }): Promise<string | undefined> => {
    const env = config();
    if (!env.TELEGRAM_ENABLED || !run.channelId) return undefined;
    if (!deps.api && !env.TELEGRAM_BOT_TOKEN) return undefined;
    const [connection] = await db()
      .select()
      .from(telegramConnections)
      .where(
        and(
          eq(telegramConnections.id, run.channelId),
          eq(telegramConnections.userId, run.userId),
        ),
      );
    if (!connection) return undefined;
    const botId = env.TELEGRAM_BOT_TOKEN?.split(":")[0] ?? "";
    if (connection.botId !== botId) return undefined;
    return connection.chatId;
  };

  const poll = async (watch: Watch) => {
    const [run] = await db()
      .select({
        source: runs.source,
        status: runs.status,
        activities: runs.activities,
        userId: runs.userId,
        channelId: runs.channelId,
      })
      .from(runs)
      .where(eq(runs.id, watch.runId));
    if (stopped || !watch.active) return;
    if (
      !run ||
      run.source !== "telegram" ||
      !["queued", "running"].includes(run.status)
    ) {
      await drop(watch);
      return;
    }
    if (run.status === "running") {
      if (!watch.chatId) {
        watch.chatId = await resolveChatId(run);
        if (!watch.chatId) {
          await drop(watch);
          return;
        }
      }
      watch.api ??= deps.api ?? new Api(config().TELEGRAM_BOT_TOKEN!);
      const text = formatTurnStatus(run.activities) ?? STATUS_PLACEHOLDER;
      if (watch.messageId === undefined) {
        if (watch.throttle.shouldUpdate(watch.runId, text)) {
          watch.messageId = await sendTelegramStatus(
            watch.api,
            watch.chatId,
            text,
          );
          if (watch.messageId === undefined) {
            await drop(watch);
            return;
          }
        }
      } else if (watch.throttle.shouldUpdate(watch.runId, text)) {
        await updateTelegramStatus(
          watch.api,
          watch.chatId,
          watch.messageId,
          text,
        );
      }
    }
    if (!stopped && watch.active) schedule(watch);
  };

  const schedule = (watch: Watch, delay = intervalMs) => {
    if (stopped || !watch.active) return;
    watch.timer = setTimeout(() => {
      watch.timer = undefined;
      const next = poll(watch)
        .catch(() => drop(watch))
        .finally(() => {
          if (watch.inflight === next) watch.inflight = undefined;
        });
      watch.inflight = next;
    }, delay);
  };

  const watchRun = (runId: string) => {
    if (stopped || watches.has(runId)) return;
    if (watches.size >= maxConcurrent) return;
    const watch: Watch = {
      runId,
      active: true,
      throttle: new TurnStatusThrottle(),
    };
    watches.set(runId, watch);
    schedule(watch, 0);
  };

  const stop = async () => {
    if (stopped) return;
    stopped = true;
    const active = [...watches.values()];
    for (const watch of active) if (watch.timer) clearTimeout(watch.timer);
    await Promise.all(active.map((watch) => watch.inflight ?? Promise.resolve()));
    await Promise.all(active.map((watch) => clearStatus(watch)));
    watches.clear();
  };

  return { watchRun, stop };
}

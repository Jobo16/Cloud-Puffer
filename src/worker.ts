import { eq } from "drizzle-orm";
import { pool, db } from "./db";
import { runs } from "./db/schema";
import { config } from "./server/config";
import { AGENT_QUEUE, createWorkerQueue } from "./server/queue";
import { executeRun } from "./server/agent";
import { deliverRun, superviseChannels } from "./server/ilink";
import { createQqBot, deliverQqRun } from "./server/qq";
import { createTelegramBot, deliverTelegramRun } from "./server/telegram";
import { deliverChannelRun } from "./server/channel-delivery";
import { expireLocalRuns } from "./server/agent-devices";
import { startChannelStatusWatcher } from "./server/channel-status";
import {
  adoptMissingDeliveries,
  claimNextDeliveries,
  enqueueDelivery,
  markDelivered,
  markFailed,
  type ChannelSource,
} from "./server/delivery-outbox";

// This worker holds a DB lease so an accidental second instance cannot poll the same channels.
// Concurrency is configurable through WORKER_AGENT_CONCURRENCY (ordered per user).
const lease = await pool().connect();
const {
  rows: [lock],
} = await lease.query("SELECT pg_try_advisory_lock(742199320) AS acquired");
if (!lock.acquired) {
  lease.release();
  await pool().end();
  throw new Error("A Cloud Puffer worker is already running for this database.");
}
const controller = new AbortController();
const boss = createWorkerQueue();
let channelTask: Promise<void> | undefined;
let qqTask: Promise<void> | undefined;
let telegramTask: Promise<void> | undefined;
const qqBot = createQqBot();
const telegramBot = createTelegramBot();
// One live "working on it" status message per running Telegram turn; cleared when the turn ends.
const statusWatcher = startChannelStatusWatcher({
  ...(telegramBot?.api ? { api: telegramBot.api } : {}),
  maxConcurrent: config().WORKER_AGENT_CONCURRENCY,
});
let stopping = false;
const OUTBOX_DRAIN_INTERVAL_MS = 5000;
const OUTBOX_DRAIN_BATCH = 4;
const localRunSweep = setInterval(() => {
  void expireLocalRuns().catch(() => console.error("local_run_sweep_failed"));
}, 30_000);

/** Maps the run's settled delivery state back onto its outbox row. `accepted` completes the
 *  row; rejected/never-sent and uncertain (`unknown`/`partial`) results are terminal for the
 *  outbox — an Orca rule: a network-unknown send may have reached the user and is never
 *  auto-resent. Anything still pending stays retryable behind the stale window. */
async function settleOutboxRow(outboxId: string, runId: string) {
  const [run] = await db()
    .select({
      deliveryStatus: runs.deliveryStatus,
      deliveryError: runs.deliveryError,
    })
    .from(runs)
    .where(eq(runs.id, runId));
  if (!run) {
    await markFailed(outboxId, "RUN_MISSING", { permanent: true });
    return;
  }
  const status = run.deliveryStatus;
  if (status === "accepted") {
    await markDelivered(outboxId);
  } else if (
    status === "failed" ||
    status === "not_sent" ||
    status === "unknown" ||
    status === "partial"
  ) {
    await markFailed(outboxId, run.deliveryError ?? status, { permanent: true });
  } else {
    // Still pending (or another sender is mid-submit): retryable after the stale window.
    await markFailed(outboxId, run.deliveryError ?? status);
  }
}

async function drainDeliveryOutbox() {
  // Adopt a reply whose process died after the turn finished but before its outbox row
  // was written; the atomic insert makes this idempotent.
  await adoptMissingDeliveries(OUTBOX_DRAIN_BATCH).catch(() =>
    console.error("outbox_adopt_failed"),
  );
  const claimed = await claimNextDeliveries(OUTBOX_DRAIN_BATCH);
  for (const row of claimed) {
    try {
      const source = row.source as ChannelSource;
      if (source === "wechat") await deliverRun(row.runId);
      else if (source === "qq") await deliverQqRun(row.runId, qqBot);
      else if (source === "telegram")
        await deliverTelegramRun(row.runId, telegramBot?.api);
      await settleOutboxRow(row.id, row.runId);
    } catch (error) {
      console.error("outbox_drain_row_failed", row.id);
      await markFailed(row.id, String(error)).catch(() =>
        console.error("outbox_drain_mark_failed", row.id),
      );
    }
  }
}
const outboxDrain = setInterval(() => {
  void drainDeliveryOutbox().catch(() => console.error("outbox_drain_failed"));
}, OUTBOX_DRAIN_INTERVAL_MS);
const shutdown = async () => {
  if (stopping) return;
  stopping = true;
  clearInterval(localRunSweep);
  clearInterval(outboxDrain);
  controller.abort();
  if (telegramBot?.isRunning()) await telegramBot.stop();
  await statusWatcher.stop();
  await channelTask;
  await qqTask;
  await telegramTask;
  await boss.stop({ graceful: true, timeout: 150000 });
  await lease.query("SELECT pg_advisory_unlock(742199320)");
  lease.release();
  await pool().end();
  process.exit(0);
};
lease.on("error", () => {
  console.error("worker_lease_lost");
  process.exit(1);
});
process.once("SIGTERM", () => void shutdown());
process.once("SIGINT", () => void shutdown());
await db()
  .update(runs)
  .set({
    deliveryStatus: "unknown",
    deliveryError: "INTERRUPTED",
    updatedAt: new Date(),
  })
  .where(eq(runs.deliveryStatus, "submitting"));
await boss.start();
await boss.work<{ runId: string }>(
  AGENT_QUEUE,
  {
    localConcurrency: config().WORKER_AGENT_CONCURRENCY,
    pollingIntervalSeconds: 0.5,
  },
  async ([job]) => {
    statusWatcher.watchRun(job.data.runId);
    await executeRun(job.data.runId);
    // Record the reply in the durable outbox before the inline delivery. If the process dies
    // between these steps, the drain interval picks the row up and delivers it later.
    let outboxId: string | undefined;
    try {
      const [run] = await db()
        .select({ userId: runs.userId, source: runs.source })
        .from(runs)
        .where(eq(runs.id, job.data.runId));
      if (run && run.source !== "web") {
        const row = await enqueueDelivery(
          job.data.runId,
          run.userId,
          run.source,
        );
        outboxId = row?.id;
      }
    } catch {
      console.error("outbox_enqueue_failed", job.data.runId);
    }
    await deliverChannelRun(job.data.runId, {
      qq: qqBot,
      telegram: telegramBot?.api,
    });
    // The channel delivery functions claim the run atomically (`pending` -> `submitting`), so
    // this inline path and the drain interval can race safely: one sends, the other is a no-op.
    if (outboxId)
      await settleOutboxRow(outboxId, job.data.runId).catch(() =>
        console.error("outbox_settle_failed", outboxId),
      );
  },
);
if (config().ILINK_ENABLED)
  channelTask = superviseChannels(controller.signal).catch(() => {
    console.error("channel_supervisor_stopped");
    void shutdown();
  });
if (qqBot)
  qqTask = qqBot.start(controller.signal).catch(() => {
    // QQ configuration/connectivity must not take down web and WeChat processing.
    console.error(
      "qq_gateway_stopped; check QQ configuration and restart the worker",
    );
  });
if (telegramBot)
  telegramTask = telegramBot.start({ allowed_updates: ["message"] }).catch(() => {
    console.error("telegram_polling_stopped; check Telegram configuration and restart the worker");
  });
console.log(
  `Cloud Puffer worker ready; ${config().WORKER_AGENT_CONCURRENCY} concurrent agent slots, ordered turns per user.`,
);

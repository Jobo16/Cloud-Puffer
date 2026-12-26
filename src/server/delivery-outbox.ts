import { and, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { db } from "../db";
import { deliveryOutbox } from "../db/schema";

/** Web replies are read in the app; only messaging channels are outboxed. */
export type ChannelSource = "wechat" | "qq" | "telegram";

/** A claimed row older than this is treated as a crashed attempt and may be reclaimed. */
export const CLAIM_STALE_MINUTES = 5;
/** A row is abandoned once this many claim attempts have happened. */
export const MAX_DELIVERY_ATTEMPTS = 5;

export async function enqueueDelivery(
  runId: string,
  userId: string,
  source: ChannelSource,
  database: ReturnType<typeof db> = db(),
) {
  const [inserted] = await database
    .insert(deliveryOutbox)
    .values({ runId, userId, source })
    .onConflictDoNothing()
    .returning();
  if (inserted) return inserted;
  const [existing] = await database
    .select()
    .from(deliveryOutbox)
    .where(
      and(eq(deliveryOutbox.runId, runId), eq(deliveryOutbox.source, source)),
    );
  return existing;
}

/** Atomically claims up to `limit` pending rows, including stale `claimed` rows older than
 *  the stale window (crash recovery). `attempt` counts every claim. */
export async function claimNextDeliveries(
  limit: number,
  database: ReturnType<typeof db> = db(),
) {
  const picked = database
    .select({ id: deliveryOutbox.id })
    .from(deliveryOutbox)
    .where(
      and(
        inArray(deliveryOutbox.status, ["pending", "claimed"]),
        or(
          isNull(deliveryOutbox.claimedAt),
          sql`${deliveryOutbox.claimedAt} < now() - interval '${sql.raw(String(CLAIM_STALE_MINUTES))} minutes'`,
        ),
      ),
    )
    .orderBy(deliveryOutbox.createdAt)
    .limit(limit)
    .for("update", { skipLocked: true });
  return database
    .update(deliveryOutbox)
    .set({
      status: "claimed",
      claimedAt: sql`now()`,
      attempt: sql`${deliveryOutbox.attempt} + 1`,
      updatedAt: sql`now()`,
    })
    .where(inArray(deliveryOutbox.id, picked))
    .returning();
}

export async function markDelivered(
  id: string,
  database: ReturnType<typeof db> = db(),
) {
  await database
    .update(deliveryOutbox)
    .set({ status: "sent", sentAt: sql`now()`, updatedAt: sql`now()` })
    .where(eq(deliveryOutbox.id, id));
}

/**
 * Records a failed delivery attempt.
 * - Permanent failures (rejected, never sent, or an uncertain network result) and rows that
 *   already used MAX_DELIVERY_ATTEMPTS become `abandoned` and are never claimed again.
 * - Retryable failures return to `pending` but keep `claimed_at = now()`: nothing becomes
 *   claimable until the 5-minute stale window elapses, so a broken channel is retried with
 *   backoff instead of a hot loop.
 */
export async function markFailed(
  id: string,
  error: string,
  opts: { permanent?: boolean } = {},
  database: ReturnType<typeof db> = db(),
) {
  const [current] = await database
    .select({ attempt: deliveryOutbox.attempt })
    .from(deliveryOutbox)
    .where(eq(deliveryOutbox.id, id));
  if (!current) return;
  if (opts.permanent || current.attempt >= MAX_DELIVERY_ATTEMPTS) {
    await database
      .update(deliveryOutbox)
      .set({ status: "abandoned", lastError: error, updatedAt: sql`now()` })
      .where(eq(deliveryOutbox.id, id));
    return;
  }
  await database
    .update(deliveryOutbox)
    .set({
      status: "pending",
      lastError: error,
      claimedAt: sql`now()`,
      updatedAt: sql`now()`,
    })
    .where(eq(deliveryOutbox.id, id));
}

/** Pending rows for a user; the workspace uses this to show how many channel replies wait. */
export async function pendingCount(
  userId: string,
  database: ReturnType<typeof db> = db(),
) {
  const [row] = await database
    .select({ count: sql<number>`count(*)::int` })
    .from(deliveryOutbox)
    .where(
      and(
        eq(deliveryOutbox.userId, userId),
        eq(deliveryOutbox.status, "pending"),
      ),
    );
  return row.count;
}

/**
 * Crash recovery: a channel run that reached a terminal state with `deliveryStatus='pending'`
 * but never got an outbox row (the process died between finishing the turn and enqueueing)
 * is adopted on the next drain. Runs that were already sent (`accepted`/`not_sent`) or whose
 * outcome is uncertain are left alone: an uncertain send is never auto-resent.
 */
export async function adoptMissingDeliveries(
  limit: number,
  database: ReturnType<typeof db> = db(),
) {
  const { rows } = await database.execute(sql`
    INSERT INTO delivery_outbox (run_id, user_id, source)
    SELECT r.id, r.user_id, r.source
    FROM runs r
    WHERE r.source IN ('wechat', 'qq', 'telegram')
      AND r.status IN ('completed', 'failed', 'cancelled')
      AND r.delivery_status = 'pending'
      AND NOT EXISTS (
        SELECT 1 FROM delivery_outbox o WHERE o.run_id = r.id AND o.source = r.source
      )
    ORDER BY r.created_at
    LIMIT ${limit}
    ON CONFLICT (run_id, source) DO NOTHING
    RETURNING id
  `);
  return rows.length;
}

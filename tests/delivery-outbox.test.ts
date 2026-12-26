import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { db, pool } from "../src/db";
import { conversations, deliveryOutbox, runs, user } from "../src/db/schema";
import {
  adoptMissingDeliveries,
  claimNextDeliveries,
  enqueueDelivery,
  markDelivered,
  markFailed,
  pendingCount,
} from "../src/server/delivery-outbox";

let owner: string;
let stranger: string;

beforeEach(async () => {
  owner = randomUUID();
  stranger = randomUUID();
  await db()
    .insert(user)
    .values(
      [owner, stranger].map((id) => ({
        id,
        name: "Test",
        email: `${id}@puffer.test`,
        emailVerified: true,
      })),
    );
});

afterEach(async () => {
  await db().delete(user).where(eq(user.id, owner));
  await db().delete(user).where(eq(user.id, stranger));
});

afterAll(async () => {
  await pool().end();
});

async function seedConversation(userId: string) {
  await db()
    .insert(conversations)
    .values({ userId })
    .onConflictDoNothing();
  const [conversation] = await db()
    .select()
    .from(conversations)
    .where(eq(conversations.userId, userId));
  return conversation.id;
}

async function seedRun(values: Partial<typeof runs.$inferInsert> = {}) {
  const conversation = await seedConversation(owner);
  const [run] = await db()
    .insert(runs)
    .values({
      userId: owner,
      conversationId: conversation,
      source: "telegram",
      requestKey: randomUUID(),
      input: "test",
      status: "completed",
      deliveryStatus: "pending",
      ...values,
    })
    .returning();
  return run;
}

const rowsFor = (runId: string) =>
  db().select().from(deliveryOutbox).where(eq(deliveryOutbox.runId, runId));

describe("delivery outbox", () => {
  it("enqueues a run idempotently", async () => {
    const run = await seedRun();
    const first = await enqueueDelivery(run.id, owner, "telegram");
    const second = await enqueueDelivery(run.id, owner, "telegram");
    expect(first?.id).toBe(second?.id);
    expect(await rowsFor(run.id)).toHaveLength(1);
    expect(await pendingCount(owner)).toBe(1);
  });

  it("claims a pending row once and does not re-claim a fresh claim", async () => {
    const run = await seedRun();
    const row = (await enqueueDelivery(run.id, owner, "telegram"))!;
    const first = await claimNextDeliveries(4);
    expect(first.map((r) => r.id)).toEqual([row.id]);
    expect(first[0]).toMatchObject({ status: "claimed", attempt: 1 });
    expect(await claimNextDeliveries(4)).toEqual([]);
    expect(await pendingCount(owner)).toBe(0);
  });

  it("reclaims a claim older than the stale window", async () => {
    const run = await seedRun();
    const row = (await enqueueDelivery(run.id, owner, "telegram"))!;
    await claimNextDeliveries(4);
    await db()
      .update(deliveryOutbox)
      .set({ claimedAt: new Date(Date.now() - 6 * 60_000) })
      .where(eq(deliveryOutbox.id, row.id));
    const reclaimed = await claimNextDeliveries(4);
    expect(reclaimed.map((r) => r.id)).toEqual([row.id]);
    expect(reclaimed[0]).toMatchObject({ status: "claimed", attempt: 2 });
  });

  it("marks delivered rows sent", async () => {
    const run = await seedRun();
    const row = (await enqueueDelivery(run.id, owner, "wechat"))!;
    await claimNextDeliveries(4);
    await markDelivered(row.id);
    const [saved] = await rowsFor(run.id);
    expect(saved.status).toBe("sent");
    expect(saved.sentAt).not.toBeNull();
    expect(await claimNextDeliveries(4)).toEqual([]);
  });

  it("abandons permanent failures and delays retryable ones by the stale window", async () => {
    const permanentRun = await seedRun();
    const permanent = (await enqueueDelivery(permanentRun.id, owner, "qq"))!;
    await claimNextDeliveries(4);
    await markFailed(permanent.id, "UNKNOWN", { permanent: true });
    expect((await rowsFor(permanentRun.id))[0]).toMatchObject({
      status: "abandoned",
      lastError: "UNKNOWN",
    });

    const retryableRun = await seedRun();
    const retryable = (await enqueueDelivery(retryableRun.id, owner, "qq"))!;
    await claimNextDeliveries(4);
    await markFailed(retryable.id, "STILL_PENDING");
    expect((await rowsFor(retryableRun.id))[0]).toMatchObject({
      status: "pending",
      lastError: "STILL_PENDING",
    });
    // claimed_at = now() keeps the row out of the next claim until the stale window passes.
    expect(await claimNextDeliveries(4)).toEqual([]);
    await db()
      .update(deliveryOutbox)
      .set({ claimedAt: new Date(Date.now() - 6 * 60_000) })
      .where(eq(deliveryOutbox.id, retryable.id));
    const retried = await claimNextDeliveries(4);
    expect(retried.map((r) => r.id)).toEqual([retryable.id]);
  });

  it("abandons a row after the attempt cap", async () => {
    const run = await seedRun();
    const row = (await enqueueDelivery(run.id, owner, "telegram"))!;
    for (let attempt = 1; attempt <= 5; attempt++) {
      const claimed = await claimNextDeliveries(4);
      expect(claimed[0].attempt).toBe(attempt);
      await markFailed(row.id, "CHANNEL_BUSY");
      if (attempt < 5)
        await db()
          .update(deliveryOutbox)
          .set({ claimedAt: new Date(Date.now() - 6 * 60_000) })
          .where(eq(deliveryOutbox.id, row.id));
    }
    expect((await rowsFor(run.id))[0].status).toBe("abandoned");
    expect(await claimNextDeliveries(4)).toEqual([]);
  });
});

describe("adoptMissingDeliveries", () => {
  it("adopts a terminal channel run that never got an outbox row and leaves others alone", async () => {
    const conversation = await seedConversation(owner);
    const [lost] = await db()
      .insert(runs)
      .values({
        userId: owner,
        conversationId: conversation,
        source: "wechat",
        requestKey: randomUUID(),
        input: "lost",
        status: "completed",
        output: "reply",
        deliveryStatus: "pending",
      })
      .returning();
    const [uncertain] = await db()
      .insert(runs)
      .values({
        userId: owner,
        conversationId: conversation,
        source: "telegram",
        requestKey: randomUUID(),
        input: "uncertain",
        status: "completed",
        output: "reply",
        deliveryStatus: "unknown",
      })
      .returning();
    const [queued] = await db()
      .insert(runs)
      .values({
        userId: owner,
        conversationId: conversation,
        source: "qq",
        requestKey: randomUUID(),
        input: "still running",
        status: "running",
        deliveryStatus: "pending",
      })
      .returning();
    const adopted = await adoptMissingDeliveries(10);
    expect(adopted).toBeGreaterThanOrEqual(1);
    expect(await pendingCount(owner)).toBe(1);
    const [row] = await db()
      .select()
      .from(deliveryOutbox)
      .where(eq(deliveryOutbox.runId, lost.id));
    expect(row.source).toBe("wechat");
    expect(
      (
        await db()
          .select()
          .from(deliveryOutbox)
          .where(eq(deliveryOutbox.runId, uncertain.id))
      ).length,
    ).toBe(0);
    expect(
      (
        await db()
          .select()
          .from(deliveryOutbox)
          .where(eq(deliveryOutbox.runId, queued.id))
      ).length,
    ).toBe(0);
  });
});

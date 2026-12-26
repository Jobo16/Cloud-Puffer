import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { db, pool } from "../src/db";
import { conversations, runs, session, user } from "../src/db/schema";
import { config } from "../src/server/config";
import { getRunView } from "../src/server/conversations";
import { GET } from "../src/app/api/app/[...path]/route";

let owner: string;
let stranger: string;
let ownerHeaders: Record<string, string>;
let strangerHeaders: Record<string, string>;

/** Sign the `better-auth.session_token` cookie the way better-call does (`value.signature`). */
async function signToken(token: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(config().BETTER_AUTH_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(token),
  );
  const encoded = btoa(String.fromCharCode(...new Uint8Array(signature)));
  return `${token}.${encodeURIComponent(encoded)}`;
}

async function signInHeaders(userId: string) {
  const token = randomUUID();
  await db()
    .insert(session)
    .values({
      id: randomUUID(),
      userId,
      token,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });
  return {
    Cookie: `better-auth.session_token=${await signToken(token)}`,
    Origin: "http://localhost:3031",
  };
}

const context = (path: string) => ({
  params: Promise.resolve({ path: path.split("/") }),
});

function openEvents(headers: Record<string, string>) {
  return GET(
    new Request("http://localhost:3031/api/app/events", { headers }),
    context("events"),
  );
}

type FeedEvent = { event: string; data: string };

async function seedRun(userId: string, values: Partial<typeof runs.$inferInsert> = {}) {
  await db()
    .insert(conversations)
    .values({ userId })
    .onConflictDoNothing();
  const [conversation] = await db()
    .select()
    .from(conversations)
    .where(eq(conversations.userId, userId));
  const [run] = await db()
    .insert(runs)
    .values({
      userId,
      conversationId: conversation.id,
      source: "web",
      requestKey: randomUUID(),
      input: "hello",
      ...values,
    })
    .returning();
  return run;
}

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
  ownerHeaders = await signInHeaders(owner);
  strangerHeaders = await signInHeaders(stranger);
});

afterEach(async () => {
  await db().delete(user).where(eq(user.id, owner));
  await db().delete(user).where(eq(user.id, stranger));
});

afterAll(async () => {
  await pool().end();
});

describe("incremental run events", () => {
  it("emits an initial state event, then a run event when the user's run changes", async () => {
    const response = await openEvents(ownerHeaders);
    expect(response.headers.get("content-type")).toContain("text/event-stream");
    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    const read = async (match: (event: FeedEvent) => boolean) => {
      const deadline = Date.now() + 4000;
      while (Date.now() < deadline) {
        const index = buffer.indexOf("\n\n");
        if (index >= 0) {
          const frame = buffer.slice(0, index);
          buffer = buffer.slice(index + 2);
          const event = frame.match(/^event: (.+)$/m)?.[1] ?? "message";
          const data = frame.match(/^data: (.+)$/m)?.[1] ?? "";
          if (match({ event, data })) return { event, data };
          continue;
        }
        const chunk = await Promise.race([
          reader.read(),
          new Promise<undefined>((resolve) =>
            setTimeout(() => resolve(undefined), Math.max(1, deadline - Date.now())),
          ),
        ]);
        if (!chunk || chunk.done) return null;
        buffer += decoder.decode(chunk.value, { stream: true });
      }
      return null;
    };
    try {
      const initial = await read((event) => event.event === "state");
      expect(initial).toEqual({ event: "state", data: '{"keys":["all"]}' });
      const run = await seedRun(owner);
      const changed = await read(
        (event) =>
          event.event === "run" &&
          JSON.parse(event.data).runId === run.id,
      );
      expect(changed).toEqual({
        event: "run",
        data: JSON.stringify({ runId: run.id }),
      });
    } finally {
      await reader.cancel();
    }
  });

  it("never sends another user's run", async () => {
    const response = await openEvents(ownerHeaders);
    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let text = "";
    // Wait for the initial event, then insert a stranger's run while the stream is live.
    const deadline = Date.now() + 3000;
    let seeded = false;
    while (Date.now() < deadline) {
      const chunk = await Promise.race([
        reader.read(),
        new Promise<undefined>((resolve) =>
          setTimeout(() => resolve(undefined), 50),
        ),
      ]);
      if (chunk && !chunk.done)
        text += decoder.decode(chunk.value, { stream: true });
      if (!seeded && text.includes("event: state")) {
        await seedRun(stranger);
        seeded = true;
      }
      if (Date.now() > deadline - 1) break;
    }
    await reader.cancel();
    expect(seeded).toBe(true);
    expect(text).toContain("event: state");
    expect(text).not.toContain("event: run");
  });

  it("serves GET runs/:id to its owner and 404 to everyone else", async () => {
    const run = await seedRun(owner, {
      reasoning: [
        { id: "r1", text: "thinking", state: "completed", startedAt: 1, endedAt: 2 },
      ],
      turnState: "completed",
      startedAt: new Date("2026-01-01T00:00:00.000Z"),
      completedAt: new Date("2026-01-01T00:00:05.000Z"),
      contextToken: "secret-context-token",
      modelMessages: [{ role: "user", content: "hidden" }] as never,
    });
    const owned = await GET(
      new Request(`http://localhost:3031/api/app/runs/${run.id}`, {
        headers: ownerHeaders,
      }),
      context(`runs/${run.id}`),
    );
    expect(owned.status).toBe(200);
    const body = await owned.json();
    expect(body).toMatchObject({
      id: run.id,
      turnState: "completed",
      startedAt: "2026-01-01T00:00:00.000Z",
      completedAt: "2026-01-01T00:00:05.000Z",
    });
    expect(body.reasoning).toHaveLength(1);
    expect(JSON.stringify(body)).not.toContain("secret-context-token");
    expect(JSON.stringify(body)).not.toContain("modelMessages");
    const foreign = await GET(
      new Request(`http://localhost:3031/api/app/runs/${run.id}`, {
        headers: strangerHeaders,
      }),
      context(`runs/${run.id}`),
    );
    expect(foreign.status).toBe(404);
  });

  it("keeps credentials and model messages out of runView", async () => {
    const run = await seedRun(owner, {
      reasoning: [],
      turnState: "running",
      startedAt: new Date("2026-02-02T00:00:00.000Z"),
      contextToken: "context-token-value",
      modelMessages: [{ role: "user", content: "private" }] as never,
    });
    const view = await getRunView(owner, run.id);
    expect(view).toMatchObject({
      reasoning: [],
      turnState: "running",
      startedAt: "2026-02-02T00:00:00.000Z",
      completedAt: null,
      endInferred: false,
    });
    const serialized = JSON.stringify(view);
    expect(serialized).not.toContain("context-token-value");
    expect(serialized).not.toContain("modelMessages");
    expect(serialized).not.toContain("contextToken");
  });
});

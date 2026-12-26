import { stepCountIs, streamText, tool } from "ai";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, transaction } from "../db";
import { runs } from "../db/schema";
import { config } from "./config";
import { agentModel } from "./agent-model";
import { buildAgentPrompt } from "./agent-prompt";
import { modelHistory, modelTurnInput } from "./conversations";
import { pointStatus } from "./credits";
import { AppError, publicError } from "./errors";
import { stickers } from "../lib/stickers";
import { preferences } from "./preferences";
import { chooseSticker, stickerInput } from "./stickers";
import {
  createTask,
  deleteTask,
  listTasks,
  taskInput,
  taskUpdate,
  updateTask,
} from "./tasks";
import {
  forgetMemory,
  memoryInput,
  memoryRecallInput,
  recallMemories,
  saveMemory,
  updateMemory,
} from "./memories";
import { runningActivityLabel } from "../lib/agent-activity";
import {
  appendReasoning,
  endReasoning,
  finishActivity,
  interruptOpenActivities,
  mergeActivities,
  settleOpenActivities,
  startActivity,
} from "./turn-state";
import type { ReasoningBlock, ToolActivity } from "../db/schema";

export async function executeRun(id: string) {
  const [run] = await db().select().from(runs).where(eq(runs.id, id));
  if (!run || ["completed", "cancelled", "failed"].includes(run.status)) return;
  if (run.agentDeviceId) return;
  if (run.status === "running") {
    // A re-delivered job means a process died mid-turn. Do not replay model-driven writes.
    // The end was never observed, so the turn is `unverifiable` and carries no duration.
    await db()
      .update(runs)
      .set({
        status: "failed",
        errorCode: "INTERRUPTED",
        turnState: "unverifiable",
        endInferred: true,
        updatedAt: new Date(),
      })
      .where(and(eq(runs.id, id), eq(runs.status, "running")));
    return;
  }
  const quota = await pointStatus(run.userId);
  if (quota.used >= quota.limit) {
    await db()
      .update(runs)
      .set({
        status: "failed",
        errorCode: quota.limit === 0 ? "ACCOUNT_PAUSED" : "LIMIT_REACHED",
        turnState: "interrupted",
        completedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(and(eq(runs.id, id), eq(runs.status, "queued")));
    return;
  }
  const [claimed] = await db()
    .update(runs)
    .set({
      status: "running",
      turnState: "running",
      startedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(and(eq(runs.id, id), eq(runs.status, "queued")))
    .returning();
  if (!claimed) return;
  const startedAt = Date.now();
  const queueWaitMs = Math.max(0, startedAt - claimed.createdAt.getTime());
  console.info(
    JSON.stringify({
      event: "agent_run_started",
      runId: id,
      source: claimed.source,
      queueWaitMs,
    }),
  );
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120000);
  let checking = false;
  const cancellation = setInterval(async () => {
    if (checking) return;
    checking = true;
    try {
      const [state] = await db()
        .select({ status: runs.status })
        .from(runs)
        .where(eq(runs.id, id));
      if (state?.status !== "running") controller.abort();
    } catch {
      controller.abort();
    } finally {
      checking = false;
    }
  }, 600);
  let output = "";
  let activities: ToolActivity[] = claimed.activities ?? [];
  let reasoning: ReasoningBlock[] = claimed.reasoning ?? [];
  let inputTokens = 0;
  let outputTokens = 0;
  let cacheReadTokens = 0;
  let lastSaved = 0;
  const writeOutput = async () => {
    // `ownedWrite` settles tool rows in its own transaction; never demote a settled row back to
    // `running`. Merge with the stored rows under a row lock, then write the merged list.
    await transaction(async (tx) => {
      const [current] = await tx
        .select({ activities: runs.activities })
        .from(runs)
        .where(and(eq(runs.id, id), eq(runs.status, "running")))
        .for("update");
      if (!current) return;
      activities = mergeActivities(current.activities, activities);
      await tx
        .update(runs)
        .set({ output, activities, reasoning, updatedAt: new Date() })
        .where(and(eq(runs.id, id), eq(runs.status, "running")));
    });
    lastSaved = Date.now();
  };
  /** Throttled mid-turn write; the terminal write always persists final facts. */
  const flush = async () => {
    if (Date.now() - lastSaved > 180) await writeOutput();
  };
  const actor = (toolCallId: string, toolName: string) => ({
    userId: run.userId,
    operationKey: `${id}:${toolCallId}`,
    runId: id,
    toolName,
  });
  const safely = async (fn: () => Promise<unknown>) => {
    try {
      return { ok: true, result: await fn() };
    } catch (error) {
      if (error instanceof AppError && error.code === "RUN_STOPPED")
        throw error;
      const e = publicError(error);
      return { ok: false, code: e.code, message: e.message };
    }
  };
  try {
    const env = config();
    const settings = await preferences(run.userId);
    const useStickers = ["web", "qq"].includes(run.source) && settings.stickersEnabled;
    const toolNames = new Set<string>([
      ...(useStickers ? ["choose_sticker"] : []),
      ...(settings.tasksEnabled
        ? ["list_tasks", "create_task", "update_task", "delete_task"]
        : []),
      ...(settings.memoryEnabled
        ? ["list_memories", "save_memory", "update_memory", "forget_memory"]
        : []),
    ]);
    const result = streamText({
      model: agentModel(env),
      abortSignal: controller.signal,
      maxRetries: 0,
      maxOutputTokens: 4000,
      stopWhen: stepCountIs(12),
      onStepFinish: async ({ usage }) => {
        inputTokens += Math.max(0, usage.inputTokens ?? 0);
        outputTokens += Math.max(0, usage.outputTokens ?? 0);
        cacheReadTokens += Math.max(
          0,
          usage.inputTokenDetails.cacheReadTokens ?? 0,
        );
        await db()
          .update(runs)
          .set({
            inputTokens,
            outputTokens,
            cacheReadTokens,
            updatedAt: new Date(),
          })
          .where(eq(runs.id, id));
      },
      system: buildAgentPrompt(settings, run.source),
      messages: [
        ...(await modelHistory(run.userId, id)),
        { role: "user", content: modelTurnInput(run) },
      ],
      tools: {
        ...(useStickers
          ? {
              choose_sticker: tool({
                description: `为当前回复选择一张表情，完成回复后展示；不是已经送达。只在情绪或语境合适时用，不要每轮都发，不用表情代替重要事实或操作结果。图库：${JSON.stringify(Object.values(stickers).map(({ id, label, scene }) => ({ id, label, scene })))}`,
                inputSchema: stickerInput,
                execute: (input, { toolCallId }) =>
                  safely(() =>
                    chooseSticker(actor(toolCallId, "choose_sticker"), input),
                  ),
              }),
            }
          : {}),
        ...(settings.tasksEnabled
          ? {
              list_tasks: tool({
                description: "读取本人的待办及当前版本。修改前先确认唯一目标。",
                inputSchema: z.object({}),
                execute: () => safely(() => listTasks(run.userId)),
              }),
              create_task: tool({
                description: "保存待办，dueAt 是截止时间，不是提醒。",
                inputSchema: taskInput,
                execute: (input, { toolCallId }) =>
                  safely(() =>
                    createTask(actor(toolCallId, "create_task"), input),
                  ),
              }),
              update_task: tool({
                description: "按当前版本修改或完成本人的一条待办。",
                inputSchema: taskUpdate.extend({ id: z.uuid() }),
                execute: ({ id: taskId, ...input }, { toolCallId }) =>
                  safely(() =>
                    updateTask(actor(toolCallId, "update_task"), taskId, input),
                  ),
              }),
              delete_task: tool({
                description: "用户明确要求时删除本人的一条待办。",
                inputSchema: z.object({
                  id: z.uuid(),
                  version: z.number().int().positive(),
                }),
                execute: ({ id: taskId, version }, { toolCallId }) =>
                  safely(() =>
                    deleteTask(
                      actor(toolCallId, "delete_task"),
                      taskId,
                      version,
                    ),
                  ),
              }),
            }
          : {}),
        ...(settings.memoryEnabled
          ? {
              list_memories: tool({
                description:
                  "查找本人当前明确保存的记忆及版本。query 为字面包含关键词，空字符串浏览全部；按最近修改排序，每页最多十条，nextOffset 非空时可继续翻页。",
                inputSchema: memoryRecallInput,
                execute: (input) =>
                  safely(() => recallMemories(run.userId, input)),
              }),
              save_memory: tool({
                description:
                  "仅在用户明确要求记住时保存一条独立偏好或事实。先查重；已存在的事实发生变化时使用 update_memory。",
                inputSchema: memoryInput,
                execute: (input, { toolCallId }) =>
                  safely(() =>
                    saveMemory(actor(toolCallId, "save_memory"), input),
                  ),
              }),
              update_memory: tool({
                description: "修改一条本人明确保存的记忆。",
                inputSchema: memoryInput.extend({
                  id: z.uuid(),
                  version: z.number().int().positive(),
                }),
                execute: ({ id: memoryId, version, content }, { toolCallId }) =>
                  safely(() =>
                    updateMemory(
                      actor(toolCallId, "update_memory"),
                      memoryId,
                      version,
                      content,
                    ),
                  ),
              }),
              forget_memory: tool({
                description:
                  "用户明确要求忘记时删除指定记忆。历史聊天需另行清空。",
                inputSchema: z.object({
                  id: z.uuid(),
                  version: z.number().int().positive(),
                }),
                execute: ({ id: memoryId, version }, { toolCallId }) =>
                  safely(() =>
                    forgetMemory(
                      actor(toolCallId, "forget_memory"),
                      memoryId,
                      version,
                    ),
                  ),
              }),
            }
          : {}),
      },
    });
    let failed = false;
    for await (const part of result.fullStream) {
      if (part.type === "text-delta") {
        output += part.text;
        await flush();
      } else if (part.type === "reasoning-start") {
        reasoning = appendReasoning(reasoning, part.id, "");
        await flush();
      } else if (part.type === "reasoning-delta") {
        reasoning = appendReasoning(reasoning, part.id, part.text);
        await flush();
      } else if (part.type === "reasoning-end") {
        reasoning = endReasoning(reasoning, part.id);
        await flush();
      } else if (part.type === "tool-call") {
        // The call exists before its input finishes; show it as running. Known tools only:
        // a provider-emitted call to a disabled tool never runs.
        if (toolNames.has(part.toolName)) {
          const row = startActivity(
            id,
            part.toolCallId,
            part.toolName,
            runningActivityLabel(part.toolName),
            part.input,
          );
          activities = [...activities.filter((a) => a.id !== row.id), row];
          await flush();
        }
      } else if (part.type === "tool-result") {
        // Only a call to a tool this turn offered can produce an activity row; a provider
        // that emits a disabled tool name never wrote anything and is left out.
        if (toolNames.has(part.toolName)) {
          activities = finishActivity(
            activities,
            `${id}:${part.toolCallId}`,
            "completed",
            part.output,
            {
              name: part.toolName,
              label: runningActivityLabel(part.toolName),
            },
          );
          await flush();
        }
      } else if (part.type === "tool-error") {
        if (toolNames.has(part.toolName)) {
          activities = finishActivity(
            activities,
            `${id}:${part.toolCallId}`,
            controller.signal.aborted ? "interrupted" : "failed",
            part.error,
            {
              name: part.toolName,
              label: runningActivityLabel(part.toolName),
            },
          );
          await flush();
        }
      } else if (part.type === "error") {
        failed = true;
        break;
      }
    }
    if (failed || controller.signal.aborted)
      throw new Error("generation_stopped");
    const [usage, response] = await Promise.all([
      result.totalUsage,
      result.response,
    ]);
    if (!output.trim()) {
      const [finished] = await db()
        .select({ stickerId: runs.stickerId })
        .from(runs)
        .where(eq(runs.id, id));
      if (!finished?.stickerId) throw new Error("empty_response");
    }
    await db()
      .update(runs)
      .set({
        output,
        activities: interruptOpenActivities(activities),
        reasoning,
        status: "completed",
        turnState: "completed",
        completedAt: new Date(),
        modelMessages: response.messages,
        inputTokens: Math.max(0, usage.inputTokens ?? inputTokens),
        outputTokens: Math.max(0, usage.outputTokens ?? outputTokens),
        cacheReadTokens: Math.max(
          0,
          usage.inputTokenDetails.cacheReadTokens ?? cacheReadTokens,
        ),
        updatedAt: new Date(),
      })
      .where(and(eq(runs.id, id), eq(runs.status, "running")));
    console.info("model_usage", {
      runId: id,
      inputTokens: usage.inputTokens ?? inputTokens,
      outputTokens: usage.outputTokens ?? outputTokens,
      cacheReadTokens:
        usage.inputTokenDetails.cacheReadTokens ?? cacheReadTokens,
    });
  } catch {
    const interrupted = controller.signal.aborted || Date.now() - startedAt >= 119000;
    await db()
      .update(runs)
      .set({
        output,
        activities: settleOpenActivities(
          activities,
          interrupted ? "interrupted" : "failed",
        ),
        reasoning,
        status: "failed",
        errorCode: "MODEL_FAILED",
        turnState: interrupted ? "interrupted" : "failed",
        completedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(and(eq(runs.id, id), eq(runs.status, "running")));
  } finally {
    clearTimeout(timeout);
    clearInterval(cancellation);
    try {
      const [state] = await db()
        .select({
          status: runs.status,
          errorCode: runs.errorCode,
          turnState: runs.turnState,
        })
        .from(runs)
        .where(eq(runs.id, id));
      console.info(
        JSON.stringify({
          event: "agent_run_finished",
          runId: id,
          source: claimed.source,
          status: state?.status ?? "missing",
          errorCode: state?.errorCode ?? null,
          turnState: state?.turnState ?? null,
          queueWaitMs,
          executionMs: Date.now() - startedAt,
          toolCalls: activities.length,
          reasoningBlocks: reasoning.length,
        }),
      );
    } catch {
      console.error("agent_run_metrics_failed", { runId: id });
    }
  }
}

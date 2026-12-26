"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUp, Square } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { AppState } from "@/server/state";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { Button } from "./ui";
import { Mark } from "./brand";
import { useLanguage, useText } from "./language";
import { TurnLiveLine, TurnWork } from "./turn-activity";
import { localizeError } from "@/lib/client-copy";
import { endingNotice, type TurnRun } from "@/lib/turn-presentation";

const deliveryLabels = {
  pending: ["等待提交", "Pending"],
  submitting: ["正在提交", "Sending"],
  partial: ["部分内容已提交", "Partially sent"],
  unknown: [
    "投递结果不确定 · 不会自动重发",
    "Delivery uncertain · No automatic retry",
  ],
  failed: [
    "提交失败 · 完整回复见网页",
    "Send failed · Full reply is on the web",
  ],
  not_sent: ["未发送", "Not sent"],
} as const;

// Markdown written by the model has no classes of its own; style its elements from the wrapper.
const markdownClass = [
  "wrap-anywhere",
  "[&_a]:text-accent [&_a]:underline",
  "[&_blockquote]:border-l-2 [&_blockquote]:border-line-strong [&_blockquote]:pl-4 [&_blockquote]:text-muted",
  "[&_code]:font-mono [&_code]:text-[0.9em]",
  "[&_h1]:mt-5 [&_h1]:mb-2 [&_h1]:text-lg [&_h2]:my-5 [&_h2]:text-lg [&_h3]:my-5 [&_h3]:text-lg",
  "[&_ol]:mt-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-6",
  "[&_p+p]:mt-4",
  "[&_pre]:mt-4 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-code [&_pre]:p-4 [&_pre]:text-sm",
  "[&_table]:mt-4 [&_table]:block [&_table]:overflow-x-auto [&_table]:border-collapse",
  "[&_td]:border-b [&_td]:border-line [&_td]:px-3 [&_td]:py-2 [&_td]:text-left",
  "[&_th]:border-b [&_th]:border-line [&_th]:px-3 [&_th]:py-2 [&_th]:text-left",
].join(" ");

// 真实主对话。桌面和手机共用同一套面板，只是可用宽度不同。
export function ChatPanel({
  state,
  refresh,
  active,
}: {
  state: AppState;
  refresh: () => Promise<void>;
  active: boolean;
}) {
  const t = useText();
  const language = useLanguage();
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [older, setOlder] = useState<AppState["runs"]>([]);
  const [olderMore, setOlderMore] = useState<boolean | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [now, setNow] = useState(0);
  const request = useRef<{ text: string; key: string } | null>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const last = state.runs.at(-1);
  const queuedIds = state.runs
    .filter((run) => run.status === "queued")
    .map((run) => run.id)
    .join(",");
  useEffect(() => {
    if (!queuedIds) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [queuedIds]);
  // Activities and reasoning stream before text does; keep the tail in view as they grow.
  const liveRun = last as TurnRun | undefined;
  const liveTail = liveRun
    ? `${liveRun.activities?.length ?? 0}:${liveRun.reasoning?.length ?? 0}:${liveRun.reasoning?.at(-1)?.text.length ?? 0}`
    : "";
  useEffect(() => {
    if (follow.current && scroll.current)
      scroll.current.scrollTop = scroll.current.scrollHeight;
  }, [last?.output, last?.id, last?.status, active, liveTail]);
  async function mutate(path: string, method: string, body?: unknown) {
    setError("");
    try {
      await api(path, method, body);
      await refresh();
      return true;
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : t(
              "暂时无法完成，请重试。",
              "Could not complete this request. Please try again.",
            ),
      );
      return false;
    }
  }
  async function send(event?: FormEvent) {
    event?.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    if (request.current?.text !== text)
      request.current = { text, key: crypto.randomUUID() };
    setSending(true);
    follow.current = true;
    if (
      await mutate("chat", "POST", { text, requestKey: request.current.key })
    ) {
      setDraft("");
      request.current = null;
    }
    setSending(false);
    composer.current?.focus();
  }
  async function loadHistory() {
    const first = older[0] ?? state.runs[0];
    if (!first) return;
    setLoadingHistory(true);
    try {
      const result = await api<{ runs: AppState["runs"]; hasMore: boolean }>(
        `history?time=${encodeURIComponent(first.createdAt)}&id=${first.id}`,
      );
      setOlder((rows) => [...result.runs, ...rows]);
      setOlderMore(result.hasMore);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoadingHistory(false);
    }
  }
  const allRuns = [
    ...older.filter((r) => !state.runs.some((s) => s.id === r.id)),
    ...state.runs,
  ];
  const quotaLeft = state.quota.available <= 10;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        className="min-h-0 flex-1 overflow-auto overscroll-contain pt-2 pb-4 min-[760px]:pt-4 min-[760px]:pb-6"
        ref={scroll}
        onScroll={(e) => {
          const el = e.currentTarget;
          follow.current =
            el.scrollHeight - el.scrollTop - el.clientHeight < 100;
        }}
      >
        {allRuns.length === 0 ? (
          <section className="flex min-h-full flex-col items-center justify-center px-2 py-8 text-center">
            <div className="mb-6 grid h-20 w-20 rotate-[5deg] place-items-center rounded-panel bg-accent-soft min-[760px]:mb-8 min-[760px]:h-24 min-[760px]:w-24">
              <Mark large />
            </div>
            <h2 className="mt-1 text-[25px] leading-snug tracking-[-0.02em] text-ink min-[760px]:text-[32px]">
              {t("把想到的，交给", "Tell")} {state.preferences.agentName}
              {t("。", " what is on your mind.")}
            </h2>
          </section>
        ) : (
          <div className="w-full">
            {(olderMore ?? state.hasMore) && (
              <div className="mb-6 flex justify-center">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={loadingHistory}
                  onClick={loadHistory}
                >
                  {loadingHistory
                    ? t("加载中…", "Loading…")
                    : t("查看更早的对话", "View earlier messages")}
                </Button>
              </div>
            )}
            <div className="flex flex-col gap-8 min-[760px]:gap-9">
              {allRuns.map((run) => (
                <article key={run.id} className="min-w-0">
                  <div className="mb-5 flex flex-col items-end">
                    <div className="max-w-[85%] rounded-2xl rounded-br-md bg-bubble px-4 py-2.5 text-sm leading-relaxed break-words whitespace-pre-wrap min-[760px]:px-5 min-[760px]:py-3">
                      {run.input}
                    </div>
                    <small className="mt-1.5 text-[10px] text-muted">
                      {run.source === "wechat"
                        ? t("来自微信 · ", "From WeChat · ")
                        : run.source === "qq"
                          ? t("来自 QQ · ", "From QQ · ")
                          : run.source === "telegram"
                            ? t("来自 Telegram · ", "From Telegram · ")
                            : ""}
                      {new Date(run.createdAt).toLocaleTimeString(
                        language === "en" ? "en-US" : "zh-CN",
                        {
                          hour: "2-digit",
                          minute: "2-digit",
                          timeZone: "Asia/Shanghai",
                        },
                      )}
                    </small>
                  </div>
                  <div className="flex min-w-0 items-start gap-3 min-[760px]:gap-4">
                    <span className="mt-1 shrink-0">
                      <Mark />
                    </span>
                    <div className="min-w-0 flex-1 text-sm leading-[1.85] min-[760px]:text-[15px]">
                      {run.status !== "running" && run.status !== "queued" && (
                        <TurnWork run={run} />
                      )}
                      {run.output && (
                        <div
                          className={cn("min-w-0", markdownClass)}
                        >
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={{
                              a: ({ children, href }) => (
                                <a
                                  href={href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  {children}
                                </a>
                              ),
                              img: () => null,
                            }}
                          >
                            {run.output}
                          </ReactMarkdown>
                        </div>
                      )}
                      {run.sticker && (
                        // Bundled original sticker; its URL is selected from the server's fixed catalog.
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          className="my-3 h-40 w-40 object-contain"
                          src={run.sticker.src}
                          alt={run.sticker.label}
                          width={160}
                          height={160}
                        />
                      )}
                      {["running", "queued"].includes(run.status) && (
                        <div
                          className="my-2 flex flex-wrap items-center gap-2 text-sm text-muted"
                          role="status"
                        >
                          <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-faint" />
                          {run.status === "queued" ? (
                            <>
                              {t(
                                `等待 ${state.preferences.agentName} 处理…`,
                                `Waiting for ${state.preferences.agentName}…`,
                              )}
                              {now > 0 &&
                                ` · ${t(
                                  `已等待 ${Math.max(0, Math.floor((now - new Date(run.createdAt).getTime()) / 1000))} 秒`,
                                  `${Math.max(0, Math.floor((now - new Date(run.createdAt).getTime()) / 1000))}s elapsed`,
                                )}`}
                            </>
                          ) : (
                            <TurnLiveLine run={run} />
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs"
                            onClick={() =>
                              void mutate(`runs/${run.id}/cancel`, "POST")
                            }
                          >
                            <Square size={11} />
                            {t("停止", "Stop")}
                          </Button>
                        </div>
                      )}
                      {run.error && (
                        <p className="mt-2 text-sm text-danger">
                          {localizeError({ error: run.error }, language)}
                        </p>
                      )}
                      {(() => {
                        const notice = endingNotice(run, language);
                        return notice ? (
                          <p className="mt-2 text-sm text-muted">{notice}</p>
                        ) : null;
                      })()}
                      {run.source !== "web" && (
                        <small className="mt-3 block text-[10px] text-muted">
                          {run.source === "qq"
                            ? "QQ"
                            : run.source === "telegram"
                              ? "Telegram"
                              : t("微信", "WeChat")}
                          {run.deliveryStatus !== "accepted" &&
                            ` · ${t(deliveryLabels[run.deliveryStatus][0], deliveryLabels[run.deliveryStatus][1])}`}
                        </small>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="shrink-0 pt-1 pb-[calc(0.75rem+env(safe-area-inset-bottom))] min-[760px]:pb-6">
        {error && (
          <p
            className="mb-2 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger"
            role="alert"
          >
            {error}
          </p>
        )}
        {/* 用量只在快用完时出现，平时不占视线 */}
        {quotaLeft && (
          <p
            className={cn(
              "mb-2 text-center text-xs text-muted",
              state.quota.used >= state.quota.limit && "text-danger",
            )}
            role="status"
          >
            {state.quota.limit === 0
              ? t("当前对话已暂停。", "Chat is paused.")
              : state.quota.available === 0
                ? t(
                    "今日积分已用完，北京时间零点恢复。",
                    "Today's points are used up. They reset at midnight Beijing time.",
                  )
                : t(
                    `今日还可用 ${state.quota.available} 积分。`,
                    `${state.quota.available} points left today.`,
                  )}
          </p>
        )}
        <form
          className="rounded-panel border border-line bg-surface-2 p-3 shadow-[0_12px_32px_-20px_rgb(0_0_0/0.35)] transition-colors focus-within:border-line-strong min-[760px]:p-4"
          onSubmit={send}
        >
          <textarea
            ref={composer}
            className="field-sizing-content max-h-40 min-h-11 w-full resize-none bg-transparent px-1 text-base leading-relaxed text-ink outline-none placeholder:text-faint min-[760px]:text-sm"
            aria-label={t("给助手发消息", "Message the assistant")}
            placeholder={t(
              `有什么想交给 ${state.preferences.agentName}？`,
              `Message ${state.preferences.agentName}…`,
            )}
            value={draft}
            maxLength={12000}
            rows={1}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing &&
                e.nativeEvent.keyCode !== 229
              ) {
                e.preventDefault();
                void send();
              }
            }}
          />
          <div className="mt-2 flex justify-end">
            <Button
              type="submit"
              variant="primary"
              size="icon"
              className="h-9 w-9 rounded-xl"
              aria-label={t("发送消息", "Send message")}
              disabled={!draft.trim() || sending}
            >
              <ArrowUp size={18} />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

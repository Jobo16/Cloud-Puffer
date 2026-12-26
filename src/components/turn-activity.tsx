"use client";
import { useId, useState } from "react";
import { Check, LoaderCircle, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useLanguage, useText } from "./language";
import {
  activityEnding,
  describeActivityLabel,
  describeLiveLine,
  describeTurnSummary,
  localizeRunningLabel,
  type TurnActivity,
  type TurnRun,
} from "@/lib/turn-presentation";

/** Icon for one settled or running activity row: check, x, or loader. */
function EndingIcon({ ending }: { ending: ReturnType<typeof activityEnding> }) {
  if (ending === "running")
    return (
      <LoaderCircle size={13} className="animate-spin" aria-hidden="true" />
    );
  if (ending === "completed")
    return <Check size={13} aria-hidden="true" />;
  return <X size={13} aria-hidden="true" />;
}

const endingIconTone: Record<ReturnType<typeof activityEnding>, string> = {
  running: "text-muted",
  completed: "text-ok",
  failed: "text-danger",
  interrupted: "text-warn",
};

function ActivityRow({
  activity,
  language,
}: {
  activity: TurnActivity;
  language: "zh" | "en";
}) {
  const t = useText();
  const ending = activityEnding(activity);
  const input = activity.input?.trim();
  const output = activity.output?.trim();
  return (
    <li className="grid gap-1 text-xs">
      <div className="flex min-w-0 items-center gap-2">
        <span
          className={cn("inline-flex shrink-0", endingIconTone[ending])}
        >
          <EndingIcon ending={ending} />
        </span>
        <span className="min-w-0 truncate">
          {describeActivityLabel(activity, language)}
        </span>
        {ending === "interrupted" && (
          <span className="shrink-0 rounded-md bg-chip px-1 text-muted">
            {t("被中断", "interrupted")}
          </span>
        )}
        {ending === "failed" && (
          <span className="shrink-0 rounded-md bg-chip px-1 text-danger">
            {t("失败", "failed")}
          </span>
        )}
      </div>
      {input && (
        <p className="truncate pl-5 text-muted" title={input}>
          {input}
        </p>
      )}
      {output && (
        <pre className="ml-5 max-h-24 overflow-auto rounded-lg bg-code px-3 py-2 font-mono text-xs wrap-anywhere whitespace-pre-wrap text-muted">
          {output}
        </pre>
      )}
    </li>
  );
}

/**
 * Collapsed summary of a settled turn: its reasoning blocks and tool rows fold into one
 * expandable row above the final answer. Renders nothing when there is no visible work.
 */
export function TurnWork({ run }: { run: TurnRun }) {
  const language = useLanguage();
  const t = useText();
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  const summary = describeTurnSummary(run, language);
  if (!summary) return null;
  const activities = (run.activities ?? []).filter(
    (activity) => activity.name !== "choose_sticker",
  );
  const reasoning = run.reasoning ?? [];
  return (
    <section className="mb-3">
      <button
        type="button"
        className="inline-flex w-full cursor-pointer flex-wrap items-baseline gap-2 rounded-lg border border-line bg-chip px-3 py-1 text-left text-xs text-muted transition-colors outline-none hover:border-line-strong hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/50 aria-expanded:border-line-strong aria-expanded:text-ink min-[760px]:w-auto"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen((value) => !value)}
      >
        <span>{summary.label}</span>
        {summary.showDuration && summary.durationSeconds !== null && (
          <span className="text-faint">
            {language === "en"
              ? `Worked for ${summary.durationSeconds}s`
              : `用时 ${summary.durationSeconds} 秒`}
          </span>
        )}
        <span className="text-accent">
          {open ? t("收起", "hide") : t("展开", "show")}
        </span>
      </button>
      {open && (
        <div
          className="mt-2 grid gap-3 rounded-lg border border-line bg-surface-2 p-3"
          id={bodyId}
        >
          {reasoning.length > 0 && (
            <div className="grid gap-2">
              {reasoning.map((block) => (
                <pre
                  className="max-h-[120px] overflow-auto rounded-r-lg border-l-2 border-line-strong bg-code px-3 py-2 font-mono text-xs leading-relaxed wrap-anywhere whitespace-pre-wrap text-muted"
                  key={block.id}
                >
                  {block.text}
                </pre>
              ))}
            </div>
          )}
          {activities.length > 0 && (
            <ol className="grid gap-2">
              {activities.map((activity) => (
                <ActivityRow
                  activity={activity}
                  language={language}
                  key={activity.id}
                />
              ))}
            </ol>
          )}
        </div>
      )}
    </section>
  );
}

/** The single live line a running turn shows at its tail. */
export function TurnLiveLine({ run }: { run: TurnRun }) {
  const language = useLanguage();
  const t = useText();
  const line = describeLiveLine(run);
  if (!line) return null;
  if (line.kind === "activity")
    return (
      <span className="inline-flex min-w-0 flex-[0_1_auto] items-baseline gap-2">
        <span className="shrink-0">
          {localizeRunningLabel(line.label, language)}
        </span>
        {line.input && (
          <span className="min-w-0 truncate text-xs text-muted">
            {line.input}
          </span>
        )}
      </span>
    );
  return (
    <span className="inline-flex min-w-0 items-baseline gap-2">
      {line.kind === "thinking" ? t("正在思考…", "Thinking…") : t("正在处理…", "Working…")}
    </span>
  );
}

"use client";
import { useId, useState } from "react";
import { Check, LoaderCircle, X } from "lucide-react";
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
    return <LoaderCircle size={13} className="turn-spin" aria-hidden="true" />;
  if (ending === "completed")
    return <Check size={13} aria-hidden="true" />;
  return <X size={13} aria-hidden="true" />;
}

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
    <li className={`turn-activity turn-activity-${ending}`}>
      <div className="turn-activity-head">
        <span className="turn-activity-icon">
          <EndingIcon ending={ending} />
        </span>
        <span className="turn-activity-label">
          {describeActivityLabel(activity, language)}
        </span>
        {ending === "interrupted" && (
          <span className="turn-activity-tag">
            {t("被中断", "interrupted")}
          </span>
        )}
        {ending === "failed" && (
          <span className="turn-activity-tag">
            {t("失败", "failed")}
          </span>
        )}
      </div>
      {input && (
        <p className="turn-activity-input" title={input}>
          {input}
        </p>
      )}
      {output && <pre className="turn-activity-output">{output}</pre>}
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
    <section className="turn-work">
      <button
        type="button"
        className="turn-work-toggle"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="turn-work-label">{summary.label}</span>
        {summary.showDuration && summary.durationSeconds !== null && (
          <span className="turn-work-duration">
            {language === "en"
              ? `Worked for ${summary.durationSeconds}s`
              : `用时 ${summary.durationSeconds} 秒`}
          </span>
        )}
        <span className="turn-work-hint">
          {open ? t("收起", "hide") : t("展开", "show")}
        </span>
      </button>
      {open && (
        <div className="turn-work-body" id={bodyId}>
          {reasoning.length > 0 && (
            <div className="turn-reasoning-list">
              {reasoning.map((block) => (
                <pre className="turn-reasoning" key={block.id}>
                  {block.text}
                </pre>
              ))}
            </div>
          )}
          {activities.length > 0 && (
            <ol className="turn-activities">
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
      <span className="turn-live">
        <span className="turn-live-label">
          {localizeRunningLabel(line.label, language)}
        </span>
        {line.input && <span className="turn-live-input">{line.input}</span>}
      </span>
    );
  return (
    <span className="turn-live">
      {line.kind === "thinking" ? t("正在思考…", "Thinking…") : t("正在处理…", "Working…")}
    </span>
  );
}

"use client";
import { useEffect, useState } from "react";
import { Check, Link2, Smartphone } from "lucide-react";
import type { AppState } from "@/server/state";
import { api } from "@/lib/api";
import {
  Badge,
  Button,
  Card,
  DialogBox,
  Field,
  Input,
} from "@/components/ui/index";
import type { Confirm, Mutate } from "@/components/workspace";
import { QqSettings } from "../qq-settings";
import { TelegramSettings } from "../telegram-settings";
import { useText } from "../language";

type PanelProps = { mutate: Mutate; confirm: Confirm };

// 只在绑定那一刻用一次，所以不占一级入口，收在助手的「接入」里。
export function ChannelsPanel({
  state,
  mutate,
  confirm,
  showWechatGuide,
}: { state: AppState; showWechatGuide: boolean } & PanelProps) {
  const t = useText();
  const [binding, setBinding] = useState<{
    id: string;
    image: string;
    status: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const bindingId = binding?.id;
  const bindingStatus = binding?.status;
  useEffect(() => {
    if (!bindingId || ["confirmed", "expired"].includes(bindingStatus ?? ""))
      return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const result = await api<{ status: string }>(
          `wechat/binding/${bindingId}`,
          "POST",
          {},
        );
        if (!stopped) {
          setBinding((value) =>
            value ? { ...value, status: result.status } : null,
          );
          setError("");
        }
      } catch (e) {
        if (!stopped) setError((e as Error).message);
      }
      if (!stopped) timer = setTimeout(poll, 2500);
    };
    timer = setTimeout(poll, 1000);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [bindingId, bindingStatus]);
  async function connect() {
    setBusy(true);
    setError("");
    try {
      setBinding(await api("wechat/binding", "POST"));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent">
            <Smartphone size={22} />
          </span>
          <h3 className="text-base font-medium text-ink">
            {t("在微信里，接着聊", "Continue in WeChat")}
          </h3>
        </div>
        {state.channel.connection ? (
          <>
            <p className="flex items-center gap-2 text-sm text-ink">
              <Badge
                tone={
                  state.channel.connection.status === "connected"
                    ? "ok"
                    : "warn"
                }
              >
                {state.channel.connection.status === "connected"
                  ? t("微信已连接", "WeChat connected")
                  : t("微信连接需要更新", "WeChat needs reconnecting")}
              </Badge>
              {state.channel.connection.error && (
                <span className="text-muted">
                  {state.channel.connection.error}
                </span>
              )}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button disabled={busy} onClick={connect}>
                {t("重新连接", "Reconnect")}
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  confirm(
                    t("断开微信连接？", "Disconnect WeChat?"),
                    t(
                      "网页对话和资料会保留，之后可以重新扫码绑定。",
                      "Your web conversation and saved data remain. You can scan again later.",
                    ),
                    () => mutate("wechat/connection", "DELETE"),
                  )
                }
              >
                {t("断开连接", "Disconnect")}
              </Button>
            </div>
          </>
        ) : (
          <>
            {showWechatGuide && (
              <p className="text-sm text-accent">
                {t(
                  "3 / 3 点击「连接微信」，用手机扫码确认。",
                  "3 / 3 Choose Connect WeChat and confirm the QR code on your phone.",
                )}
              </p>
            )}
            {!state.channel.enabled && (
              <p className="text-sm text-muted">
                {t(
                  "微信接入尚未开放，当前可通过网页使用。",
                  "WeChat access is not enabled. You can still use the web app.",
                )}
              </p>
            )}
            <div>
              <Button
                variant="primary"
                disabled={!state.channel.enabled || busy}
                onClick={connect}
              >
                <Link2 size={16} />
                {busy
                  ? t("准备二维码…", "Preparing QR code…")
                  : t("连接微信", "Connect WeChat")}
              </Button>
            </div>
          </>
        )}
        <p className="text-xs leading-relaxed text-muted">
          {t(
            "微信接收受平台限制。“已提交”不代表送达，完整记录始终保留在网页。",
            "WeChat delivery is subject to platform limits. A submitted reply may not arrive; the full record stays on the web.",
          )}
        </p>
      </Card>
      <QqSettings state={state} mutate={mutate} confirm={confirm} />
      <TelegramSettings state={state} mutate={mutate} confirm={confirm} />
      {error && (
        <p
          className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger"
          role="alert"
        >
          {error}
        </p>
      )}
      {binding && (
        <DialogBox
          title={t("连接你的微信", "Connect your WeChat")}
          description={t(
            "请使用希望绑定的微信扫码。",
            "Scan with the WeChat account you want to link.",
          )}
          onClose={() => setBinding(null)}
        >
          {binding.status === "confirmed" ? (
            <p className="mt-4 flex items-center gap-2 rounded-lg bg-accent-soft px-3 py-2 text-sm text-accent">
              <Check size={18} />
              {t(
                "微信已连接，可以开始聊天。",
                "WeChat is connected. You can start chatting.",
              )}
            </p>
          ) : binding.status === "expired" ? (
            <p className="mt-4 rounded-lg bg-accent-soft px-3 py-2 text-sm text-accent">
              {t(
                "二维码已过期，请关闭后重新连接。",
                "QR code expired. Close this window and reconnect.",
              )}
            </p>
          ) : (
            <>
              {/* QR is an in-memory data URL, never a third-party image request. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="mx-auto my-5 block h-[240px] w-[240px] rounded-card"
                src={binding.image}
                alt={t("微信绑定二维码", "WeChat binding QR code")}
                width={240}
                height={240}
              />
              <p className="text-center text-sm text-muted">
                {binding.status === "scaned"
                  ? t("已扫码，请在微信上确认。", "Scanned. Confirm in WeChat.")
                  : t("等待扫码确认…", "Waiting for scan…")}
              </p>
              <form
                className="mt-4 flex flex-col gap-4"
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusy(true);
                  try {
                    const result = await api<{ status: string }>(
                      `wechat/binding/${binding.id}`,
                      "POST",
                      { verifyCode: code },
                    );
                    setBinding({ ...binding, status: result.status });
                  } catch (e) {
                    setError((e as Error).message);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <Field
                  label={t(
                    "微信要求验证码时填写",
                    "Enter a code if WeChat asks for one",
                  )}
                >
                  <Input
                    value={code}
                    inputMode="numeric"
                    pattern="[0-9]{4,10}"
                    onChange={(e) => setCode(e.target.value)}
                    placeholder={t("可选", "Optional")}
                  />
                </Field>
                <Button type="submit" disabled={!code || busy}>
                  {t("提交验证码", "Submit code")}
                </Button>
              </form>
            </>
          )}
          {error && (
            <p
              className="mt-4 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger"
              role="alert"
            >
              {error}
            </p>
          )}
        </DialogBox>
      )}
    </div>
  );
}

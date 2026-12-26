"use client";
import { useState } from "react";
import { X } from "lucide-react";
import type { AppState } from "@/server/state";
import { api } from "@/lib/api";
import { AssistantEditor } from "./assistant-editor";
import { ChannelsPanel, MemoryPanel, TasksPanel } from "./workspace-panels";
import { ChatPanel } from "./chat-panel";
import { Button, TabsBar } from "./ui";
import { useText } from "./language";
import { ConfirmDialog, type Confirmation } from "./app-shell/confirm-dialog";
import { MobileSidebar, Sidebar, type Page } from "./app-shell/sidebar";
import { Topbar } from "./app-shell/topbar";
import { useAppEvents } from "./app-shell/use-app-events";

export type { Page };
export type Mutate = (
  path: string,
  method: string,
  body?: unknown,
) => Promise<boolean>;
export type Confirm = (
  title: string,
  description: string,
  action: () => Promise<boolean>,
) => void;

export function Workspace({
  initial,
  user,
  admin,
}: {
  initial: AppState;
  user: { name: string; email: string };
  admin: boolean;
}) {
  const t = useText();
  const { state, setState, connected, refresh } = useAppEvents(initial);
  const [page, setPage] = useState<Page>("chat");
  const [section, setSection] = useState<"profile" | "channels">("profile");
  const [error, setError] = useState("");
  const [chatKey, setChatKey] = useState(0);
  const [drawer, setDrawer] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

  const mutate: Mutate = async (path, method, body) => {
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
  };
  const confirm: Confirm = (title, description, action) =>
    setConfirmation({ title, description, action });

  const pendingCount = state.tasks.filter((task) => !task.completed).length;
  const showWechatGuide =
    state.channel.enabled &&
    !state.channel.connection &&
    state.runs.length === 0 &&
    !state.hasMore;

  function navigate(next: Page) {
    setPage(next);
    setError("");
    setDrawer(false);
  }
  function clearChat() {
    setDrawer(false);
    confirm(
      t("清空所有聊天记录？", "Clear all chat history?"),
      t(
        "这会删除网页与微信的主对话内容，无法恢复。事项、记忆和今日用量保留。",
        "This deletes the shared web and WeChat conversation and cannot be undone. Tasks, memory, and today's usage remain.",
      ),
      async () => {
        const ok = await mutate("history/clear", "POST", { confirm: true });
        if (ok) setChatKey((key) => key + 1);
        return ok;
      },
    );
  }

  const sidebarProps = {
    page,
    pendingCount,
    onNavigate: navigate,
    onClearChat: clearChat,
    user,
    quota: state.quota,
    onError: setError,
  };

  return (
    <div className="flex h-dvh overflow-hidden p-0 min-[760px]:gap-3 min-[760px]:p-3">
      <Sidebar {...sidebarProps} />
      <MobileSidebar
        {...sidebarProps}
        open={drawer}
        onClose={() => setDrawer(false)}
      />
      <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-surface-1 min-[760px]:rounded-panel min-[760px]:border min-[760px]:border-line">
        <Topbar
          page={page}
          connected={connected}
          onOpenDrawer={() => setDrawer(true)}
          onClearChat={clearChat}
        />
        {error && (
          <div
            className="mx-4 mb-3 flex shrink-0 items-center justify-between gap-2 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger min-[760px]:mx-8"
            role="alert"
          >
            <span>{error}</span>
            <button
              type="button"
              className="shrink-0 rounded-md p-1 transition-colors hover:bg-danger/10"
              aria-label={t("关闭提示", "Dismiss message")}
              onClick={() => setError("")}
            >
              <X size={16} />
            </button>
          </div>
        )}
        {showWechatGuide && page === "chat" && (
          <div className="mx-4 mb-3 flex shrink-0 flex-wrap items-center gap-3 rounded-card border border-line bg-surface-2 px-4 py-3 text-sm min-[760px]:mx-auto min-[760px]:w-[calc(100%-4rem)] min-[760px]:max-w-[720px]">
            <span className="font-medium text-accent">1 / 3</span>
            <p className="min-w-40 flex-1">
              {t("先打开「助手」。", "Open Assistant first.")}
            </p>
            <Button size="sm" variant="primary" onClick={() => navigate("assistant")}>
              {t("打开助手", "Open Assistant")}
            </Button>
          </div>
        )}
        {/* 对话常驻挂载：切走再回来，草稿和滚动位置都还在 */}
        <div
          className="mx-auto flex min-h-0 w-full max-w-[784px] flex-1 flex-col px-4 min-[760px]:px-8"
          hidden={page !== "chat"}
        >
          <ChatPanel
            key={chatKey}
            state={state}
            refresh={refresh}
            active={page === "chat"}
          />
        </div>
        {page !== "chat" && (
          <div className="min-h-0 flex-1 overflow-auto px-4 pt-1 pb-[calc(2rem+env(safe-area-inset-bottom))] min-[760px]:px-8 min-[760px]:pb-10">
            {page === "tasks" ? (
              <TasksPanel
                tasks={state.tasks}
                mutate={mutate}
                confirm={confirm}
              />
            ) : page === "memories" ? (
              <MemoryPanel
                memories={state.memories}
                agentName={state.preferences.agentName}
                mutate={mutate}
                confirm={confirm}
              />
            ) : (
              <div className="mx-auto w-full max-w-[760px]">
                {showWechatGuide && section === "profile" && (
                  <div className="mb-4 flex flex-wrap items-center gap-3 rounded-card border border-line bg-surface-2 px-4 py-3 text-sm">
                    <span className="font-medium text-accent">2 / 3</span>
                    <p className="min-w-40 flex-1">
                      {t("接下来选择「接入」。", "Next, choose Connections.")}
                    </p>
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => setSection("channels")}
                    >
                      {t("打开接入", "Open Connections")}
                    </Button>
                  </div>
                )}
                <TabsBar
                  value={section}
                  onValueChange={(next) =>
                    setSection(next as "profile" | "channels")
                  }
                  ariaLabel={t("助手设置", "Assistant settings")}
                  className="mb-6"
                  items={[
                    { value: "profile", label: t("设定", "Settings") },
                    { value: "channels", label: t("接入", "Connections") },
                  ]}
                />
                {/* 设定面板常驻挂载：切到「接入」再回来，改了一半的字段还在 */}
                <div hidden={section !== "profile"}>
                  <AssistantEditor
                    agentDevices={state.agentDevices}
                    onDevicesChanged={(agentDevices) =>
                      setState((current) => ({ ...current, agentDevices }))
                    }
                    preferences={state.preferences}
                    admin={admin}
                    onSaved={(preferences) =>
                      setState((current) => ({ ...current, preferences }))
                    }
                  />
                </div>
                {section === "channels" && (
                  <ChannelsPanel
                    state={state}
                    mutate={mutate}
                    confirm={confirm}
                    showWechatGuide={showWechatGuide}
                  />
                )}
              </div>
            )}
          </div>
        )}
      </main>
      {confirmation && (
        <ConfirmDialog
          confirmation={confirmation}
          error={error}
          onClose={() => setConfirmation(null)}
        />
      )}
    </div>
  );
}

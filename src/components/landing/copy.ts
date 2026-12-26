import type { SiteLanguage } from "@/lib/site-language";

export const repository = "https://github.com/Jobo16/Cloud-Puffer";

export function homeHref(language: SiteLanguage) {
  return language === "en" ? "/en" : "/";
}

export function alternateLanguageHref(language: SiteLanguage) {
  return language === "en" ? "/" : "/en";
}

export function docsHref(language: SiteLanguage) {
  return `${repository}/blob/main/${language === "en" ? "README.en.md" : "docs/README.md"}`;
}

export type FeatureId = "conversation" | "tasks" | "runtime" | "control";

export type FeatureCopy = {
  id: FeatureId;
  label: string;
  title: string;
  body: string;
};

export type StatusCopy = {
  title: string;
  body: string;
};

export type ChannelCopy = {
  name: string;
  /** Whether basic text messaging has actually been checked on the real platform. */
  verified: boolean;
};

export type LandingCopy = {
  brand: string;
  navigation: string;
  menuOpen: string;
  menuClose: string;
  featuresLink: string;
  progressLink: string;
  githubLabel: string;
  account: string;
  login: string;
  accountShort: string;
  loginShort: string;
  heroTop: string;
  heroBottom: string;
  intro: string;
  enter: string;
  start: string;
  source: string;
  previewLabel: string;
  previewName: string;
  previewSurface: string;
  demoUser: string;
  demoReply: string;
  demoTask: string;
  demoTag: string;
  demoLive: string;
  demoSummary: string;
  featuresTitle: string;
  features: readonly FeatureCopy[];
  fragmentWeb: string;
  fragmentWechat: string;
  fragmentMemory: string;
  fragmentMemoryTag: string;
  fragmentCloud: string;
  fragmentCloudTag: string;
  fragmentLocal: string;
  fragmentLocalTag: string;
  fragmentTasksPanel: string;
  fragmentMemoryPanel: string;
  fragmentAssistantPanel: string;
  fragmentControlHint: string;
  channelsTitle: string;
  channelsNote: string;
  channels: readonly ChannelCopy[];
  statusTitle: string;
  statusIntro: string;
  status: readonly StatusCopy[];
  openSourceTitle: string;
  openSourceBody: string;
  docs: string;
  footer: string;
  issues: string;
  license: string;
  authTitle: string;
  language: string;
  languageLabel: string;
};

const zh: LandingCopy = {
  brand: "Cloud Puffer",
  navigation: "页面导航",
  menuOpen: "打开导航菜单",
  menuClose: "关闭导航菜单",
  featuresLink: "能力",
  progressLink: "进度",
  githubLabel: "GitHub 仓库",
  account: "我的空间",
  login: "登录 / 注册",
  accountShort: "空间",
  loginShort: "登录",
  heroTop: "你的对话，",
  heroBottom: "都有去处。",
  intro:
    "从网页开始，在已接入的聊天渠道接着聊。让云端助手帮你记事，或连接自己电脑上的 Codex、OpenClaw。",
  enter: "进入工作区",
  start: "开始使用",
  source: "查看源代码",
  previewLabel: "产品界面示意",
  previewName: "Cloud Puffer",
  previewSurface: "网页对话",
  demoUser: "帮我记下周五前交材料",
  demoReply: "记下了，需要时我会帮你找到。",
  demoTask: "周五前交材料",
  demoTag: "事项",
  demoLive: "正在添加待办「整理周五前交材料」",
  demoSummary: "已完成 2 个操作",
  featuresTitle: "一个账号，接住每个入口",
  features: [
    {
      id: "conversation",
      label: "主对话",
      title: "接续对话",
      body: "网页与已绑定渠道共用主对话。消息和结果按账号保存。",
    },
    {
      id: "tasks",
      label: "记录",
      title: "事项与记忆",
      body: "把明确交代的事记为事项，把需要长期保留的偏好存为记忆。",
    },
    {
      id: "runtime",
      label: "运行位置",
      title: "选择运行位置",
      body: "使用云端助手，或在自己的电脑上连接 Codex、OpenClaw 开发预览。",
    },
    {
      id: "control",
      label: "资料控制",
      title: "自己掌握资料",
      body: "在工作区查看、编辑和删除事项与记忆，调整助手设定。",
    },
  ],
  fragmentWeb: "网页",
  fragmentWechat: "微信",
  fragmentMemory: "偏好简洁回答",
  fragmentMemoryTag: "记忆",
  fragmentCloud: "云端助手",
  fragmentCloudTag: "默认",
  fragmentLocal: "本机 Codex / OpenClaw",
  fragmentLocalTag: "开发预览",
  fragmentTasksPanel: "事项",
  fragmentMemoryPanel: "记忆",
  fragmentAssistantPanel: "助手设定",
  fragmentControlHint: "在工作区里查看、编辑或删除。",
  channelsTitle: "渠道与本地 Agent",
  channelsNote:
    "微信基础文字收发已验证。QQ、Telegram 实机，以及本地 Codex、OpenClaw 的端到端链路代码已完成，仍待真实验收。",
  channels: [
    { name: "微信 iLink", verified: true },
    { name: "QQ", verified: false },
    { name: "Telegram", verified: false },
    { name: "本机 Codex", verified: false },
    { name: "本机 OpenClaw", verified: false },
  ],
  statusTitle: "当前进度",
  statusIntro: "项目仍在开发预览阶段。功能范围与验证状态持续更新。",
  status: [
    {
      title: "已实现",
      body: "账号、网页对话、事项、记忆、助手设定，以及微信、QQ、Telegram 的接入代码。",
    },
    {
      title: "仍在验证",
      body: "微信基础文字收发已验证；QQ、Telegram 实机、渠道长期稳定性与本地 Agent 全链路仍需验证。",
    },
    {
      title: "尚未提供",
      body: "定时提醒、日程、联网搜索，以及用户文件与文档能力。",
    },
  ],
  openSourceTitle: "开源，也可以自己部署",
  openSourceBody:
    "源码、使用说明和部署流程都在 GitHub。服务端按账号隔离对话与资料。",
  docs: "阅读文档",
  footer: "开源开发预览 · 由 JOBO 维护",
  issues: "问题反馈",
  license: "MIT 许可",
  authTitle: "Cloud Puffer 账号",
  language: "English",
  languageLabel: "Switch to English",
};

const en: LandingCopy = {
  brand: "Cloud Puffer",
  navigation: "Page navigation",
  menuOpen: "Open navigation menu",
  menuClose: "Close navigation menu",
  featuresLink: "Features",
  progressLink: "Progress",
  githubLabel: "GitHub repository",
  account: "My workspace",
  login: "Log in / Sign up",
  accountShort: "Open",
  loginShort: "Log in",
  heroTop: "One conversation,",
  heroBottom: "wherever you start.",
  intro:
    "Start on the web and continue through a connected chat channel. Let Cloud Puffer keep track of tasks and memory, or connect Codex or OpenClaw on your own computer.",
  enter: "Open workspace",
  start: "Get started",
  source: "View source",
  previewLabel: "Product preview",
  previewName: "Cloud Puffer",
  previewSurface: "Web chat",
  demoUser: "Remind me to submit the forms by Friday",
  demoReply: "Saved. You can find it here whenever you need it.",
  demoTask: "Submit the forms by Friday",
  demoTag: "Task",
  demoLive: "Adding task “Tidy the forms before Friday”",
  demoSummary: "2 actions",
  featuresTitle: "One account across your channels",
  features: [
    {
      id: "conversation",
      label: "One thread",
      title: "Continue a conversation",
      body: "The web and linked channels share one conversation, saved under your account.",
    },
    {
      id: "tasks",
      label: "Records",
      title: "Tasks and memory",
      body: "Save explicit requests as tasks and lasting preferences as memory.",
    },
    {
      id: "runtime",
      label: "Where it runs",
      title: "Choose where it runs",
      body: "Use the cloud assistant or connect Codex or OpenClaw on your computer in the development preview.",
    },
    {
      id: "control",
      label: "Your data",
      title: "Stay in control",
      body: "Review, edit, and delete tasks and memories, and change your assistant settings.",
    },
  ],
  fragmentWeb: "Web",
  fragmentWechat: "WeChat",
  fragmentMemory: "Prefers concise replies",
  fragmentMemoryTag: "Memory",
  fragmentCloud: "Cloud assistant",
  fragmentCloudTag: "Default",
  fragmentLocal: "Local Codex / OpenClaw",
  fragmentLocalTag: "Dev preview",
  fragmentTasksPanel: "Tasks",
  fragmentMemoryPanel: "Memory",
  fragmentAssistantPanel: "Assistant settings",
  fragmentControlHint: "Review, edit, or delete them in the workspace.",
  channelsTitle: "Channels and local agents",
  channelsNote:
    "Basic WeChat text messaging has been verified. QQ and Telegram device testing and the end-to-end local Codex and OpenClaw flows are implemented in code but still need real-world verification.",
  channels: [
    { name: "WeChat iLink", verified: true },
    { name: "QQ", verified: false },
    { name: "Telegram", verified: false },
    { name: "Local Codex", verified: false },
    { name: "Local OpenClaw", verified: false },
  ],
  statusTitle: "Current progress",
  statusIntro:
    "This project is a development preview. Features and verification status are updated as work continues.",
  status: [
    {
      title: "Implemented",
      body: "Accounts, web chat, tasks, memory, assistant settings, and WeChat, QQ, and Telegram integration code.",
    },
    {
      title: "Being verified",
      body: "Basic WeChat text messaging has been checked. QQ and Telegram device testing, long-term channel reliability, and the full local-agent flow still need verification.",
    },
    {
      title: "Not available yet",
      body: "Scheduled reminders, calendar events, web search, user files, and document features.",
    },
  ],
  openSourceTitle: "Open source and self-hostable",
  openSourceBody:
    "Source code, usage guides, and deployment instructions are on GitHub. Conversations and personal data are separated by account.",
  docs: "Read the docs",
  footer: "Open-source development preview · Maintained by JOBO",
  issues: "Report an issue",
  license: "MIT license",
  authTitle: "Cloud Puffer account",
  language: "中文",
  languageLabel: "切换到中文",
};

export const copy: Record<SiteLanguage, LandingCopy> = { zh, en };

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

/** One tab in the product screenshot showcase. */
export type ShowcaseTab = {
  id: "chat" | "tasks" | "memories" | "assistant";
  label: string;
  caption: string;
  title: string;
  body: string;
};

export type FeatureBlock = {
  id: "conversation" | "tasks" | "runtime" | "control";
  step: string;
  label: string;
  title: string;
  body: string;
};

export type PrincipleMode = {
  id: "web" | "wechat" | "cloud" | "local";
  label: string;
  detail: string;
};

export type ChannelCopy = {
  name: string;
  note: string;
  /** Whether basic text messaging has actually been checked on the real platform. */
  verified: boolean;
};

export type StatusCopy = {
  title: string;
  body: string;
};

export type LandingCopy = {
  brand: string;
  navigation: string;
  menuOpen: string;
  menuClose: string;
  featuresLink: string;
  showcaseLink: string;
  progressLink: string;
  githubLabel: string;
  account: string;
  login: string;
  accountShort: string;
  loginShort: string;

  /* Hero */
  heroEyebrow: string;
  heroTop: string;
  heroBottom: string;
  heroHighlight: string;
  intro: string;
  enter: string;
  start: string;
  source: string;
  heroMeta: readonly string[];

  /* Product screenshots */
  showcaseTitle: string;
  showcaseKicker: string;
  showcaseTabs: readonly ShowcaseTab[];
  previewLabel: string;
  previewName: string;
  mobileTitle: string;
  mobileBody: string;
  mobileCaptions: readonly string[];
  mobileAlt: readonly string[];

  /* Principle diagram */
  principleTitle: string;
  principleBody: string;
  principleModes: readonly PrincipleMode[];
  principleSource: string;
  principleHub: string;
  principleStore: string;
  principleRuntime: string;
  principleFooter: string;

  /* Features */
  featuresTitle: string;
  features: readonly FeatureBlock[];

  /* Channels */
  channelsTitle: string;
  channelsNote: string;
  channels: readonly ChannelCopy[];

  /* Status */
  statusTitle: string;
  statusIntro: string;
  status: readonly StatusCopy[];

  /* Closing CTA + footer */
  ctaTitle: string;
  ctaBody: string;
  ctaButton: string;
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
  showcaseLink: "界面",
  progressLink: "进度",
  githubLabel: "GitHub 仓库",
  account: "我的空间",
  login: "登录 / 注册",
  accountShort: "空间",
  loginShort: "登录",

  heroEyebrow: "开源 · 一个账号跨网页与聊天渠道",
  heroTop: "你的对话，",
  heroBottom: "都有去处。",
  heroHighlight: "都有去处。",
  intro:
    "从网页开始，在微信接着聊。让云端助手帮你记事、记住偏好，或连接自己电脑上的 Codex、OpenClaw。",
  enter: "进入工作区",
  start: "开始使用",
  source: "查看源代码",
  heroMeta: ["主对话共用", "事项与记忆按账号保存", "云端或本机运行"],

  showcaseTitle: "一个界面，四件事",
  showcaseKicker: "工作区",
  showcaseTabs: [
    {
      id: "chat",
      label: "对话",
      caption: "网页与渠道共用的一条主对话",
      title: "接续对话",
      body: "网页发起的对话与已绑定渠道共用同一条记录。消息、操作和结果按账号保存，换设备也能接着聊。",
    },
    {
      id: "tasks",
      label: "事项",
      caption: "明确交代的事，单独记下来",
      title: "事项与截止时间",
      body: "把明确交代的事记为事项并设置截止时间，在列表里查看、修改或标记完成。",
    },
    {
      id: "memories",
      label: "记忆",
      caption: "只在你明说时记住",
      title: "按需检索的长期记忆",
      body: "长期记忆不会整库注入每一轮，而是按关键词查询，你随时可以查看、修改或删除。",
    },
    {
      id: "assistant",
      label: "助手",
      caption: "名字、语气和能力开关",
      title: "自己掌握助手",
      body: "编辑助手名字与系统提示词，按需开关待办、记忆和表情能力；改动下一轮回复生效。",
    },
  ],
  previewLabel: "Cloud Puffer 真实界面截图",
  previewName: "Cloud Puffer 工作区",
  mobileTitle: "手机端，同一份工作区",
  mobileBody: "桌面与手机共用一条主对话、同一份事项与记忆。离开电脑，也能接着聊、随手查看待办。",
  mobileCaptions: ["对话 · 手机端", "事项 · 手机端", "记忆 · 手机端", "助手 · 手机端"],
  mobileAlt: [
    "Cloud Puffer 手机端对话页真实截图",
    "Cloud Puffer 手机端事项页真实截图",
    "Cloud Puffer 手机端记忆页真实截图",
    "Cloud Puffer 手机端助手页真实截图",
  ],

  principleTitle: "一个账号，接住每个入口",
  principleBody: "网页与聊天渠道汇入同一条主对话；事项与记忆按账号保存，运行位置由你决定。",
  principleModes: [
    {
      id: "web",
      label: "网页",
      detail: "在网页工作区发起对话，管理事项、记忆与助手设定。",
    },
    {
      id: "wechat",
      label: "微信",
      detail: "在微信里接着说，消息与网页回到同一条主对话。",
    },
    {
      id: "cloud",
      label: "云端",
      detail: "默认由云端助手处理，帮你记录事项、记住偏好并回复。",
    },
    {
      id: "local",
      label: "本机",
      detail: "也可连接自己电脑上的 Codex 或 OpenClaw 处理这个账号的对话。",
    },
  ],
  principleSource: "入口",
  principleHub: "一个账号 · 一条主对话",
  principleStore: "事项 · 记忆 · 助手设定",
  principleRuntime: "运行位置",
  principleFooter: "消息、操作和结果按账号保存，换设备也能接着聊。",

  featuresTitle: "它实际帮你做四件事",
  features: [
    {
      id: "conversation",
      step: "01",
      label: "主对话",
      title: "一处说话，处处接着聊",
      body: "网页与已绑定渠道共用主对话。在微信说一句，回到网页能看到同一段上下文和结果。",
    },
    {
      id: "tasks",
      step: "02",
      label: "记录",
      title: "把交代的事记下来",
      body: "明确交代的事进事项，长期偏好进记忆。都是真实记录，可查看、可修改、可删除。",
    },
    {
      id: "runtime",
      step: "03",
      label: "运行位置",
      title: "云端，或你自己的电脑",
      body: "默认用云端助手；也可以在自己电脑上连接 Codex 或 OpenClaw 处理这个账号的对话。",
    },
    {
      id: "control",
      step: "04",
      label: "资料控制",
      title: "东西在你手里",
      body: "在工作区里查看、编辑、删除事项与记忆，调整助手设定，清空对话也不会用掉今日积分。",
    },
  ],

  channelsTitle: "已经接上，和正在接的",
  channelsNote:
    "微信基础文字收发已验证。QQ、Telegram 实机，以及本地 Codex、OpenClaw 的端到端链路代码已完成，仍待真实验收。",
  channels: [
    { name: "微信 iLink", note: "基础文字已验收", verified: true },
    { name: "QQ", note: "私聊代码完成，待实机", verified: false },
    { name: "Telegram", note: "私聊代码完成，待实机", verified: false },
    { name: "本机 Codex", note: "已连通过一次，待端到端", verified: false },
    { name: "本机 OpenClaw", note: "连接程序已实现", verified: false },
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

  ctaTitle: "从一句话开始。",
  ctaBody: "注册后直接进入工作区，把你手边的事交给它。也可以先看看源码怎么跑。",
  ctaButton: "开始使用",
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
  showcaseLink: "Interface",
  progressLink: "Progress",
  githubLabel: "GitHub repository",
  account: "My workspace",
  login: "Log in / Sign up",
  accountShort: "Open",
  loginShort: "Log in",

  heroEyebrow: "Open source · one account across web and chat",
  heroTop: "One conversation,",
  heroBottom: "wherever you start.",
  heroHighlight: "wherever you start.",
  intro:
    "Start on the web and keep talking in WeChat. Let the cloud assistant keep track of tasks and memory, or connect Codex or OpenClaw on your own computer.",
  enter: "Open workspace",
  start: "Get started",
  source: "View source",
  heroMeta: ["One shared thread", "Tasks and memory per account", "Cloud or local"],

  showcaseTitle: "One workspace, four things",
  showcaseKicker: "Workspace",
  showcaseTabs: [
    {
      id: "chat",
      label: "Chat",
      caption: "One thread across web and channels",
      title: "Continue a conversation",
      body: "A conversation started on the web and a linked chat channel share one record. Messages and results stay under your account.",
    },
    {
      id: "tasks",
      label: "Tasks",
      caption: "What you explicitly handed over, kept apart",
      title: "Tasks with due dates",
      body: "Save explicit requests as tasks with a due date, then view, edit or tick them off in one list.",
    },
    {
      id: "memories",
      label: "Memory",
      caption: "Remembered only when you say so",
      title: "On-demand long-term memory",
      body: "Memory is never injected wholesale into every turn; it is queried by keyword, and you can view, edit or delete it at any time.",
    },
    {
      id: "assistant",
      label: "Assistant",
      caption: "Name, tone and capability switches",
      title: "Stay in control",
      body: "Edit the assistant name and system prompt, toggle tasks, memory and stickers; changes take effect on the next reply.",
    },
  ],
  previewLabel: "Cloud Puffer real interface screenshots",
  previewName: "Cloud Puffer workspace",
  mobileTitle: "The same workspace on your phone",
  mobileBody: "Desktop and phone share one conversation, the same tasks and memory. Keep talking or check what is due when you are away.",
  mobileCaptions: ["Chat · mobile", "Tasks · mobile", "Memory · mobile", "Assistant · mobile"],
  mobileAlt: [
    "Real screenshot of the Cloud Puffer mobile chat page",
    "Real screenshot of the Cloud Puffer mobile tasks page",
    "Real screenshot of the Cloud Puffer mobile memory page",
    "Real screenshot of the Cloud Puffer mobile assistant page",
  ],

  principleTitle: "One account, every entry point",
  principleBody: "Web and chat channels feed one shared conversation; tasks and memory stay with your account, and you choose where it runs.",
  principleModes: [
    {
      id: "web",
      label: "Web",
      detail: "Start conversations in the web workspace and manage tasks, memory and assistant settings.",
    },
    {
      id: "wechat",
      label: "WeChat",
      detail: "Keep talking in WeChat; messages land in the same conversation as on the web.",
    },
    {
      id: "cloud",
      label: "Cloud",
      detail: "The cloud assistant replies by default, saving tasks and preferences as you ask.",
    },
    {
      id: "local",
      label: "Local",
      detail: "Or connect Codex or OpenClaw on your own computer to handle this account's conversation.",
    },
  ],
  principleSource: "Entry",
  principleHub: "One account · one conversation",
  principleStore: "Tasks · memory · assistant settings",
  principleRuntime: "Where it runs",
  principleFooter: "Messages, actions and results stay under your account across devices.",

  featuresTitle: "Four things it actually does",
  features: [
    {
      id: "conversation",
      step: "01",
      label: "One thread",
      title: "Say it once, pick it up anywhere",
      body: "The web and linked channels share one conversation. Say something in WeChat and see the same context and result on the web.",
    },
    {
      id: "tasks",
      step: "02",
      label: "Records",
      title: "Keep what you handed over",
      body: "Explicit requests become tasks, lasting preferences become memory. Real records you can view, edit and delete.",
    },
    {
      id: "runtime",
      step: "03",
      label: "Where it runs",
      title: "The cloud, or your own computer",
      body: "Use the cloud assistant by default, or connect Codex or OpenClaw on your computer to handle this account's conversation.",
    },
    {
      id: "control",
      step: "04",
      label: "Your data",
      title: "You hold the keys",
      body: "Review, edit and delete tasks and memory in the workspace and change assistant settings; clearing chat does not use up today's points.",
    },
  ],

  channelsTitle: "Connected, and still connecting",
  channelsNote:
    "Basic WeChat text messaging has been verified. QQ and Telegram device testing and the end-to-end local Codex and OpenClaw flows are implemented in code but still need real-world verification.",
  channels: [
    { name: "WeChat iLink", note: "Basic text verified", verified: true },
    { name: "QQ", note: "DM code done, needs device test", verified: false },
    { name: "Telegram", note: "DM code done, needs device test", verified: false },
    { name: "Local Codex", note: "Replied once, end-to-end pending", verified: false },
    { name: "Local OpenClaw", note: "Connector implemented", verified: false },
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

  ctaTitle: "Start with one sentence.",
  ctaBody: "Sign up and land straight in the workspace, or read how it runs first.",
  ctaButton: "Get started",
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

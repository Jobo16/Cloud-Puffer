"use client";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import type { SiteLanguage } from "@/lib/site-language";
import { Button, Field, Input } from "./ui";

type Mode = "login" | "register" | "forgot" | "reset";

/** One typed copy object for both languages (was two parallel hard-coded objects). */
const copy = {
  zh: {
    headings: {
      login: "登录",
      register: "创建账号",
      forgot: "重置密码",
      reset: "设置新密码",
    } satisfies Record<Mode, string>,
    errors: {
      INVALID_EMAIL_OR_PASSWORD: "邮箱或密码不正确。",
      EMAIL_NOT_VERIFIED: "请先打开邮件验证邮箱。",
      USER_ALREADY_EXISTS: "这个邮箱已注册，请直接登录。",
      USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "这个邮箱已注册，请直接登录。",
      INVALID_TOKEN: "链接已失效，请重新申请。",
      PASSWORD_TOO_SHORT: "密码至少需要 10 个字符。",
    } as Record<string, string>,
    linkError: "链接已失效，请重新发送验证邮件或重设密码。",
    tooMany: "操作较频繁，请稍后再试。",
    genericError: "暂时无法完成，请检查输入或稍后重试。",
    verifySent: "验证邮件已发送，请查收。",
    resetSent: "如果这个邮箱已注册，你会收到重置密码的邮件。",
    passwordSaved: "密码已更新，请用新密码登录。",
    connectionError: "连接失败，请稍后重试。",
    emailRequired: "请先输入邮箱。",
    sendError: "发送失败，请稍后重试。",
    nameLabel: "怎么称呼你",
    namePlaceholder: "你的名字",
    emailLabel: "邮箱",
    passwordLabel: "密码",
    passwordPlaceholder: "输入密码",
    newPasswordPlaceholder: "至少 10 个字符",
    wait: "请稍候…",
    create: "创建账号",
    sendLink: "发送链接",
    savePassword: "保存密码",
    login: "登录",
    forgot: "忘记密码",
    resend: "重新发送验证邮件",
    back: "返回登录",
  },
  en: {
    headings: {
      login: "Log in",
      register: "Create account",
      forgot: "Reset password",
      reset: "Set a new password",
    } satisfies Record<Mode, string>,
    errors: {
      INVALID_EMAIL_OR_PASSWORD: "Incorrect email or password.",
      EMAIL_NOT_VERIFIED: "Verify your email before logging in.",
      USER_ALREADY_EXISTS: "This email is already registered. Log in instead.",
      USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
        "This email is already registered. Log in instead.",
      INVALID_TOKEN: "This link has expired. Request a new one.",
      PASSWORD_TOO_SHORT: "Use at least 10 characters for your password.",
    } as Record<string, string>,
    linkError:
      "This link has expired. Request another verification or password reset email.",
    tooMany: "Too many attempts. Please try again later.",
    genericError:
      "Could not complete this request. Check your details and try again.",
    verifySent: "Verification email sent. Check your inbox.",
    resetSent:
      "If this address is registered, you will receive a password reset email.",
    passwordSaved: "Password updated. Log in with your new password.",
    connectionError: "Connection failed. Please try again later.",
    emailRequired: "Enter your email first.",
    sendError: "Could not send the email. Try again later.",
    nameLabel: "Your name",
    namePlaceholder: "Name",
    emailLabel: "Email",
    passwordLabel: "Password",
    passwordPlaceholder: "Enter password",
    newPasswordPlaceholder: "At least 10 characters",
    wait: "Please wait…",
    create: "Create account",
    sendLink: "Send link",
    savePassword: "Save password",
    login: "Log in",
    forgot: "Forgot password",
    resend: "Resend verification email",
    back: "Back to login",
  },
} as const;

export function AuthForm({
  language = "zh",
  token,
  linkError = false,
  initialMode = "login",
}: {
  language?: SiteLanguage;
  token?: string;
  linkError?: boolean;
  initialMode?: Mode;
}) {
  const c = copy[language];
  const [mode, setMode] = useState<Mode>(token ? "reset" : initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [needsVerify, setNeedsVerify] = useState(false);
  const [error, setError] = useState(linkError ? c.linkError : "");
  const changeMode = (next: Mode) => {
    setMode(next);
    setError("");
    setMessage("");
    setNeedsVerify(false);
    setPassword("");
  };
  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    setNeedsVerify(false);
    try {
      const result =
        mode === "register"
          ? await authClient.signUp.email({
              name: name.trim(),
              email,
              password,
              callbackURL: "/app",
            })
          : mode === "forgot"
            ? await authClient.requestPasswordReset({
                email,
                redirectTo: `${language === "en" ? "/en" : ""}/?auth=reset`,
              })
            : mode === "reset"
              ? await authClient.resetPassword({
                  newPassword: password,
                  token: token!,
                })
              : await authClient.signIn.email({
                  email,
                  password,
                  callbackURL: "/app",
                });
      if (result.error) {
        setNeedsVerify(result.error.code === "EMAIL_NOT_VERIFIED");
        setError(
          c.errors[result.error.code ?? ""] ??
            (result.error.status === 429 ? c.tooMany : c.genericError),
        );
        return;
      }
      if (mode === "login") {
        window.location.assign("/app");
        return;
      }
      setMessage(
        mode === "register"
          ? c.verifySent
          : mode === "forgot"
            ? c.resetSent
            : c.passwordSaved,
      );
      if (mode === "reset") {
        setMode("login");
        setPassword("");
      }
    } catch {
      setError(c.connectionError);
    } finally {
      setBusy(false);
    }
  }
  async function resend() {
    if (!email) {
      setError(c.emailRequired);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await authClient.sendVerificationEmail({
        email,
        callbackURL: "/app",
      });
      if (result.error) setError(c.sendError);
      else setMessage(c.verifySent);
    } catch {
      setError(c.connectionError);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="w-full p-6 sm:p-7">
      <h2 className="text-lg font-semibold tracking-[-0.02em] text-ink">
        {c.headings[mode]}
      </h2>
      {/* key 换模式时重挂表单，让第一个字段重新拿到焦点 */}
      <form
        key={mode}
        onSubmit={submit}
        className="mt-5 flex flex-col gap-3.5"
      >
        {mode === "register" && (
          <Field label={c.nameLabel}>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="nickname"
              autoFocus
              required
              maxLength={60}
              placeholder={c.namePlaceholder}
            />
          </Field>
        )}
        {mode !== "reset" && (
          <Field label={c.emailLabel}>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              autoFocus={mode !== "register"}
              required
              maxLength={254}
              placeholder="you@example.com"
            />
          </Field>
        )}
        {mode !== "forgot" && (
          <Field label={c.passwordLabel}>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              autoFocus={mode === "reset"}
              required
              minLength={mode === "login" ? 1 : 10}
              maxLength={128}
              placeholder={
                mode === "login"
                  ? c.passwordPlaceholder
                  : c.newPasswordPlaceholder
              }
            />
          </Field>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-danger-soft px-3 py-2 text-xs leading-relaxed text-danger"
          >
            {error}
          </p>
        )}
        {message && (
          <p
            role="status"
            className="rounded-lg bg-accent-soft px-3 py-2 text-xs leading-relaxed text-accent"
          >
            {message}
          </p>
        )}
        <Button
          variant="primary"
          type="submit"
          disabled={busy}
          className="mt-1 w-full"
        >
          {busy
            ? c.wait
            : mode === "register"
              ? c.create
              : mode === "forgot"
                ? c.sendLink
                : mode === "reset"
                  ? c.savePassword
                  : c.login}
        </Button>
      </form>
      {mode === "login" ? (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <button
            type="button"
            className="cursor-pointer text-xs text-muted transition-colors hover:text-ink"
            onClick={() => changeMode("forgot")}
          >
            {c.forgot}
          </button>
          {needsVerify && (
            <button
              type="button"
              disabled={busy}
              className="cursor-pointer text-xs text-muted transition-colors hover:text-ink disabled:opacity-50"
              onClick={resend}
            >
              {c.resend}
            </button>
          )}
          <button
            type="button"
            className="ml-auto cursor-pointer text-xs font-medium text-accent transition-colors hover:text-accent/80"
            onClick={() => changeMode("register")}
          >
            {c.create}
          </button>
        </div>
      ) : (
        <div className="mt-4 flex items-center">
          <button
            type="button"
            className="cursor-pointer text-xs text-muted transition-colors hover:text-ink"
            onClick={() => changeMode("login")}
          >
            {c.back}
          </button>
        </div>
      )}
    </div>
  );
}

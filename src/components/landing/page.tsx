"use client";
import { useState } from "react";
import { AuthForm } from "@/components/login";
import { LanguageProvider } from "@/components/language";
import { DialogBox } from "@/components/ui";
import { authClient } from "@/lib/auth-client";
import type { SiteLanguage } from "@/lib/site-language";
import { copy, homeHref } from "./copy";
import { Nav } from "./nav";
import { Hero } from "./hero";
import { Features } from "./features";
import { Channels } from "./channels";
import { Status } from "./status";
import { OpenSource } from "./open-source";
import { Footer } from "./footer";

/** The landing page: composes every section and owns the auth dialog. */
export function Landing({
  language,
  openAuth,
  token,
  linkError,
}: {
  language: SiteLanguage;
  openAuth: boolean;
  token?: string;
  linkError: boolean;
}) {
  const c = copy[language];
  const [login, setLogin] = useState(openAuth);
  const { data: session } = authClient.useSession();
  const signedIn = Boolean(session?.user.emailVerified);
  const enter = () => {
    if (session?.user.emailVerified && !token) window.location.assign("/app");
    else setLogin(true);
  };
  return (
    <LanguageProvider language={language}>
      <div className="flex min-h-dvh flex-col bg-canvas text-ink">
        <Nav language={language} c={c} signedIn={signedIn} onEnter={enter} />
        <main className="flex-1">
          <Hero c={c} signedIn={signedIn} onEnter={enter} />
          <Features c={c} />
          <Channels c={c} />
          <Status c={c} />
          <OpenSource language={language} c={c} />
        </main>
        <Footer language={language} c={c} />
        {login && (
          <DialogBox
            title={c.authTitle}
            bare
            onClose={() => {
              setLogin(false);
              if (openAuth) window.history.replaceState(null, "", homeHref(language));
            }}
          >
            <div className="p-6 sm:p-8 [&_h2]:text-[22px] [&_h2]:leading-tight">
              <AuthForm
                language={language}
                token={token}
                linkError={linkError}
              />
            </div>
          </DialogBox>
        )}
      </div>
    </LanguageProvider>
  );
}

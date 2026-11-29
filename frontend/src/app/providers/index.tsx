import type { PropsWithChildren } from "react";

import { I18nProvider } from "../../shared/i18n";
import { ChildLanguageSync } from "../session/ChildLanguageSync";
import { SessionProvider } from "../session/SessionProvider";

export function AppProviders({ children }: PropsWithChildren) {
  // The session needs the interface language (a guest starts in it), so it sits inside I18nProvider
  return (
    <I18nProvider>
      <SessionProvider>
        <ChildLanguageSync />
        {children}
      </SessionProvider>
    </I18nProvider>
  );
}

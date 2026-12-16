import { useMemo, useState } from "react";
import { Outlet } from "react-router-dom";

import { PageHeaderContext, type PageHeaderConfig } from "../../shared/layout/PageHeaderContext";
import { Header } from "../../widgets/Header/Header";
import { SessionSplash } from "../session/SessionSplash";
import { useSession } from "../session/useSession";

export function MainLayout() {
  const { mode } = useSession();
  const [config, setConfig] = useState<PageHeaderConfig>({});
  const headerValue = useMemo(() => ({ config, setConfig }), [config]);

  return (
    <PageHeaderContext.Provider value={headerValue}>
      <div className="app-shell">
        <Header />

        <main className="app-shell__main">
          {/* Until the server has said who this is (or cannot be reached) no page is shown */}
          {mode === "loading" || mode === "error" ? <SessionSplash /> : <Outlet />}
        </main>
      </div>
    </PageHeaderContext.Provider>
  );
}

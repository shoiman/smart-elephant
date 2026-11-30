import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import { HomePage } from "../../pages/HomePage";
import { AnimalsPage } from "../../pages/AnimalsPage";
import { LoginPage, RegisterPage } from "../../pages/AuthPages";
import { GamesPage } from "../../pages/GamesPage";
import { AccountPage } from "../../pages/parent/AccountPage";
import { ChildProfilePage } from "../../pages/parent/ChildProfilePage";
import { PrivacyPage } from "../../pages/PrivacyPage";
import { ProgressPage } from "../../pages/parent/ProgressPage";
import { ParentZone } from "../../components/ParentGate/ParentZone";
import { StarsPage } from "../../pages/StarsPage";
import { WelcomePage } from "../../pages/WelcomePage";
import { WhoPage } from "../../pages/WhoPage";
import { MainLayout } from "../layouts/MainLayout";
import { RequireChild } from "../session/RequireChild";

/**
 * Visual check page for the avatar components. The condition is a build-time constant, so the page and
 * its pictures are not part of the production bundle.
 */
const AvatarsDevPage = import.meta.env.DEV
  ? lazy(() => import("../../pages/dev/AvatarsDevPage"))
  : null;

export function AppRouter() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        {/* Screens that work with one child: without a child the visitor is sent to fix that first */}
        <Route element={<RequireChild />}>
          <Route index element={<HomePage />} />
          <Route path="games" element={<GamesPage />} />
          <Route path="stars" element={<StarsPage />} />
        </Route>
        <Route path="animals" element={<AnimalsPage />} />
        {AvatarsDevPage && (
          <Route
            element={
              <Suspense fallback={null}>
                <AvatarsDevPage />
              </Suspense>
            }
            path="dev/avatars"
          />
        )}

        {/* Without a child */}
        <Route path="welcome" element={<WelcomePage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="privacy" element={<PrivacyPage />} />
        <Route path="who" element={<WhoPage />} />

        {/* Parents' zone: every page behind the hold-to-unlock gate */}
        <Route path="parent" element={<ParentZone />}>
          <Route element={<RequireChild />}>
            <Route path="progress" element={<ProgressPage />} />
          </Route>
          <Route path="account" element={<AccountPage />} />
          {/* Temporary until the "save the stars" sheet (F9) exists */}
          <Route path="save-stars" element={<Navigate replace to="/register" />} />
          <Route path="children/new" element={<ChildProfilePage />} />
          <Route path="children/:childId" element={<ChildProfilePage />} />
        </Route>
        <Route path="progress" element={<Navigate replace to="/stars" />} />
      </Route>
    </Routes>
  );
}

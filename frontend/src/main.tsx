import "@fontsource-variable/inter";
import "@fontsource-variable/plus-jakarta-sans";
import "./style.css";
import { createRoot } from "react-dom/client";
import Profile from "./pages/Profile";
import ErrorBoundary from "./components/ErrorBoundary";
import { HashRouter, BrowserRouter, Routes, Route } from "react-router-dom";
import Resume from "./pages/Resume";
import Landing from "./pages/Landing";
import { lazy, Suspense } from "react";
const Router =
  import.meta.env.VITE_BROWSER_ONLY === "true" ? HashRouter : BrowserRouter;
const Dashboard = lazy(() => import("./pages/Dashboard"));
createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <Router>
      <Routes>
        <Route path="/profile" element={<Profile />} />
        <Route
          path="/applications"
          element={
            <Suspense fallback={<p role="status">Loading applications…</p>}>
              <Dashboard tracker />
            </Suspense>
          }
        />
        <Route path="/resume" element={<Resume />} />
        <Route
          path="/dashboard"
          element={
            <Suspense fallback={<p role="status">Loading dashboard…</p>}>
              <Dashboard />
            </Suspense>
          }
        />
        <Route path="*" element={<Landing />} />
      </Routes>
    </Router>
  </ErrorBoundary>,
);

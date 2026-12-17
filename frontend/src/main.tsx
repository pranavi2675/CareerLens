import "@fontsource-variable/inter";
import "@fontsource-variable/plus-jakarta-sans";
import "./style.css";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Resume from "./pages/Resume";
import Landing from "./pages/Landing";
import { lazy, Suspense } from "react";
const Dashboard = lazy(() => import("./pages/Dashboard"));
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <Routes>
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
  </BrowserRouter>,
);

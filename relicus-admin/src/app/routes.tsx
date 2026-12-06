import React, { Suspense, lazy } from "react";
import { createBrowserRouter, Navigate, Link } from "react-router";
import { Loader2, AlertTriangle } from "lucide-react";

const AdminLayout = lazy(() =>
  import("./layouts/AdminLayout").then((m) => ({ default: m.AdminLayout }))
);
const AdminLogin = lazy(() =>
  import("./screens/Admin/AdminLogin").then((m) => ({ default: m.AdminLogin }))
);
const AdminOverview = lazy(() =>
  import("./screens/Admin/AdminOverview").then((m) => ({ default: m.AdminOverview }))
);
const UsersManager = lazy(() =>
  import("./screens/Admin/UsersManager").then((m) => ({ default: m.UsersManager }))
);
const SkillsManager = lazy(() =>
  import("./screens/Admin/SkillsManager").then((m) => ({ default: m.SkillsManager }))
);
const CoachingManager = lazy(() =>
  import("./screens/Admin/CoachingManager").then((m) => ({ default: m.CoachingManager }))
);
const KnowNextManager = lazy(() =>
  import("./screens/Admin/KnowNextManager").then((m) => ({ default: m.KnowNextManager }))
);
const MindfulnessManager = lazy(() =>
  import("./screens/Admin/MindfulnessManager").then((m) => ({ default: m.MindfulnessManager }))
);

function RouteLoader() {
  return (
    <div className="flex h-64 w-full items-center justify-center">
      <div className="flex flex-col items-center gap-3 text-slate-500">
        <Loader2 className="h-8 w-8 animate-spin text-[#1C4966]" />
        <span className="text-xs font-medium">Loading panel...</span>
      </div>
    </div>
  );
}

function withSuspense(node: React.ReactNode) {
  return <Suspense fallback={<RouteLoader />}>{node}</Suspense>;
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || "Unexpected render error" };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen w-screen items-center justify-center bg-slate-50 px-4">
          <div className="w-full max-w-md rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-lg">
            <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-rose-500" />
            <h2 className="text-xl font-bold text-slate-800">Something went wrong</h2>
            <p className="mt-2 text-xs text-slate-500">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-5 rounded-xl bg-[#1C4966] px-5 py-2.5 text-xs font-bold text-white hover:opacity-90"
            >
              Reload Console
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function NotFoundPage() {
  return (
    <div className="flex h-screen w-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-4xl font-black text-[#1C4966]">404</h1>
        <p className="mt-2 text-sm text-slate-500">This admin route does not exist.</p>
        <Link
          to="/admin"
          className="mt-5 inline-block rounded-xl bg-[#1C4966] px-5 py-2.5 text-xs font-bold text-white hover:opacity-90"
        >
          Back to Admin Overview
        </Link>
      </div>
    </div>
  );
}

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Navigate to="/admin" replace />,
  },
  {
    path: "/admin",
    element: <ErrorBoundary>{withSuspense(<AdminLayout />)}</ErrorBoundary>,
    children: [
      { index: true, element: withSuspense(<AdminOverview />) },
      { path: "users", element: withSuspense(<UsersManager />) },
      { path: "skills", element: withSuspense(<SkillsManager />) },
      { path: "coaching", element: withSuspense(<CoachingManager />) },
      { path: "knownext", element: withSuspense(<KnowNextManager />) },
      { path: "mindfulness", element: withSuspense(<MindfulnessManager />) },
    ],
  },
  {
    path: "/admin/login",
    element: <ErrorBoundary>{withSuspense(<AdminLogin />)}</ErrorBoundary>,
  },
  {
    path: "*",
    element: <NotFoundPage />,
  },
]);

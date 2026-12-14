import { lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "@/components/ProtectedRoute";
import { AuthProvider } from "@/context/AuthContext";
import AuthLayout from "@/layouts/AuthLayout";
import MainLayout from "@/layouts/MainLayout";

// Each page is downloaded the first time it is opened, not all at once with the app: the first load stays small.
// The layouts show <PageLoading /> meanwhile (Suspense around their <Outlet />).
const Account = lazy(() => import("@/pages/Account"));
const ApplicationDetail = lazy(() => import("@/pages/ApplicationDetail"));
const ApplicationForm = lazy(() => import("@/pages/ApplicationForm"));
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const Discover = lazy(() => import("@/pages/Discover"));
const Insights = lazy(() => import("@/pages/Insights"));
const Login = lazy(() => import("@/pages/Login"));
const Register = lazy(() => import("@/pages/Register"));
const Upcoming = lazy(() => import("@/pages/Upcoming"));
const Welcome = lazy(() => import("@/pages/Welcome"));

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route element={<MainLayout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/upcoming" element={<Upcoming />} />
              <Route path="/insights" element={<Insights />} />
              <Route path="/discover" element={<Discover />} />
              <Route path="/welcome" element={<Welcome />} />
              <Route path="/account" element={<Account />} />
              {/* Different keys, so going from edit to new starts with a fresh, empty form. */}
              <Route path="/applications/new" element={<ApplicationForm key="new" />} />
              <Route path="/applications/:id" element={<ApplicationDetail />} />
              <Route path="/applications/:id/edit" element={<ApplicationForm key="edit" />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

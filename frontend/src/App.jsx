import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "@/components/ProtectedRoute";
import { AuthProvider } from "@/context/AuthContext";
import AuthLayout from "@/layouts/AuthLayout";
import MainLayout from "@/layouts/MainLayout";
import Account from "@/pages/Account";
import ApplicationDetail from "@/pages/ApplicationDetail";
import ApplicationForm from "@/pages/ApplicationForm";
import Dashboard from "@/pages/Dashboard";
import Discover from "@/pages/Discover";
import Insights from "@/pages/Insights";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Upcoming from "@/pages/Upcoming";
import Welcome from "@/pages/Welcome";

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

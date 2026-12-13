import { LoaderCircle } from "lucide-react";
import { Suspense } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import Logo from "@/components/Logo";
import PageLoading from "@/components/PageLoading";
import { useAuth } from "@/hooks/useAuth";

/**
 * Frame for the login and register pages. A user who is already logged in goes to the dashboard; right after
 * registering, to the welcome page that asks which jobs they are looking for.
 */
export default function AuthLayout() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <LoaderCircle className="size-6 animate-spin text-text-subtle" aria-label="Loading" />
      </div>
    );
  }
  if (user) {
    return <Navigate to={location.pathname === "/register" ? "/welcome" : "/"} replace />;
  }

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-background px-4 py-12">
      <Logo className="h-12" />
      <div className="w-full max-w-sm">
        <Suspense fallback={<PageLoading />}>
          <Outlet />
        </Suspense>
      </div>
    </div>
  );
}

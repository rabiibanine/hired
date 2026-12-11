import { LoaderCircle } from "lucide-react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

/** Frame for the login and register pages. A user who is already logged in goes to the dashboard. */
export default function AuthLayout() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <LoaderCircle className="size-6 animate-spin text-text-subtle" aria-label="Loading" />
      </div>
    );
  }
  if (user) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-background px-4 py-12">
      {/* Plain text until the <Logo /> component exists (blocked on the SVG files). */}
      <p className="font-display text-3xl font-extrabold text-charcoal">Hired</p>
      <div className="w-full max-w-sm">
        <Outlet />
      </div>
    </div>
  );
}

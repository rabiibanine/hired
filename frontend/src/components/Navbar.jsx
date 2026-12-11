import { LogOut } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <header className="bg-nav-bg text-nav-text">
      <nav className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
        {/* Plain text until the <Logo /> component exists (blocked on the SVG files). */}
        <Link
          to="/"
          className="rounded-sm font-display text-xl font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Hired
        </Link>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-nav-text-muted sm:inline">{user.fullName}</span>
          <Button
            variant="ghost"
            onClick={handleLogout}
            className="h-10 gap-2 rounded-lg px-3 text-nav-text hover:bg-nav-hover-bg hover:text-nav-text"
          >
            <LogOut className="size-5" aria-hidden="true" />
            Log out
          </Button>
        </div>
      </nav>
    </header>
  );
}

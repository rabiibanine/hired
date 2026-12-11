import { LogOut } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import Logo from "@/components/Logo";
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
        <Link
          to="/"
          className="flex h-10 items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Logo reversed className="h-8" />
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

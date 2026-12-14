import { ChevronDown, LogOut, Settings } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import Logo from "@/components/Logo";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/useAuth";

/** White top bar: logo and the account menu. Page navigation lives in BottomNav. */
export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    // White and slightly raised (shadow-sm) above the off-white page; sticky so it stays on top while scrolling.
    <header className="sticky top-0 z-30 bg-surface shadow-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        <Link
          to="/"
          className="flex h-10 items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Logo className="h-8" />
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="ghost" className="h-10 gap-2 rounded-lg px-2 sm:px-3" />}
            aria-label={`Account menu for ${user.fullName}`}
          >
            {/* The profile picture, or the first letter of the name as a small avatar. Decorative: the name is next to it. */}
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt="" className="size-7 rounded-full object-cover" />
            ) : (
              <span
                className="flex size-7 items-center justify-center rounded-full bg-charcoal font-accent text-sm font-semibold text-nav-text"
                aria-hidden="true"
              >
                {user.fullName.charAt(0).toUpperCase()}
              </span>
            )}
            <span className="hidden text-sm sm:inline">{user.fullName}</span>
            <ChevronDown className="size-4 text-text-subtle" aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60 rounded-lg">
            {/* Base UI requires a group label to sit inside a group. */}
            <DropdownMenuGroup>
              <DropdownMenuLabel className="flex flex-col gap-0.5 text-sm font-normal">
                <span className="font-medium text-foreground">{user.fullName}</span>
                <span className="truncate text-text-secondary">{user.email}</span>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate("/account")} className="min-h-10 gap-2">
              <Settings className="size-4" aria-hidden="true" />
              Account settings
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleLogout} className="min-h-10 gap-2">
              <LogOut className="size-4" aria-hidden="true" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

import { CalendarDays, LayoutList, Plus } from "lucide-react";
import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";

const FOCUS_RING = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

// Every page link has the same fixed width, so the bar looks even whatever the label length.
function NavItem({ to, icon: Icon, label }) {
  return (
    // "end" so "/" is only active on the dashboard itself, not on every page below it.
    <NavLink
      to={to}
      end
      className={({ isActive }) =>
        cn(
          "relative flex h-14 w-22 flex-col items-center justify-center gap-0.5 rounded-full text-xs font-medium transition-colors",
          FOCUS_RING,
          isActive ? "text-nav-text" : "text-nav-text-muted hover:bg-nav-hover-bg hover:text-nav-text",
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon className={cn("size-5", isActive && "text-nav-active-indicator")} aria-hidden="true" />
          {label}
          {/* Active indicator: a short coral bar under the label (BRAND.md 3.3). */}
          {isActive && (
            <span className="absolute bottom-1 h-[3px] w-5 rounded-full bg-nav-active-indicator" aria-hidden="true" />
          )}
        </>
      )}
    </NavLink>
  );
}

/** Floating navigation pill at the bottom of every logged-in page. */
export default function BottomNav() {
  return (
    // The full-width wrapper ignores clicks, so only the pill itself blocks the page underneath.
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex justify-center px-4">
      {/* A soft, wide, low-opacity shadow makes the pill float above the page (the one exception to shadow-sm). */}
      <nav
        aria-label="Main"
        className="pointer-events-auto flex items-center gap-1 rounded-full border border-nav-hover-bg bg-nav-bg p-1.5 shadow-lg shadow-charcoal/20"
      >
        <NavItem to="/" icon={LayoutList} label="Applications" />
        {/* The add action sits in the middle, between the page links. */}
        <NavLink
          to="/applications/new"
          aria-label="Add application"
          title="Add application"
          className={({ isActive }) =>
            cn(
              "mx-1 flex size-12 shrink-0 items-center justify-center rounded-full bg-coral text-charcoal transition-colors hover:bg-coral-hover active:bg-coral-pressed",
              FOCUS_RING,
              isActive && "ring-2 ring-nav-text ring-offset-2 ring-offset-nav-bg",
            )
          }
        >
          <Plus className="size-6" aria-hidden="true" />
        </NavLink>
        <NavItem to="/upcoming" icon={CalendarDays} label="Upcoming" />
      </nav>
    </div>
  );
}

import { CalendarDays, ChartColumn, Compass, LayoutList, Plus } from "lucide-react";
import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";

const FOCUS_RING = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

// Every page link has the same fixed width, so the bar looks even whatever the label length. On phones the labels
// are hidden (kept for screen readers) and the links shrink to icon circles, so four links and + Add fit any width.
function NavItem({ to, icon: Icon, label }) {
  return (
    // "end" so "/" is only active on the dashboard itself, not on every page below it.
    <NavLink
      to={to}
      end
      title={label}
      className={({ isActive }) =>
        cn(
          "relative flex h-14 w-14 flex-col items-center justify-center gap-0.5 rounded-full text-xs font-medium transition-colors sm:w-20",
          FOCUS_RING,
          isActive ? "text-nav-text" : "text-nav-text-muted hover:bg-nav-hover-bg hover:text-nav-text",
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon className={cn("size-5", isActive && "text-nav-active-indicator")} aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">{label}</span>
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
    // The full-width wrapper ignores clicks, so only the two floating pieces block the page underneath.
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex items-center justify-center gap-2 px-4">
      {/* A soft, wide, low-opacity shadow makes both pieces float above the page (the one exception to shadow-sm). */}
      <nav
        aria-label="Main"
        className="pointer-events-auto flex h-[70px] items-center gap-1 rounded-full border border-nav-hover-bg bg-nav-bg px-1.5 shadow-lg shadow-charcoal/20"
      >
        <NavItem to="/" icon={LayoutList} label="Applications" />
        <NavItem to="/upcoming" icon={CalendarDays} label="Upcoming" />
        <NavItem to="/insights" icon={ChartColumn} label="Insights" />
        <NavItem to="/discover" icon={Compass} label="Discover" />
      </nav>
      {/* The add action floats on its own, next to the pill, so new links never move it. Both pieces have an
          explicit 70px height so they match in every browser (56px links + 6px space + 1px border, top and bottom). */}
      <NavLink
        to="/applications/new"
        aria-label="Add application"
        title="Add application"
        className={({ isActive }) =>
          cn(
            "pointer-events-auto flex size-[70px] shrink-0 items-center justify-center rounded-full bg-coral text-charcoal shadow-lg shadow-charcoal/20 transition-colors hover:bg-coral-hover active:bg-coral-pressed",
            FOCUS_RING,
            isActive && "ring-2 ring-charcoal ring-offset-2 ring-offset-background",
          )
        }
      >
        <Plus className="size-6" aria-hidden="true" />
      </NavLink>
    </div>
  );
}

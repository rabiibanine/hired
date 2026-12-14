import { cn } from "@/lib/utils";

/**
 * Two-column page body: the page's main content, with a side column next to it on wide screens (xl). Phones, tablets
 * and small laptops show one column, with the side column first (short updates or controls above the long content).
 * side "right" (default) suits updates and filters; "left" suits a list of links, as on the settings page. Without
 * an aside the main content takes the full width. Any page can use it, so the logged-in pages share one layout.
 * On wide screens the side column stays in view while the main column scrolls (sticky below the top bar). A side
 * column taller than the window scrolls on its own, so its end is always reachable.
 */
export default function PageColumns({ aside, asideLabel, side = "right", asideClassName, children, className }) {
  const left = side === "left";
  return (
    <div
      className={cn(
        "grid items-start gap-6",
        aside && (left ? "xl:grid-cols-[14rem_minmax(0,1fr)]" : "xl:grid-cols-[minmax(0,1fr)_22rem]"),
        className,
      )}
    >
      {aside && (
        <aside
          aria-label={asideLabel}
          className={cn(
            // top-24: below the sticky top bar. p-1 -m-1: room for focus rings and shadows inside the scroll area.
            // *:shrink-0: in a column with a max height, the cards would otherwise shrink and cut off their own content
            // instead of letting the side column scroll.
            "flex min-w-0 flex-col gap-4 *:shrink-0 xl:sticky xl:top-24 xl:-m-1 xl:max-h-[calc(100svh-7rem)] xl:overflow-y-auto xl:overscroll-contain xl:p-1",
            !left && "xl:order-2",
            asideClassName,
          )}
        >
          {aside}
        </aside>
      )}
      <div className="flex min-w-0 flex-col gap-6">{children}</div>
    </div>
  );
}

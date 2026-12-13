import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { addDays, formatDay, formatTime, startOfWeek, todayIso } from "@/lib/dates";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
// Wide screens name the events in each day; more than this becomes "+2 more".
const SHOWN_PER_DAY = 2;

// "2026-12" plus 1 month -> "2027-01"
function shiftMonth(month, delta) {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(year, monthNumber - 1 + delta, 1).toLocaleDateString("en-CA").slice(0, 7);
}

function monthLabel(month) {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(year, monthNumber - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

// Every day shown for the month: whole weeks, Monday to Sunday, from the week of the 1st to the week of the last day.
function daysOfMonth(month) {
  const days = [];
  for (let day = startOfWeek(`${month}-01`); day.slice(0, 7) <= month || days.length % 7 !== 0; day = addDays(day, 1)) {
    days.push(day);
  }
  return days;
}

function chipText(event) {
  return event.type === "interview" ? `${formatTime(event.when)} ${event.app.company}` : `Follow up ${event.app.company}`;
}

function chipClass(event) {
  if (event.type === "interview") return "bg-coral-tint text-coral-text";
  return event.days < 0 ? "bg-warning-bg text-warning-text" : "bg-surface-muted text-text-secondary";
}

function dayLabel(day, dayEvents) {
  const interviews = dayEvents.filter((event) => event.type === "interview").length;
  const followUps = dayEvents.length - interviews;
  const parts = [];
  if (interviews) parts.push(`${interviews} interview${interviews > 1 ? "s" : ""}`);
  if (followUps) parts.push(`${followUps} follow-up${followUps > 1 ? "s" : ""}`);
  return `${formatDay(day)}${parts.length ? `: ${parts.join(", ")}` : ""}`;
}

/**
 * Month calendar for the Upcoming page: interviews and follow-ups on their days. Choosing a day lists its events
 * below the grid with renderEvent, the same rows as the list view, so phones get the full details too.
 */
export default function UpcomingCalendar({ events, renderEvent }) {
  const today = todayIso();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selected, setSelected] = useState(today);

  const byDay = {};
  for (const event of events) {
    const day = event.when.slice(0, 10);
    (byDay[day] ??= []).push(event);
  }
  const selectedEvents = byDay[selected] ?? [];

  function choose(day) {
    setSelected(day);
    setMonth(day.slice(0, 7));
  }

  return (
    <div className="flex flex-col gap-4">
      <Card className="gap-0 py-0 shadow-sm">
        <CardContent className="flex flex-col gap-3 px-3 py-4 sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold" aria-live="polite">
              {monthLabel(month)}
            </h2>
            <div className="flex items-center gap-1">
              <Button variant="ghost" onClick={() => choose(today)} className="h-9 rounded-lg px-3">
                Today
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Previous month"
                onClick={() => setMonth(shiftMonth(month, -1))}
                className="size-9 rounded-lg"
              >
                <ChevronLeft className="size-5" aria-hidden="true" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Next month"
                onClick={() => setMonth(shiftMonth(month, 1))}
                className="size-9 rounded-lg"
              >
                <ChevronRight className="size-5" aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1">
            {WEEKDAYS.map((weekday) => (
              <div
                key={weekday}
                aria-hidden="true"
                className="pb-1 text-center font-accent text-xs font-semibold tracking-wider text-text-secondary uppercase"
              >
                {weekday}
              </div>
            ))}
            {daysOfMonth(month).map((day) => {
              const dayEvents = byDay[day] ?? [];
              const inMonth = day.slice(0, 7) === month;
              const isSelected = day === selected;
              return (
                <button
                  key={day}
                  type="button"
                  aria-label={dayLabel(day, dayEvents)}
                  aria-pressed={isSelected}
                  onClick={() => choose(day)}
                  className={cn(
                    "flex min-h-14 flex-col items-stretch gap-1 rounded-lg border p-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:min-h-24 md:p-1.5",
                    isSelected ? "border-charcoal" : "border-border hover:bg-surface-muted",
                    !inMonth && "opacity-50",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-6 items-center justify-center self-center rounded-full font-accent text-xs font-semibold md:self-start",
                      day === today && "bg-charcoal text-nav-text",
                    )}
                  >
                    {Number(day.slice(8))}
                  </span>
                  {/* Phones: one dot per event. Wider screens: the first events by name. */}
                  {dayEvents.length > 0 && (
                    <span className="flex flex-wrap justify-center gap-1 md:hidden" aria-hidden="true">
                      {dayEvents.slice(0, 3).map((event) => (
                        <span
                          key={`${event.type}-${event.app.id}`}
                          className={cn("size-1.5 rounded-full", event.type === "interview" ? "bg-coral" : "bg-text-subtle")}
                        />
                      ))}
                    </span>
                  )}
                  <span className="hidden flex-col gap-1 md:flex" aria-hidden="true">
                    {dayEvents.slice(0, SHOWN_PER_DAY).map((event) => (
                      <span
                        key={`${event.type}-${event.app.id}`}
                        className={cn("truncate rounded px-1.5 py-0.5 text-xs font-medium", chipClass(event))}
                      >
                        {chipText(event)}
                      </span>
                    ))}
                    {dayEvents.length > SHOWN_PER_DAY && (
                      <span className="px-1.5 text-xs text-text-secondary">+{dayEvents.length - SHOWN_PER_DAY} more</span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <section aria-labelledby="selected-day" className="flex flex-col gap-2">
        <h2 id="selected-day" className="font-accent text-xs font-semibold tracking-wider text-text-secondary uppercase">
          {selected === today ? "Today" : formatDay(selected)}
        </h2>
        <Card className="gap-0 py-0 shadow-sm">
          <CardContent className="px-0">
            {selectedEvents.length > 0 ? (
              <ul className="divide-y divide-border">{selectedEvents.map(renderEvent)}</ul>
            ) : (
              <p className="px-5 py-4 text-sm text-text-secondary">Nothing planned on this day.</p>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

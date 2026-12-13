import { BellRing, CalendarClock, CalendarDays, CircleAlert, LayoutList, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AddToCalendarLink from "@/components/AddToCalendarLink";
import UpcomingCalendar from "@/components/UpcomingCalendar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { daysFromToday, formatDay, formatTime, relativeDays } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { listApplications } from "@/services/applicationService";

const GROUPS = ["Overdue", "Today", "Tomorrow", "This week", "Later"];

function groupFor(days) {
  if (days < 0) return "Overdue";
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days <= 7) return "This week";
  return "Later";
}

// Every future interview and every follow-up (also overdue ones), as one list sorted by date and time.
// Rejected and archived applications are left out; past interviews too, except in the calendar (includePast),
// where an earlier day of the month should still show what happened on it.
function buildEvents(applications, includePast = false) {
  const events = [];
  for (const app of applications) {
    // Rejected and archived applications have nothing coming up worth showing.
    if (app.status === "REJECTED" || app.archivedAt) continue;
    if (app.interviewAt && (includePast || daysFromToday(app.interviewAt) >= 0)) {
      events.push({ app, type: "interview", when: app.interviewAt, days: daysFromToday(app.interviewAt) });
    }
    if (app.followUpDate) {
      // A follow-up has no time; "T00:00" puts it before interviews on the same day.
      events.push({ app, type: "followUp", when: `${app.followUpDate}T00:00`, days: daysFromToday(app.followUpDate) });
    }
  }
  return events.sort((a, b) => a.when.localeCompare(b.when));
}

const VIEWS = [
  { value: "LIST", label: "List", icon: LayoutList },
  { value: "CALENDAR", label: "Calendar", icon: CalendarDays },
];

export default function Upcoming() {
  const { user, updatePreferences } = useAuth();
  // Saved on the account, like the board or list choice on the applications page.
  const calendarView = user.upcomingView === "CALENDAR";
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let ignore = false;
    listApplications()
      .then((data) => {
        if (!ignore) {
          setApplications(data);
          setLoadError("");
        }
      })
      .catch((err) => {
        if (!ignore) {
          setLoadError(err.message);
        }
      })
      .finally(() => {
        if (!ignore) {
          setLoading(false);
        }
      });
    return () => {
      ignore = true;
    };
  }, [reloadCount]);

  function retry() {
    setLoading(true);
    setReloadCount((count) => count + 1);
  }

  const events = buildEvents(applications);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Upcoming</h1>
          <p className="mt-1 text-text-secondary">
            Your interviews and follow-ups, by date.{" "}
            <Link to="/account#calendar" className="font-medium text-foreground underline underline-offset-4">
              Get them in your calendar app
            </Link>
          </p>
        </div>
        <div role="group" aria-label="View" className="flex rounded-lg border border-border p-0.5">
          {VIEWS.map((view) => {
            const Icon = view.icon;
            const pressed = view.value === (calendarView ? "CALENDAR" : "LIST");
            return (
              <Button
                key={view.value}
                variant="ghost"
                aria-pressed={pressed}
                onClick={() => updatePreferences({ upcomingView: view.value })}
                className={cn(
                  "h-9 gap-2 rounded-md px-3",
                  pressed && "bg-charcoal text-nav-text hover:bg-charcoal-hover hover:text-nav-text",
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
                {view.label}
              </Button>
            );
          })}
        </div>
      </div>

      {loading && (
        <div className="flex justify-center py-16" role="status">
          <LoaderCircle className="size-6 animate-spin text-text-subtle" aria-hidden="true" />
          <span className="sr-only">Loading</span>
        </div>
      )}

      {!loading && loadError && (
        <Alert variant="destructive" className="border-error-border bg-error-bg">
          <CircleAlert aria-hidden="true" />
          <AlertDescription className="flex flex-wrap items-center gap-3">
            {loadError}
            <Button variant="outline" onClick={retry} className="h-10 rounded-lg">
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {!loading && !loadError && calendarView && (
        <UpcomingCalendar
          events={buildEvents(applications, true)}
          renderEvent={(event) => <EventRow key={`${event.type}-${event.app.id}`} event={event} showDay={false} />}
        />
      )}

      {!loading && !loadError && !calendarView && events.length === 0 && (
        <Card className="py-12">
          <CardContent className="flex flex-col items-center gap-3 text-center">
            <CalendarDays className="size-6 text-text-subtle" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold">Nothing planned yet</h2>
            <p className="max-w-sm text-sm text-text-secondary">
              Add an interview date or a follow-up date to an application and it will show up here.
            </p>
          </CardContent>
        </Card>
      )}

      {!loading &&
        !loadError &&
        !calendarView &&
        GROUPS.map((group) => {
          const groupEvents = events.filter((event) => groupFor(event.days) === group);
          if (groupEvents.length === 0) return null;
          return (
            <section key={group} aria-labelledby={`group-${group}`} className="flex flex-col gap-2">
              <h2
                id={`group-${group}`}
                className="font-accent text-xs font-semibold tracking-wider text-text-secondary uppercase"
              >
                {group}
              </h2>
              <Card className="gap-0 py-0 shadow-sm">
                <CardContent className="px-0">
                  <ul className="divide-y divide-border">
                    {groupEvents.map((event) => (
                      <EventRow key={`${event.type}-${event.app.id}`} event={event} />
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </section>
          );
        })}
    </div>
  );
}

// showDay: false in the calendar, where the chosen day is already the heading.
function EventRow({ event, showDay: allowDay = true }) {
  const { app, type, when, days } = event;
  const isInterview = type === "interview";
  const Icon = isInterview ? CalendarClock : BellRing;

  let title;
  if (isInterview) {
    title = `Interview at ${formatTime(when)}`;
  } else if (days < 0) {
    title = `Follow-up was due ${relativeDays(days)}`;
  } else {
    title = "Follow up";
  }
  // Today and Tomorrow already say the day; the other groups need it on each row.
  const showDay = allowDay && (days < 0 || days > 1);

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 text-sm">
      <Icon className="size-5 shrink-0 text-text-subtle" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-medium">
          {title}
          {showDay && <span className="font-normal text-text-secondary"> · {formatDay(when)}</span>}
        </p>
        <Link
          to={`/applications/${app.id}`}
          className="rounded-sm text-text-secondary underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {app.position} at {app.company}
        </Link>
      </div>
      {isInterview && <AddToCalendarLink application={app} />}
    </li>
  );
}

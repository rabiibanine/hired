import { BellRing, CalendarClock, CalendarDays, CircleAlert, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AddToCalendarLink from "@/components/AddToCalendarLink";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { daysFromToday, formatDay, formatTime, relativeDays } from "@/lib/dates";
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
// Past interviews, rejected and archived applications are left out.
function buildEvents(applications) {
  const events = [];
  for (const app of applications) {
    // Rejected and archived applications have nothing coming up worth showing.
    if (app.status === "REJECTED" || app.archivedAt) continue;
    if (app.interviewAt && daysFromToday(app.interviewAt) >= 0) {
      events.push({ app, type: "interview", when: app.interviewAt, days: daysFromToday(app.interviewAt) });
    }
    if (app.followUpDate) {
      // A follow-up has no time; "T00:00" puts it before interviews on the same day.
      events.push({ app, type: "followUp", when: `${app.followUpDate}T00:00`, days: daysFromToday(app.followUpDate) });
    }
  }
  return events.sort((a, b) => a.when.localeCompare(b.when));
}

export default function Upcoming() {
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
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Upcoming</h1>
        <p className="mt-1 text-text-secondary">
          Your interviews and follow-ups, by date.{" "}
          <Link to="/account#calendar" className="font-medium text-foreground underline underline-offset-4">
            Get them in your calendar app
          </Link>
        </p>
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

      {!loading && !loadError && events.length === 0 && (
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

function EventRow({ event }) {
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
  const showDay = days < 0 || days > 1;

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

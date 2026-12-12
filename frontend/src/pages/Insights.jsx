import { ChartColumn, CircleAlert, LoaderCircle, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import StatusBadge from "@/components/StatusBadge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { addDays, formatShortDate, startOfWeek, todayIso } from "@/lib/dates";
import { STATUSES } from "@/lib/statuses";
import { daysToFirstAnswer } from "@/lib/timeline";
import { cn } from "@/lib/utils";
import { listApplications } from "@/services/applicationService";
import { listEvents } from "@/services/eventService";

const WEEKS_SHOWN = 8;

// Middle value of a list of numbers (the average of the two middle ones for an even count), or null when empty.
// The median is used instead of the average so one very slow company does not distort the number.
function median(numbers) {
  if (numbers.length === 0) {
    return null;
  }
  const sorted = [...numbers].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[middle] : Math.round((sorted[middle - 1] + sorted[middle]) / 2);
}

// Everything on this page is computed here from the applications and their status history (see docs/DECISIONS.md).
function computeInsights(applications, events) {
  const countByStatus = {};
  for (const status of STATUSES) {
    countByStatus[status.value] = applications.filter((app) => app.status === status.value).length;
  }
  const total = applications.length;
  const eventsByApp = {};
  for (const event of events) {
    (eventsByApp[event.applicationId] ??= []).push(event);
  }
  const historyOf = (app) => eventsByApp[app.id] ?? [];

  // Reached an interview at some point, even if rejected later: the status history knows, the current status does not.
  const interviewed = applications.filter((app) =>
    ["INTERVIEW", "OFFER"].includes(app.status) ||
    historyOf(app).some((event) => event.status === "INTERVIEW" || event.status === "OFFER"),
  ).length;

  // Days from applying to the first answer (any status after Applied), for the applications that got one.
  const answerDays = applications
    .map((app) => daysToFirstAnswer(app, historyOf(app)))
    .filter((days) => days !== null);

  // The last 8 weeks (Monday to Sunday), oldest first, counted by applied date.
  const thisWeek = startOfWeek(todayIso());
  const weeks = [];
  for (let i = WEEKS_SHOWN - 1; i >= 0; i--) {
    const start = addDays(thisWeek, -7 * i);
    const count = applications.filter((app) => app.appliedDate && startOfWeek(app.appliedDate) === start).length;
    weeks.push({ start, count, isCurrent: i === 0 });
  }

  return {
    total,
    interviewRate: total === 0 ? 0 : Math.round((interviewed / total) * 100),
    medianDaysToAnswer: median(answerDays),
    answered: answerDays.length,
    offers: countByStatus.OFFER,
    countByStatus,
    weeks,
  };
}

export default function Insights() {
  const [applications, setApplications] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let ignore = false;
    Promise.all([listApplications(), listEvents()])
      .then(([data, history]) => {
        if (!ignore) {
          setApplications(data);
          setEvents(history);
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

  const insights = computeInsights(applications, events);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Insights</h1>
        <p className="mt-1 text-text-secondary">How your job search is going.</p>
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

      {!loading && !loadError && insights.total === 0 && (
        <Card className="py-12">
          <CardContent className="flex flex-col items-center gap-3 text-center">
            <ChartColumn className="size-6 text-text-subtle" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold">No insights yet</h2>
            <p className="max-w-sm text-sm text-text-secondary">
              Add your first application and your numbers will show up here.
            </p>
            <Button render={<Link to="/applications/new" />} nativeButton={false} className="h-10 gap-2 rounded-lg">
              <Plus className="size-5" aria-hidden="true" />
              Add application
            </Button>
          </CardContent>
        </Card>
      )}

      {!loading && !loadError && insights.total > 0 && (
        <>
          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatTile label="Applications" value={insights.total} />
            <StatTile label="Interview rate" value={`${insights.interviewRate}%`} hint="Reached an interview" />
            <StatTile
              label="Time to first answer"
              value={insights.medianDaysToAnswer === null ? "–" : `${insights.medianDaysToAnswer} d`}
              hint={insights.answered === 0 ? "No answers yet" : `Median of ${insights.answered} answered`}
            />
            <StatTile label="Offers" value={insights.offers} />
          </dl>
          <div className="grid gap-4 lg:grid-cols-2">
            <StatusBreakdown countByStatus={insights.countByStatus} total={insights.total} />
            <WeeklyChart weeks={insights.weeks} />
          </div>
        </>
      )}
    </div>
  );
}

function StatTile({ label, value, hint }) {
  return (
    <Card className="gap-1 px-5 py-4 shadow-sm">
      <dt className="text-sm text-text-secondary">{label}</dt>
      <dd className="font-accent text-3xl font-semibold">{value}</dd>
      {hint && <dd className="text-xs text-text-subtle">{hint}</dd>}
    </Card>
  );
}

// One row per status in pipeline order: badge, bar and count. The bars share one neutral color;
// the badge (icon + label + color) already says which status a row is.
function StatusBreakdown({ countByStatus, total }) {
  return (
    <Card className="gap-4 px-5 py-5 shadow-sm">
      <h2 className="font-display text-lg font-semibold">By status</h2>
      <ul className="flex flex-col gap-3">
        {STATUSES.map((status) => {
          const count = countByStatus[status.value];
          const percent = Math.round((count / total) * 100);
          return (
            <li key={status.value} className="grid grid-cols-[7.5rem_1fr_3.5rem] items-center gap-3">
              <StatusBadge status={status.value} />
              <div className="h-3 rounded-sm bg-surface-muted" aria-hidden="true">
                {count > 0 && <div className="h-full rounded-sm bg-charcoal" style={{ width: `${percent}%` }} />}
              </div>
              <span className="text-right font-accent text-sm">
                {count}
                <span className="sr-only"> ({percent}%)</span>
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

// Columns for the last 8 weeks. Only the current week and the busiest week carry a number above the bar;
// hovering any column shows its week and exact count, and screen readers get the same data as a table.
function WeeklyChart({ weeks }) {
  const max = Math.max(...weeks.map((week) => week.count));
  const peakIndex = weeks.findIndex((week) => week.count === max);

  return (
    <Card className="gap-4 px-5 py-5 shadow-sm">
      <h2 className="font-display text-lg font-semibold">Applications per week</h2>

      {/* pt-6 leaves room above the tallest bar for its number. */}
      <div className="flex h-44 gap-2 border-b border-border-strong pt-6" aria-hidden="true">
        {weeks.map((week, index) => {
          const showLabel = week.count > 0 && (week.isCurrent || index === peakIndex);
          const height = max === 0 ? 0 : (week.count / max) * 100;
          return (
            // The whole column is the hover target, so empty weeks can be hovered too.
            <div key={week.start} className="group flex h-full flex-1 items-end justify-center">
              {/* The bar's height is a share of the column; the number and tooltip are positioned
                  above the bar (absolute), so they never take height away from it. */}
              <div
                className={cn(
                  "relative w-full max-w-6 rounded-t-sm",
                  week.isCurrent ? "bg-coral" : "bg-charcoal group-hover:bg-charcoal-hover",
                )}
                style={{ height: `${height}%` }}
              >
                {showLabel && (
                  <span className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 font-accent text-xs font-semibold group-hover:hidden">
                    {week.count}
                  </span>
                )}
                <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-md bg-charcoal px-2 py-1 text-xs whitespace-nowrap text-nav-text group-hover:block">
                  {formatShortDate(week.start)} · {week.count}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <div className="-mt-2 flex gap-2 text-xs whitespace-nowrap text-text-secondary" aria-hidden="true">
        {weeks.map((week, index) => (
          <span key={week.start} className="flex flex-1 justify-center">
            {/* Every other date label, so they never crowd on a phone; the current week is always named. */}
            {week.isCurrent ? "This week" : index % 2 === 1 ? formatShortDate(week.start) : ""}
          </span>
        ))}
      </div>

      {/* sr-only goes on a wrapper, not the table: Firefox draws a table's caption outside the table box,
          so on the table itself the caption stayed visible. */}
      <div className="sr-only">
        <table>
          <caption>Applications per week, by applied date</caption>
          <thead>
            <tr>
              <th scope="col">Week starting</th>
              <th scope="col">Applications</th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((week) => (
              <tr key={week.start}>
                <td>{formatShortDate(week.start)}</td>
                <td>{week.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

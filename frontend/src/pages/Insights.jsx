import { ChartColumn, CircleAlert, Hourglass, LoaderCircle, Plus, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PageColumns from "@/components/PageColumns";
import StatusBadge from "@/components/StatusBadge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { addDays, daysBetween, formatShortDate, startOfWeek, todayIso } from "@/lib/dates";
import { STATUSES } from "@/lib/statuses";
import { buildTimeline, daysToFirstAnswer } from "@/lib/timeline";
import { cn } from "@/lib/utils";
import { listApplications } from "@/services/applicationService";
import { listEvents } from "@/services/eventService";

const WEEKS_SHOWN = 8;
const RECENT_DAYS = 30;
const LIST_LENGTH = 5;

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

  // "Reached" means at some point, even if rejected later: the status history knows, the current status does not.
  const reached = (app, statuses) =>
    statuses.includes(app.status) || historyOf(app).some((event) => statuses.includes(event.status));
  const interviewed = applications.filter((app) => reached(app, ["INTERVIEW", "OFFER"])).length;
  const offered = applications.filter((app) => reached(app, ["OFFER"])).length;

  // Days from applying to the first answer (any status after Applied), for the applications that got one.
  const answers = applications
    .map((app) => ({ app, days: daysToFirstAnswer(app, historyOf(app)) }))
    .filter((answer) => answer.days !== null);
  const answerDays = answers.map((answer) => answer.days);

  // The funnel: how many applications got this far. Every stage counts the ones that passed it.
  const funnel = [
    { label: "Applied", count: total },
    { label: "Got an answer", count: answers.length },
    { label: "Interview", count: interviewed },
    { label: "Offer", count: offered },
  ];

  // Companies by how quickly they answered (median days, if they answered more than once).
  const daysByCompany = {};
  for (const answer of answers) {
    (daysByCompany[answer.app.company] ??= []).push(answer.days);
  }
  const fastestCompanies = Object.entries(daysByCompany)
    .map(([company, days]) => ({ company, days: median(days), answers: days.length }))
    .sort((a, b) => a.days - b.days || a.company.localeCompare(b.company))
    .slice(0, LIST_LENGTH);

  // Still waiting: active applications without any answer, the longest wait first. Good follow-up candidates.
  const today = todayIso();
  const waiting = applications
    .filter((app) => !app.archivedAt && app.status === "APPLIED" && daysToFirstAnswer(app, historyOf(app)) === null)
    .map((app) => {
      const start = app.appliedDate ?? buildTimeline(app, historyOf(app))[0]?.date;
      return { app, days: start ? daysBetween(start, today) : null };
    })
    .filter((item) => item.days !== null)
    .sort((a, b) => b.days - a.days)
    .slice(0, LIST_LENGTH);

  // The headline: the last 30 days, by applied date.
  const recentStart = addDays(today, -RECENT_DAYS);
  const recent = applications.filter((app) => app.appliedDate && app.appliedDate > recentStart);
  const recentInterviews = recent.filter((app) => reached(app, ["INTERVIEW", "OFFER"])).length;

  // The last 8 weeks (Monday to Sunday), oldest first, counted by applied date.
  const thisWeek = startOfWeek(todayIso());
  const weeks = [];
  for (let i = WEEKS_SHOWN - 1; i >= 0; i--) {
    const start = addDays(thisWeek, -7 * i);
    const count = applications.filter((app) => app.appliedDate && startOfWeek(app.appliedDate) === start).length;
    weeks.push({ start, count, isCurrent: i === 0 });
  }
  const thisWeekCount = weeks[WEEKS_SHOWN - 1].count;
  const lastWeekCount = weeks[WEEKS_SHOWN - 2].count;

  return {
    total,
    interviewRate: total === 0 ? 0 : Math.round((interviewed / total) * 100),
    medianDaysToAnswer: median(answerDays),
    answered: answerDays.length,
    offers: countByStatus.OFFER,
    countByStatus,
    weeks,
    weekChange: thisWeekCount - lastWeekCount,
    funnel,
    fastestCompanies,
    waiting,
    recentCount: recent.length,
    recentInterviews,
  };
}

// One sentence that tells the story of the last 30 days.
function headline(insights) {
  if (insights.recentCount === 0) {
    return `No new applications in the last ${RECENT_DAYS} days. A good week to send a few?`;
  }
  const jobs = `${insights.recentCount} job${insights.recentCount === 1 ? "" : "s"}`;
  if (insights.recentInterviews === 0) {
    return `You applied to ${jobs} in the last ${RECENT_DAYS} days. No interviews from them yet; keep going.`;
  }
  const interviews = `${insights.recentInterviews} of them led to an interview`;
  return `You applied to ${jobs} in the last ${RECENT_DAYS} days, and ${interviews}.`;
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
        <PageColumns
          asideLabel="Status and companies"
          aside={
            <>
              <StatusBreakdown countByStatus={insights.countByStatus} total={insights.total} />
              <FastestCompanies companies={insights.fastestCompanies} />
              <StillWaiting waiting={insights.waiting} />
            </>
          }
        >
          <p className="font-display text-xl font-semibold text-balance">{headline(insights)}</p>
          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatTile label="Applications" value={insights.total} hint={weekChangeText(insights.weekChange)} />
            <StatTile label="Interview rate" value={`${insights.interviewRate}%`} hint="Reached an interview" />
            <StatTile
              label="Time to first answer"
              value={insights.medianDaysToAnswer === null ? "–" : `${insights.medianDaysToAnswer} d`}
              hint={insights.answered === 0 ? "No answers yet" : `Median of ${insights.answered} answered`}
            />
            <StatTile label="Offers" value={insights.offers} />
          </dl>
          <Funnel stages={insights.funnel} />
          <WeeklyChart weeks={insights.weeks} />
        </PageColumns>
      )}
    </div>
  );
}

function weekChangeText(change) {
  if (change === 0) return "Same as last week";
  return `${change > 0 ? "+" : "−"}${Math.abs(change)} vs last week`;
}

// How far applications got, as bars that shrink stage by stage. Widths are a share of all applications; the text
// says the same numbers, so the chart does not rely on the bars alone.
function Funnel({ stages }) {
  const total = stages[0].count;
  return (
    <Card className="gap-4 px-5 py-5 shadow-sm">
      <div>
        <h2 className="font-display text-lg font-semibold">How far your applications got</h2>
        <p className="text-sm text-text-secondary">Counted when an application reached a stage, even if it ended later.</p>
      </div>
      <ol className="flex flex-col gap-3">
        {stages.map((stage, index) => {
          const percent = total === 0 ? 0 : Math.round((stage.count / total) * 100);
          const previous = index === 0 ? null : stages[index - 1].count;
          return (
            <li key={stage.label} className="grid grid-cols-[8rem_1fr_6rem] items-center gap-3 text-sm">
              <span className="font-medium">{stage.label}</span>
              <div className="h-6 rounded-sm bg-surface-muted" aria-hidden="true">
                {stage.count > 0 && (
                  <div
                    className={cn("h-full rounded-sm", index === stages.length - 1 ? "bg-coral" : "bg-charcoal")}
                    style={{ width: `${percent}%` }}
                  />
                )}
              </div>
              <span className="text-right">
                <span className="font-accent font-semibold">{stage.count}</span>
                <span className="text-text-secondary"> · {percent}%</span>
                {previous !== null && previous > 0 && (
                  <span className="sr-only">
                    , {Math.round((stage.count / previous) * 100)}% of the stage before
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

function FastestCompanies({ companies }) {
  return (
    <Card className="gap-3 px-5 py-5 shadow-sm">
      <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
        <Zap className="size-5 text-text-subtle" aria-hidden="true" />
        Fastest to answer
      </h2>
      {companies.length === 0 ? (
        <p className="text-sm text-text-secondary">No company has answered yet.</p>
      ) : (
        <ol className="flex flex-col divide-y divide-border text-sm">
          {companies.map((item) => (
            <li key={item.company} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
              <span className="min-w-0 truncate">{item.company}</span>
              <span className="shrink-0 font-accent font-semibold">
                {item.days === 0 ? "same day" : `${item.days} d`}
              </span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

// Applications with no answer yet, the longest wait first: the ones most worth a follow-up.
function StillWaiting({ waiting }) {
  return (
    <Card className="gap-3 px-5 py-5 shadow-sm">
      <div>
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <Hourglass className="size-5 text-text-subtle" aria-hidden="true" />
          Still waiting
        </h2>
        <p className="text-sm text-text-secondary">No answer yet, longest first. A follow-up might help.</p>
      </div>
      {waiting.length === 0 ? (
        <p className="text-sm text-text-secondary">Every application has an answer.</p>
      ) : (
        <ol className="flex flex-col divide-y divide-border text-sm">
          {waiting.map(({ app, days }) => (
            <li key={app.id} className="py-2 first:pt-0 last:pb-0">
              <Link
                to={`/applications/${app.id}`}
                className="flex items-center justify-between gap-3 rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span className="min-w-0 truncate">
                  {app.company} <span className="text-text-secondary">· {app.position}</span>
                </span>
                <span className="shrink-0 font-accent font-semibold">{days} d</span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </Card>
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

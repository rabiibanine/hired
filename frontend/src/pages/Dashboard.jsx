import {
  Archive,
  ArrowLeft,
  Briefcase,
  CircleAlert,
  Download,
  LayoutList,
  LoaderCircle,
  Plus,
  Search,
  SearchX,
  SquareKanban,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import ApplicationBoard from "@/components/ApplicationBoard";
import ApplicationCard from "@/components/ApplicationCard";
import InboxSuggestions from "@/components/InboxSuggestions";
import NeedsAttention from "@/components/NeedsAttention";
import PageColumns from "@/components/PageColumns";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useAuth } from "@/hooks/useAuth";
import { DEFAULT_SORT, SORTS, sortApplications } from "@/lib/sorting";
import { findStatus, STATUSES } from "@/lib/statuses";
import { cn } from "@/lib/utils";
import {
  archiveApplication,
  changeStatus,
  deleteApplication,
  listApplications,
  restoreApplication,
} from "@/services/applicationService";

const ALL = "ALL";

export default function Dashboard() {
  const { user, updatePreferences } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);

  // Filter, search, sort and the archived view live in the URL (?status=OFFER&q=acme&sort=company&archived=1),
  // so they survive a reload and the back button.
  const [searchParams, setSearchParams] = useSearchParams();
  const statusParam = searchParams.get("status");
  const activeStatus = findStatus(statusParam) ? statusParam : ALL;
  const query = searchParams.get("q") ?? "";
  const sortParam = searchParams.get("sort");
  const sort = SORTS.some((option) => option.value === sortParam) ? sortParam : DEFAULT_SORT;
  const showArchived = searchParams.get("archived") === "1";
  // Board or list is saved on the account (not in the URL), so it stays on every page and visit. Board by default.
  const boardView = user.applicationsView !== "LIST";

  // One request loads everything: the counts need all applications, and filtering happens in the browser.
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
    // Ignore a late answer when the page was left (or reloaded) before it arrived.
    return () => {
      ignore = true;
    };
  }, [reloadCount]);

  function retry() {
    setLoading(true);
    setReloadCount((count) => count + 1);
  }

  // Changes some of the URL settings and keeps the others. Default values are left out of the URL.
  function updateParams(changes, options) {
    const next = { status: activeStatus, q: query, sort, archived: showArchived, ...changes };
    const params = {};
    if (next.status !== ALL) params.status = next.status;
    if (next.q !== "") params.q = next.q;
    if (next.sort !== DEFAULT_SORT) params.sort = next.sort;
    if (next.archived) params.archived = "1";
    setSearchParams(params, options);
  }

  // replace: typing should not add one history entry per letter.
  function changeQuery(value) {
    updateParams({ q: value }, { replace: true });
  }

  async function handleDelete(id) {
    setActionError("");
    try {
      await deleteApplication(id);
      setApplications((current) => current.filter((app) => app.id !== id));
    } catch (err) {
      setActionError(err.message);
    }
  }

  // The answer is the updated application, so it replaces the old one and moves to the other list.
  async function handleArchive(id, archive) {
    setActionError("");
    try {
      const updated = archive ? await archiveApplication(id) : await restoreApplication(id);
      setApplications((current) => current.map((app) => (app.id === id ? updated : app)));
    } catch (err) {
      setActionError(err.message);
    }
  }

  // Board: the card moves at once, then the server's answer replaces it; on an error it moves back.
  async function handleMove(application, status) {
    setActionError("");
    const replace = (app) => setApplications((current) => current.map((a) => (a.id === app.id ? app : a)));
    replace({ ...application, status });
    try {
      replace(await changeStatus(application, status));
    } catch (err) {
      replace(application);
      setActionError(err.message);
    }
  }

  // Archived applications only appear in the archived view, and never in Needs attention.
  const active = applications.filter((app) => !app.archivedAt);
  const archived = applications.filter((app) => app.archivedAt);
  const pool = showArchived ? archived : active;

  // Search first, so the counts on the filter buttons show how many matches each status has.
  const search = query.trim().toLowerCase();
  const matching = search
    ? pool.filter(
        (app) => app.company.toLowerCase().includes(search) || app.position.toLowerCase().includes(search),
      )
    : pool;
  const counts = {};
  for (const status of STATUSES) {
    counts[status.value] = matching.filter((app) => app.status === status.value).length;
  }
  // On the board the columns already split by status, so the status filter does not apply.
  const visible = sortApplications(
    boardView || activeStatus === ALL ? matching : matching.filter((app) => app.status === activeStatus),
    sort,
  );
  const filters = [{ value: ALL, label: "All", count: matching.length }].concat(
    STATUSES.map((status) => ({ value: status.value, label: status.label, count: counts[status.value] })),
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Your applications</h1>
          <p className="mt-1 text-text-secondary">Keep track of every job you applied for.</p>
        </div>
        <Button
          render={<Link to="/applications/new" />}
          nativeButton={false}
          className="h-10 gap-2 rounded-lg px-4"
        >
          <Plus className="size-5" aria-hidden="true" />
          Add application
        </Button>
      </div>

      {loading && (
        <div className="flex justify-center py-16" role="status">
          <LoaderCircle className="size-6 animate-spin text-text-subtle" aria-hidden="true" />
          <span className="sr-only">Loading applications</span>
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

      {!loading && !loadError && (
        <PageColumns
          asideLabel="Updates"
          aside={
            !showArchived && (
              <>
                <InboxSuggestions
                  onApplied={(updated) =>
                    setApplications((current) => current.map((app) => (app.id === updated.id ? updated : app)))
                  }
                />
                <NeedsAttention applications={active} />
              </>
            )
          }
        >

          {showArchived && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted px-4 py-3">
              <p className="flex items-center gap-2 text-sm">
                <Archive className="size-4 text-text-subtle" aria-hidden="true" />
                Archived applications: hidden from your list, still counted in Insights.
              </p>
              <Button
                variant="outline"
                onClick={() => updateParams({ archived: false, status: ALL })}
                className="h-10 gap-2 rounded-lg px-3"
              >
                <ArrowLeft className="size-5" aria-hidden="true" />
                Back to active
              </Button>
            </div>
          )}

          {applications.length > 0 && (
            <div className="flex flex-wrap items-end gap-3">
              <div role="group" aria-label="View" className="flex rounded-lg border border-border p-0.5">
                {[
                  { board: false, label: "List", icon: LayoutList },
                  { board: true, label: "Board", icon: SquareKanban },
                ].map((option) => {
                  const Icon = option.icon;
                  const pressed = option.board === boardView;
                  return (
                    <Button
                      key={option.label}
                      variant="ghost"
                      aria-pressed={pressed}
                      onClick={() => updatePreferences({ applicationsView: option.board ? "BOARD" : "LIST" })}
                      className={cn(
                        "h-9 gap-2 rounded-md px-3",
                        pressed && "bg-charcoal text-nav-text hover:bg-charcoal-hover hover:text-nav-text",
                      )}
                    >
                      <Icon className="size-5" aria-hidden="true" />
                      {option.label}
                    </Button>
                  );
                })}
              </div>
              <div className="relative w-full max-w-sm">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-subtle"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  aria-label="Search by company or position"
                  placeholder="Search company or position"
                  value={query}
                  onChange={(e) => changeQuery(e.target.value)}
                  className="h-10 rounded-lg pr-10 pl-9 [&::-webkit-search-cancel-button]:hidden"
                />
                {query && (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Clear search"
                    onClick={() => changeQuery("")}
                    className="absolute top-1/2 right-0.5 size-9 -translate-y-1/2 rounded-lg text-text-subtle"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </Button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="sort" className="text-sm whitespace-nowrap text-text-secondary">
                  Sort by
                </Label>
                <NativeSelect
                  id="sort"
                  value={sort}
                  onChange={(e) => updateParams({ sort: e.target.value })}
                  className="[&_select]:h-10 [&_select]:rounded-lg"
                >
                  {SORTS.map((option) => (
                    <NativeSelectOption key={option.value} value={option.value}>
                      {option.label}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </div>
              {!showArchived && archived.length > 0 && (
                <Button
                  variant="ghost"
                  onClick={() => updateParams({ archived: true, status: ALL })}
                  className="h-10 gap-2 rounded-lg px-3 text-text-secondary"
                >
                  <Archive className="size-5" aria-hidden="true" />
                  Archived
                  <span className="font-accent font-semibold text-text-subtle">{archived.length}</span>
                </Button>
              )}
              {/* A plain link, not a fetch: the browser saves the file and the session cookie goes along. */}
              <Button
                variant="ghost"
                render={<a href="/api/applications/export.csv" download />}
                nativeButton={false}
                className="h-10 gap-2 rounded-lg px-3 text-text-secondary sm:ml-auto"
              >
                <Download className="size-5" aria-hidden="true" />
                Export CSV
                <span className="sr-only">: all applications, archived ones included</span>
              </Button>
            </div>
          )}

          {!boardView && (
            <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
              {filters.map((filter) => {
                const active = filter.value === activeStatus;
                return (
                  <Button
                    key={filter.value}
                    variant="outline"
                    aria-pressed={active}
                    onClick={() => updateParams({ status: filter.value })}
                    className={cn(
                      "h-10 gap-2 rounded-lg px-3",
                      active && "border-charcoal bg-charcoal text-nav-text hover:bg-charcoal-hover hover:text-nav-text",
                    )}
                  >
                    {filter.label}
                    <span className={cn("font-accent font-semibold", active ? "text-nav-text-muted" : "text-text-subtle")}>
                      {filter.count}
                    </span>
                  </Button>
                );
              })}
            </div>
          )}

          {actionError && (
            <Alert variant="destructive" className="border-error-border bg-error-bg">
              <CircleAlert aria-hidden="true" />
              <AlertDescription>{actionError}</AlertDescription>
            </Alert>
          )}

          {applications.length === 0 && (
            <EmptyState
              icon={Briefcase}
              title="No applications yet"
              text="Add the first job you applied for and it will show up here."
            >
              <Button
                variant="outline"
                render={<Link to="/applications/new" />}
                nativeButton={false}
                className="h-10 gap-2 rounded-lg px-4"
              >
                <Plus className="size-5" aria-hidden="true" />
                Add application
              </Button>
            </EmptyState>
          )}

          {showArchived && pool.length === 0 && (
            <EmptyState
              icon={Archive}
              title="No archived applications"
              text="Archive an application you are done with to move it here."
            >
              <Button variant="outline" onClick={() => updateParams({ archived: false })} className="h-10 rounded-lg px-4">
                Back to active
              </Button>
            </EmptyState>
          )}

          {!showArchived && applications.length > 0 && active.length === 0 && (
            <EmptyState
              icon={Briefcase}
              title="All your applications are archived"
              text="Add a new application, or look at the archived ones."
            >
              <Button variant="outline" onClick={() => updateParams({ archived: true })} className="h-10 rounded-lg px-4">
                Show archived
              </Button>
            </EmptyState>
          )}

          {pool.length > 0 && visible.length === 0 && (
            <EmptyState
              icon={SearchX}
              title={
                search
                  ? `No applications match "${query.trim()}"`
                  : `No applications with status ${findStatus(activeStatus).label}`
              }
              text="Change the search or the status, or show all your applications."
            >
              <Button variant="outline" onClick={() => updateParams({ status: ALL, q: "" })} className="h-10 rounded-lg px-4">
                Show all
              </Button>
            </EmptyState>
          )}

          {boardView && visible.length > 0 && (
            <ApplicationBoard applications={visible} sort={sort} onMove={handleMove} />
          )}

          {!boardView && visible.length > 0 && (
            <ul className="flex flex-col gap-3">
              {visible.map((application) => (
                <li key={application.id}>
                  <ApplicationCard application={application} onDelete={handleDelete} onArchive={handleArchive} />
                </li>
              ))}
            </ul>
          )}
        </PageColumns>
      )}
    </div>
  );
}

function EmptyState({ icon: Icon, title, text, children }) {
  return (
    <Card className="py-12">
      <CardContent className="flex flex-col items-center gap-3 text-center">
        <Icon className="size-6 text-text-subtle" aria-hidden="true" />
        <h2 className="font-display text-lg font-semibold">{title}</h2>
        <p className="max-w-sm text-sm text-text-secondary">{text}</p>
        <div className="mt-2">{children}</div>
      </CardContent>
    </Card>
  );
}

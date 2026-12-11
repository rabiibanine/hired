import { Briefcase, CircleAlert, LoaderCircle, Plus, Search, SearchX, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import ApplicationCard from "@/components/ApplicationCard";
import NeedsAttention from "@/components/NeedsAttention";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { findStatus, STATUSES } from "@/lib/statuses";
import { cn } from "@/lib/utils";
import { deleteApplication, listApplications } from "@/services/applicationService";

const ALL = "ALL";

export default function Dashboard() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);

  // Filter and search live in the URL (?status=OFFER&q=acme), so they survive a reload and the back button.
  const [searchParams, setSearchParams] = useSearchParams();
  const statusParam = searchParams.get("status");
  const activeStatus = findStatus(statusParam) ? statusParam : ALL;
  const query = searchParams.get("q") ?? "";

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

  function updateParams(status, q, options) {
    const params = {};
    if (status !== ALL) params.status = status;
    if (q !== "") params.q = q;
    setSearchParams(params, options);
  }

  function selectStatus(value) {
    updateParams(value, query);
  }

  // replace: typing should not add one history entry per letter.
  function changeQuery(value) {
    updateParams(activeStatus, value, { replace: true });
  }

  async function handleDelete(id) {
    setDeleteError("");
    try {
      await deleteApplication(id);
      setApplications((current) => current.filter((app) => app.id !== id));
    } catch (err) {
      setDeleteError(err.message);
    }
  }

  // Search first, so the counts on the filter buttons show how many matches each status has.
  const search = query.trim().toLowerCase();
  const matching = search
    ? applications.filter(
        (app) => app.company.toLowerCase().includes(search) || app.position.toLowerCase().includes(search),
      )
    : applications;
  const counts = {};
  for (const status of STATUSES) {
    counts[status.value] = matching.filter((app) => app.status === status.value).length;
  }
  const visible = activeStatus === ALL ? matching : matching.filter((app) => app.status === activeStatus);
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
        <>
          <NeedsAttention applications={applications} />

          {applications.length > 0 && (
            <div className="relative max-w-sm">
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
          )}

          <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
            {filters.map((filter) => {
              const active = filter.value === activeStatus;
              return (
                <Button
                  key={filter.value}
                  variant="outline"
                  aria-pressed={active}
                  onClick={() => selectStatus(filter.value)}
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

          {deleteError && (
            <Alert variant="destructive" className="border-error-border bg-error-bg">
              <CircleAlert aria-hidden="true" />
              <AlertDescription>{deleteError}</AlertDescription>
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

          {applications.length > 0 && visible.length === 0 && (
            <EmptyState
              icon={SearchX}
              title={
                search
                  ? `No applications match "${query.trim()}"`
                  : `No applications with status ${findStatus(activeStatus).label}`
              }
              text="Change the search or the status, or show all your applications."
            >
              <Button variant="outline" onClick={() => updateParams(ALL, "")} className="h-10 rounded-lg px-4">
                Show all
              </Button>
            </EmptyState>
          )}

          {visible.length > 0 && (
            <ul className="flex flex-col gap-3">
              {visible.map((application) => (
                <li key={application.id}>
                  <ApplicationCard application={application} onDelete={handleDelete} />
                </li>
              ))}
            </ul>
          )}
        </>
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

import { CircleAlert, Compass, ExternalLink, LoaderCircle, Plus, Search, Sparkles, Target, Users, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import JobInterestsPicker from "@/components/JobInterestsPicker";
import PageColumns from "@/components/PageColumns";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import { getDiscoverFeed } from "@/services/discoverService";

// Links come from other users, so only web links are rendered as links (no javascript: or other schemes).
function isWebLink(url) {
  return typeof url === "string" && /^https?:\/\//i.test(url);
}

function addedText(days) {
  if (days === 0) return "Added today";
  if (days === 1) return "Added yesterday";
  return `Added ${days} days ago`;
}

/** /discover: jobs other Hired users track, ranked for this user by the backend (see docs/DECISIONS.md). */
export default function Discover() {
  const { user, updateJobInterests } = useAuth();
  const [interestsError, setInterestsError] = useState("");
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);
  // The search lives in the URL (?q=java), like on the dashboard; the field updates it 300 ms after typing stops,
  // so the server is not asked once per key press.
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") ?? "";
  const [input, setInput] = useState(query);

  useEffect(() => {
    const next = input.trim();
    if (next === query) {
      return;
    }
    const timer = setTimeout(() => {
      setLoading(true);
      setSearchParams(next ? { q: next } : {}, { replace: true });
    }, 300);
    return () => clearTimeout(timer);
  }, [input, query, setSearchParams]);

  useEffect(() => {
    let ignore = false;
    getDiscoverFeed(query)
      .then((data) => {
        if (!ignore) {
          setJobs(data);
          setLoadError("");
        }
      })
      .catch((err) => {
        if (!ignore) setLoadError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [query, reloadCount]);

  function retry() {
    setLoading(true);
    setReloadCount((count) => count + 1);
  }

  // Interests are saved at once and the feed is ranked again, so the effect of a choice shows right away.
  async function changeInterests(next) {
    setInterestsError("");
    try {
      await updateJobInterests(next);
      retry();
    } catch (err) {
      setInterestsError(err.message);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Discover</h1>
        <p className="mt-1 max-w-3xl text-text-secondary">
          Jobs other Hired users track, ranked by how well they match your applications and interests, how quickly
          the company answers and how new they are.
        </p>
      </div>

      <PageColumns
        asideLabel="Search and interests"
        aside={
          <>
            <Card className="gap-3 py-4 shadow-sm">
              <CardContent className="flex flex-col gap-2 px-5">
                <Label htmlFor="discoverSearch" className="font-display text-lg font-semibold">
                  Search
                </Label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-subtle"
                    aria-hidden="true"
                  />
                  <Input
                    id="discoverSearch"
                    type="search"
                    placeholder="Search jobs, e.g. java intern"
                    value={input}
                    maxLength={100}
                    onChange={(event) => setInput(event.target.value)}
                    className="h-10 rounded-lg pr-10 pl-9 [&::-webkit-search-cancel-button]:hidden"
                  />
                  {input && (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Clear search"
                      onClick={() => setInput("")}
                      className="absolute top-1/2 right-0.5 size-9 -translate-y-1/2 rounded-lg text-text-subtle"
                    >
                      <X className="size-4" aria-hidden="true" />
                    </Button>
                  )}
                </div>
                <p className="text-sm text-text-secondary">Company or position. Full matches come first.</p>
              </CardContent>
            </Card>

            <Card className="gap-3 py-4 shadow-sm">
              <CardContent className="flex flex-col gap-3 px-5">
                <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
                  <Target className="size-5 text-text-subtle" aria-hidden="true" />
                  Your interests
                </h2>
                <p className="text-sm text-text-secondary">
                  The jobs you are looking for. The feed ranks matching titles higher; changes apply at once.
                </p>
                {interestsError && (
                  <Alert variant="destructive" className="border-error-border bg-error-bg">
                    <CircleAlert aria-hidden="true" />
                    <AlertDescription>{interestsError}</AlertDescription>
                  </Alert>
                )}
                <JobInterestsPicker id="discoverInterest" value={user.jobInterests} onChange={changeInterests} />
              </CardContent>
            </Card>

            {!user.shareApplications && (
              <Alert className="border-coral-tint-border bg-coral-tint">
                <Users className="text-coral-text" aria-hidden="true" />
                <AlertDescription className="flex flex-col gap-2 text-foreground">
                  This feed works because people share. Share your applications anonymously to help others too.
                  <Link to="/account#sharing" className="font-medium underline underline-offset-4">
                    Turn on in Account settings
                  </Link>
                </AlertDescription>
              </Alert>
            )}
          </>
        }
      >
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

        {!loading && !loadError && jobs.length === 0 && query && (
          <Card className="py-12">
            <CardContent className="flex flex-col items-center gap-3 text-center">
              <Search className="size-6 text-text-subtle" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold">No jobs match "{query}"</h2>
              <p className="max-w-sm text-sm text-text-secondary">
                Try fewer or shorter words. Discover leaves out companies you already track.
              </p>
            </CardContent>
          </Card>
        )}

        {!loading && !loadError && jobs.length === 0 && !query && (
          <Card className="py-12">
            <CardContent className="flex flex-col items-center gap-3 text-center">
              <Compass className="size-6 text-text-subtle" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold">Nothing to discover yet</h2>
              <p className="max-w-sm text-sm text-text-secondary">
                A job shows up here once at least two people who share their applications track it.
              </p>
            </CardContent>
          </Card>
        )}

        {!loading && !loadError && jobs.length > 0 && (
          <ul className="flex flex-col gap-3">
            {jobs.map((job) => (
              <li key={`${job.company}|${job.position}`}>
                <DiscoverCard job={job} />
              </li>
            ))}
          </ul>
        )}
      </PageColumns>
    </div>
  );
}

function DiscoverCard({ job }) {
  const navigate = useNavigate();

  // Same path as smart paste: the create form opens filled in, and nothing is saved until the user saves.
  function addToApplications() {
    const draft = { company: job.company, position: job.position, jobUrl: isWebLink(job.jobUrl) ? job.jobUrl : "" };
    navigate("/applications/new", { state: { draft, filledBy: "from Discover" } });
  }

  return (
    <Card className="shadow-sm">
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold">{job.position}</h2>
            <p className="text-text-secondary">{job.company}</p>
          </div>
          <span
            className="shrink-0 rounded-full border border-border bg-surface-muted px-2.5 py-1 font-accent text-xs font-semibold"
            title="0.6 × title match + 0.25 × company responsiveness + 0.15 × freshness"
          >
            {job.score}% match
          </span>
        </div>

        {job.reasons.length > 0 && (
          <ul className="flex flex-col gap-1.5 text-sm">
            {job.reasons.map((reason) => (
              <li key={reason} className="flex items-start gap-2">
                <Sparkles className="mt-0.5 size-4 shrink-0 text-text-subtle" aria-hidden="true" />
                {reason}
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-1.5 text-sm text-text-secondary">
            <Users className="size-4" aria-hidden="true" />
            {job.trackers} people track this · {addedText(job.daysSinceAdded)}
          </p>
          <div className="flex flex-wrap gap-2">
            {isWebLink(job.jobUrl) && (
              <Button
                variant="outline"
                render={<a href={job.jobUrl} target="_blank" rel="noopener noreferrer" />}
                nativeButton={false}
                className="h-10 gap-2 rounded-lg"
              >
                <ExternalLink className="size-5" aria-hidden="true" />
                View posting
              </Button>
            )}
            {/* Outline, not coral: a page of cards would otherwise be full of coral (BRAND.md: coral is rare). */}
            <Button variant="outline" onClick={addToApplications} className="h-10 gap-2 rounded-lg">
              <Plus className="size-5" aria-hidden="true" />
              Add to my applications
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

import { CalendarSync, Check, CircleAlert, Compass, Copy, KeyRound, Mail, Target, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import JobInterestsPicker from "@/components/JobInterestsPicker";
import MailboxCard from "@/components/MailboxCard";
import PageColumns from "@/components/PageColumns";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { changePassword } from "@/services/authService";
import { createCalendarLink, removeCalendarLink } from "@/services/calendarService";

/** /account: change the password, job interests, calendar subscription, Discover sharing, or delete the account. Opened from the account menu in the top bar. */
export default function Account() {
  const { user } = useAuth();
  const location = useLocation();

  // Links like /account#calendar (from Upcoming) open the page at that card; the router does not scroll by itself.
  useEffect(() => {
    if (location.hash) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
    }
  }, [location.hash]);
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Account settings</h1>
        <p className="mt-1 text-text-secondary">
          Signed in as {user.fullName} ({user.email}).
        </p>
      </div>
      <PageColumns
        side="left"
        asideLabel="Settings sections"
        aside={<SectionLinks current={location.hash.slice(1)} />}
      >
        <div className="flex max-w-2xl flex-col gap-4">
          <ChangePasswordCard />
          <JobInterestsCard />
          <CalendarCard />
          <MailboxCard />
          <SharingCard />
          <DeleteAccountCard />
        </div>
      </PageColumns>
    </div>
  );
}

// Each link jumps to its card (the hash scrolls the page, see the effect above).
const SECTIONS = [
  { id: "password", label: "Password", icon: KeyRound },
  { id: "interests", label: "Job interests", icon: Target },
  { id: "calendar", label: "Calendar", icon: CalendarSync },
  { id: "mailbox", label: "Email sync", icon: Mail },
  { id: "sharing", label: "Discover sharing", icon: Compass },
  { id: "delete", label: "Delete account", icon: Trash2 },
];

/** Phones: a row of chips above the cards. Wide screens: a list beside them that stays in view while scrolling. */
function SectionLinks({ current }) {
  return (
    <nav>
      <ul className="flex flex-wrap gap-2 xl:flex-col xl:gap-1">
        {SECTIONS.map((section) => {
          const Icon = section.icon;
          const active = section.id === current;
          return (
            <li key={section.id}>
              <Link
                to={`#${section.id}`}
                aria-current={active ? "location" : undefined}
                className={cn(
                  "flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm text-text-secondary hover:bg-surface-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring xl:border-transparent",
                  active && "border-charcoal bg-charcoal text-nav-text hover:bg-charcoal-hover hover:text-nav-text",
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
                {section.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function ChangePasswordCard() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setDone(false);
    // Checked here only to save a request; the backend checks the length and the current password itself.
    if (newPassword !== confirmPassword) {
      setError("The new passwords do not match.");
      return;
    }
    setSaving(true);
    try {
      await changePassword(currentPassword, newPassword);
      setDone(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card id="password" className="scroll-mt-24 shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-lg font-semibold">
          <KeyRound className="size-5 text-text-subtle" aria-hidden="true" />
          <h2>Change password</h2>
        </CardTitle>
        <CardDescription>Use at least 8 characters.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <Alert variant="destructive" className="border-error-border bg-error-bg">
              <CircleAlert aria-hidden="true" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {done && (
            <Alert className="border-success-text/30 bg-success-bg" role="status">
              <Check className="text-success-text" aria-hidden="true" />
              <AlertDescription className="text-foreground">Your password was changed.</AlertDescription>
            </Alert>
          )}
          <PasswordField
            id="currentPassword"
            label="Current password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={setCurrentPassword}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <PasswordField
              id="newPassword"
              label="New password"
              autoComplete="new-password"
              minLength={8}
              value={newPassword}
              onChange={setNewPassword}
            />
            <PasswordField
              id="confirmPassword"
              label="Repeat new password"
              autoComplete="new-password"
              minLength={8}
              value={confirmPassword}
              onChange={setConfirmPassword}
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={saving} className="h-10 rounded-lg px-4">
              {saving ? "Saving..." : "Change password"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function JobInterestsCard() {
  const { user, updateJobInterests } = useAuth();
  const [interests, setInterests] = useState(user.jobInterests);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  function change(next) {
    setInterests(next);
    setDone(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      await updateJobInterests(interests);
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card id="interests" className="scroll-mt-24 shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-lg font-semibold">
          <Target className="size-5 text-text-subtle" aria-hidden="true" />
          <h2>Job interests</h2>
        </CardTitle>
        <CardDescription>
          The kinds of jobs you are looking for. Discover ranks openings that match them higher, together with the
          jobs you already track.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <Alert variant="destructive" className="border-error-border bg-error-bg">
              <CircleAlert aria-hidden="true" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {done && (
            <Alert className="border-success-text/30 bg-success-bg" role="status">
              <Check className="text-success-text" aria-hidden="true" />
              <AlertDescription className="text-foreground">Your job interests were saved.</AlertDescription>
            </Alert>
          )}
          <JobInterestsPicker id="accountJobInterest" value={interests} onChange={change} />
          <div className="flex justify-end">
            <Button type="submit" disabled={saving} className="h-10 rounded-lg px-4">
              {saving ? "Saving..." : "Save interests"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function CalendarCard() {
  const { user, refreshUser } = useAuth();
  // The full link, only right after it was created: the server keeps just its hash, so it cannot show it again.
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);

  async function run(action) {
    setError("");
    setCopied(false);
    setWorking(true);
    try {
      await action();
      await refreshUser();
    } catch (err) {
      setError(err.message);
    } finally {
      setWorking(false);
    }
  }

  const create = () => run(async () => setLink((await createCalendarLink()).url));
  const remove = () =>
    run(async () => {
      await removeCalendarLink();
      setLink("");
    });

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setError("Copying failed. Select the link and copy it yourself.");
    }
  }

  return (
    <Card id="calendar" className="scroll-mt-24 shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-lg font-semibold">
          <CalendarSync className="size-5 text-text-subtle" aria-hidden="true" />
          <h2>Calendar subscription</h2>
        </CardTitle>
        <CardDescription>
          Add your interviews and follow-up dates to Google Calendar, Outlook, Apple Calendar or Thunderbird. They stay
          up to date: change a date in Hired and your calendar follows at its next refresh. The link works without
          logging in, so keep it private. It shows company and position, never your notes.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {error && (
          <Alert variant="destructive" className="border-error-border bg-error-bg">
            <CircleAlert aria-hidden="true" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {link && (
          <div className="flex flex-col gap-3">
            <Label htmlFor="calendarLink">Your calendar link</Label>
            <div className="flex gap-2">
              <Input
                id="calendarLink"
                readOnly
                value={link}
                onFocus={(event) => event.target.select()}
                className="h-10 rounded-lg font-mono text-xs"
              />
              <Button variant="outline" onClick={copy} className="h-10 gap-2 rounded-lg">
                {copied ? <Check className="size-5" aria-hidden="true" /> : <Copy className="size-5" aria-hidden="true" />}
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
            <Alert className="border-warning-text/30 bg-warning-bg" role="status">
              <CircleAlert className="text-warning-text" aria-hidden="true" />
              <AlertDescription className="text-foreground">
                Copy it now: for your safety Hired keeps only a scrambled version and cannot show this link again.
              </AlertDescription>
            </Alert>
            <ul className="list-disc pl-5 text-sm text-text-secondary">
              <li>Thunderbird: New Calendar, On the Network, paste the link.</li>
              <li>Google Calendar: Other calendars, +, From URL.</li>
              <li>Outlook: Add calendar, Subscribe from web.</li>
              <li>Apple Calendar: File, New Calendar Subscription.</li>
            </ul>
          </div>
        )}

        {!link && user.calendarFeedActive && (
          <p className="text-sm">Your calendar link is active. Lost it? Create a new one; the old link then stops working.</p>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          {user.calendarFeedActive && (
            <Button variant="ghost" onClick={remove} disabled={working} className="h-10 rounded-lg px-4">
              Turn off
            </Button>
          )}
          {user.calendarFeedActive ? (
            <Button variant="outline" onClick={create} disabled={working} className="h-10 rounded-lg px-4">
              Create a new link
            </Button>
          ) : (
            <Button onClick={create} disabled={working} className="h-10 gap-2 rounded-lg px-4">
              <CalendarSync className="size-5" aria-hidden="true" />
              Create calendar link
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function SharingCard() {
  const { user, updateSharing } = useAuth();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleChange(checked) {
    setError("");
    setSaving(true);
    try {
      await updateSharing(checked);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card id="sharing" className="scroll-mt-24 shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-lg font-semibold">
          <Compass className="size-5 text-text-subtle" aria-hidden="true" />
          <h2>Discover</h2>
        </CardTitle>
        <CardDescription>
          Help other job seekers find openings. Only the company, position and job link of your applications are
          shared, never your notes, dates or name, and a job only appears once at least two people track it.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {error && (
          <Alert variant="destructive" className="border-error-border bg-error-bg">
            <CircleAlert aria-hidden="true" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <Label className="flex cursor-pointer items-center justify-between gap-4 font-normal">
          <span>Share my applications anonymously</span>
          <Switch checked={user.shareApplications} onCheckedChange={handleChange} disabled={saving} />
        </Label>
      </CardContent>
    </Card>
  );
}

function DeleteAccountCard() {
  const { deleteAccount } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  function changeOpen(next) {
    setOpen(next);
    if (!next) {
      setPassword("");
      setError("");
    }
  }

  async function handleDelete(event) {
    event.preventDefault();
    setError("");
    setDeleting(true);
    try {
      await deleteAccount(password);
      navigate("/login", { replace: true });
    } catch (err) {
      setError(err.message);
      setDeleting(false);
    }
  }

  return (
    <Card id="delete" className="scroll-mt-24 border-error-border shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-lg font-semibold">
          <Trash2 className="size-5 text-error" aria-hidden="true" />
          <h2>Delete account</h2>
        </CardTitle>
        <CardDescription>
          Deletes your account, all your applications and their history for good. This cannot be undone.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex justify-end">
        <Button
          variant="outline"
          onClick={() => changeOpen(true)}
          className="h-10 gap-2 rounded-lg border-error-border px-4 text-error hover:bg-error-bg hover:text-error"
        >
          <Trash2 className="size-5" aria-hidden="true" />
          Delete my account
        </Button>
      </CardContent>

      <AlertDialog open={open} onOpenChange={changeOpen}>
        <AlertDialogContent>
          <form onSubmit={handleDelete} className="flex flex-col gap-4">
            <AlertDialogHeader>
              <AlertDialogTitle className="font-semibold">Delete your account?</AlertDialogTitle>
              <AlertDialogDescription>
                Everything in Hired is removed for good. Type your password to confirm.
              </AlertDialogDescription>
            </AlertDialogHeader>
            {error && (
              <Alert variant="destructive" className="border-error-border bg-error-bg">
                <CircleAlert aria-hidden="true" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <PasswordField
              id="deletePassword"
              label="Password"
              autoComplete="current-password"
              value={password}
              onChange={setPassword}
            />
            <AlertDialogFooter>
              <AlertDialogCancel type="button" className="h-10 rounded-lg" disabled={deleting}>
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                type="submit"
                disabled={deleting || password === ""}
                className="h-10 rounded-lg bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {deleting ? "Deleting..." : "Delete account"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

function PasswordField({ id, label, autoComplete, minLength, value, onChange }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="password"
        required
        autoComplete={autoComplete}
        minLength={minLength}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 rounded-lg"
      />
    </div>
  );
}

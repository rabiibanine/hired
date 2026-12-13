import { CircleAlert, LoaderCircle, Mail, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { formatDateTime } from "@/lib/dates";
import { connectMailbox, disconnectMailbox, getMailbox } from "@/services/inboxService";

// Mail providers that allow IMAP with an app password. "other" shows the server field.
const PROVIDERS = [
  { value: "gmail", label: "Gmail", host: "imap.gmail.com", port: 993 },
  { value: "yahoo", label: "Yahoo Mail", host: "imap.mail.yahoo.com", port: 993 },
  { value: "icloud", label: "iCloud Mail", host: "imap.mail.me.com", port: 993 },
  { value: "other", label: "Other (IMAP over SSL)", host: "", port: 993 },
];

/**
 * Account settings card for email sync: connect a mailbox (the server tests the login before saving it),
 * see its state, disconnect. The password is sent once and never shown again.
 */
export default function MailboxCard() {
  const [state, setState] = useState(null);
  const [provider, setProvider] = useState("gmail");
  const [host, setHost] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);

  useEffect(() => {
    getMailbox()
      .then((data) => {
        setState(data);
        // In development the test mail server is the likely choice.
        if (data.testServer) setProvider("test");
      })
      .catch((err) => setError(err.message));
  }, []);

  // The local test mail server (only in development) comes first, so the demo needs no real account.
  const providers = state?.testServer
    ? [{ value: "test", label: "Hired test mail server (demo)", ...splitServer(state.testServer) }, ...PROVIDERS]
    : PROVIDERS;
  const chosen = providers.find((item) => item.value === provider) ?? providers[0];

  async function handleConnect(event) {
    event.preventDefault();
    setError("");
    setWorking(true);
    try {
      const mailbox = await connectMailbox({
        host: chosen.value === "other" ? host.trim() : chosen.host,
        port: chosen.port,
        email: email.trim(),
        password,
      });
      setState({ ...state, mailbox });
      setPassword("");
    } catch (err) {
      setError(err.message);
    } finally {
      setWorking(false);
    }
  }

  async function handleDisconnect() {
    setError("");
    setWorking(true);
    try {
      await disconnectMailbox();
      setState({ ...state, mailbox: null });
    } catch (err) {
      setError(err.message);
    } finally {
      setWorking(false);
    }
  }

  const mailbox = state?.mailbox;

  return (
    <Card id="mailbox" className="scroll-mt-24 shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-lg font-semibold">
          <Mail className="size-5 text-text-subtle" aria-hidden="true" />
          <h2>Email sync</h2>
        </CardTitle>
        <CardDescription>
          Connect your mailbox and Hired reads new emails about the companies you track, about once an hour. When a
          recruiter invites you to an interview or says no, the dashboard suggests the change. Nothing changes until you
          click Apply.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {error && (
          <Alert variant="destructive" className="border-error-border bg-error-bg">
            <CircleAlert aria-hidden="true" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {!state && !error && <p className="text-sm text-text-secondary">Loading...</p>}

        {state && !state.available && (
          <p className="text-sm text-text-secondary">Email sync is not set up on this server.</p>
        )}

        {mailbox && (
          <div className="flex flex-col gap-3">
            <p className="text-sm">
              Connected: <strong>{mailbox.username}</strong> ({mailbox.imapHost}).{" "}
              {mailbox.lastCheckedAt
                ? `Last checked ${formatDateTime(mailbox.lastCheckedAt)}.`
                : "Not checked yet: only emails that arrive from now on are read."}
            </p>
            {mailbox.lastError && (
              <Alert variant="destructive" className="border-error-border bg-error-bg">
                <CircleAlert aria-hidden="true" />
                <AlertDescription>The last check failed: {mailbox.lastError}</AlertDescription>
              </Alert>
            )}
            <div className="flex justify-end">
              <Button variant="outline" onClick={handleDisconnect} disabled={working} className="h-10 rounded-lg px-4">
                Disconnect
              </Button>
            </div>
          </div>
        )}

        {state?.available && !mailbox && (
          <form onSubmit={handleConnect} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="mailProvider">Mail provider</Label>
              <NativeSelect
                id="mailProvider"
                value={chosen.value}
                onChange={(event) => setProvider(event.target.value)}
                className="w-full"
              >
                {providers.map((item) => (
                  <NativeSelectOption key={item.value} value={item.value}>
                    {item.label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
            {chosen.value === "other" && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="mailHost">IMAP server</Label>
                <Input
                  id="mailHost"
                  value={host}
                  onChange={(event) => setHost(event.target.value)}
                  placeholder="imap.example.com"
                  required
                  className="h-10 rounded-lg"
                />
              </div>
            )}
            <div className="flex flex-col gap-2">
              <Label htmlFor="mailEmail">Email address</Label>
              <Input
                id="mailEmail"
                type="email"
                autoComplete="off"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                className="h-10 rounded-lg"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="mailPassword">{chosen.value === "test" ? "Password" : "App password"}</Label>
              <Input
                id="mailPassword"
                type="password"
                autoComplete="off"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                className="h-10 rounded-lg"
              />
              {chosen.value === "gmail" && (
                <p className="text-sm text-text-secondary">
                  Not your Google password: an app password (Google Account, Security, 2-Step Verification, App
                  passwords). You can revoke it there at any time.
                </p>
              )}
            </div>
            <p className="flex items-start gap-2 text-sm text-text-secondary">
              <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              Hired stores this password encrypted and never shows it again. Only emails that name a company you track
              are read by the AI; others are skipped, and email text is never stored.
            </p>
            <div className="flex justify-end">
              <Button type="submit" disabled={working} className="h-10 gap-2 rounded-lg px-4">
                {working ? (
                  <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
                ) : (
                  <Mail className="size-5" aria-hidden="true" />
                )}
                {working ? "Connecting..." : "Connect mailbox"}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

// "mail:3143" -> { host: "mail", port: 3143 }
function splitServer(server) {
  const [host, port] = server.split(":");
  return { host, port: Number(port) };
}

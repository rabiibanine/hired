import { CircleAlert, Compass } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import JobInterestsPicker from "@/components/JobInterestsPicker";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";

/**
 * /welcome: shown right after registering. Asks which kinds of jobs the user is looking for, so Discover is
 * personal before they track anything. Optional: "Skip for now" goes to the dashboard.
 */
export default function Welcome() {
  const { user, updateJobInterests } = useAuth();
  const navigate = useNavigate();
  const [interests, setInterests] = useState(user.jobInterests);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      await updateJobInterests(interests);
      navigate("/discover");
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="font-display text-2xl font-bold">
            <h1>Welcome to Hired, {user.fullName.split(" ")[0]}</h1>
          </CardTitle>
          <CardDescription>
            What kind of jobs are you looking for? Discover uses this to suggest openings that fit you, even before
            you track your first application. You can change it any time in Account settings.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            {error && (
              <Alert variant="destructive" className="border-error-border bg-error-bg">
                <CircleAlert aria-hidden="true" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <JobInterestsPicker value={interests} onChange={setInterests} />
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button variant="ghost" render={<Link to="/" />} nativeButton={false} className="h-10 rounded-lg px-4">
                Skip for now
              </Button>
              <Button type="submit" disabled={saving || interests.length === 0} className="h-10 gap-2 rounded-lg px-4">
                <Compass className="size-5" aria-hidden="true" />
                {saving ? "Saving..." : "Show me jobs"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

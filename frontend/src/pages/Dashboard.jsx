import { useAuth } from "@/hooks/useAuth";

// Placeholder until the Dashboard step (list, status filter, counts).
export default function Dashboard() {
  const { user } = useAuth();

  return (
    <div>
      <h1 className="font-display text-3xl font-bold">Your applications</h1>
      <p className="mt-2 text-text-secondary">Welcome, {user.fullName}. Your applications will appear here.</p>
    </div>
  );
}

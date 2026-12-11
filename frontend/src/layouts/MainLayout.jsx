import { Outlet } from "react-router-dom";
import Navbar from "@/components/Navbar";

/** Frame for logged-in pages: navbar on top, page content below. */
export default function MainLayout() {
  return (
    <div className="min-h-svh bg-background">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}

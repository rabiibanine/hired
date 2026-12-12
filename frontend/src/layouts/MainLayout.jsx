import { Outlet } from "react-router-dom";
import BottomNav from "@/components/BottomNav";
import Navbar from "@/components/Navbar";
import SmartPaste from "@/components/SmartPaste";

/** Frame for logged-in pages: top bar, page content, and the floating navigation at the bottom. */
export default function MainLayout() {
  return (
    <div className="min-h-svh bg-background">
      <Navbar />
      {/* Extra bottom padding so the floating navigation never covers the end of the page. */}
      <main className="mx-auto max-w-5xl px-4 pt-8 pb-32">
        <Outlet />
      </main>
      <BottomNav />
      <SmartPaste />
    </div>
  );
}

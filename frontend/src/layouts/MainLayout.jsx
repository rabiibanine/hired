import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import BottomNav from "@/components/BottomNav";
import Navbar from "@/components/Navbar";
import PageLoading from "@/components/PageLoading";
import SmartPaste from "@/components/SmartPaste";

/** Frame for logged-in pages: top bar, page content, and the floating navigation at the bottom. */
export default function MainLayout() {
  return (
    <div className="min-h-svh bg-background">
      <Navbar />
      {/* Extra bottom padding so the floating navigation never covers the end of the page. */}
      <main className="mx-auto max-w-7xl px-4 pt-8 pb-32">
        <Suspense fallback={<PageLoading />}>
          <Outlet />
        </Suspense>
      </main>
      <BottomNav />
      <SmartPaste />
    </div>
  );
}

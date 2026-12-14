import { LoaderCircle } from "lucide-react";

/** Shown while a page's code is downloaded the first time it is opened (pages are loaded on demand, see App.jsx). */
export default function PageLoading() {
  return (
    <div className="flex justify-center py-16" role="status">
      <LoaderCircle className="size-6 animate-spin text-text-subtle" aria-hidden="true" />
      <span className="sr-only">Loading</span>
    </div>
  );
}

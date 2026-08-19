import { Link } from "react-router-dom";

// Note: no local motion wrapper here — every route is already wrapped in
// <PageTransition> by App.jsx, so animating again here would double up.
export default function NotFound() {
  return (
    <main className="flex min-h-[calc(100vh-73px)] flex-col items-center justify-center px-6 text-center">
      <p className="font-display text-8xl font-normal leading-none text-ink">404</p>
      <h1 className="mt-5 font-display text-2xl text-ink">This page wandered off</h1>
      <p className="mt-2 max-w-sm font-body text-sm text-ink/55">
        The page you're looking for doesn't exist, or the link may be out of date.
      </p>
      <Link
        to="/"
        className="mt-7 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 font-body text-sm font-medium text-parchment transition hover:bg-ink/85"
      >
        Back to home
      </Link>
    </main>
  );
}

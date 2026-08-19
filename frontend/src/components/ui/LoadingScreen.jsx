export default function LoadingScreen() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-5" role="status" aria-label="Loading">
      <div className="relative flex h-14 w-14 items-center justify-center">
        <span className="absolute inset-0 rounded-full border-2 border-border" />
        <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-ink" />
        <span className="font-display text-sm text-ink">C</span>
      </div>
      <p className="font-mono text-[11px] uppercase tracking-widest text-ink/40">Loading CareerOS…</p>
    </div>
  );
}

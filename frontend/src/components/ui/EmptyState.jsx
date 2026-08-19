import Button from "./Button";

export default function EmptyState({ icon, title, description, actionLabel, onAction }) {
  return (
    <div className="mt-7 flex flex-col items-center rounded-2xl border border-dashed border-border px-6 py-14 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-ink-3 text-ink">
        {icon}
      </span>
      <h3 className="mt-5 font-display text-lg text-ink">{title}</h3>
      <p className="mt-1.5 max-w-sm font-body text-sm text-ink/50">{description}</p>
      {actionLabel && (
        <Button className="mt-6" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

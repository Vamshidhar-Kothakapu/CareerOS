import { forwardRef, useState } from "react";

const VARIANTS = {
  primary: "bg-ink text-parchment hover:bg-ink/85 focus-visible:outline-ink",
  outline:
    "border border-border bg-transparent text-ink hover:bg-ink-3 focus-visible:outline-ink",
  ghost: "bg-transparent text-ink/70 hover:text-ink hover:bg-white/5 focus-visible:outline-ink",
  danger:
    "border border-rose/40 bg-rose/10 text-rose hover:bg-rose/20 focus-visible:outline-rose",
};

const SIZES = {
  sm: "px-3.5 py-1.5 text-xs",
  md: "px-4 py-2.5 text-sm",
  lg: "px-6 py-3.5 text-base",
};

/**
 * Shared button primitive: consistent focus rings, disabled state,
 * a subtle ripple on click, and an inline spinner when `loading`.
 */
const Button = forwardRef(function Button(
  { variant = "primary", size = "md", loading = false, disabled, className = "", children, onClick, full, ...props },
  ref
) {
  const [ripples, setRipples] = useState([]);

  function handleClick(e) {
    if (disabled || loading) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const id = Date.now();
    const size = Math.max(rect.width, rect.height) * 2;
    setRipples((r) => [
      ...r,
      { id, x: e.clientX - rect.left - size / 2, y: e.clientY - rect.top - size / 2, size },
    ]);
    setTimeout(() => setRipples((r) => r.filter((rp) => rp.id !== id)), 650);
    onClick?.(e);
  }

  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      onClick={handleClick}
      className={`relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full font-body font-medium
        transition duration-200 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2
        disabled:cursor-not-allowed disabled:opacity-55 active:scale-[0.97]
        ${VARIANTS[variant]} ${SIZES[size]} ${full ? "w-full" : ""} ${className}`}
      {...props}
    >
      {ripples.map((r) => (
        <span
          key={r.id}
          className="pointer-events-none absolute rounded-full bg-white/30"
          style={{ left: r.x, top: r.y, width: r.size, height: r.size, animation: "ripple 650ms ease-out" }}
        />
      ))}
      {loading && (
        <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3.5" />
          <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8v3.5A4.5 4.5 0 007.5 12H4z" />
        </svg>
      )}
      <span className={loading ? "opacity-90" : ""}>{children}</span>
    </button>
  );
});

export default Button;

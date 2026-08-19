import { forwardRef, useId, useState } from "react";

const baseInput =
  "mt-1.5 w-full rounded-lg border border-border bg-parchment px-3.5 py-2.5 font-body text-sm text-ink outline-none transition placeholder:text-ink/30 focus:border-ink focus:ring-2 focus:ring-ink/20 disabled:opacity-50";

/** Text input with label, error message, and optional helper text — fully wired for a11y. */
export const TextField = forwardRef(function TextField(
  { label, error, helper, id, className = "", required, ...props },
  ref
) {
  const autoId = useId();
  const fieldId = id || autoId;
  const errorId = `${fieldId}-error`;
  const helperId = `${fieldId}-helper`;

  return (
    <div className={className}>
      <label htmlFor={fieldId} className="font-body text-sm font-medium text-ink">
        {label}
        {required && <span className="ml-0.5 text-rose">*</span>}
      </label>
      <input
        id={fieldId}
        ref={ref}
        required={required}
        aria-invalid={!!error}
        aria-describedby={error ? errorId : helper ? helperId : undefined}
        className={`${baseInput} ${error ? "!border-rose focus:!border-rose focus:!ring-rose/20" : ""}`}
        {...props}
      />
      {helper && !error && (
        <p id={helperId} className="mt-1.5 font-body text-xs text-ink/40">
          {helper}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 font-body text-xs text-rose">
          {error}
        </p>
      )}
    </div>
  );
});

/** Password input with a show/hide toggle, built on the same visual language as TextField. */
export const PasswordField = forwardRef(function PasswordField(
  { label, error, helper, id, className = "", required, ...props },
  ref
) {
  const autoId = useId();
  const fieldId = id || autoId;
  const errorId = `${fieldId}-error`;
  const helperId = `${fieldId}-helper`;
  const [visible, setVisible] = useState(false);

  return (
    <div className={className}>
      <label htmlFor={fieldId} className="font-body text-sm font-medium text-ink">
        {label}
        {required && <span className="ml-0.5 text-rose">*</span>}
      </label>
      <div className="relative">
        <input
          id={fieldId}
          ref={ref}
          type={visible ? "text" : "password"}
          required={required}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : helper ? helperId : undefined}
          className={`${baseInput} pr-11 ${error ? "!border-rose focus:!border-rose focus:!ring-rose/20" : ""}`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="absolute right-1 top-1/2 -translate-y-1/2 rounded-md p-2 text-ink/40 transition hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
        >
          {visible ? (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
              <circle cx="12" cy="12" r="3" />
              <path d="M4 4l16 16" />
            </svg>
          ) : (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
        </button>
      </div>
      {helper && !error && (
        <p id={helperId} className="mt-1.5 font-body text-xs text-ink/40">
          {helper}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 font-body text-xs text-rose">
          {error}
        </p>
      )}
    </div>
  );
});

export const TextAreaField = forwardRef(function TextAreaField(
  { label, error, id, className = "", required, ...props },
  ref
) {
  const autoId = useId();
  const fieldId = id || autoId;
  return (
    <div className={className}>
      <label htmlFor={fieldId} className="font-body text-sm font-medium text-ink">
        {label}
        {required && <span className="ml-0.5 text-rose">*</span>}
      </label>
      <textarea id={fieldId} ref={ref} required={required} className={baseInput} {...props} />
      {error && (
        <p role="alert" className="mt-1.5 font-body text-xs text-rose">
          {error}
        </p>
      )}
    </div>
  );
});

export const SelectField = forwardRef(function SelectField(
  { label, id, className = "", children, ...props },
  ref
) {
  const autoId = useId();
  const fieldId = id || autoId;
  return (
    <div className={className}>
      <label htmlFor={fieldId} className="font-body text-sm font-medium text-ink">
        {label}
      </label>
      <select id={fieldId} ref={ref} className={baseInput} {...props}>
        {children}
      </select>
    </div>
  );
});

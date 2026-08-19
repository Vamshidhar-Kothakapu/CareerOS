import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { STATUS_META, STATUS_ORDER } from "../statusMeta";
import { TextField, TextAreaField, SelectField } from "./ui/Field";
import Button from "./ui/Button";

export default function ApplicationForm({ initial, onCancel, onSave, saving }) {
  const [form, setForm] = useState({
    company: initial?.company || "",
    role: initial?.role || "",
    status: initial?.status || "applied",
    job_url: initial?.job_url || "",
    location: initial?.location || "",
    salary: initial?.salary || "",
    notes: initial?.notes || "",
    applied_date: initial?.applied_date || "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const firstFieldRef = useRef(null);

  useEffect(() => {
    firstFieldRef.current?.focus();
    function onKey(e) {
      if (e.key === "Escape") onCancel();
    }
    document.addEventListener("keydown", onKey);
    // Lock background scroll while the modal is open.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onCancel]);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
    if (fieldErrors[field]) setFieldErrors((fe) => ({ ...fe, [field]: undefined }));
  }

  function validate() {
    const errs = {};
    if (!form.company.trim()) errs.company = "Company is required.";
    if (!form.role.trim()) errs.role = "Role is required.";
    if (form.job_url && !/^https?:\/\//i.test(form.job_url)) {
      errs.job_url = "Include http:// or https://";
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!validate()) return;
    const payload = { ...form };
    // Send empty optional strings as null so the backend doesn't store "".
    ["job_url", "location", "salary", "notes", "applied_date"].forEach((k) => {
      if (!payload[k]) payload[k] = null;
    });
    try {
      await onSave(payload);
    } catch (err) {
      setError(err.message || "Couldn't save this application. Try again.");
    }
  }

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-6 py-10 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="application-form-title"
        initial={{ opacity: 0, scale: 0.95, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ type: "spring", stiffness: 380, damping: 30 }}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-ink-3 p-7 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.7)]"
      >
        <h3 id="application-form-title" className="font-display text-xl text-ink">
          {initial ? "Edit application" : "Add application"}
        </h3>

        <form onSubmit={handleSubmit} noValidate className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField
            ref={firstFieldRef}
            label="Company"
            value={form.company}
            onChange={(e) => update("company", e.target.value)}
            error={fieldErrors.company}
            required
          />
          <TextField
            label="Role"
            value={form.role}
            onChange={(e) => update("role", e.target.value)}
            error={fieldErrors.role}
            required
          />
          <SelectField label="Status" value={form.status} onChange={(e) => update("status", e.target.value)}>
            {STATUS_ORDER.map((s) => (
              <option key={s} value={s}>
                {STATUS_META[s].label}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Applied date"
            type="date"
            value={form.applied_date || ""}
            onChange={(e) => update("applied_date", e.target.value)}
          />
          <TextField
            label="Location"
            value={form.location}
            onChange={(e) => update("location", e.target.value)}
            placeholder="Remote, New York NY..."
          />
          <TextField
            label="Salary"
            value={form.salary}
            onChange={(e) => update("salary", e.target.value)}
            placeholder="$120k – $140k"
          />
          <TextField
            className="sm:col-span-2"
            label="Job URL"
            value={form.job_url}
            onChange={(e) => update("job_url", e.target.value)}
            placeholder="https://..."
            error={fieldErrors.job_url}
          />
          <TextAreaField
            className="sm:col-span-2"
            label="Notes"
            value={form.notes}
            onChange={(e) => update("notes", e.target.value)}
            rows={3}
          />

          {error && (
            <p role="alert" className="rounded-lg bg-rose/10 px-3 py-2 font-body text-sm text-rose sm:col-span-2">
              {error}
            </p>
          )}

          <div className="mt-2 flex justify-end gap-3 sm:col-span-2">
            <Button type="button" variant="outline" size="md" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {saving ? "Saving…" : initial ? "Save changes" : "Add application"}
            </Button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

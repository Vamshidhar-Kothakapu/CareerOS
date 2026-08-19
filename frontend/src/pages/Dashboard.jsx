import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { useAuth } from "../AuthContext";
import { useApplications } from "../hooks/useApplications";
import { useResumes } from "../hooks/useResumes";
import { useConfirm } from "../hooks/useConfirm";
import ApplicationForm from "../components/ApplicationForm";
import ResumeThumbnail from "../components/ResumeThumbnail";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import EmptyState from "../components/ui/EmptyState";
import Button from "../components/ui/Button";
import { DashboardHomeSkeleton, ListSkeleton } from "../components/ui/Skeleton";
import { useToast } from "../context/ToastContext";
import { STATUS_META, STATUS_ORDER } from "../statusMeta";

const TABS = [
  {
    id: "home",
    label: "Home",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M3 11l9-7 9 7" />
        <path d="M5 10v9a1 1 0 001 1h4v-6h4v6h4a1 1 0 001-1v-9" />
      </svg>
    ),
  },
  {
    id: "applications",
    label: "Applications",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="2.5" />
        <path d="M3 9.5h18M8 4v-1M16 4v-1" />
      </svg>
    ),
  },
  {
    id: "analytics",
    label: "Analytics",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M3 3v18h18" />
        <path d="M7 16l4-5 3 3 5-7" />
      </svg>
    ),
  },
  {
    id: "resumes",
    label: "Resumes",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z" />
        <path d="M14 3v6h6" />
      </svg>
    ),
  },
];

function TabButtons({ tab, setTab }) {
  return TABS.map((t) => (
    <button
      key={t.id}
      onClick={() => setTab(t.id)}
      aria-current={tab === t.id ? "page" : undefined}
      className={`relative flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-left font-body text-sm transition ${
        tab === t.id ? "text-ink" : "text-ink/50 hover:text-ink hover:bg-ink-3/60"
      }`}
    >
      {tab === t.id && (
        <motion.span
          layoutId="dashboard-tab-highlight"
          className="absolute inset-0 rounded-xl bg-ink-3"
          transition={{ type: "spring", stiffness: 500, damping: 40 }}
        />
      )}
      <span className={`relative z-10 flex h-6 w-6 shrink-0 items-center justify-center ${tab === t.id ? "text-rose" : ""}`}>
        {t.icon}
      </span>
      <span className="relative z-10 font-medium">{t.label}</span>
    </button>
  ));
}

export default function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState("home");
  const [statusFilter, setStatusFilter] = useState("");
  const { list, stats, loading, error, create, update, remove } = useApplications(statusFilter);
  const resumesState = useResumes();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { confirmState, requestConfirm, resolveConfirm } = useConfirm();

  async function handleSave(payload) {
    setSaving(true);
    try {
      if (editing) {
        await update(editing.id, payload);
        toast.success(`Updated ${payload.role} at ${payload.company}.`);
      } else {
        await create(payload);
        toast.success(`Added ${payload.role} at ${payload.company}.`);
      }
      setFormOpen(false);
      setEditing(null);
    } catch (err) {
      toast.error(err.message || "Couldn't save this application.");
      throw err;
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(app) {
    const ok = await requestConfirm({
      title: "Delete this application?",
      description: `This removes ${app.role} at ${app.company} permanently. This can't be undone.`,
      confirmLabel: "Delete",
    });
    if (!ok) return;
    setDeleting(true);
    try {
      await remove(app.id);
      toast.success("Application deleted.");
    } catch (err) {
      toast.error(err.message || "Couldn't delete this application.");
    } finally {
      setDeleting(false);
    }
  }

  const [resumeUploading, setResumeUploading] = useState(false);
  const [resumeDeleting, setResumeDeleting] = useState(false);

  async function handleUploadResume(file) {
    setResumeUploading(true);
    try {
      await resumesState.upload(file);
      toast.success(`${file.name} uploaded.`);
    } catch (err) {
      toast.error(err.message || "Couldn't upload that file.");
    } finally {
      setResumeUploading(false);
    }
  }

  async function handleViewResume(resume) {
    try {
      await resumesState.view(resume.id);
    } catch (err) {
      toast.error(err.message || "Couldn't open that resume.");
    }
  }

  async function handleDownloadResume(resume) {
    try {
      await resumesState.download(resume.id, resume.original_filename);
    } catch (err) {
      toast.error(err.message || "Couldn't download that file.");
    }
  }

  async function handleDeleteResume(resume) {
    const ok = await requestConfirm({
      title: "Delete this resume?",
      description: `This removes ${resume.original_filename} permanently. This can't be undone.`,
      confirmLabel: "Delete",
    });
    if (!ok) return;
    setResumeDeleting(true);
    try {
      await resumesState.remove(resume.id);
      toast.success("Resume deleted.");
    } catch (err) {
      toast.error(err.message || "Couldn't delete that resume.");
    } finally {
      setResumeDeleting(false);
    }
  }

  const firstName = user?.full_name?.split(" ")[0] || "there";

  return (
    <div className="flex">
      <aside className="hidden shrink-0 border-r border-border bg-ink-3/40 md:sticky md:top-[81px] md:block md:h-[calc(100vh-81px)] md:w-64 lg:w-72">
        <nav className="flex flex-col gap-1.5 p-4" aria-label="Dashboard sections">
          <TabButtons tab={tab} setTab={setTab} />
        </nav>
      </aside>

      <main className="relative min-w-0 flex-1">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] opacity-60"
          style={{
            background:
              "radial-gradient(60% 100% at 18% 0%, color-mix(in srgb, var(--color-rose) 12%, transparent) 0%, transparent 60%), radial-gradient(50% 90% at 85% 0%, color-mix(in srgb, #5fe0b8 10%, transparent) 0%, transparent 65%)",
          }}
        />
        <div className="max-w-5xl px-6 py-10 md:px-8 lg:px-10">
          <nav className="mb-6 flex gap-1.5 overflow-x-auto md:hidden" aria-label="Dashboard sections mobile">
            <TabButtons tab={tab} setTab={setTab} />
          </nav>

          <div>
            <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
            >
              {tab === "home" && (
                <HomePanel
                  firstName={firstName}
                  stats={stats}
                  recent={list.slice(0, 5)}
                  loading={loading}
                  error={error}
                  onAdd={() => { setEditing(null); setFormOpen(true); }}
                />
              )}

              {tab === "applications" && (
                <ApplicationsPanel
                  list={list}
                  loading={loading}
                  error={error}
                  statusFilter={statusFilter}
                  setStatusFilter={setStatusFilter}
                  onAdd={() => { setEditing(null); setFormOpen(true); }}
                  onEdit={(app) => { setEditing(app); setFormOpen(true); }}
                  onDelete={handleDelete}
                  deleting={deleting}
                />
              )}

              {tab === "analytics" && <AnalyticsPanel stats={stats} loading={loading} error={error} />}

              {tab === "resumes" && (
                <ResumesPanel
                  list={resumesState.list}
                  loading={resumesState.loading}
                  error={resumesState.error}
                  uploading={resumeUploading}
                  deleting={resumeDeleting}
                  onUpload={handleUploadResume}
                  onView={handleViewResume}
                  onDownload={handleDownloadResume}
                  onDelete={handleDeleteResume}
                />
              )}
            </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </main>

      <AnimatePresence>
        {formOpen && (
          <ApplicationForm
            initial={editing}
            saving={saving}
            onCancel={() => { setFormOpen(false); setEditing(null); }}
            onSave={handleSave}
          />
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={!!confirmState}
        title={confirmState?.title}
        description={confirmState?.description}
        confirmLabel={confirmState?.confirmLabel}
        loading={deleting || resumeDeleting}
        onConfirm={() => resolveConfirm(true)}
        onCancel={() => resolveConfirm(false)}
      />
    </div>
  );
}

function ErrorBanner({ message }) {
  return (
    <p role="alert" className="mt-7 rounded-lg bg-rose/10 px-4 py-3 font-body text-sm text-rose">
      {message}
    </p>
  );
}

function HomePanel({ firstName, stats, recent, loading, error, onAdd }) {
  const offerLike = (stats?.by_status?.offer || 0) + (stats?.by_status?.hired || 0);
  const active = (stats?.total || 0) - (stats?.by_status?.rejected || 0) - (stats?.by_status?.hired || 0);

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-ink">Good to see you, {firstName}</h1>
          <p className="mt-1.5 font-body text-sm text-ink/55">Here's your job search at a glance.</p>
        </div>
        <Button onClick={onAdd} size="md" className="whitespace-nowrap">
          + Add application
        </Button>
      </div>

      {loading && <DashboardHomeSkeleton />}
      {!loading && error && <ErrorBanner message={error} />}

      {!loading && !error && stats && (
        <>
          <div className="mt-7 grid gap-5 md:grid-cols-3">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="relative overflow-hidden rounded-2xl border border-border p-5 transition hover:border-ink/30 md:col-span-1"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full opacity-70"
                style={{ background: "radial-gradient(circle, color-mix(in srgb, var(--color-rose) 22%, transparent), transparent 70%)" }}
              />
              <p className="relative font-body text-sm font-medium text-ink/70">Total applications</p>
              <p className="relative mt-3 font-display text-5xl text-ink">{stats.total}</p>
              <p className="relative mt-2 font-body text-xs text-ink/45">
                {active} active · {offerLike} offer{offerLike === 1 ? "" : "s"}/hires
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="rounded-2xl border border-border p-5 md:col-span-2"
            >
              <p className="font-body text-sm font-medium text-ink/70">By stage</p>
              <div className="mt-4 flex flex-wrap gap-3">
                {STATUS_ORDER.map((s, i) => (
                  <motion.div
                    key={s}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.06 * i }}
                    className="min-w-[92px] rounded-xl px-3.5 py-2.5 transition hover:brightness-110"
                    style={{ background: STATUS_META[s].bg }}
                  >
                    <p className="font-mono text-[10px] uppercase tracking-wide" style={{ color: STATUS_META[s].color }}>
                      {STATUS_META[s].label}
                    </p>
                    <p className="mt-0.5 font-display text-xl text-ink">{stats.by_status?.[s] || 0}</p>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>

          <div className="mt-8">
            <p className="font-body text-sm font-medium text-ink/70">Recent activity</p>
            {recent.length === 0 ? (
              <EmptyState
                icon={
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <rect x="3" y="3" width="18" height="18" rx="3" />
                    <path d="M3 9h18M9 21V9" />
                  </svg>
                }
                title="No applications yet"
                description="Add your first application to start tracking your job search here."
                actionLabel="Add application"
                onAction={onAdd}
              />
            ) : (
              <div className="mt-3 divide-y divide-border rounded-2xl border border-border">
                {recent.map((a) => <ApplicationRow key={a.id} app={a} compact />)}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function ApplicationsPanel({ list, loading, error, statusFilter, setStatusFilter, onAdd, onEdit, onDelete, deleting }) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl text-ink">Applications</h1>
          <p className="mt-1 font-body text-sm text-ink/55">
            {list.length} {list.length === 1 ? "company" : "companies"} you're tracking, in one place.
          </p>
        </div>
        <Button onClick={onAdd} size="md" className="whitespace-nowrap">
          + Add application
        </Button>
      </div>

      <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        <button
          onClick={() => setStatusFilter("")}
          aria-pressed={statusFilter === ""}
          className={`rounded-full px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-wide transition ${
            statusFilter === "" ? "bg-ink text-parchment" : "bg-ink-3 text-ink/60 hover:text-ink"
          }`}
        >
          All
        </button>
        {STATUS_ORDER.map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            aria-pressed={statusFilter === s}
            className="rounded-full px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-wide transition"
            style={
              statusFilter === s
                ? { background: STATUS_META[s].color, color: "#16140f" }
                : { background: "var(--color-ink-3)", color: "color-mix(in srgb, var(--color-ink) 60%, transparent)" }
            }
          >
            {STATUS_META[s].label}
          </button>
        ))}
      </div>

      {loading && <div className="mt-5"><ListSkeleton rows={5} /></div>}
      {!loading && error && <ErrorBanner message={error} />}

      {!loading && !error && (
        list.length === 0 ? (
          <EmptyState
            icon={
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <circle cx="11" cy="11" r="7" />
                <path d="M21 21l-4.3-4.3" />
              </svg>
            }
            title={statusFilter ? "Nothing in this stage" : "Nothing here yet"}
            description={
              statusFilter
                ? "No applications match this filter. Try a different stage or add a new one."
                : "Add an application to start tracking it through your pipeline."
            }
            actionLabel="Add application"
            onAction={onAdd}
          />
        ) : (
          <ApplicationsTable list={list} onEdit={onEdit} onDelete={onDelete} deleting={deleting} />
        )
      )}
    </div>
  );
}

const TABLE_HEADERS = ["Company", "Role", "Location", "Salary", "Status", ""];

function ApplicationsTable({ list, onEdit, onDelete, deleting }) {
  return (
    <div className="mt-5 overflow-hidden rounded-2xl border border-border">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-left">
          <thead>
            <tr className="border-b border-border bg-ink-3/60">
              {TABLE_HEADERS.map((h) => (
                <th
                  key={h}
                  scope="col"
                  className="whitespace-nowrap px-5 py-3 font-mono text-[10px] font-medium uppercase tracking-wide text-ink/45"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {list.map((app, i) => (
              <motion.tr
                key={app.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: Math.min(i * 0.02, 0.3) }}
                className="group cursor-pointer transition hover:bg-white/[0.025]"
                onClick={() => onEdit(app)}
              >
                <td className="max-w-[220px] px-5 py-4">
                  <p className="truncate font-display text-sm text-ink">{app.company}</p>
                </td>
                <td className="max-w-[200px] px-5 py-4">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-body text-sm text-ink/85">{app.role}</p>
                    {app.job_url && (
                      <a
                        href={app.job_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        title="Open job posting"
                        aria-label={`Open job posting for ${app.role} at ${app.company}`}
                        className="shrink-0 text-ink/35 transition hover:text-ink"
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                          <path d="M7 17L17 7M8 7h9v9" />
                        </svg>
                      </a>
                    )}
                  </div>
                </td>
                <td className="max-w-[160px] px-5 py-4">
                  <p className="truncate font-body text-sm text-ink/55">{app.location || "—"}</p>
                </td>
                <td className="px-5 py-4">
                  <p className="whitespace-nowrap font-body text-sm text-ink/55">{app.salary || "—"}</p>
                </td>
                <td className="px-5 py-4">
                  <StatusBadge status={app.status} />
                </td>
                <td className="px-5 py-4">
                  <div className="flex items-center justify-end gap-3 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                    <button
                      onClick={(e) => { e.stopPropagation(); onEdit(app); }}
                      className="font-body text-xs font-medium text-ink/60 transition hover:text-ink"
                    >
                      Edit
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); onDelete(app); }}
                      disabled={deleting}
                      className="font-body text-xs font-medium text-rose transition hover:text-rose/80 disabled:opacity-60"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const meta = STATUS_META[status] || STATUS_META.applied;
  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-wide"
      style={{ background: meta.bg, color: meta.color }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: meta.color }} aria-hidden="true" />
      {meta.label}
    </span>
  );
}

function ApplicationRow({ app, compact, onEdit, onDelete }) {
  const meta = STATUS_META[app.status] || STATUS_META.applied;
  return (
    <div
      className="flex items-center justify-between gap-4 border-l-2 px-5 py-4 transition hover:bg-white/[0.02]"
      style={{ borderColor: meta.color }}
    >
      <div className="min-w-0">
        <p className="truncate font-display text-base text-ink">{app.role} · {app.company}</p>
        <p className="mt-0.5 truncate font-body text-xs text-ink/50">
          {app.location || "Location not set"}
          {app.salary ? ` · ${app.salary}` : ""}
          {app.applied_date ? ` · Applied ${app.applied_date}` : ""}
        </p>
      </div>
      <div className="flex flex-shrink-0 items-center gap-3">
        <span className="rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-wide" style={{ background: meta.bg, color: meta.color }}>
          {meta.label}
        </span>
        {app.job_url && (
          <a
            href={app.job_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 font-body text-xs font-medium text-ink transition hover:bg-ink-3"
          >
            Apply <span aria-hidden="true">↗</span>
          </a>
        )}
        {!compact && (
          <>
            <button onClick={onEdit} className="font-body text-xs font-medium text-ink/60 transition hover:text-ink">
              Edit
            </button>
            <button onClick={onDelete} className="font-body text-xs font-medium text-rose transition hover:text-rose/80">
              Delete
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function AnalyticsPanel({ stats, loading, error }) {
  const total = stats?.total || 0;
  const chartData = STATUS_ORDER.map((s) => ({
    name: STATUS_META[s].label,
    value: stats?.by_status?.[s] || 0,
    color: STATUS_META[s].color,
  })).filter((d) => d.value > 0);

  return (
    <div>
      <h1 className="font-display text-2xl text-ink">Analytics</h1>
      <p className="mt-1 font-body text-sm text-ink/55">How your pipeline breaks down by stage.</p>

      {loading && (
        <div className="mt-7 space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-8 skeleton-shimmer rounded-lg" />
          ))}
        </div>
      )}
      {!loading && error && <ErrorBanner message={error} />}

      {!loading && !error && stats && (
        total === 0 ? (
          <EmptyState
            icon={
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M3 3v18h18M8 17V9m5 8V5m5 12v-6" />
              </svg>
            }
            title="Nothing to analyze yet"
            description="Add applications to see your pipeline breakdown here."
          />
        ) : (
          <div className="mt-7 grid gap-8 lg:grid-cols-[220px_1fr]">
            <div className="mx-auto h-[220px] w-[220px]" role="img" aria-label="Pipeline breakdown pie chart">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={92} paddingAngle={3} stroke="none">
                    {chartData.map((d, i) => (
                      <Cell key={i} fill={d.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: "#171310", border: "1px solid #3a3122", borderRadius: 10, fontSize: 12 }}
                    labelStyle={{ color: "#f1e6cf" }}
                    itemStyle={{ color: "#f1e6cf" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-4">
              {STATUS_ORDER.map((s) => {
                const count = stats.by_status?.[s] || 0;
                const pct = total ? Math.round((count / total) * 100) : 0;
                return (
                  <div key={s}>
                    <div className="flex items-center justify-between font-body text-sm text-ink">
                      <span>{STATUS_META[s].label}</span>
                      <span className="text-ink/50">{count} · {pct}%</span>
                    </div>
                    <div className="mt-1.5 h-2.5 rounded-full bg-ink-3">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ background: STATUS_META[s].color }}
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.6, ease: "easeOut" }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )
      )}
    </div>
  );
}

function formatBytes(bytes) {
  if (!bytes) return "0 KB";
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb < 10 ? 1 : 0)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  } catch {
    return iso;
  }
}

const RESUME_ACCEPT = ".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

function ResumesPanel({ list, loading, error, uploading, deleting, onUpload, onView, onDownload, onDelete }) {
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  function handleFiles(files) {
    const file = files?.[0];
    if (file) onUpload(file);
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl text-ink">Resumes</h1>
          <p className="mt-1 font-body text-sm text-ink/55">Upload and store the resume versions you send out.</p>
        </div>
        <Button onClick={() => fileInputRef.current?.click()} size="md" loading={uploading} className="whitespace-nowrap">
          + Upload resume
        </Button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept={RESUME_ACCEPT}
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <div
        onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click(); }}
        className={`mt-6 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-6 py-10 text-center transition ${
          dragActive ? "border-ink bg-ink-3" : "border-border hover:border-ink/40 hover:bg-ink-3/50"
        }`}
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink-3 text-ink">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M12 3v12m0-12l-4 4m4-4l4 4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
          </svg>
        </span>
        <p className="font-body text-sm text-ink">
          {uploading ? "Uploading…" : "Drag and drop a resume here, or click to browse"}
        </p>
        <p className="font-body text-xs text-ink/45">PDF or Word, up to 10MB</p>
      </div>

      {loading && (
        <div className="mt-5 space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-16 skeleton-shimmer rounded-2xl" />
          ))}
        </div>
      )}
      {!loading && error && <ErrorBanner message={error} />}

      {!loading && !error && (
        list.length === 0 ? (
          <EmptyState
            icon={
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z" />
                <path d="M14 3v6h6" />
              </svg>
            }
            title="No resumes yet"
            description="Upload a resume to keep every version stored and ready to attach to an application."
          />
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {list.map((r) => (
              <div
                key={r.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-border transition hover:border-ink/40 hover:bg-white/[0.02]"
              >
                <button
                  onClick={() => onView(r)}
                  title="View"
                  aria-label={`View ${r.original_filename}`}
                  className="relative aspect-[3/4] w-full overflow-hidden border-b border-border bg-ink-3/40 p-2"
                >
                  <ResumeThumbnail resume={r} />

                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center gap-3 bg-ink/0 opacity-0 transition group-hover:bg-ink/40 group-hover:opacity-100">
                    <span className="rounded-full bg-parchment/95 p-2 text-ink shadow">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                        <path d="M1.5 12S5 5 12 5s10.5 7 10.5 7-3.5 7-10.5 7S1.5 12 1.5 12z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    </span>
                  </span>
                </button>

                <div className="flex min-w-0 items-center justify-between gap-2 p-3">
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm text-ink">{r.original_filename}</p>
                    <p className="mt-0.5 truncate font-body text-xs text-ink/50">
                      {formatBytes(r.size_bytes)} · {formatDate(r.uploaded_at)}
                    </p>
                  </div>

                  <div className="flex flex-shrink-0 items-center gap-3">
                    <button
                      onClick={() => onDownload(r)}
                      title="Download"
                      aria-label={`Download ${r.original_filename}`}
                      className="text-ink/60 transition hover:text-ink"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                        <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
                      </svg>
                    </button>
                    <button
                      onClick={() => onDelete(r)}
                      disabled={deleting}
                      title="Delete"
                      aria-label={`Delete ${r.original_filename}`}
                      className="text-rose transition hover:text-rose/80 disabled:opacity-60"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                        <path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0l-1 14a2 2 0 01-2 2H7a2 2 0 01-2-2L4 6h16zM10 11v6M14 11v6" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}

import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../AuthContext";

const fadeUp = {
  hidden: { opacity: 0, y: 22 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.4, 0, 0.2, 1] } },
};

export default function Landing() {
  const { user } = useAuth();
  const primaryHref = user ? "/dashboard" : "/signup";

  return (
    <main>
      {/* ---------------- Hero ---------------- */}
      <section className="relative overflow-hidden px-6 md:px-10 lg:px-14">
        {/*
          The pt/pb lives on this wrapper (rather than the outer <section>) so the
          decorative card layer below — which is inset-0 on this wrapper — has the
          same padded box the text column sits in. Padding is intentionally tight:
          the hero is meant to read as one compact, balanced composition, with the
          floating cards sitting close in around the headline rather than floating
          in a mostly-empty section.
        */}
        <div className="relative mx-auto max-w-7xl pb-20 pt-16 md:pt-20 lg:pt-24">
          {/* Decorative floating cards — desktop only (xl+), where there's reliably
              enough side margin around the text column for them to sit outside it
              without crowding. Below that they're hidden entirely rather than
              cramped, which keeps tablet/mobile clean and text-focused.
              Positions and inset amounts are percentage-based (relative to this
              max-w-7xl wrapper, not the viewport) so they scale and stay clear of
              both the text column and the section edges from 1440px up through
              ultrawide displays, instead of relying on hardcoded pixel offsets. */}
          <div className="pointer-events-none absolute inset-0 hidden xl:block" aria-hidden="true">

            <div className="card-float-1 hero-card hero-card-red absolute left-[3%] top-[12%] w-56 -rotate-3 rounded-xl p-5">
              <span className="absolute -top-1 left-5 h-2.5 w-2.5 rounded-full bg-emerald-400" />
              <p className="font-display text-sm italic leading-snug text-white">
                Update resume with recent project metrics. Draft a cover letter for Tech...
              </p>
              <div className="mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-black/30 px-2.5 py-1">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                <span className="font-mono text-[9px] uppercase tracking-wide text-white/80">AI scanning resume...</span>
              </div>
            </div>

            <div className="card-float-2 hero-card hero-card-dark absolute left-1/2 top-[8%] -translate-x-1/2 rounded-xl p-2">
              <div className="grid grid-cols-2 gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: "#eab308" }} />
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: "#dc2626" }} />
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: "#3b82f6" }} />
              </div>
            </div>

            <div className="card-float-3 hero-card hero-card-gold absolute right-[3%] top-[12%] w-56 rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[9px] uppercase tracking-widest text-white/60">Reminders</span>
                <span className="h-2 w-2 rounded-full" style={{ background: "#dc2626" }} />
              </div>
              <div className="mt-3 rounded-lg bg-black/30 p-3">
                <p className="font-mono text-[9px] text-white/60">Today's interview</p>
                <p className="mt-1 font-display text-sm text-white">Product Manager Role</p>
                <p className="mt-1 font-mono text-[10px] text-white/60">14:00 – 15:00</p>
              </div>
            </div>

            {/* Vertically centered via top-1/2 + a transform baked into its float
                keyframe (float-d), rather than a hardcoded top-% guess — it stays
                centered on the hero regardless of how tall the text block is. */}
            <div className="card-float-4 hero-card hero-card-green absolute right-[5%] top-1/2 flex items-center gap-2.5 rounded-full py-2 pl-2 pr-3.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full font-mono text-[10px] font-medium text-white" style={{ background: "#22c55e" }}>96%</span>
              <div className="leading-tight">
                <p className="font-mono text-[8px] uppercase tracking-wide text-white/60">Job match</p>
                <p className="font-display text-xs italic text-white">Senior Designer</p>
              </div>
            </div>

            <div className="card-float-5 hero-card hero-card-blue absolute left-[3%] bottom-[12%] w-56 rounded-2xl p-5">
              <div className="flex items-center gap-2">
                <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full text-[9px] text-white" style={{ background: "#3b82f6" }}>✓</span>
                <span className="font-display text-sm text-white">Today's progress</span>
              </div>
              <div className="mt-3.5 space-y-3">
                <div>
                  <div className="flex justify-between font-mono text-[9px] uppercase tracking-wide text-white/70">
                    <span>Refine portfolio</span><span>60%</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-white/20"><div className="h-full w-[60%] rounded-full" style={{ background: "#eab308" }} /></div>
                </div>
                <div>
                  <div className="flex justify-between font-mono text-[9px] uppercase tracking-wide text-white/70">
                    <span>SQL cert</span><span>12%</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-white/20"><div className="h-full w-[12%] rounded-full" style={{ background: "#22c55e" }} /></div>
                </div>
              </div>
            </div>

            <div className="card-float-6 hero-card hero-card-yellow absolute right-[3%] bottom-[12%] w-56 rounded-2xl p-5">
              <div className="flex items-center gap-2 border-b border-white/15 pb-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-md text-[11px] text-white" style={{ background: "#3b82f6" }}>in</span>
                <span className="flex h-6 w-6 items-center justify-center rounded-md text-[11px] text-white" style={{ background: "#dc2626" }}>✉</span>
                <span className="ml-auto font-mono text-[8px] uppercase tracking-wide text-white/50">Platforms</span>
              </div>
              <p className="mt-3 font-mono text-[8px] uppercase tracking-wide" style={{ color: "#eab308" }}>↗ Growth</p>
              <p className="mt-1 font-display text-xs italic leading-snug text-white">You improved +12% in System Design last week</p>
            </div>

          </div>

          <div className="relative z-10 mx-auto max-w-2xl text-center">
            <h1 className="font-display text-6xl font-normal leading-[1.05] tracking-tight text-ink md:text-[5.25rem]">
              Think, plan, and build
            </h1>
            <p className="mt-1 font-display text-6xl italic font-light leading-[1.05] text-ink/25 md:text-[5.25rem]">
              your job search in one place
            </p>
            <p className="mx-auto mt-7 max-w-lg font-body text-lg leading-relaxed text-ink/60">
              Track every application, see your pipeline at a glance, and never lose track of where you stand — start to finish.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              <Link
                to={primaryHref}
                className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 font-display text-base text-parchment transition hover:bg-ink/85"
              >
                {user ? "Go to dashboard" : "Get started"} <span aria-hidden="true">→</span>
              </Link>
              <a href="#features" className="rounded-full border border-border bg-parchment px-6 py-3.5 font-display text-base text-ink transition hover:bg-ink-3">
                See how it works
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- Features ---------------- */}
      <section id="features" className="px-6 pb-24 md:px-10 lg:px-14">
        <div className="mx-auto max-w-7xl text-center">
          <span className="inline-flex items-center rounded-full border border-border px-4 py-1.5 font-mono text-[11px] uppercase tracking-widest text-ink/50">
            Features
          </span>
          <h2 className="mx-auto mt-6 max-w-2xl font-display text-4xl font-normal leading-tight text-ink md:text-5xl">
            Everything your job search needs, in one board
          </h2>

          <div className="mt-14 grid gap-6 text-left md:grid-cols-3">
            <motion.div
              className="feature-card rounded-2xl bg-ink-3 p-8"
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.4 }}
            >
              <span className="feature-icon flex h-11 w-11 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M3 9h18M9 21V9" /></svg>
              </span>
              <h3 className="mt-5 font-display text-xl text-ink">Track every application</h3>
              <p className="mt-2.5 font-body text-[15px] leading-relaxed text-ink/60">
                Log company, role, status, and notes the moment you apply — with wishlist, interviewing, and offer stages built in.
              </p>
            </motion.div>

            <motion.div
              className="feature-card rounded-2xl bg-ink-3 p-8"
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.4 }}
              transition={{ delay: 0.08 }}
            >
              <span className="feature-icon flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M9 12l2 2 4-4" /><rect x="3" y="3" width="18" height="18" rx="3" /></svg>
              </span>
              <h3 className="mt-5 font-display text-xl text-ink" id="how-it-works">See your pipeline at a glance</h3>
              <p className="mt-2.5 font-body text-[15px] leading-relaxed text-ink/60">
                Live stats break down exactly how many applications sit in each stage, so you know where to focus next.
              </p>
            </motion.div>

            <motion.div
              className="feature-card rounded-2xl bg-ink-3 p-8"
              id="proof"
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.4 }}
              transition={{ delay: 0.16 }}
            >
              <span className="feature-icon flex h-11 w-11 items-center justify-center rounded-xl bg-purple-100 text-purple-600">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 3" /></svg>
              </span>
              <h3 className="mt-5 font-display text-xl text-ink">Never lose the thread</h3>
              <p className="mt-2.5 font-body text-[15px] leading-relaxed text-ink/60">
                Every application keeps its own timeline — created and updated dates, job links, and notes, all searchable.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ---------------- Dashboard preview / CTA ---------------- */}
      <section className="px-6 pb-28 md:px-10 lg:px-14">
        <div className="mx-auto max-w-7xl rounded-[32px] bg-emerald-500 p-3 md:p-5">
          <div className="rounded-[24px] bg-ink-3 p-10 text-center shadow-[0_20px_50px_-12px_rgba(22,20,15,0.25)] md:p-16">
            <p className="font-mono text-[11px] uppercase tracking-widest text-ink/40">Your dashboard</p>
            <h3 className="mx-auto mt-4 max-w-xl font-display text-3xl text-ink md:text-4xl">
              One board for every company you're talking to
            </h3>
            <p className="mx-auto mt-3 max-w-md font-body text-sm text-ink/55">
              Sign up free and start logging applications in under a minute — no spreadsheet required.
            </p>
            <Link
              to={primaryHref}
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 font-display text-base text-parchment transition hover:bg-ink/85"
            >
              {user ? "Open dashboard" : "Create your account"} <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

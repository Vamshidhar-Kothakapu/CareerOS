import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useAuth } from "../AuthContext";
import { useTheme } from "../context/ThemeContext";

const NAV_LINKS = [];

function ThemeToggle({ className = "" }) {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`theme-toggle ${className}`}
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
    >
      <svg className="icon-moon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
      </svg>
      <svg className="icon-sun" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <circle cx="12" cy="12" r="4.2" />
        <path d="M12 2.5v2.2M12 19.3v2.2M4.2 4.2l1.6 1.6M18.2 18.2l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.2 19.8l1.6-1.6M18.2 5.8l1.6-1.6" />
      </svg>
    </button>
  );
}

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
      setMenuOpen(false);
      navigate("/");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-parchment/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between pl-4 pr-6 py-5 md:pl-6 md:pr-10 lg:pl-8 lg:pr-14">
        <Link to="/" className="flex shrink-0 items-center gap-2.5" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-parchment">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 16.5l4.5-4.5 3.5 3.5L19 8" />
              <circle cx="19" cy="8" r="1.4" fill="currentColor" stroke="none" />
            </svg>
          </span>
          <span className="font-display text-lg font-medium leading-none tracking-tight text-ink">CareerOS</span>
        </Link>

        <nav className="hidden items-center gap-10 font-body text-sm text-ink/70 md:flex" aria-label="Primary">
          {NAV_LINKS.map((l) => (
            <a key={l.href} href={l.href} className="transition hover:text-ink">
              {l.label}
            </a>
          ))}
        </nav>

        <div className="hidden shrink-0 items-center gap-5 md:flex">
          <ThemeToggle />
          {user ? (
            <div className="flex items-center gap-3">
              <span className="hidden font-body text-sm text-ink/70 sm:block">
                Hi, <span className="font-medium text-ink">{user.full_name?.split(" ")[0]}</span>
              </span>
              <NavLink
                to="/dashboard"
                className="rounded-full bg-ink px-4 py-2 font-body text-sm font-medium text-parchment transition hover:bg-ink/85"
              >
                Dashboard
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="rounded-full border border-border bg-parchment px-4 py-2 font-body text-sm text-ink transition hover:bg-ink-3 disabled:opacity-60"
              >
                {loggingOut ? "Logging out…" : "Log out"}
              </button>
            </div>
          ) : (
            <>
              <Link to="/login" className="hidden font-body text-sm text-ink/70 transition hover:text-ink sm:block">
                Sign in
              </Link>
              <Link
                to="/signup"
                className="rounded-full bg-ink px-5 py-2.5 font-body text-sm font-medium text-parchment transition hover:bg-ink/85"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile actions */}
        <div className="flex shrink-0 items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-ink-3"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              {menuOpen ? <path d="M18 6L6 18M6 6l12 12" /> : <path d="M3 6h18M3 12h18M3 18h18" />}
            </svg>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            id="mobile-menu"
            aria-label="Mobile"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="overflow-hidden border-t border-border bg-parchment md:hidden"
          >
            <div className="flex flex-col gap-1 px-6 py-4">
              {NAV_LINKS.map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 font-body text-sm text-ink/70 transition hover:bg-ink-3 hover:text-ink"
                >
                  {l.label}
                </a>
              ))}
              <div className="mt-2 flex flex-col gap-2 border-t border-border pt-4">
                {user ? (
                  <>
                    <Link
                      to="/dashboard"
                      onClick={() => setMenuOpen(false)}
                      className="rounded-full bg-ink px-4 py-2.5 text-center font-body text-sm font-medium text-parchment"
                    >
                      Dashboard
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      disabled={loggingOut}
                      className="rounded-full border border-border px-4 py-2.5 font-body text-sm text-ink disabled:opacity-60"
                    >
                      {loggingOut ? "Logging out…" : "Log out"}
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMenuOpen(false)}
                      className="rounded-full border border-border px-4 py-2.5 text-center font-body text-sm text-ink"
                    >
                      Sign in
                    </Link>
                    <Link
                      to="/signup"
                      onClick={() => setMenuOpen(false)}
                      className="rounded-full bg-ink px-4 py-2.5 text-center font-body text-sm font-medium text-parchment"
                    >
                      Get Started
                    </Link>
                  </>
                )}
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

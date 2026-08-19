# CareerOS — React frontend

A React (Vite) frontend for the CareerOS job-application tracker, wired to the
FastAPI backend in `../backend`.

## What's here

- **Landing page** — hero with colorful floating cards, feature overview, CTA,
  scroll-reveal animations.
- **Auth** — sign up / sign in against `/auth/signup` and `/auth/login`, with
  automatic access-token refresh via `/auth/refresh`, inline field validation,
  and a password visibility toggle.
- **Dashboard** (protected route) — three tabs:
  - **Home**: totals + per-stage counts, recent activity.
  - **Applications**: full CRUD list — add, edit, delete, filter by status.
  - **Analytics**: percentage breakdown of your pipeline by stage, plus a
    donut chart.

All data is real, not mocked — every screen reads from and writes to the
FastAPI backend's SQLite database.

## UI layer

- `src/components/ui/` — shared primitives (Button, Field/PasswordField,
  Skeleton loaders, EmptyState, ConfirmDialog) so every screen shares the same
  visual language instead of one-off markup per page.
- `src/hooks/` — `useApplications` (data + CRUD) and `useConfirm` (imperative
  confirm dialogs) keep page components focused on layout, not data-fetching
  logic.
- `src/context/ToastContext.jsx` — global success/error notifications.
- Routes are code-split with `React.lazy`, wrapped in an `ErrorBoundary`, and
  animate between pages with `framer-motion`.

## Run it

1. Start the backend first (from `../backend`):
   ```bash
   ./setup.sh          # or setup.bat on Windows
   uvicorn main:app --reload --port 8000
   ```
2. Then, from this folder:
   ```bash
   npm install
   npm run dev
   ```
3. Open the printed local URL (usually http://localhost:5173).

By default the app talks to `http://127.0.0.1:8000`. To point it elsewhere,
copy `.env.example` to `.env` and set `VITE_API_URL`.

## Build for production

```bash
npm run build
```
Outputs static files to `dist/`.

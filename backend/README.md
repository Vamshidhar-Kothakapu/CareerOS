# Wayfare API

A FastAPI backend for a job-application tracker: sign-up/sign-in (Phase 1)
plus full CRUD for the applications you're tracking (Phase 2). SQLite by
default so it runs with zero external setup.

## Run it

**Quick setup (recommended):** from the `backend/` folder, run `./setup.sh`
(Mac/Linux) or `setup.bat` (Windows). It creates `venv/`, installs everything
in `requirements.txt`, and prints the next command to run.

**Manual setup**, if you'd rather do it by hand:

```bash
cd backend
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Interactive API docs then live at http://127.0.0.1:8000/docs

A committed `venv/` folder isn't included in the zip on purpose — it bakes in
absolute paths and platform-specific binaries, so it breaks the moment it's
unzipped on a different machine or OS. `setup.sh`/`setup.bat` build you a
fresh, working one in seconds instead.

## Run the tests

```bash
pip install -r requirements-dev.txt   # only needed once; setup.sh/bat already does this
pytest
```

Tests run against an in-memory SQLite database, so they never touch your
real `wayfare.db`.

## Endpoints

### Auth (Phase 1)

| Method | Path            | Auth required | Purpose                              |
|--------|-----------------|---------------|---------------------------------------|
| POST   | `/auth/signup`  | no            | Create account, returns tokens + user |
| POST   | `/auth/login`   | no            | Log in, returns tokens + user (rate-limited, see below) |
| POST   | `/auth/refresh` | no (needs refresh token) | Exchange refresh token for new access token |
| POST   | `/auth/logout`  | no (needs refresh token) | Revoke a refresh token server-side |
| GET    | `/auth/me`      | yes (Bearer access token) | Get the logged-in user      |
| GET    | `/health`       | no            | Health check                          |

### Job applications (Phase 2)

Every route below requires `Authorization: Bearer <access_token>` and only
ever reads/writes the calling user's own applications.

| Method | Path                    | Purpose                                             |
|--------|-------------------------|------------------------------------------------------|
| POST   | `/applications`         | Create an application                                |
| GET    | `/applications`         | List your applications (optional `?status=` filter)  |
| GET    | `/applications/stats`   | Totals + per-status counts, for the Analytics tab     |
| GET    | `/applications/{id}`    | Get one application                                  |
| PUT    | `/applications/{id}`    | Update one or more fields (only sent fields change)   |
| DELETE | `/applications/{id}`    | Delete an application                                |

Status is one of `wishlist`, `applied`, `interviewing`, `offer`, `rejected`.

Fields on an application: `company`, `role`, `status`, `job_url` (optional),
`location` (optional), `notes` (optional), `applied_date` (optional, `YYYY-MM-DD`).

### Example: create an application

```bash
curl -X POST http://127.0.0.1:8000/applications \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"company":"Acme","role":"Backend Engineer","status":"applied","location":"Remote"}'
```

### Example: sign up

```bash
curl -X POST http://127.0.0.1:8000/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"full_name":"Ada Lovelace","email":"ada@example.com","password":"supersecret123"}'
```

Response:
```json
{
  "access_token": "...",
  "refresh_token": "...",
  "token_type": "bearer",
  "user": {"id": 1, "full_name": "Ada Lovelace", "email": "ada@example.com", "created_at": "..."}
}
```

Send the `access_token` on future requests as `Authorization: Bearer <token>`.
Access tokens expire in 30 minutes; use `/auth/refresh` with the `refresh_token`
(valid 30 days) to get a new one without asking the user to log in again.

## Config (env vars)

- `JWT_SECRET_KEY` — **set this in production**, the default is dev-only.
- `DATABASE_URL` — defaults to local SQLite file; point at Postgres/MySQL for prod.
- `ALLOWED_ORIGINS` — comma-separated list of frontend origins allowed to call
  this API (CORS). Defaults to `*` for local dev — restrict this in production.

## Wiring up the frontend

The real frontend lives in `../frontend` (a Vite + React app) and is already
fully wired to this API via `../frontend/src/api.js` — no extra setup needed
beyond `npm install && npm run dev` there, with `VITE_API_URL` pointing at
this server (see `../frontend/.env.example`).

`../frontend-legacy-static/wayfare-preview.html` is an earlier, static-HTML
prototype kept only for reference. It predates the API and isn't connected
to it — use the React app above instead.

## What's already tested

Signup, duplicate-email rejection (409), login, wrong-password rejection (401),
`/auth/me` with and without a token (200/401), token refresh, and weak-password
validation (422) — all verified against a running instance of this exact code.

## Hardening added so far

- **Login rate limiting**: 5 failed attempts per (IP, email) locks that pair
  out for 15 minutes (`429 Too Many Requests`). Implemented in-process in
  `rate_limit.py` — fine for a single server, but if you run multiple
  workers/instances each gets its own counters. Swap in a shared store
  (Redis, or the `slowapi` package) before relying on this at scale.
- **Refresh-token revocation**: `POST /auth/logout` with a refresh token
  adds its ID to a `revoked_tokens` table; `/auth/refresh` checks that
  table and rejects revoked tokens with `401`. Access tokens aren't
  individually revocable (they're short-lived by design, 30 min), but a
  revoked refresh token can no longer mint new ones.
- **CORS**: `allow_credentials` is now `False`. This API never uses cookies
  (auth is Bearer-token only), so credentials weren't needed — and
  browsers actually reject `allow_origins="*"` combined with
  `allow_credentials=True` anyway, which was a latent bug.
- **Startup warning**: the server now warns loudly on boot if it's still
  running with the default dev `JWT_SECRET_KEY`.

## Notes / still open

- Add email verification and password-reset flows.
- `revoked_tokens` rows aren't automatically pruned — add a periodic
  cleanup job (delete rows where `expires_at < now()`) if this runs long-term.
- Move `JWT_SECRET_KEY` to a real secrets manager in production.
- For multi-instance deployments, replace the in-memory rate limiter with
  a shared store.

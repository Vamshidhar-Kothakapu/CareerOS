import os
import uuid
import warnings
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal

from fastapi import Depends, FastAPI, File, HTTPException, Query, Request, Response, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from sqlalchemy import asc, desc, func, or_
from sqlalchemy.orm import Session

import auth
import models
import rate_limit
import schemas
from database import Base, engine, get_db

Base.metadata.create_all(bind=engine)

# `create_all` only creates missing tables — it never alters an existing one.
# For this SQLite dev setup we patch in newly-added columns by hand so an
# existing wayfare.db keeps working after a model change like this. (A real
# Postgres/prod setup would use an Alembic migration instead.)
with engine.connect() as _conn:
    _existing_cols = {row[1] for row in _conn.exec_driver_sql("PRAGMA table_info(job_applications)")}
    if "salary" not in _existing_cols:
        _conn.exec_driver_sql("ALTER TABLE job_applications ADD COLUMN salary VARCHAR")
        _conn.commit()

app = FastAPI(title="Wayfare Auth API", version="1.0.0")

if auth.SECRET_KEY == "dev-only-insecure-secret-change-me":
    warnings.warn(
        "JWT_SECRET_KEY is not set — using the built-in dev-only default. "
        "This is fine for local development, but you MUST set a real "
        "JWT_SECRET_KEY environment variable before deploying anywhere "
        "reachable outside your machine.",
        RuntimeWarning,
        stacklevel=1,
    )

# In dev, allow the static preview page (served from anywhere/file://) to call this API.
# Lock this down to your real frontend origin(s) before deploying.
#
# allow_credentials is False because this API is stateless-token auth (Bearer
# headers, not cookies) — we never need the browser to send credentials, and
# per the CORS spec, allow_origins="*" together with allow_credentials=True
# is actually rejected by browsers anyway.
ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "*").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Total-Count"],
)

# ------------------------------ Resume storage --------------------------------
# Uploaded resume files are kept on disk (not in the DB) — only their metadata
# lives in the `resumes` table. Swap this for S3/GCS in production by changing
# just the save/read/delete calls in the endpoints below.
RESUME_UPLOAD_DIR = Path(os.getenv("RESUME_UPLOAD_DIR", "./uploads/resumes"))
RESUME_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

RESUME_ALLOWED_CONTENT_TYPES = {
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}
RESUME_MAX_SIZE_BYTES = 10 * 1024 * 1024  # 10MB


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/auth/signup", response_model=schemas.TokenResponse, status_code=status.HTTP_201_CREATED)
def signup(payload: schemas.SignupRequest, db: Session = Depends(get_db)):
    existing = db.query(models.User).filter(models.User.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    user = models.User(
        full_name=payload.full_name,
        email=payload.email,
        hashed_password=auth.hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    return schemas.TokenResponse(
        access_token=auth.create_access_token(user.email),
        refresh_token=auth.create_refresh_token(user.email),
        user=user,
    )


@app.post("/auth/login", response_model=schemas.TokenResponse)
def login(payload: schemas.LoginRequest, request: Request, db: Session = Depends(get_db)):
    client_host = request.client.host if request.client else "unknown"
    rate_key = f"{client_host}:{payload.email.lower()}"
    rate_limit.check_rate_limit(rate_key)

    invalid_credentials = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect email or password"
    )

    user = db.query(models.User).filter(models.User.email == payload.email).first()
    if not user or not auth.verify_password(payload.password, user.hashed_password):
        rate_limit.record_failed_attempt(rate_key)
        raise invalid_credentials
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is disabled")

    rate_limit.reset_attempts(rate_key)

    return schemas.TokenResponse(
        access_token=auth.create_access_token(user.email),
        refresh_token=auth.create_refresh_token(user.email),
        user=user,
    )


@app.post("/auth/refresh", response_model=schemas.AccessTokenResponse)
def refresh(payload: schemas.RefreshRequest, db: Session = Depends(get_db)):
    token_payload = auth.decode_token(payload.refresh_token, expected_type="refresh")

    if auth.is_token_revoked(db, token_payload.get("jti")):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token has been revoked")

    email = token_payload.get("sub")
    user = db.query(models.User).filter(models.User.email == email).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")

    return schemas.AccessTokenResponse(access_token=auth.create_access_token(user.email))


@app.post("/auth/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(payload: schemas.RefreshRequest, db: Session = Depends(get_db)):
    """
    Revokes the given refresh token so it can no longer be exchanged for a
    new access token via /auth/refresh. The now-useless access token still
    naturally expires within 30 minutes on its own.

    Always succeeds (even for an already-invalid/expired token) so the
    client can treat "log out" as a fire-and-forget action.
    """
    try:
        token_payload = auth.decode_token(payload.refresh_token, expected_type="refresh")
    except HTTPException:
        return

    jti = token_payload.get("jti")
    exp_ts = token_payload.get("exp")
    if jti and exp_ts:
        expires_at = datetime.fromtimestamp(exp_ts, tz=timezone.utc)
        auth.revoke_token(db, jti, expires_at)


@app.get("/auth/me", response_model=schemas.UserOut)
def me(current_user: models.User = Depends(auth.get_current_user)):
    return current_user


# ============================== Applications ================================
# Phase 2: the actual job-application tracker. Every endpoint below is scoped
# to the authenticated user — nobody can read or modify another user's rows.

def _get_owned_application(
    db: Session, current_user: models.User, application_id: int
) -> models.JobApplication:
    application = (
        db.query(models.JobApplication)
        .filter(
            models.JobApplication.id == application_id,
            models.JobApplication.user_id == current_user.id,
        )
        .first()
    )
    if application is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")
    return application


@app.post(
    "/applications",
    response_model=schemas.ApplicationOut,
    status_code=status.HTTP_201_CREATED,
)
def create_application(
    payload: schemas.ApplicationCreate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    application = models.JobApplication(user_id=current_user.id, **payload.model_dump())
    db.add(application)
    db.commit()
    db.refresh(application)
    return application


# Whitelisted so ?sort_by= can never be used to sort on an arbitrary/unindexed
# column or leak schema internals via an error message.
_SORTABLE_COLUMNS = {
    "created_at": models.JobApplication.created_at,
    "updated_at": models.JobApplication.updated_at,
    "applied_date": models.JobApplication.applied_date,
    "company": models.JobApplication.company,
    "role": models.JobApplication.role,
    "status": models.JobApplication.status,
}


@app.get("/applications", response_model=list[schemas.ApplicationOut])
def list_applications(
    response: Response,
    status_filter: str | None = Query(default=None, alias="status"),
    q: str | None = Query(default=None, max_length=200, description="Search company, role, or location"),
    sort_by: Literal["created_at", "updated_at", "applied_date", "company", "role", "status"] = "created_at",
    sort_dir: Literal["asc", "desc"] = "desc",
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    """
    Backward compatible: with no query params this behaves exactly as before
    (all of the caller's applications, newest first). q/sort/page are additive.

    Total match count (pre-pagination) is returned in the X-Total-Count
    response header so clients can build pagination controls without a
    second round trip.
    """
    query = db.query(models.JobApplication).filter(models.JobApplication.user_id == current_user.id)

    if status_filter:
        query = query.filter(models.JobApplication.status == status_filter)

    if q:
        like = f"%{q.strip()}%"
        query = query.filter(
            or_(
                models.JobApplication.company.ilike(like),
                models.JobApplication.role.ilike(like),
                models.JobApplication.location.ilike(like),
            )
        )

    total = query.count()
    response.headers["X-Total-Count"] = str(total)

    sort_column = _SORTABLE_COLUMNS[sort_by]
    direction = asc if sort_dir == "asc" else desc
    # Secondary sort by id keeps pagination stable when the primary column
    # has duplicate values (e.g. many rows with the same status).
    query = query.order_by(direction(sort_column), models.JobApplication.id.desc())

    return query.offset((page - 1) * page_size).limit(page_size).all()


# Registered before /applications/{application_id} so "stats" is never
# swallowed by the int-typed path parameter below.
@app.get("/applications/stats", response_model=schemas.ApplicationStats)
def application_stats(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(models.JobApplication.status, func.count(models.JobApplication.id))
        .filter(models.JobApplication.user_id == current_user.id)
        .group_by(models.JobApplication.status)
        .all()
    )
    by_status = {s: c for s, c in rows}
    for key in models.APPLICATION_STATUSES:
        by_status.setdefault(key, 0)
    return schemas.ApplicationStats(total=sum(by_status.values()), by_status=by_status)


@app.get("/applications/{application_id}", response_model=schemas.ApplicationOut)
def get_application(
    application_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    return _get_owned_application(db, current_user, application_id)


@app.put("/applications/{application_id}", response_model=schemas.ApplicationOut)
def update_application(
    application_id: int,
    payload: schemas.ApplicationUpdate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    application = _get_owned_application(db, current_user, application_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(application, field, value)
    db.commit()
    db.refresh(application)
    return application


@app.delete("/applications/{application_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_application(
    application_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    application = _get_owned_application(db, current_user, application_id)
    db.delete(application)
    db.commit()


# ================================== Resumes ===================================
# Upload, list, download, and delete resume files. Every endpoint is scoped to
# the authenticated user, same as /applications above.

def _get_owned_resume(
    db: Session, current_user: models.User, resume_id: int
) -> models.Resume:
    resume = (
        db.query(models.Resume)
        .filter(models.Resume.id == resume_id, models.Resume.user_id == current_user.id)
        .first()
    )
    if resume is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found")
    return resume


@app.post(
    "/resumes",
    response_model=schemas.ResumeOut,
    status_code=status.HTTP_201_CREATED,
)
async def upload_resume(
    file: UploadFile = File(...),
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    if file.content_type not in RESUME_ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Resumes must be a PDF or Word document (.pdf, .doc, .docx).",
        )

    contents = await file.read()
    if len(contents) > RESUME_MAX_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Resume must be 10MB or smaller.",
        )

    # Stored filename is a random UUID (+ the original extension) so two users
    # uploading "resume.pdf" never collide and nothing guessable ends up in
    # the URL/disk path.
    suffix = Path(file.filename or "").suffix
    stored_filename = f"{uuid.uuid4().hex}{suffix}"
    dest_path = RESUME_UPLOAD_DIR / stored_filename
    dest_path.write_bytes(contents)

    resume = models.Resume(
        user_id=current_user.id,
        original_filename=file.filename or "resume",
        stored_filename=stored_filename,
        content_type=file.content_type,
        size_bytes=len(contents),
    )
    db.add(resume)
    db.commit()
    db.refresh(resume)
    return resume


@app.get("/resumes", response_model=list[schemas.ResumeOut])
def list_resumes(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(models.Resume)
        .filter(models.Resume.user_id == current_user.id)
        .order_by(models.Resume.uploaded_at.desc())
        .all()
    )


@app.get("/resumes/{resume_id}/download")
def download_resume(
    resume_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    resume = _get_owned_resume(db, current_user, resume_id)
    file_path = RESUME_UPLOAD_DIR / resume.stored_filename
    if not file_path.exists():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File is missing on the server")
    return FileResponse(
        path=file_path,
        media_type=resume.content_type or "application/octet-stream",
        filename=resume.original_filename,
    )


@app.delete("/resumes/{resume_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_resume(
    resume_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    resume = _get_owned_resume(db, current_user, resume_id)
    file_path = RESUME_UPLOAD_DIR / resume.stored_filename
    file_path.unlink(missing_ok=True)
    db.delete(resume)
    db.commit()

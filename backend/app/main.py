import asyncio
import mimetypes
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from .config import get_settings
from .controllers.auth_controller import AuthController
from .database import init_db, list_models, resolve_upload_dir
from .routes.admin_audit_logs_router import router as admin_audit_logs_router
from .routes.admin_users_router import router as admin_users_router
from .routes.auth_router import limiter, router as auth_router
from .routes.boxes_router import router as boxes_router
from .routes.iqc_router import router as iqc_router
from .routes.materials_router import router as materials_router
from .routes.models_router import router as models_router
from .routes.pieces_router import router as pieces_router
from .routes.reports_router import router as reports_router
from .routes.specs_router import router as specs_router
from .services.nestor_pattern_sync import nestor_sync_watcher_loop

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    AuthController().ensure_initial_admin()
    stop_event = asyncio.Event()
    watcher_task = asyncio.create_task(nestor_sync_watcher_loop(stop_event))
    try:
        yield
    finally:
        stop_event.set()
        try:
            await asyncio.wait_for(watcher_task, timeout=3.0)
        except Exception:
            watcher_task.cancel()


app = FastAPI(title="Inspecto Platform API", version="3.0.0", lifespan=lifespan)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.get_cors_origins(),
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    return response


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "service": "inspecto-api",
        "authEnabled": True,
        "modelsCount": len(list_models()),
    }


@app.get("/api/v1/media/{file_path:path}")
def serve_uploaded_media(file_path: str, download: str | None = None):
    """Safely serve uploaded product/material images and brochure PDFs with strict path-traversal containment."""
    upload_root = resolve_upload_dir()
    normalized = (file_path or "").replace("\\", "/").lstrip("/")
    if not normalized or ".." in normalized.split("/"):
        raise HTTPException(status_code=400, detail="Invalid media path")
    candidate = (upload_root / normalized).resolve()
    root_str = str(upload_root) + os.sep
    if not str(candidate).startswith(root_str) or not candidate.is_file():
        raise HTTPException(status_code=404, detail="Media file not found")
    media_type, _ = mimetypes.guess_type(str(candidate))
    if candidate.suffix.lower() == ".svg":
        media_type = "image/svg+xml"
    if media_type not in ("image/jpeg", "image/png", "image/webp", "application/pdf", "image/svg+xml"):
        raise HTTPException(status_code=403, detail="Unsupported media type")
    headers = {
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
    }
    if media_type == "image/svg+xml":
        headers["Content-Security-Policy"] = "default-src 'none'; style-src 'unsafe-inline'; img-src data:"
    if download:
        safe_name = "".join(c for c in download if c.isalnum() or c in (" ", ".", "_", "-")).strip() or candidate.name
        headers["Content-Disposition"] = f'attachment; filename="{safe_name}"'
    elif media_type == "application/pdf":
        headers["Content-Disposition"] = f'inline; filename="{candidate.name}"'
    return FileResponse(
        path=str(candidate),
        media_type=media_type,
        headers=headers,
    )


# 1. Public Auth Routes (/me and /change-password enforce get_current_user)
app.include_router(auth_router)

# 2. Admin-Only Routes (enforces require_admin at router level)
app.include_router(admin_users_router)
app.include_router(admin_audit_logs_router)

# 3. Protected Feature Routers (enforce get_current_user + granular permissions)
app.include_router(specs_router)
app.include_router(iqc_router)
app.include_router(models_router)
app.include_router(materials_router)
app.include_router(boxes_router)
app.include_router(pieces_router)
app.include_router(reports_router)

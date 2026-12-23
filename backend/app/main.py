from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from .config import get_settings
from .controllers.auth_controller import AuthController
from .database import init_db, list_models
from .routes.admin_audit_logs_router import router as admin_audit_logs_router
from .routes.admin_users_router import router as admin_users_router
from .routes.auth_router import limiter, router as auth_router
from .routes.boxes_router import router as boxes_router
from .routes.materials_router import router as materials_router
from .routes.models_router import router as models_router
from .routes.pieces_router import router as pieces_router
from .routes.reports_router import router as reports_router

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    AuthController().ensure_initial_admin()
    yield


app = FastAPI(title="Inspecto QC API", version="2.0.0", lifespan=lifespan)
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


# 1. Public Auth Routes (/me and /change-password enforce get_current_user)
app.include_router(auth_router)

# 2. Admin-Only Routes (enforces require_admin at router level)
app.include_router(admin_users_router)
app.include_router(admin_audit_logs_router)

# 3. Protected Feature Routers (enforce get_current_user + granular permissions)
app.include_router(models_router)
app.include_router(materials_router)
app.include_router(boxes_router)
app.include_router(pieces_router)
app.include_router(reports_router)

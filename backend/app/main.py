from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from .config import get_settings
from .database import init_db, list_models
from .routes.boxes_router import router as boxes_router
from .routes.materials_router import router as materials_router
from .routes.models_router import router as models_router
from .routes.pieces_router import router as pieces_router
from .routes.reports_router import router as reports_router

settings = get_settings()

app = FastAPI(title="Inspecto QC API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.get_cors_origins(),
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    return response


@app.on_event("startup")
def on_startup():
    init_db()


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "service": "inspecto-api",
        "modelsCount": len(list_models()),
    }


app.include_router(models_router)
app.include_router(materials_router)
app.include_router(boxes_router)
app.include_router(pieces_router)
app.include_router(reports_router)

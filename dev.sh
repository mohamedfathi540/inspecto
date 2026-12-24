#!/usr/bin/env bash
if [ -z "${BASH_VERSION:-}" ]; then
  exec bash "$0" "$@"
fi
set -euo pipefail

# ---------------------------------------------------------------------------
# Inspecto — Hybrid Background Development Environment
#   Docker     : Nginx reverse proxy (inspecto_nginx_dev on :8086)
#   Local Host : FastAPI backend (:8006), static frontend server (:5186)
# Isolated from Nestor (:8085/:8005/:5185) and RxTract.
# ---------------------------------------------------------------------------
export COMPOSE_PROJECT_NAME="inspecto"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$SCRIPT_DIR/backend"
FRONTEND_DIR="$SCRIPT_DIR/frontend"
COMPOSE_FILE="$SCRIPT_DIR/Docker/docker-compose.dev.yml"
ENV_FILE="$SCRIPT_DIR/.env"
ENV_EXAMPLE="$SCRIPT_DIR/.env.example"

PID_DIR="/tmp/inspecto"
LOG_DIR="/tmp/inspecto/logs"
BACKEND_PID="$PID_DIR/backend.pid"
FRONTEND_PID="$PID_DIR/frontend.pid"

PORT_BACKEND="${PORT_BACKEND:-8006}"
PORT_FRONTEND="${PORT_FRONTEND:-5186}"
PORT_NGINX="${PORT_NGINX:-8086}"
DEV_BIND_HOST="${DEV_BIND_HOST:-0.0.0.0}"

mkdir -p "$PID_DIR" "$LOG_DIR" "$BACKEND_DIR/data"

if [ ! -f "$ENV_FILE" ] && [ -f "$ENV_EXAMPLE" ]; then
  cp "$ENV_EXAMPLE" "$ENV_FILE"
fi

export DB_PATH="${DB_PATH:-$BACKEND_DIR/data/inspecto.db}"
export UPLOAD_DIR="${UPLOAD_DIR:-$BACKEND_DIR/data/uploads}"
export CORS_ORIGINS="${CORS_ORIGINS:-http://localhost:${PORT_NGINX},http://localhost:${PORT_FRONTEND},http://127.0.0.1:${PORT_NGINX},http://127.0.0.1:${PORT_FRONTEND}}"

# Clean up prior dev processes
for f in "$BACKEND_PID" "$FRONTEND_PID"; do
  if [ -f "$f" ]; then
    pid="$(tr -d '[:space:]' < "$f" || true)"
    [ -n "$pid" ] && kill "$pid" 2>/dev/null || true
    rm -f "$f"
  fi
done

echo "==> 1/4 Starting Docker Nginx gateway (inspecto_nginx_dev on :${PORT_NGINX})..."
PORT_NGINX="$PORT_NGINX" docker compose -f "$COMPOSE_FILE" up -d --force-recreate --remove-orphans

echo "==> 2/4 Preparing Python virtual environment & SQLite DB..."
VENV_DIR="$BACKEND_DIR/.venv"
VENV_PY="$VENV_DIR/bin/python"
if [ ! -x "$VENV_PY" ]; then
  python3 -m venv "$VENV_DIR"
fi
if ! "$VENV_PY" -c "import fastapi, uvicorn, openpyxl" >/dev/null 2>&1; then
  "$VENV_PY" -m pip install -r "$BACKEND_DIR/requirements.txt"
fi
(cd "$BACKEND_DIR" && "$VENV_PY" -c "from app.database import init_db; init_db()")

echo "==> 3/4 Starting FastAPI backend on :${PORT_BACKEND}..."
(
  cd "$BACKEND_DIR"
  nohup "$VENV_DIR/bin/uvicorn" app.main:app --host "$DEV_BIND_HOST" --port "$PORT_BACKEND" --reload --reload-dir "$BACKEND_DIR/app" </dev/null > "$LOG_DIR/backend.log" 2>&1 &
  echo "$!" > "$BACKEND_PID"
)

echo "==> 4/4 Starting Vite React frontend dev server on :${PORT_FRONTEND}..."
if [ ! -d "$FRONTEND_DIR/node_modules" ]; then
  (cd "$FRONTEND_DIR" && npm install --no-audit --no-fund)
fi
(
  cd "$FRONTEND_DIR"
  nohup ./node_modules/.bin/vite --host "$DEV_BIND_HOST" --port "$PORT_FRONTEND" --strictPort </dev/null > "$LOG_DIR/frontend.log" 2>&1 &
  echo "$!" > "$FRONTEND_PID"
)

sleep 2
cat <<EOF

======================================================================
  Inspecto Hybrid Dev Environment is RUNNING
======================================================================
  App (Nginx Gateway) : http://localhost:${PORT_NGINX}
  Backend API         : http://localhost:${PORT_BACKEND}
  API Swagger Docs    : http://localhost:${PORT_NGINX}/docs
  SQLite Database     : ${DB_PATH}
  Logs                : ${LOG_DIR}/*.log
  Stop everything     : ./dev-stop.sh
======================================================================
EOF

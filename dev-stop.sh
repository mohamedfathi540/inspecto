#!/usr/bin/env bash
if [ -z "${BASH_VERSION:-}" ]; then
  exec bash "$0" "$@"
fi
set -euo pipefail

export COMPOSE_PROJECT_NAME="inspecto"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMPOSE_FILE="$SCRIPT_DIR/Docker/docker-compose.dev.yml"
PID_DIR="/tmp/inspecto"

for f in "$PID_DIR/backend.pid" "$PID_DIR/frontend.pid"; do
  if [ -f "$f" ]; then
    pid="$(tr -d '[:space:]' < "$f" || true)"
    [ -n "$pid" ] && kill "$pid" 2>/dev/null || true
    rm -f "$f"
  fi
done

if command -v docker >/dev/null 2>&1 && [ -f "$COMPOSE_FILE" ]; then
  docker compose -f "$COMPOSE_FILE" down --remove-orphans 2>/dev/null || true
fi

rm -rf "$PID_DIR"
echo "Inspecto dev environment stopped cleanly."

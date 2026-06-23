#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

echo "==> Building API and worker images..."
docker compose -f docker/e2e-compose.yml build

echo "==> Starting E2E stack (Postgres :5433, Redis :6380, API :3000)..."
docker compose -f docker/e2e-compose.yml up -d

echo "==> Waiting for API health..."
for i in {1..60}; do
  if curl -sf http://localhost:3000/health >/dev/null 2>&1; then
    echo "==> API is healthy"
    curl -s http://localhost:3000/health | head -c 200
    echo ""
    echo ""
    echo "E2E backend ready."
    echo "  API:      http://localhost:3000"
    echo "  Postgres: localhost:5433 (db: opensub_haven_e2e)"
    echo "  Redis:    localhost:6380"
    echo ""
    echo "Next steps:"
    echo "  1. cd apps/sample-app && npm install"
    echo "  2. npx expo run:android   # or run:ios"
    echo "  3. maestro test .maestro/android   # or .maestro/ios"
    exit 0
  fi
  sleep 2
done

echo "ERROR: API did not become healthy in time."
docker compose -f docker/e2e-compose.yml logs api --tail 50
exit 1

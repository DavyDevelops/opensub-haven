#!/usr/bin/env bash
# Start only Postgres + Redis for E2E, run API/worker locally (faster iteration).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

docker compose -f docker/e2e-compose.yml up -d postgres redis

export DATABASE_URL="postgresql://opensub:opensub@localhost:5433/opensub_haven_e2e"
export REDIS_URL="redis://localhost:6380"
export E2E_MOCK_STORES="true"

echo "==> Pushing schema and seeding E2E data..."
npm run db:push
npm run db:seed:e2e

echo ""
echo "Local E2E infra ready. Start API and worker in separate terminals:"
echo "  export DATABASE_URL=$DATABASE_URL"
echo "  export REDIS_URL=$REDIS_URL"
echo "  export E2E_MOCK_STORES=true"
echo "  npm run dev --workspace=@opensub-haven/api"
echo "  npm run dev --workspace=@opensub-haven/worker"

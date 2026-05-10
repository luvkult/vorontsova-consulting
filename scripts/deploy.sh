#!/usr/bin/env sh
# Usage on the VPS:
#   cd /opt/vika && ./scripts/deploy.sh
#
# Pulls latest, rebuilds containers, applies schema, reloads nginx.
# Idempotent — safe to re-run.

set -eu

cd "$(dirname "$0")/.."

echo "▶ git pull"
git fetch --depth 1 origin main
git reset --hard origin/main

echo "▶ docker build + up"
docker compose -f docker-compose.prod.yml up -d --build

echo "▶ wait for postgres healthy"
i=0
until docker compose -f docker-compose.prod.yml exec -T postgres pg_isready -U "${POSTGRES_USER:-vika}" >/dev/null 2>&1; do
    i=$((i + 1))
    [ "$i" -gt 30 ] && { echo "✘ postgres not ready after 60s"; exit 1; }
    sleep 2
done

echo "▶ apply schema (db push) + seed"
docker compose -f docker-compose.prod.yml run --rm migrate

echo "▶ healthcheck"
sleep 4
HC="$(curl -fsS http://127.0.0.1:3001/api/health || true)"
case "$HC" in
    *'"ok":true'*) echo "✔ app healthy: $HC" ;;
    *) echo "✘ healthcheck failed: $HC"; exit 1 ;;
esac

echo "▶ nginx reload (config may have changed)"
sudo nginx -t && sudo systemctl reload nginx || echo "⚠ nginx reload skipped (run manually if config changed)"

echo "✔ deploy done."

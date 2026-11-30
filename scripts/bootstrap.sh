#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose up --build --wait
docker compose exec -T api python manage.py seed_demo

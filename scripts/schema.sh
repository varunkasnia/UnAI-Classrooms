#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
"${PRACTICX_PYTHON:-python3}" apps/api/manage.py spectacular --file docs/openapi.yaml --validate
npm exec -w @practicx/web -- openapi-typescript ../../docs/openapi.yaml -o app/openapi.d.ts

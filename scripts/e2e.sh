#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
studio_tmp="$(mktemp -d /tmp/practicx-browser.XXXXXX)"
studio_api_port="${PRACTICX_API_PORT:-8100}"
studio_web_port="${PRACTICX_WEB_PORT:-3100}"
studio_python="${PRACTICX_PYTHON:-python3}"
studio_web_mode="${PRACTICX_BROWSER_MODE:-dev}"
studio_api_pid=""
studio_web_pid=""
cleanup() {
  for process in "$studio_api_pid" "$studio_web_pid"; do
    if [[ -n "$process" ]]; then
      kill "$process" 2>/dev/null || true
      wait "$process" 2>/dev/null || true
    fi
  done
}
trap cleanup EXIT
export POSTGRES_HOST="" PRACTICX_ENV=local
export PRACTICX_SQLITE_PATH="$studio_tmp/db.sqlite3"
export PRACTICX_TEST_URL="http://127.0.0.1:$studio_web_port"
export PRACTICX_TEST_FOUNDER="playwright-founder"
export PRACTICX_TEST_FOUNDER_PASSWORD
PRACTICX_TEST_FOUNDER_PASSWORD="$("$studio_python" -c 'from secrets import token_urlsafe; print(token_urlsafe(24)+"A7!")')"
export DJANGO_CSRF_TRUSTED_ORIGINS="$PRACTICX_TEST_URL"
if [[ "${PRACTICX_HOSTED_E2E:-0}" == "1" ]]; then
  unset DEV_API_ORIGIN
  export PRACTICX_API_ORIGIN="http://127.0.0.1:$studio_api_port"
  export PRACTICX_PROXY_SECRET
  PRACTICX_PROXY_SECRET="$("$studio_python" -c 'from secrets import token_hex; print(token_hex(32))')"
  cat >"$studio_tmp/hosted_test_settings.py" <<'SETTINGS'
from config.settings import *
HOSTED = True
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SETTINGS
  export PYTHONPATH="$studio_tmp${PYTHONPATH:+:$PYTHONPATH}"
  export DJANGO_SETTINGS_MODULE=hosted_test_settings
else
  export DEV_API_ORIGIN="http://127.0.0.1:$studio_api_port"
fi
if [[ "$studio_web_mode" == "production" ]]; then
  npm run build
  studio_web_mode=start
fi
"$studio_python" apps/api/manage.py migrate --noinput >/dev/null
"$studio_python" apps/api/manage.py seed_catalog
printf '%s\n' "$PRACTICX_TEST_FOUNDER_PASSWORD" | "$studio_python" apps/api/manage.py create_founder "$PRACTICX_TEST_FOUNDER" --password-stdin
"$studio_python" apps/api/manage.py runserver "127.0.0.1:$studio_api_port" --noreload >"$studio_tmp/api.log" 2>&1 &
studio_api_pid="$!"
(
  cd apps/web
  exec ../../node_modules/.bin/next "$studio_web_mode" --hostname 127.0.0.1 --port "$studio_web_port"
) >"$studio_tmp/web.log" 2>&1 &
studio_web_pid="$!"
for i in {1..35}; do
  if curl -fsS "$PRACTICX_TEST_URL/api/v1/session/" >/dev/null 2>&1; then
    break
  fi
  if ! kill -0 "$studio_api_pid" "$studio_web_pid" 2>/dev/null || [[ "$i" == 35 ]]; then
    printf 'Studio services failed to start. See %s.\n' "$studio_tmp" >&2
    exit 1
  fi
  sleep 1
done
if [[ "${PRACTICX_HOSTED_E2E:-0}" == "1" ]]; then
  [[ "$(curl -sS -o /dev/null -w '%{http_code}' "$PRACTICX_API_ORIGIN/api/v1/session/")" == "403" ]]
  curl -fsS -D - -o /dev/null "$PRACTICX_TEST_URL/api/v1/session/" |
    awk 'tolower($0) ~ /^set-cookie: csrftoken=.*; httponly.*; secure/ {passed=1} END {exit !passed}'
fi
npm exec -w @practicx/web -- playwright test --workers=1 "$@"

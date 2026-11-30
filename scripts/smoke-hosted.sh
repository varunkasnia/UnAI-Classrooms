#!/usr/bin/env bash
set -euo pipefail
origin="${1:?Pass a Vercel HTTPS origin}"
[[ "$origin" =~ ^https://[a-zA-Z0-9.-]+/?$ ]]
origin="${origin%/}"
args=(--fail --silent --show-error --max-time 20 --retry 3 --retry-delay 2)
if [[ -n "${VERCEL_AUTOMATION_BYPASS_SECRET:-}" ]]; then
  args+=(-H "x-vercel-protection-bypass: $VERCEL_AUTOMATION_BYPASS_SECRET")
fi
curl "${args[@]}" "$origin/login" | awk '/Sign in to PracticX/{ok=1} END{exit !ok}'
curl "${args[@]}" "$origin/api/v1/catalog/" | jq -e '
  [.chapters[].number] == [range(1;16)] and
  [.chapters[] | select(.status=="active") | .number] == [1]
' >/dev/null
curl "${args[@]}" -D - -o /dev/null "$origin/api/v1/session/" | awk '
  tolower($0) ~ /^set-cookie: csrftoken=/ {
    value=tolower($0)
    if (value ~ /; secure/ && value ~ /; httponly/) cookie=1
  }
  tolower($0) ~ /^cache-control:/ {
    if (tolower($0) ~ /private/ && tolower($0) ~ /no-store/) cache=1
  }
  END {exit !(cookie && cache)}'
printf 'Hosted login, curriculum, secure CSRF cookie and private cache policy checked.\n'

#!/usr/bin/env bash
set -euo pipefail

: "${RENDER_API_KEY:?Set the Render API key in GitHub Actions secrets}"
: "${RENDER_SERVICE_ID:?Set the Render web service ID in GitHub Actions variables}"
: "${GITHUB_SHA:?GitHub commit SHA is required}"

[[ "$RENDER_SERVICE_ID" =~ ^srv-[a-z0-9]+$ && "$GITHUB_SHA" =~ ^[a-f0-9]{40}$ ]]
api="https://api.render.com/v1/services/$RENDER_SERVICE_ID/deploys"
payload="$(jq -nc --arg sha "$GITHUB_SHA" '{commitId:$sha}')"
# Never automatically retry a deploy creation POST.
deploy="$(curl --fail --silent --show-error --max-time 30 -X POST "$api"   -H "Authorization: Bearer $RENDER_API_KEY" -H 'Content-Type: application/json'   --data "$payload" | jq -er '.id // .deploy.id | select(type=="string")')"
[[ "$deploy" =~ ^dep-[a-z0-9]+$ ]]
for attempt in {1..90}; do
  release="$(curl --fail --silent --show-error --max-time 15 --retry 2 "$api/$deploy"     -H "Authorization: Bearer $RENDER_API_KEY")"
  status="$(jq -er '.status // .deploy.status' <<<"$release")"
  case "$status" in
    live)
      [[ "$(jq -er '.commit.id // .deploy.commit.id' <<<"$release")" == "$GITHUB_SHA" ]]
      printf 'Render deployment %s is live.\n' "$deploy"
      exit 0
      ;;
    *_failed|canceled|cancelled|deactivated) printf 'Render deployment %s ended with %s.\n' "$deploy" "$status" >&2; exit 1 ;;
  esac
  sleep 10
done
printf 'Timed out waiting for Render deployment %s. Check its dashboard.\n' "$deploy" >&2
exit 1

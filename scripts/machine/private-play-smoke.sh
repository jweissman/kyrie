#!/usr/bin/env bash
# Exercise a local disposable container and a fresh named volume. No Fly account, production sessions or live DM.
set -euo pipefail
set +x
umask 077
trial="kyrie-rehearsal-$(openssl rand -hex 8)"
export KYRIE_DM_TOKEN="$(openssl rand -hex 32)"
docker volume create "$trial" >/dev/null
kyrie_rehearsal_cleanup() {
  docker rm -f "$trial" >/dev/null 2>&1 || true
  docker volume rm "$trial" >/dev/null
}
trap kyrie_rehearsal_cleanup EXIT
docker run -d --name "$trial" -v "$trial:/data" -e KYRIE_DM_TOKEN -p 127.0.0.1::3000 kyrie-play:review >/dev/null
base="http://$(docker port "$trial" 3000/tcp)"
kyrie_rehearsal_ready() {
  curl --retry 30 --retry-delay 2 --retry-all-errors -fsS "$base/readyz" | jq -e '.status=="ready"'
  curl -fsS "$base/healthz" | jq -e '.status=="ok"'
  test "$(curl -s -o /dev/null -w '%{http_code}' -X POST "$base/mcp")" = 401
}
kyrie_rehearsal_request() {
  printf 'Authorization: Bearer %s\n' "$KYRIE_DM_TOKEN" |
    curl --max-time 140 --fail-with-body -sS -H @- -H 'Content-Type: application/json' -d "$2" "$base/v1/$1" |
    jq -ce 'select(.ok) | .result'
}
kyrie_rehearsal_ready
kyrie_rehearsal_request capabilities '{}' | jq -e '.build'
declare -A records
for room in merrow halcyon; do
  module=the-long-man
  if [ "$room" = halcyon ]; then module=tethys; fi
  session="$(jq -cn --arg r "$room" '{sessionId:$r}')"
  start="$(jq -c --arg m "$module" '.+{seed:.sessionId,campaign:("data/campaigns/"+$m+".campaign.json")}' <<<"$session")"
  kyrie_rehearsal_request start_session "$start" | jq -e '.manifest.moduleDigest'
  move="$(kyrie_rehearsal_request available_actions "$session" |
    jq -er '[.actions[]|select(.id=="wait")]|first|.id')"
  command="$(jq -c --arg a "$move" '.+{actionId:$a,requestId:"trial",expectedRevision:0}' <<<"$session")"
  kyrie_rehearsal_request command "$command" | jq -e '(.pending|not) and .revision==1'
  kyrie_rehearsal_request checkpoint "$session" | jq -e '.revision==1'
  records[$room]="$(kyrie_rehearsal_request history "$session" | jq -cS '.receipts')"
  jq -e 'length==1 and .[0].digest!=null' <<<"${records[$room]}"
done
docker restart "$trial" >/dev/null
base="http://$(docker port "$trial" 3000/tcp)"
kyrie_rehearsal_ready
for room in merrow halcyon; do
  session="$(jq -cn --arg r "$room" '{sessionId:$r}')"
  kyrie_rehearsal_request resume_session "$session" | jq -e '.session.revision==1'
  test "${records[$room]}" = "$(kyrie_rehearsal_request history "$session" | jq -cS '.receipts')"
  kyrie_rehearsal_request teleplay "$session" | jq -e '.scenes[0].receipt=="trial"'
  echo "Restored $room"
done

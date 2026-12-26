#!/usr/bin/env bash
# Run an invited table on loopback. This script never changes tailnet policy, publishes a URL or prints a key.
set -euo pipefail
set +x
umask 077
cd "$(dirname "$0")/../.." || exit 1
state="${KYRIE_TABLE_DIR:-${XDG_STATE_HOME:-$HOME/.local/state}/kyrie/merrow}"
url="${KYRIE_URL:-http://127.0.0.1:3000}"
mode="${1:-help}"
if [ "$#" -gt 0 ]; then shift; fi
kyrie_evening_secret() {
  # Reuse keys across restarts. Never replace an unreadable or truncated key.
  if [ ! -e "$1" ]; then (set -C; openssl rand -hex 32 > "$1"); fi
  grep -Eq '^[0-9a-f]{64}$' "$1" || { echo 'Invalid local credential' >&2; exit 1; }
}
kyrie_evening_client() {
  export KYRIE_URL="$url" KYRIE_TOKEN
  KYRIE_TOKEN="$(cat "$1")"
  shift
  exec bun --config=/dev/null src/cli/remote-play.ts "$@"
}
case "$mode" in
  host)
    mkdir -p "$state"
    chmod 700 "$state"
    kyrie_evening_secret "$state/host.key"
    kyrie_evening_secret "$state/player.key"
    # The invited seat controls only the shared company in merrow. Clear inherited global play access.
    unset KYRIE_PLAYER_TOKEN
    export KYRIE_DM_TOKEN KYRIE_SEATS
    KYRIE_DM_TOKEN="$(cat "$state/host.key")"
    KYRIE_SEATS="$(printf '[{"principal":"guest","role":"player","sessionId":"merrow","token":"%s"}]' "$(cat "$state/player.key")")"
    printf 'Private table on 127.0.0.1:3000. Guest credential file %s/player.key\n' "$state"
    exec bun bin/kyrie serve --http --host 127.0.0.1 --port 3000 --data "$state/sessions"
    ;;
  start)
    kyrie_evening_client "$state/host.key" --mcp start_session \
      '{"sessionId":"merrow","name":"Reed Lanterns","campaign":"data/campaigns/the-long-man.campaign.json","seed":"rain","situation":{"id":"merrow_relief","pressure":"lean"}}'
    ;;
  dm) kyrie_evening_client "$state/host.key" "$@" ;;
  player) kyrie_evening_client "${KYRIE_PLAYER_FILE:-$state/player.key}" "$@" ;;
  *) echo 'Use host, start, dm [--mcp] <operation> [JSON], or player [--mcp] <operation> [JSON].' >&2; exit 2 ;;
esac

#!/bin/bash
# Run a heavy command (a suite, a world walk, the page build) without exhausting the machine. On the lead's WSL
# (19 GB, 8 GB swap) at most three run at once (three slots, 5 GB each), each under a memory ceiling, so a runaway run
# is killed (exit 137) instead of hanging WSL (25 November: twice). A waiting run takes whichever slot frees first,
# but a landing's gate (KYRIE_HEAVY_FIRST=1, set by gate.sh) goes before them all: while one waits, no other run takes a
# slot (28 December: a gate had waited a quarter of an hour behind six builders' runs, each slot lost to a later one).
# Where there is no lock directory or no systemd-run (a cloud builder, CI), the command simply runs: one builder alone
# on its machine needs no lock.
#   scripts/machine/heavy.sh bun run test:small
# KYRIE_HEAVY_MAX overrides the ceiling; KYRIE_HEAVY_LOCKS the lock directory (default /var/tmp/kyrie).
locks=${KYRIE_HEAVY_LOCKS:-/var/tmp/kyrie}
# Already inside a slot (a check run through heavy.sh that runs its own suite through it): run here, not in a second
# slot, which three such runs would wait on for ever.
if [ -n "${KYRIE_HEAVY_HELD:-}" ]; then exec "$@"; fi
if [ ! -d "$locks" ] || ! command -v systemd-run > /dev/null || ! command -v flock > /dev/null; then exec "$@"; fi
# The gate's turn is a lock held while it waits, let go with its slot taken or its process ended.
first=$locks/heavy.first.lock
[ "${KYRIE_HEAVY_FIRST:-0}" = 0 ] && KYRIE_HEAVY_FIRST=
if [ -n "${KYRIE_HEAVY_FIRST:-}" ]; then exec 9>"$first"; flock 9; fi
while :; do
  if [ -z "${KYRIE_HEAVY_FIRST:-}" ] && ! flock -n "$first" true; then sleep 5; continue; fi
  for slot in 0 1 2; do
    exec 8>"$locks/heavy$([ $slot = 0 ] && echo "" || echo ".$slot").lock"
    flock -n 8 && break 2
    exec 8>&-
  done
  sleep 5
done
exec 9>&-
export KYRIE_HEAVY_HELD=1
# No user session (WSL restarted with no login: /run/user/$UID absent), so no bus for the ceiling: the lock still
# holds the machine one heavy run at a time, and the run goes on without its ceiling, said once on stderr.
if ! systemctl --user show-environment > /dev/null 2>&1; then
  echo "heavy.sh: no user bus, run under the lock without its memory ceiling (sudo loginctl enable-linger $USER)" >&2
  exec "$@"
fi
exec systemd-run --user --scope -q -p MemoryMax="${KYRIE_HEAVY_MAX:-5G}" -p MemorySwapMax=1G -- "$@"

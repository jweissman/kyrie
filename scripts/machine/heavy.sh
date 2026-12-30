#!/bin/bash
# Run a heavy command (a suite, a world walk, the page build) without exhausting the machine. On the lead's WSL
# (19 GB, 8 GB swap) at most three run at once (three slots, 5 GB each), each under a memory ceiling, so a runaway run
# is killed (exit 137) instead of hanging WSL (25 November: twice). A waiting run takes whichever slot frees first,
# but a landing's gate (KYRIE_HEAVY_FIRST=1, set by gate.sh) goes before them all: while one waits, no other run takes a
# slot (28 December: a gate had waited a quarter of an hour behind six builders' runs, each slot lost to a later one).
# A typecheck has a slot of its own (KYRIE_HEAVY_SLOT=types, set by `bun run typecheck`; the lead, 30 December): one at a
# time, 3 GB and half a minute, it had stood ten minutes behind three suites. It waits for its memory, and for a gate that
# waits, as any run does.
# Where there is no lock directory or no systemd-run (a cloud builder, CI), the command simply runs: one builder alone
# on its machine needs no lock.
# A run begins only where as much memory is available as its ceiling lets it take (30 December, OR-13823: four runs met
# with three slots free and the memory gone, and the page's host with them), and says that it waits, and for what; after
# ten minutes, and every ten, it says what holds the memory too, and waits on. A gate waiting so keeps its turn. Two that
# look in the same moment may still both begin: what a run has not taken yet is not held for it.
# What each run waited, in seconds, is written to heavy.log beside the locks, so that a slow check can be told from a
# long queue: awk '{ n++; w += $2 } END { print n, "runs,", w / n, "s waited each" }' /var/tmp/kyrie/heavy.log
#   scripts/machine/heavy.sh bun run test:small
# KYRIE_HEAVY_MAX overrides the ceiling; KYRIE_HEAVY_LOCKS the lock directory (default /var/tmp/kyrie). For its spec:
# KYRIE_HEAVY_MEMINFO is read for /proc/meminfo, and KYRIE_HEAVY_PATIENCE is the seconds before the holders are said.
locks=${KYRIE_HEAVY_LOCKS:-/var/tmp/kyrie}
# Already inside a slot (a check run through heavy.sh that runs its own suite through it): run here, not in a second
# slot, which three such runs would wait on for ever.
if [ -n "${KYRIE_HEAVY_HELD:-}" ]; then exec "$@"; fi
if [ ! -d "$locks" ] || ! command -v systemd-run > /dev/null || ! command -v flock > /dev/null; then exec "$@"; fi
# The gate's turn is a lock held while it waits, let go with its slot taken or its process ended.
first=$locks/heavy.first.lock
[ "${KYRIE_HEAVY_FIRST:-0}" = 0 ] && KYRIE_HEAVY_FIRST=
if [ -n "${KYRIE_HEAVY_FIRST:-}" ]; then exec 9>"$first"; flock 9; fi
ceiling=$(numfmt --from=iec "${KYRIE_HEAVY_MAX:-5G}" 2> /dev/null || echo 0)
meminfo=${KYRIE_HEAVY_MEMINFO:-/proc/meminfo} patience=${KYRIE_HEAVY_PATIENCE:-600} short=
# Whether there is less available than the run's ceiling, said as the wait begins and again each time patience runs out.
crowded() {
  local free
  free=$(awk '/^MemAvailable:/ { printf "%.0f", $2 * 1024 }' "$meminfo" 2> /dev/null)
  if [ -z "$free" ] || [ "$free" -ge "$ceiling" ]; then return 1; fi
  local said
  said="$((free / 1048576)) MB of memory available, and this run may take $((ceiling / 1048576)) MB"
  if [ -z "$short" ]; then
    short=$SECONDS; echo "heavy.sh: waiting: $said" >&2
  elif [ $((SECONDS - short)) -ge "$patience" ]; then
    short=$SECONDS; echo "heavy.sh: waiting still: $said. What holds the most:" >&2
    ps -eo rss=,pid=,args= --sort=-rss | head -5 | awk '{ m = $1 / 1024; $1 = ""; printf "  %6.0f MB %s\n", m, substr($0, 1, 110) }' >&2
  fi
}
while :; do
  if [ -z "${KYRIE_HEAVY_FIRST:-}" ] && ! flock -n "$first" true; then sleep 5; continue; fi
  if crowded; then sleep "${KYRIE_HEAVY_NAP:-5}"; continue; fi
  for slot in ${KYRIE_HEAVY_SLOT:-0 1 2}; do
    exec 8>"$locks/heavy$([ $slot = 0 ] && echo "" || echo ".$slot").lock"
    flock -n 8 && break 2
    exec 8>&-
  done
  sleep 5
done
exec 9>&-
echo "$(date +%FT%T) $SECONDS $(basename "$PWD") $(printf '%s ' "$@" | tr '\n' ' ' | cut -c1-100)" >> "$locks/heavy.log"
export KYRIE_HEAVY_HELD=1
# No user session (WSL restarted with no login: /run/user/$UID absent), so no bus for the ceiling: the lock still
# holds the machine one heavy run at a time, and the run goes on without its ceiling, said once on stderr.
if ! systemctl --user show-environment > /dev/null 2>&1; then
  echo "heavy.sh: no user bus, run under the lock without its memory ceiling (sudo loginctl enable-linger $USER)" >&2
  exec "$@"
fi
# Node takes a heap of half its scope's memory unless told, and tsc and the whole lint fell over in it at two gigabytes
# with three to spare: it is told four fifths of the ceiling.
[ "$ceiling" -gt 0 ] && export NODE_OPTIONS="${NODE_OPTIONS:---max-old-space-size=$((ceiling / 1048576 * 4 / 5))}"
exec systemd-run --user --scope -q -p MemoryMax="${KYRIE_HEAVY_MAX:-5G}" -p MemorySwapMax=1G -- "$@"

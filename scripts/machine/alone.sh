#!/bin/bash
# Run a measure of time (frames, a page's first act) with every slot of heavy.sh held, so that no other heavy run is
# beside it (1 January: three takings of the hall's frames were void, for what others had begun meanwhile). It takes the
# next turn as a landing's gate does, waits until what runs has ended, and is stopped after four minutes, as all wait on it.
# Whatever else takes much of a processor, begun outside heavy.sh, is told before and after: if any is, the numbers are
# not to be kept.
#   scripts/machine/alone.sh bun scripts/survival/hall-late.ts measures
# KYRIE_ALONE_MOST: so many seconds at most (240); KYRIE_HEAVY_LOCKS: as heavy.sh has it.
locks=${KYRIE_HEAVY_LOCKS:-/var/tmp/kyrie}
if [ $# = 0 ]; then echo "alone.sh: what is to be run?" >&2; exit 2; fi
if [ ! -d "$locks" ] || ! command -v flock > /dev/null; then exec "$@"; fi
# What takes over half of one processor in the half second that it is looked at.
busy() {
  local seen
  seen=$(top -b -n 2 -d 0.5 -w 200 -c | awk '/^ *PID/ { n++; next } n == 2 && $9 > 50 && !/ top / { $1=$1; print "  " substr($0, 1, 150) }')
  if [ -n "$seen" ]; then echo "alone.sh: NOT ALONE $1:" >&2; echo "$seen" >&2; else echo "alone.sh: alone $1" >&2; fi
}
exec 9>"$locks/heavy.first.lock"; flock 9
exec 5>"$locks/heavy.lock" 6>"$locks/heavy.1.lock" 7>"$locks/heavy.2.lock" 8>"$locks/heavy.types.lock"
for held in 5 6 7 8; do flock "$held"; done
busy before
KYRIE_HEAVY_HELD=1 timeout "${KYRIE_ALONE_MOST:-240}" "$@" 5>&- 6>&- 7>&- 8>&- 9>&-
ended=$?
busy after
[ $ended = 124 ] && echo "alone.sh: stopped after ${KYRIE_ALONE_MOST:-240} seconds" >&2
exit $ended

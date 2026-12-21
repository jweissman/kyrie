#!/bin/bash
# The landing queue: one runner over one file, in place of hand-made chains of waits (27 November: a chain watched
# the wrong file, a cd failed into the owner's checkout, a stack was pushed onto a red main). Each line of the queue
# file is one landing, taken in order:
#   <tag> <worktree> <sha>                  a branch's head, gated and landed as it is (gate.sh)
#   <tag> - <sha>,<sha>,...                 a batch: stacked in a fresh worktree off main (stack.sh), gated once
#   # …                                     a comment; a line the runner has taken is rewritten "# done <tag> …"
# Before each landing the runner reads main's last push run: on red it stops, unless the line's tag begins "mend"
# (a mend is what a red main is waiting for). A gate that fails is marked "# failed <tag> …" and the queue goes on;
# a landing that leaves main red stops the queue, naming it, for a person to mend or revert.
#   scripts/landing/queue.sh /var/tmp/kyrie/queue.txt
# Plain lines waiting in a row are landed together, as the owner asked (26 November: what is ready is stacked, gated
# once and pushed once): main's CI, seven of a landing's ten minutes, is waited on once (17 December: eight lines one by
# one took 80 minutes). A tag beginning "solo" or "mend" lands alone, and so does each line of a batch that failed its
# gate, so that the failing one is named.
# Lines added to the file while it runs are taken in their turn. With --watch it waits for new lines when the file
# is empty, looking each minute, and stops after KYRIE_QUEUE_IDLE seconds with none (default six hours).
L=$(cd "$(dirname "$0")" && pwd)
watch=; [ "${1:-}" = --watch ] && { watch=1; shift; }
Q=${1:?usage: queue.sh [--watch] <queue file>}
idle=0
W=${KYRIE_WORKTREES:-/var/tmp/kyrie}; S=${KYRIE_LOGS:-$W/logs}; mkdir -p "$S"
R=$(git -C "$L" worktree list --porcelain | awk 'NR == 1 { print $2 }')
say() { echo "$(date +%H:%M) $*" | tee -a "$S/queue.log"; }
mark() { local t; for t in $1; do sed -i "0,/^$t /s//# $2 $t /" "$Q"; done; }
alone=" "
# A batch that failed is taken again a line at a time (its lines left in the file, each to land alone).
again() { [[ $1 == *" "* ]] || return 1; alone="$alone$1 "; say "the batch's lines to land alone: $1"; }
# The plain lines waiting in a row from the first, each "<tag> <sha>": none after a batch, a mend, a solo or a line
# to land alone.
waiting() {
  grep -vE '^\s*(#|$)' "$Q" | awk -v a="$alone" '$2 == "-" || $1 ~ /^(mend|solo)/ || index(a, " " $1 " ") { exit }
    { print $1, $3 }'
}
red() {
  local c; c=$(cd "$R" && gh run list --workflow ci.yml --branch main --event push --limit 1 --json conclusion,status \
    -q '.[0] | if .status == "completed" then .conclusion else "pending" end' 2> /dev/null)
  [ "$c" = failure ]
}
while :; do
  line=$(grep -vE '^\s*(#|$)' "$Q" | head -1)
  if [ -z "$line" ]; then
    [ -n "$watch" ] && [ "$idle" -lt "${KYRIE_QUEUE_IDLE:-21600}" ] || { say "queue empty"; exit 0; }
    sleep 60; idle=$((idle + 60)); continue
  fi
  idle=0
  read -r tag wt shas <<< "$line"
  if red && [[ $tag != mend* ]]; then say "main is red: stopped before $tag"; exit 3; fi
  lines=$tag
  mapfile -t run < <(waiting)
  # Keep the original heads. The intermediate revisions in a branch have no dispatch of their own.
  IFS=, read -ra heads <<< "$shas"
  if [ ${#run[@]} -gt 1 ]; then
    mapfile -t heads < <(printf '%s\n' "${run[@]}" | cut -d' ' -f2)
  fi
  git -C "$L" fetch -q origin main || { say "could not refresh main before $tag"; exit 5; }
  bun "$L/evidence.ts" "${heads[@]}" 2>&1 | tee -a "$S/queue.log"
  if [ "${PIPESTATUS[0]}" -ne 0 ]; then say "waiting for full CI before $tag, queue unchanged"; exit 5; fi
  if [ ${#run[@]} -gt 1 ]; then
    lines=$(printf '%s\n' "${run[@]}" | cut -d' ' -f1 | paste -sd' ')
    shas=$(printf '%s\n' "${run[@]}" | cut -d' ' -f2 | while read -r s; do git -C "$R" rev-list --reverse "origin/main..$s"; done \
      | awk '!seen[$0]++' | paste -sd,)
    tag=batch-$tag-${#run[@]}; wt=-
    say "$tag: $lines together"
  fi
  if [ "$wt" = - ]; then
    wt=wt-q-$tag; P=$W/$wt
    git -C "$R" fetch -q origin && "$L/../machine/worktree.sh" "$P" origin/main > /dev/null || { say "$tag: no worktree"; mark "$lines" failed; continue; }
    (cd "$P" || exit 1; "$L/stack.sh" ${shas//,/ } > "$S/$tag-stack.log" 2>&1) || { say "$tag: stack stopped ($(tail -1 "$S/$tag-stack.log"))"; again "$lines" || mark "$lines" failed; continue; }
    sha=$(git -C "$P" rev-parse --short HEAD)
  else
    sha=$shas
  fi
  say "$tag: gating $sha"
  # A tag gated before leaves its landing's log: a gate that stopped before landing had read that one's "CI RED" as its
  # own (13 December: the encyclopedia's second line, stopped by the reverts guard, read the morning's slow shard).
  rm -f "$S/$tag-land.log"
  WT=$wt TAG=$tag SHA=$sha "$L/gate.sh"; r=$?
  if [ $r -eq 0 ]; then say "$tag: landed"; mark "$lines" done; continue; fi
  if grep -q "CI RED" "$S/$tag-land.log" 2> /dev/null; then say "$tag: pushed and main is red: stopped"; mark "$lines" red; exit 4; fi
  say "$tag: gate failed ($(tail -1 "$S/$tag-run.log"))"; again "$lines" || mark "$lines" failed
done

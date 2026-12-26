#!/bin/bash
# One entry of the landing queue, landed by our own gate (DR-435): what hs landing runs for each, by .haystack's
# [land] queue_support, given the entry's refs in order. One ref is gated and landed as it stands; several are stacked
# off main in a worktree of their own, gated once and landed together. A ref that changes play is refused without a
# green full run of CI at that very commit (evidence.ts). Its exit is the gate's, and its last words are the gate's and
# the landing's own lines, which the queue keeps as the entry's reason.
#   scripts/landing/entry.sh <ref>...
L=$(cd "$(dirname "$0")" && pwd)
W=${KYRIE_WORKTREES:-/var/tmp/kyrie}; S=${KYRIE_LOGS:-$W/logs}; mkdir -p "$S"
R=$(git -C "$L" worktree list --porcelain | awk 'NR == 1 { print $2 }')
[ $# -gt 0 ] || { echo "usage: entry.sh <ref>..."; exit 2; }
shas=(); for ref in "$@"; do shas+=("$(git -C "$R" rev-parse --verify "$ref^{commit}")") || exit 9; done
git -C "$R" fetch -q origin main || { echo "could not refresh main"; exit 5; }
bun "$L/evidence.ts" "${shas[@]}" 2>&1 || { echo "REFUSED: no green full run at that commit"; exit 1; }
tag=q-$(git -C "$R" rev-parse --short "${shas[-1]}"); sha=${shas[0]}; wt=
if [ ${#shas[@]} -gt 1 ]; then
  wt=wt-$tag
  "$L/../machine/worktree.sh" "$W/$wt" origin/main > /dev/null || { echo "no worktree for the stack"; exit 9; }
  mapfile -t each < <(for s in "${shas[@]}"; do git -C "$R" rev-list --reverse "origin/main..$s"; done | awk '!seen[$0]++')
  (cd "$W/$wt" || exit 9; "$L/stack.sh" "${each[@]}" > "$S/$tag-stack.log" 2>&1) \
    || { echo "stack stopped: $(tail -1 "$S/$tag-stack.log")"; git -C "$R" worktree remove --force "$W/$wt"; exit 1; }
  sha=$(git -C "$W/$wt" rev-parse HEAD)
fi
WT=${wt:-wt-gate} TAG=$tag SHA=$sha "$L/gate.sh"; r=$?
[ -z "$wt" ] || git -C "$R" worktree remove --force "$W/$wt"
grep -hE "exit|failed|PUSHED|CI (GREEN|RED)|^ff|FF |STOP|REFUSED|CONFLICT|RED" "$S/$tag-run.log" "$S/$tag-land.log" 2> /dev/null
exit $r

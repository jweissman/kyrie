#!/bin/bash
# Gates a branch and lands it. WT=<builder's worktree dir> TAG=<log tag> [SHA=<commit>, default WT's HEAD].
# Never in the builder's worktree (it may be mid-edit): a throwaway worktree at the sha, removed after.
# Rebased onto main first, the register's conflicts resolved by row (rebase-register.sh); then only the fast
# verifiers (the owner, 25 November: long tests are CI's load), check:fast and test:small; land.sh pushes and watches
# CI, and the owner's checkout (the repository's main worktree) is fast-forwarded only to green.
#   WT=wt-foo-1127 TAG=foo SHA=<sha> scripts/landing/gate.sh
# Worktrees are under KYRIE_WORKTREES (default /var/tmp/kyrie), logs under KYRIE_LOGS (default its logs/).
L=$(cd "$(dirname "$0")" && pwd)
W=${KYRIE_WORKTREES:-/var/tmp/kyrie}; S=${KYRIE_LOGS:-$W/logs}; mkdir -p "$S"
R=$(git -C "$L" worktree list --porcelain | awk 'NR == 1 { print $2 }')
src=$W/${WT:?}; sha=${SHA:-$(git -C "$src" rev-parse HEAD)} || exit 9
# One fixed worktree for every gate (12 December): ESLint's cache is valid only for the root it was made in, so a
# worktree named for each landing linted cold every time (3.5 GB, 73 s); the gate's own is kept with the seed.
: "${TAG:?}"; G=$W/wt-gate
# What an earlier landing wrote under the same tag goes first, before the wait for the lock: its "PUSHED" and "CI GREEN"
# had been read as this one's while this one was still in its tests (28 December).
rm -f "$S/${TAG}-run.log" "$S/${TAG}-land.log"
# Two queue files can have live runners. Take the lock before removing the shared
# checkout and keep it until done_ has removed our own. land.sh locks only the push.
exec 7>"$W/gate.lock" || exit 9
flock 7 || exit 9
: > "$S/${TAG}-run.log"
echo "gating $sha" >> "$S/${TAG}-run.log"
git -C "$R" worktree remove --force "$G" 2> /dev/null
git -C "$R" worktree add -q --detach "$G" "$sha" && cd "$G" && bun install --frozen-lockfile > /dev/null 2>&1 \
  || { echo "worktree failed" >> "$S/${TAG}-run.log"; exit 9; }
"$L/../machine/cache-seed.sh" in "$G"
done_() { cd /; git -C "$R" worktree remove --force "$G"; exit "$1"; }
"$L/rebase-register.sh" >> "$S/${TAG}-run.log" 2>&1 || { echo "rebase exit $?" >> "$S/${TAG}-run.log"; done_ 1; }
# Installed again from the tree as rebased: a branch made before main's package.json moved had installed its own, and
# the gate then ran main's scripts without main's tools (12 December: tsgo, check:fast exit 127 on two landings).
bun install --frozen-lockfile > /dev/null 2>&1 || { echo "install after rebase failed" >> "$S/${TAG}-run.log"; done_ 1; }
"$L/reverts-guard.sh" >> "$S/${TAG}-run.log" 2>&1 || { echo "reverts guard exit $?" >> "$S/${TAG}-run.log"; done_ 1; }
# And the rules asked again over the golden walk, half a minute's count that neither of the two holds: twice on 31 December
# a landing turned main red by it (batches 44a and 50), and nobody knew until the night or a builder's own run.
for g in check:fast test:small check:reads; do
  KYRIE_HEAVY_FIRST=1 "$L/../machine/heavy.sh" bun run $g > "$S/${TAG}-$g.log" 2>&1; r=$?
  # Once more on failure: under the machine's load a fast spec can time out (doc-links took 52 s at load 5.6);
  # a real failure fails twice.
  if [ $r -ne 0 ]; then echo "$g exit $r, retried" >> "$S/${TAG}-run.log"; mv "$S/${TAG}-$g.log" "$S/${TAG}-$g.first.log"
    KYRIE_HEAVY_FIRST=1 "$L/../machine/heavy.sh" bun run $g > "$S/${TAG}-$g.log" 2>&1; r=$?; fi
  echo "$g exit $r" >> "$S/${TAG}-run.log"
  [ $r -ne 0 ] && done_ 1
  # A passed gate leaves the worktree's caches warm: kept as the seed for the next worktree and gate. After test:small
  # too, which alone lowers the corpus's scene scripts into the parse store (OR-8706: kept after check:fast only, the
  # seed never held them, and a tree's first spec to lower them paid 7 to 18 s cold).
  "$L/../machine/cache-seed.sh" out "$G" >> "$S/${TAG}-run.log" 2>&1
done
# Main may have moved while the gates ran: rebased again with the register's resolver, so land.sh's own rebase meets
# nothing (and land.sh runs check:fast again when main moved). Where main stands as it did, there is nothing to do: the
# tree was rebased, measured and gated on it (19 s of a landing's median, OR-8706).
git fetch -q origin
git merge-base --is-ancestor origin/main HEAD || "$L/rebase-register.sh" >> "$S/${TAG}-run.log" 2>&1 \
  || { echo "rebase exit $?" >> "$S/${TAG}-run.log"; done_ 1; }
KYRIE_LAND_FF=$R scripts/landing/land.sh "$(git rev-parse HEAD)" > "$S/${TAG}-land.log" 2>&1; r=$?
echo "land exit $r" >> "$S/${TAG}-run.log"
done_ $r

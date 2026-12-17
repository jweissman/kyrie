#!/bin/bash
# Kept traces re-pinned after a rebase or a stack, in the tree as it stands (OR-9561). A trace's transcript holds each
# step's checksum of the world, which any change that adds to every world moves while play comes where it came: two
# branches that each re-pinned one conflicted on every pair (21 December: takeup, loop3 and typed each re-pinned
# wren-tower-climbed by hand). The conflict is taken from either side (rebase-register.sh, stack.sh), and here the
# trace is played again (scripts/trace-repin.ts): where it comes where it came, its checksums are written and
# committed on their own; where play goes elsewhere, nothing is written and this fails (exit 6), saying where. The
# trace stays a guard of where play goes, and is no longer a conflict of checksums.
#   scripts/landing/traces-repin.sh <trace>...   (names under test/fixtures/traces, as trace-repin takes them)
[ $# -gt 0 ] || exit 0
for t in "$@"; do
  bun scripts/trace-repin.ts "$t" || { echo "TRACE GOES ELSEWHERE: $t (a person reads it: bun scripts/trace-repin.ts $t)"; exit 6; }
done
git add test/fixtures/traces
git diff --cached --quiet || git commit -q -m "Kept traces re-pinned after the rebase, each coming where it came: $* (scripts/landing/traces-repin.sh)"

exit 0

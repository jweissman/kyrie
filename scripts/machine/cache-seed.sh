#!/bin/bash
# The caches a fresh worktree would otherwise build from nothing: tsc's incremental build info and Kyr's parse store
# (node_modules/.cache). A new worktree paid a cold typecheck and a world's every parse before its first check (the
# lead's measure of 27 November: typecheck 67 s cold, 12 s seeded). tsc's build info names files relative to itself
# and the parse store is keyed by content, so both carry. ESLint's does not: its cache is keyed by a hash of the
# resolved config, which holds the worktree's own root (typescript-eslint's tsconfigRootDir), so a copied cache is
# never valid across roots: it is kept beside the seed for each root it was made in (eslint/<root's path, flattened>),
# and the gate's one fixed worktree (wt-gate) reuses its own. A seed that is stale costs only what changed since; a
# missing one, nothing. The gate refreshes the seed after each check:fast it passes (12 December: the seed had stood
# from 27 November, and every gate paid a cold typecheck, 2.6 GB and 42 s, and a cold lint, 3.5 GB and 73 s).
#   scripts/machine/cache-seed.sh in <worktree>    seed a worktree's caches (worktree.sh and gate.sh do this)
#   scripts/machine/cache-seed.sh out <worktree>   keep a warm worktree's caches as the seed
# The parse store is shared by hard links, its two newest editions alone: a parse is written whole and moved into place
# (ParseStore.write), never in place, so no tree's writing reaches another's; and an older edition is of a language no
# new tree reads. Copied whole it had been 2.8 GB in 174,000 files, a minute and a half of making a tree (28 December).
# The seed is KYRIE_CACHE_SEED (default /var/tmp/kyrie/cache-seed). It never reads or writes the owner's checkout.
set -uo pipefail
mode=${1:?usage: cache-seed.sh in|out <worktree>}
W=$(cd "${2:?usage: cache-seed.sh in|out <worktree>}" && pwd)
S=${KYRIE_CACHE_SEED:-/var/tmp/kyrie/cache-seed}
C="$W/node_modules/.cache"
parses() {
  rm -rf "$2" && mkdir -p "$2" || return
  ls -t "$1" | head -2 | while read -r edition; do
    cp -al "$1/$edition" "$2/" 2> /dev/null || cp -a "$1/$edition" "$2/"
  done
}
case "$mode" in
  out)
    test -d "$C/tsc" || { echo "cache-seed: $W has no warm caches" >&2; exit 1; }
    rm -rf "$S.new" && mkdir -p "$S.new" || exit 1
    cp -a "$C/tsc" "$S.new/tsc" 2> /dev/null
    test -d "$C/kyrie-parse" && parses "$C/kyrie-parse" "$S.new/kyrie-parse"
    echo "$W" > "$S.new/root"
    # ESLint's cache, kept for its own root alone (see above); the others' carried over from the seed before.
    test -d "$S/eslint" && cp -a "$S/eslint" "$S.new/eslint"
    mkdir -p "$S.new/eslint" && test -f "$C/eslint/cache.json" && cp "$C/eslint/cache.json" "$S.new/eslint/$(echo "$W" | tr '/' '_').json"
    rm -rf "$S" && mv "$S.new" "$S" && echo "cache-seed: kept $W's caches as the seed"
    ;;
  in)
    test -f "$S/root" || exit 0
    test -d "$S/tsc" && { rm -rf "$C/tsc"; cp -a "$S/tsc" "$C/tsc"; }
    test -d "$S/kyrie-parse" && parses "$S/kyrie-parse" "$C/kyrie-parse"
    e="$S/eslint/$(echo "$W" | tr '/' '_').json"
    test -f "$e" && { mkdir -p "$C/eslint"; cp "$e" "$C/eslint/cache.json"; }
    ;;
  *) echo "usage: cache-seed.sh in|out <worktree>" >&2; exit 2 ;;
esac
exit 0

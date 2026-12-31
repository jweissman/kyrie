#!/bin/bash
# Names to git, for one worktree alone, the merge drivers .gitattributes asks for, so that what every branch writes to
# merges by its key or its row wherever it is rebased or stacked, by the landing scripts or by hand (OR-8706): the
# ratchet ledger and the kept times (ledger-merge.ts), the features' placements (features-merge.ts), and the registers
# (resolve-register.py). Run again whenever a tree is rebased or stacked, a tree made before a driver being without it.
# They run without the repository's settings (--config=/dev/null: a branch's commit in the middle, before OR-13843, has
# bunfig.toml boot the whole engine, 0.3 s a file against 0.02, and fails wherever it does not load).
#   scripts/landing/merge-drivers.sh [<worktree>]
cd "${1:-.}" || exit 1
set -e
name() { git config --worktree "merge.$1.name" "$2"; git config --worktree "merge.$1.driver" "$3"; }
name ratchets 'ratchets.json by key and direction' 'bun --config=/dev/null scripts/landing/ledger-merge.ts ratchets %O %A %B'
name timings 'the kept times by spec' 'bun --config=/dev/null scripts/landing/ledger-merge.ts timings %O %A %B'
name features 'features.json by key, main'\''s value on a clash' 'bun --config=/dev/null scripts/landing/features-merge.ts %O %A %B'
name register 'the registers by row' 'python3 scripts/landing/resolve-register.py --driver %O %A %B %P'

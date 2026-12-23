#!/usr/bin/env bash
set -euo pipefail
root=$PWD
temporary=${TMPDIR:-/tmp}
bun --cwd "$temporary" "$root/scripts/orsino-catalog-build.ts" "$root"
bun --cwd "$temporary" "$root/scripts/perk-reading.ts" "$root"
bun --cwd "$temporary" "$root/scripts/orsino-variants-build.ts" "$root"
bun --cwd "$temporary" "$root/scripts/generation-formulas.ts" --write
bun --cwd "$temporary" "$root/scripts/generation-stones.ts" --write
bun --cwd "$temporary" "$root/scripts/generation-feats.ts" --write
bun --cwd "$temporary" "$root/scripts/generation-spells.ts" --write
bun --cwd "$temporary" "$root/scripts/orsino-world-build.ts" "$root"
bun "$root/scripts/build-bundles.ts"
bun "$root/scripts/encyclopedia-names.ts"

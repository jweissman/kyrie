#!/bin/bash
# A rebased branch made ready for its lane: its generated files written again over main, check:fast and test:small run
# in a capped slot, and the branch pushed; prints the commit to land. No run is asked for: the push's three jobs are the
# landing's, the whole suite the night's, and a lane worth asking for goes by on-demand.yml (DR-521).
#   scripts/support finish <worktree>
wt=${1:?worktree}; cd "$wt" || exit 1
owner=$(git worktree list --porcelain | awk 'NR == 1 { print $2 }')
[ "$(git worktree list | wc -l)" -gt 1 ] && [ "$(git rev-parse --show-toplevel)" = "$owner" ] \
  && { echo "REFUSED: the owner's checkout"; exit 9; }
br=$(git rev-parse --abbrev-ref HEAD); log=${TMPDIR:-/tmp}/kyrie-finish-$br.log
bash scripts/bootstrap-artifacts.sh > /dev/null 2>&1
bun run web:build > /dev/null 2>&1
# The censuses the branch moved for the better, written and committed as the gate would write them; one it moved for the
# worse stops here, by its name, before the lanes (OR-8706).
bun scripts/ratchets.ts update || { echo "$br RATCHETS WENT BACK"; exit 1; }
git diff --quiet ratchets.json || git commit -q -m "Ratchets measured where they fell" ratchets.json
scripts/machine/heavy.sh bun run check:fast > "$log" 2>&1 || { echo "$br FAST FAILED ($log)"; exit 1; }
scripts/machine/heavy.sh bun run test:small >> "$log" 2>&1 || { echo "$br SMALL FAILED ($log)"; grep "(fail)" "$log" | head -5; exit 1; }
git push -q -f origin "HEAD:$br"
echo "$br READY $(git rev-parse HEAD)"

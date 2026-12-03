#!/bin/bash
# A rebased branch made ready for its lane: its generated files written again over main, check:fast and test:small run
# in a capped slot, the branch pushed and CI's whole lane dispatched on it (its push run cancelled); prints the run.
#   scripts/support finish <worktree>
wt=${1:?worktree}; cd "$wt" || exit 1
owner=$(git worktree list --porcelain | awk 'NR == 1 { print $2 }')
[ "$(git worktree list | wc -l)" -gt 1 ] && [ "$(git rev-parse --show-toplevel)" = "$owner" ] \
  && { echo "REFUSED: the owner's checkout"; exit 9; }
br=$(git rev-parse --abbrev-ref HEAD); log=${TMPDIR:-/tmp}/kyrie-finish-$br.log
bun -e "import { AssetCatalog } from './src/cli/asset-catalog'; await AssetCatalog.write(process.cwd());" > /dev/null
bun scripts/feature-map.ts --write > /dev/null; bin/kyrie handbook > /dev/null 2>&1; bin/kyrie lookbook > /dev/null 2>&1
git add -A; git diff --cached --quiet || git commit -qm "Generated files written again over main"
scripts/machine/heavy.sh bun run check:fast > "$log" 2>&1 || { echo "$br FAST FAILED ($log)"; exit 1; }
scripts/machine/heavy.sh bun run test:small >> "$log" 2>&1 || { echo "$br SMALL FAILED ($log)"; grep "(fail)" "$log" | head -5; exit 1; }
git push -q -f origin "HEAD:$br"
gh workflow run CI --ref "$br" > /dev/null && sleep 12
sha=$(git rev-parse HEAD); r=""
for _ in $(seq 1 20); do
  r=$(gh run list --branch "$br" --limit 6 --json databaseId,event,headSha \
    --jq "[.[] | select(.event==\"workflow_dispatch\" and .headSha==\"$sha\")][0].databaseId // empty")
  [ -n "$r" ] && break; sleep 6
done
p=$(gh run list --branch "$br" --limit 4 --json databaseId,event,status \
  --jq '[.[] | select(.event=="push" and .status!="completed")][0].databaseId')
[ -n "$p" ] && gh run cancel "$p" > /dev/null 2>&1
echo "$br RUN ${r:-not found}"

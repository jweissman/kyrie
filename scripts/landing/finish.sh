#!/bin/bash
# A rebased branch made ready for its lane: its generated files written again over main, check:fast and test:small run
# in a capped slot, the branch pushed and CI's whole lane dispatched on it (its push run cancelled); prints the run.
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

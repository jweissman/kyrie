#!/bin/bash
# Rebase the worktree here onto origin/main, resolving conflicts confined to the register's files (resolve-register.py)
# and writing the feature map again; any other conflict aborts the rebase and fails (exit 2), for a person to read.
L=$(cd "$(dirname "$0")" && pwd)
# Never the owner's checkout (the main worktree) where there are worktrees beside it (2 December: a builder's rebase
# had been run there); a cloud builder's lone clone has none, and rebases its own.
owner=$(git worktree list --porcelain | awk 'NR == 1 { print $2 }')
[ "$(git worktree list | wc -l)" -gt 1 ] && [ "$(git rev-parse --show-toplevel 2> /dev/null)" = "$owner" ] \
  && { echo "REFUSED: a rebase in the owner's checkout"; exit 9; }
git fetch -q origin && git -c 'merge.ratchets.driver=bun scripts/ratchets.ts merge %O %A %B' \
  -c 'merge.features.driver=bun scripts/landing/features-merge.ts %O %A %B' rebase origin/main > /dev/null 2>&1
for i in $(seq 1 80); do
  [ -d "$(git rev-parse --git-path rebase-merge)" ] || [ -d "$(git rev-parse --git-path rebase-apply)" ] || break
  files=$(git diff --name-only --diff-filter=U)
  if [ -n "$files" ]; then
    for f in $files; do case $f in
      doc/architecture/open-register.md|doc/architecture/features.json|doc/architecture/register-kinds.json|test/timings.json) ;;
      # The two registers (doc/architecture/registers.md): the buglist by row, a feature file's scenarios and the
      # migration's ids unioned (resolve-register.py); the census taken and written again below, only ever falling.
      doc/architecture/bugs.md|doc/features/*.feature|doc/architecture/registers-migration.json) ;;
      doc/architecture/feature-census.json) git checkout --theirs "$f" && features=1 ;;
      doc/architecture/feature-map.json) python3 "$L/feature-map-merge.py" || { git rebase --abort; exit 2; } ;;
      doc/architecture/mission-22/planning.json) python3 "$L/planning-merge.py" || { git rebase --abort; exit 2; } ;;
      # The horizon census's ledger, a line appended by every branch that starts a tiny world (OR-407): both sides'
      # lines kept (a union), the count itself measured again below (ratchets.ts update). Three branches of 11
      # December had stopped here, one rebase each, on nothing but two appended comments.
      test/small/spec-horizons.test.ts) d=$(mktemp -d) && git show ":1:$f" > "$d/b" && git show ":2:$f" > "$d/o" \
        && git show ":3:$f" > "$d/t" && git merge-file --union "$d/o" "$d/b" "$d/t" && cp "$d/o" "$f" && git add "$f" ;;
      # Kyr's corpus digest (test/fixtures/kyr-corpus-digest.json): generated from the corpus as it stands; either side,
      # written again below (arch1's landing of 12 December stopped here on a file no person writes).
      test/fixtures/kyr-corpus-digest.json) git checkout --theirs "$f" && digest=1 ;;
      # Generated (fold.sh's mechanical set): either side, written again below from the tree as it stands.
      web/bundles.generated.json) git rm -f --cached "$f" ;;
      doc/handbook/*|doc/architecture/capability-audit.md) git rm -f --cached "$f" ;;
      *) echo "STOP: $f"; git rebase --abort; exit 2 ;;
    esac; done
    reg=$(echo "$files" | grep -E "open-register.md|bugs.md|\.feature$|registers-migration.json|features.json|register-kinds.json|test/timings.json")
    [ -z "$reg" ] || python3 "$L/resolve-register.py" $reg || { git rebase --abort; exit 2; }
    if echo "$files" | grep -qx doc/architecture/features.json; then
      bun scripts/features-format.ts --write || { git rebase --abort; exit 2; }
    fi
    bash scripts/bootstrap-artifacts.sh > /dev/null 2>&1
    [ -z "${regen:-}" ] || bun -e "import { AssetCatalog } from './src/cli/asset-catalog'; await AssetCatalog.write(process.cwd());"
    [ -z "${features:-}" ] || bun scripts/features.ts census --write > /dev/null 2>&1
    [ -z "${digest:-}" ] || { bun scripts/kyr-corpus-digest.ts --write > /dev/null 2>&1 && git add test/fixtures/kyr-corpus-digest.json; }
    git add doc/architecture/open-register.md doc/architecture/bugs.md doc/architecture/features.json doc/architecture/register-kinds.json doc/features test/timings.json ratchets.json 2> /dev/null; regen=; features=; digest=
  fi
  GIT_EDITOR=true git -c 'merge.ratchets.driver=bun scripts/ratchets.ts merge %O %A %B' \
    -c 'merge.features.driver=bun scripts/landing/features-merge.ts %O %A %B' rebase --continue > /dev/null 2>&1 || true
done
git merge-base --is-ancestor origin/main HEAD || { echo "NOT REBASED (a dirty tree, or a stop)"; exit 4; }
if [ -f ratchets.json ]; then
  bun scripts/ratchets.ts update || { echo "RATCHET MEASUREMENT WENT BACK"; exit 5; }
  git diff --quiet ratchets.json || git commit -q -m "Measure ratchets after the rebase" ratchets.json
fi
# Rows filed in the record since the two registers (doc/architecture/registers.md) moved to them: the buglist, a
# feature file, or the bankrupt batch (scripts/features/migrate.ts, re-runnable), committed on their own.
bun scripts/features.ts migrate --apply > /dev/null 2>&1 && bash scripts/bootstrap-artifacts.sh > /dev/null 2>&1
git add doc/architecture/open-register.md doc/architecture/bugs.md doc/architecture/features.json doc/architecture/register-kinds.json doc/features 2> /dev/null
git diff --cached --quiet || git commit -q -m "The rows filed in the record since moved to the two registers (bun scripts/features.ts migrate --apply)"
d=$(cat doc/architecture/open-register.md doc/architecture/bugs.md 2> /dev/null | grep -o "^| [A-Z0-9]*-[0-9]* |" | sort | uniq -d)
[ -z "$d" ] || { echo "DUPLICATE ROWS: $d"; exit 3; }
echo "rebased onto $(git rev-parse --short origin/main)"

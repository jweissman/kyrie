#!/bin/bash
# Rebase the worktree here onto origin/main, resolving conflicts confined to the register's files (resolve-register.py)
# and writing the feature map again; any other conflict aborts the rebase and fails (exit 2), for a person to read.
L=$(cd "$(dirname "$0")" && pwd)
# Never the owner's checkout (the main worktree) where there are worktrees beside it (2 December: a builder's rebase
# had been run there); a cloud builder's lone clone has none, and rebases its own.
owner=$(git worktree list --porcelain | awk 'NR == 1 { print $2 }')
[ "$(git worktree list | wc -l)" -gt 1 ] && [ "$(git rev-parse --show-toplevel 2> /dev/null)" = "$owner" ] \
  && { echo "REFUSED: a rebase in the owner's checkout"; exit 9; }
# The branch as it was and where it forked, for the ledger's keys both sides moved (below, after the measurement).
git fetch -q origin && orig=$(git rev-parse HEAD) && fork=$(git merge-base origin/main HEAD) \
  && "$L/merge-drivers.sh" . && git rebase origin/main > /dev/null 2>&1
for i in $(seq 1 80); do
  [ -d "$(git rev-parse --git-path rebase-merge)" ] || [ -d "$(git rev-parse --git-path rebase-apply)" ] || break
  files=$(git diff --name-only --diff-filter=U)
  if [ -n "$files" ]; then
    for f in $files; do case $f in
      doc/architecture/record.md|doc/architecture/features.json|doc/architecture/register-kinds.json|test/timings.json) ;;
      # The two registers (doc/architecture/registers.md): the buglist by row, a feature file's scenarios and the
      # migration's ids unioned (resolve-register.py); the census taken and written again below, only ever falling.
      doc/architecture/bugs.md|doc/features/*.feature|doc/architecture/registers-migration.json) ;;
      doc/architecture/feature-census.json) git checkout --theirs "$f" && features=1 ;;
      # The ratchet ledger, merged key by key (scripts/ratchet-merge.ts). Git's driver has merged it already unless it
      # refused a key (a ratchet weakened, a direction changed): run again here so that the stop names the key
      # (OR-8609: four stops of 14 December said "STOP: ratchets.json" alone, and were resolved to main's file).
      ratchets.json) d=$(mktemp -d); { git show ":1:$f" 2> /dev/null || echo '{}'; } > "$d/b"
        git show ":2:$f" > "$d/o" && git show ":3:$f" > "$d/t" \
          && bun --config=/dev/null "$L/ledger-merge.ts" ratchets "$d/b" "$d/o" "$d/t" \
          2> "$d/e" && cp "$d/o" "$f" && git add "$f" \
          || { echo "STOP: $f: $(sed -n 's/^error: //p' "$d/e" | head -1)"; git rebase --abort; exit 2; } ;;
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
      # A kept trace's checksums (OR-9561): main's side, and the trace played again once rebased (traces-repin.sh),
      # its checksums written where it comes where it came, the rebase stopped where play goes elsewhere. Its spec's
      # header, where each branch noted its re-pin, both sides' lines kept (a union).
      test/fixtures/traces/*.transcript.json) git checkout --ours "$f" && git add "$f" \
        && traces="${traces:-} $(basename "$f" .transcript.json)" ;;
      test/traces.test.ts) d=$(mktemp -d) && git show ":1:$f" > "$d/b" && git show ":2:$f" > "$d/o" \
        && git show ":3:$f" > "$d/t" && git merge-file --union "$d/o" "$d/b" "$d/t" && cp "$d/o" "$f" && git add "$f" ;;
      # Generated (fold.sh's mechanical set): either side, written again below from the tree as it stands.
      web/bundles.generated.json) git rm -f --cached "$f" ;;
      doc/handbook/*|doc/architecture/capability-audit.md) git rm -f --cached "$f" ;;
      *) echo "STOP: $f"; git rebase --abort; exit 2 ;;
    esac; done
    reg=$(echo "$files" | grep -E "record.md|bugs.md|\.feature$|registers-migration.json|features.json|register-kinds.json|test/timings.json")
    [ -z "$reg" ] || python3 "$L/resolve-register.py" $reg || { git rebase --abort; exit 2; }
    if echo "$files" | grep -qx doc/architecture/features.json; then
      bun scripts/features-format.ts --write || { git rebase --abort; exit 2; }
    fi
    # The generated files where something written here reads them; else once, when the rebase is through (11 s each time,
    # a commit at a time, until OR-8706).
    [ -z "${regen:-}${features:-}${digest:-}" ] || bash scripts/bootstrap-artifacts.sh > /dev/null 2>&1
    [ -z "${regen:-}" ] || bun -e "import { AssetCatalog } from './src/cli/asset-catalog'; await AssetCatalog.write(process.cwd());"
    [ -z "${features:-}" ] || bun scripts/features.ts census --write > /dev/null 2>&1
    [ -z "${digest:-}" ] || { bun scripts/kyr-corpus-digest.ts --write > /dev/null 2>&1 && git add test/fixtures/kyr-corpus-digest.json; }
    # What is still in conflict, by its name: one path of a list that a tree lacked had added none of them.
    git diff --name-only --diff-filter=U | xargs -r git add --; regen=; features=; digest=
  fi
  GIT_EDITOR=true git rebase --continue > /dev/null 2>&1 || true
done
# A rebase still open after so many rounds stands on main too, with some of the branch's commits not yet applied: it had
# been read as rebased, and what was left of the branch gone from the landing (found by replay, OR-8706).
[ ! -d "$(git rev-parse --git-path rebase-merge)" ] && [ ! -d "$(git rev-parse --git-path rebase-apply)" ] \
  || { echo "STOP: the rebase does not finish at $(git rev-parse --short REBASE_HEAD): $(git diff --name-only --diff-filter=U | tr '\n' ' ')"
    git rebase --abort; exit 2; }
git merge-base --is-ancestor origin/main HEAD || { echo "NOT REBASED (a dirty tree, or a stop)"; exit 4; }
bash scripts/bootstrap-artifacts.sh > /dev/null 2>&1
# Each trace whose checksums both sides moved (the conflict above), or either side since the fork (main's re-pin under
# a branch that moved the world too), played again here and re-pinned where it comes where it came.
moved=$(git diff --name-only "${fork:-HEAD}" HEAD -- 'test/fixtures/traces/*.transcript.json' | xargs -r -n1 basename \
  | sed 's/\.transcript\.json$//')
# shellcheck disable=SC2086
"$L/traces-repin.sh" $(echo ${traces:-} $moved | tr ' ' '\n' | sort -u) || exit 6
if [ -f ratchets.json ]; then
  # The censuses it can measure from the code (layers, cycles, canon-reads, canon-ports, kyr-writers, generated-kyr,
  # the knowledge door …) written again from the tree as rebased, so a key both sides lowered holds the code's reading.
  bun scripts/ratchets.ts update || { echo "RATCHET MEASUREMENT WENT BACK"; exit 5; }
  git diff --quiet ratchets.json || git commit -q -m "Measure ratchets after the rebase" ratchets.json
  # What the branch holds weaker than main: told, never a bar (a branch rebased by hand meets no merge to read it).
  bun scripts/ratchets.ts loosened origin/main
  # Those it cannot (the walks: quality, quantity …), where both sides moved a key: the command, for a person or CI.
  if [ -n "${fork:-}" ] && git cat-file -e "$fork:ratchets.json" 2> /dev/null \
    && git cat-file -e "$orig:ratchets.json" 2> /dev/null; then
    d=$(mktemp -d) && git show "$fork:ratchets.json" > "$d/b" && git show origin/main:ratchets.json > "$d/o" \
      && git show "$orig:ratchets.json" > "$d/t" && bun scripts/ratchets.ts remeasure "$d/b" "$d/o" "$d/t"
  fi
fi
# Rows filed in the record since the two registers (doc/architecture/registers.md) moved to them: the buglist, a
# feature file, or the bankrupt batch (scripts/features/migrate.ts, re-runnable), committed on their own.
bun scripts/features.ts migrate --apply > /dev/null 2>&1
git add doc/architecture/record.md doc/architecture/bugs.md doc/architecture/features.json doc/architecture/register-kinds.json doc/features 2> /dev/null
git diff --cached --quiet || { git commit -q -m "The rows filed in the record since moved to the two registers (bun scripts/features.ts migrate --apply)"
  bash scripts/bootstrap-artifacts.sh > /dev/null 2>&1; }
d=$(cat doc/architecture/record.md doc/architecture/bugs.md 2> /dev/null | grep -o "^| [A-Z0-9]*-[0-9]* |" | sort | uniq -d)
[ -z "$d" ] || { echo "DUPLICATE ROWS: $d"; exit 3; }
echo "rebased onto $(git rev-parse --short origin/main)"

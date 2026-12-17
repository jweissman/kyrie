#!/bin/bash
# Cherry-pick commits in order onto the current HEAD, resolving the register's conflicts as rebase-register.sh does
# (resolve-register.py for the register's files; the feature map and the bundle taken and written again); any other
# conflict stops, naming the file and the commit (exit 2). Refuses the owner's checkout (the main worktree): a stack
# is made in a worktree of its own.
#   cd /var/tmp/kyrie/wt-stack-1127 && scripts/landing/stack.sh <sha>...
L=$(cd "$(dirname "$0")" && pwd)
owner=$(git worktree list --porcelain | awk 'NR == 1 { print $2 }')
[ "$(git rev-parse --show-toplevel 2> /dev/null)" = "$owner" ] && { echo "REFUSED: stack.sh in the owner's checkout"; exit 9; }
# features.json merged by key, the stack's value kept on a clash (features-merge.ts).
features_driver='merge.features.driver=bun scripts/landing/features-merge.ts %O %A %B'
for c in "$@"; do
  if git -c "$features_driver" cherry-pick "$c" > /dev/null 2>&1; then continue; fi
  files=$(git diff --name-only --diff-filter=U)
  [ -z "$files" ] && { git cherry-pick --skip > /dev/null 2>&1; echo "skip (empty) $c"; continue; }
  reg=$(echo "$files" | grep -E "open-register.md|bugs.md|\.feature$|registers-migration.json|features.json|register-kinds.json|test/timings.json")
  other=$(echo "$files" | grep -vE "open-register.md|bugs.md|\.feature$|registers-migration.json|feature-census.json|features.json|register-kinds.json|test/timings.json|feature-map.md|feature-map.json|bundles.generated.json|mission-22/planning.json|test/fixtures/traces/.*\.transcript\.json|^test/traces\.test\.ts$")
  [ -n "$other" ] && { echo "STOP at $c: $other"; exit 2; }
  [ -z "$reg" ] || python3 "$L/resolve-register.py" $reg || { echo "STOP register at $c"; exit 2; }
  if echo "$files" | grep -qx doc/architecture/features.json; then
    bun scripts/features-format.ts --write || { echo "STOP feature format at $c"; exit 2; }
  fi
  echo "$files" | grep -q planning.json && python3 "$L/planning-merge.py"
  echo "$files" | grep -qx doc/architecture/feature-map.json && python3 "$L/feature-map-merge.py"
  echo "$files" | grep -qx doc/architecture/feature-census.json && git checkout --theirs doc/architecture/feature-census.json \
    && bun scripts/features.ts census --write > /dev/null 2>&1
  # A kept trace's checksums: the stack's side, the trace played again once stacked (traces-repin.sh, OR-9561); its
  # spec's header, both sides' lines kept.
  for f in $(echo "$files" | grep -E '^test/fixtures/traces/.*\.transcript\.json$'); do
    git checkout --ours "$f" && traces="${traces:-} $(basename "$f" .transcript.json)"
  done
  if echo "$files" | grep -qx test/traces.test.ts; then
    d=$(mktemp -d) && git show :1:test/traces.test.ts > "$d/b" && git show :2:test/traces.test.ts > "$d/o" \
      && git show :3:test/traces.test.ts > "$d/t" && git merge-file --union "$d/o" "$d/b" "$d/t" && cp "$d/o" test/traces.test.ts
  fi
  for f in web/bundles.generated.json; do
    echo "$files" | grep -qx "$f" && git rm -f --cached "$f"
  done
  git add -A doc test web data 2> /dev/null
  GIT_EDITOR=true git cherry-pick --continue > /dev/null 2>&1 || { echo "STOP continue at $c"; exit 2; }
done
# shellcheck disable=SC2086
"$L/traces-repin.sh" $(echo ${traces:-} | tr ' ' '\n' | sort -u) || { echo "STOP: a kept trace goes elsewhere"; exit 6; }
bash scripts/bootstrap-artifacts.sh > /dev/null 2>&1
bun run web:build > /dev/null 2>&1
echo "stacked $(git rev-parse --short HEAD)"

#!/bin/bash
# test/small in N shards at once (KYRIE_SMALL_SHARDS, default 3), one process each, each --no-isolate as before; the
# exit status is the first failing shard's. Run under scripts/machine/heavy.sh, which holds the machine's lock and its
# memory ceiling over all of them together.
# The quarantined specs (test/quarantine.json) are held out here as from every gating lane: test/small had run them
# still, and forecast-time, quarantined, failed three landings after it (3 December).
n=${KYRIE_SMALL_SHARDS:-3}; dir=$(mktemp -d); pids=()
held=$(bun -e "console.log(Object.keys(require('./test/quarantine.json').files).join('\\n'))")
# KYRIE_SMALL_PART=k/m takes every m-th spec from the k-th, for one of CI's m jobs (17 December: one job of the lane
# was the push run's longest).
part=${KYRIE_SMALL_PART:-1/1}
mapfile -t specs < <(find test/small packages/*/test -name '*.test.ts' | sort | grep -vxF -f <(echo "$held") \
  | awk -v k="${part%/*}" -v m="${part#*/}" '(NR - 1) % m == k - 1')
for i in $(seq 1 "$n"); do
  bun test --no-isolate --timeout 20000 --shard="$i/$n" "${specs[@]}" > "$dir/$i.log" 2>&1 & pids+=($!)
done
status=0
for i in $(seq 1 "$n"); do
  wait "${pids[$((i - 1))]}" || status=$?
  cat "$dir/$i.log"
done
rm -rf "$dir"
exit "$status"

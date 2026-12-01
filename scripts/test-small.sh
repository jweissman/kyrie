#!/bin/bash
# test/small in N shards at once (KYRIE_SMALL_SHARDS, default 3), one process each, each --no-isolate as before; the
# exit status is the first failing shard's. Run under scripts/machine/heavy.sh, which holds the machine's lock and its
# memory ceiling over all of them together.
n=${KYRIE_SMALL_SHARDS:-3}; dir=$(mktemp -d); pids=()
for i in $(seq 1 "$n"); do
  bun test --no-isolate --timeout 20000 --shard="$i/$n" test/small/ > "$dir/$i.log" 2>&1 & pids+=($!)
done
status=0
for i in $(seq 1 "$n"); do
  wait "${pids[$((i - 1))]}" || status=$?
  cat "$dir/$i.log"
done
rm -rf "$dir"
exit "$status"

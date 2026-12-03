#!/usr/bin/env bash
# Every adventure's own specs (test/adventures.test.ts: data/adventures/<id>/specs), in one of CI's shards, sharded by
# adventure and not by file: the runner is in no lane of scripts/test-lane.ts, and each shard of the suite runs it
# with its lane and its share of the adventures, balanced by their kept times (test/timings.json, each by its specs' folder,
# data/adventures/<id>/specs, kept from CI's junit-adventures.xml by scripts/timings-from-ci.ts). The
# push lane takes the adventures kept under its budget (test/lanes.json); every other run takes them all.
#   scripts/test-adventures.sh push|all <k>/<n>
set -euo pipefail
lane=${1:?usage: scripts/test-adventures.sh push|branch|all k/n}
shard=${2:?usage: scripts/test-adventures.sh push|all k/n}
case "$lane" in push) chosen=push ;; *) chosen=all ;; esac
KYRIE_LANE=$chosen KYRIE_SHARD=$shard bun test --timeout=30000 --reporter=junit --reporter-outfile=junit-adventures.xml \
  test/adventures.test.ts

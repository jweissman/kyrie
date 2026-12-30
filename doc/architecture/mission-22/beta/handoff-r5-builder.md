# Hand-off to the r5 builder (28 December, evening)

*Kept as history. [handoff-r6.md](handoff-r6.md) takes its place (29 December).*

For a fresh builder taking r5, written by the lead who held it before. You own the engine work and the content stream;
the earlier r5-track builder is paused (the owner, 28 December).

## Read first, in this order

1. [doc/BIBLE.md](../../../BIBLE.md): the system as a map and a tour, the maturity path, the open decisions.
2. [AGENTS.md](../../../../AGENTS.md): how work is done, and the rulings every contributor must know.
3. [doc/DECISIONS.md](../../../DECISIONS.md): every ruling, DR-001 to DR-349, with status.
4. [r5.md](r5.md): the brief.
5. [critical-paths-2026-12-28.md](critical-paths-2026-12-28.md): the order of work.
6. [doc/dev/](../../../dev/): the engine, the workflow, authoring.

If items 3 and the register's record.md are missing on main, the documentation batch has not landed yet (see "In
flight").

## What r5 is

Short, about a week, gamma's preparation, ending on readings. The critical paths fix the order. Its first five nodes
are r5:

1. **Keyed choice everywhere (OR-10361):** world assembly draws once over all fitting scenarios, and region threads
   pick by position. Both should rank by a keyed draw.
2. **The trust floor:** every cap in the last six judged cold rounds made a lower-rung test and mended (state that
   holds, weather and light told true, departures told, puzzles retryable).
3. **Property specs** for the adventures lifted first (decomposition's Phase 0, scoped).
4. **The start in the page under a snapshot** (OR-7850, OR-1138, OR-7110).
5. **`RegionElements` and the first chain:** the lake, the hut, the fisherman, one picayune table. The prototype is in
   test/support/assembly-chain.ts and test/fixtures/story-shapes/. The design is story-shapes-findings.md's "smallest
   next step".

Then gamma: the hex present (OR-8125), words told from the delta (OR-10210, OR-10216), combat with teeth (OR-8129),
typed generation (OR-8707), the undertaking (OR-10218 its first case).

## Open with the owner (do not decide these alone)

- r5's five rulings (r5.md);
- the thirteen open decisions (the bible §9);
- bankruptcy rule C (218 wanted rows; 198 keeping each capability's last);
- kyr-lang as its own stream (OR-10369).

Small calls left by the register pass:
- OR-2964 (is "Put in — Chain mail" still live?);
- OR-2960;
- OR-8629 (P1, contact sheets);
- SP-04;
- OR-2968;
- an umbrella row for the 22 Kyr proposals;
- OR-811, NM-07 and OR-510, probably obsolete.

## In flight at hand-off

- **The documentation batch,** branch sweep2-1228 in /var/tmp/kyrie/2026-12-28-sweep2. It holds:
  - the compaction (the register's closed history to doc/architecture/record.md, the adventures' and cold notes
    archived);
  - DECISIONS.md and AGENTS.md slimmed;
  - the register pass.

  CI's full lane is green. The gate failed twice on test/forecast-yard timing out under load (22 s against a kept
  6.6 s) and was being retried. Land it with
  `REVERTS_OK=1 WT=2026-12-28-sweep2 TAG=<tag> SHA=<sha> scripts/landing/gate.sh`. The reverts guard flags its
  deliberate document deletions.
- **The variation research,** branch variation-1228 in /var/tmp/kyrie/2026-12-28-variation: this note,
  scripts/census/variation.ts and doc/architecture/mission-22/gamma/variation-research.md. Land it after the batch.
- **Paused, not yours to land:** the earlier builder's line `solo-track-r5` (OR-7110) failed the reverts guard, and its
  many `r5-*` branches are on origin. Judge each with `git cherry origin/main <branch>` before reusing anything.

## The tags

The documents are at docs-archive, docs-prune, docs-decisions and docs-compact, all `-2026-12-28` and all pushed.
`git show <tag>:<path>` reads any of them; doc/ARCHIVE.md lists what each holds.

## Traps learned today

- **gate.sh** writes its logs to /var/tmp/kyrie/logs/<TAG>-run.log, not to the console. Its `WT` is the worktree's
  short name under /var/tmp/kyrie, not a path.
- **"rebase exit 4"** means main moved under register files. Rebase by hand and graft main's new rows into the
  compacted buglist; check for row-id collisions (two builders filed OR-10370 within the hour).
- **Never change a compiled source's line count** (.kyr, .scene, .mercy, .persona, .kyrt, .ohm), even in a comment.
  Source spans feed test/kyr-corpus-digest and line pins. Reflow within the original lines.
- **Deem is pinned twice:** package.json and packages/kyr-lang/package.json. Move both, or bun installs a second copy.
- **Lint can die of memory** under load with an empty log. Read the log; retry when the load falls.
- **A full-lane CI run** (`gh workflow run ci.yml --ref <branch>`) goes before landing anything that changes what a
  page offers, the rules, data, the gold, forecasts, fights or lives.
- **One builder at a time** on this machine. Read-only agents may run beside it.

# The inner loop and the landing, measured (12 December)

The owner, 12 December: "I also wanted to see if we could take a look at our test setup and landing process to see if
anything could be streamlined since that does seem to affect our inner loop." What follows is measured from the
landing queue's logs, the gate's logs, and CI's runs of 11 and 12 December; then what was cut, and what is proposed.

## Where the time goes

**A landing (the queue, one at a time), batch5 of 12 December: 11 minutes.**

| Step | Time |
|---|---|
| The gate's worktree (worktree add, bun install, cache seed), the rebase (rebase-register), check:fast | 3.5 min |
| test:small (three shards in parallel, about 100 s each) | 2 min |
| The push, and main's push run watched to green (eight shards, the push lane) | 6 min |

Landings of 11 December took 10 to 16 minutes each; seven landed that night. Batching (several branches squashed into
one stack, one gate, one push) took 11 to 13 minutes for four branches against about 45 serially.

**A branch's full run (workflow_dispatch, sixteen shards): 19 to 23 minutes of wall time,** about 190 runner-minutes.
The shards are balanced by test/timings.json, but the slowest is held by single long tests that no balancing splits:

| Shard 5 of 16 (the last of every run) | Time |
|---|---|
| "the gold over twenty lives" (test/gold-rounds), twenty walks in **one** test | 512 s |
| "a drawn country's declarations made as values" | 139 s |
| "the corpus entered by led lives", three seeds (test/gold-rounds) | 254 s |
| the rest of its 67 files | about 150 s |

The other shards end at 7 to 15 minutes; shard 5 at 18 to 23.

**Waste:**

- A builder's push to its branch started an eight-shard run (the `push` event fired on every branch), cancelled by
  hand once the builder dispatched its full run: about 60 runner-minutes a branch, for nothing.
- Rebases stopped on the horizon census's ledger (test/small/spec-horizons.test.ts): every branch that starts a tiny
  world appends a comment line to it, so any two such branches conflict. Three of 11 December's rebases stopped there,
  each resolved by hand, and the gate failed one landing (sheet1219: "rebase exit 2").
- test/gold-rounds, test/gold-rounds-b and test/adventures-entered had no kept time, so CI balanced around them blind.

## Cut (loop-1212)

1. **CI on push for main alone** (.github/workflows/ci.yml). A branch dispatches its own full run when it is ready, as
   every builder already does.
2. **The twenty lives split in two files** (test/gold-rounds.test.ts holds the first ten and the owner10 walk;
   test/gold-rounds-b.test.ts the second ten), so two shards carry them.
3. **The corpus census moved to the night's lane** (test/adventures-entered.test.ts, test/lanes.json's night): a
   measure of the corpus, not of a change, which the lanes' own rule keeps off a branch's run.
4. **Kept times for the three files** (test/timings.json), from the measured run 48314619463.
5. **The horizon ledger merged by union** in rebase-register.sh: both sides' comment lines kept, the count measured
   again after the rebase as before (`ratchets.ts update`).

Expected: a branch's full run about 13 to 15 minutes of wall time where it was 19 to 23; no cancelled push runs; no
landing stopped by the ledger. The next full runs measure it; this document records the reading when they are in.

**Read (12 December, run 48324884035 on loop-1212):** the full run 16 minutes of wall time (14:31:30 to 14:47:30)
where it had been 19 to 23; its sixteen suites ended between 14:38 and 14:47, a spread of 9 minutes where one shard had
run 8 to 15 minutes past the rest; the branch's own push started no run.

6. **Kyr's corpus digest regenerated in a rebase** (rebase-register.sh, loop2-1212): a generated file both sides rewrite
   had stopped arch1's landing (12 December, "STOP: test/fixtures/kyr-corpus-digest.json"); either side is taken and
   the digest written again from the tree, as the other generated files are.

## Proposed (not yet done)

- **Split the declarations test** ("a drawn country's declarations made as values", 139 s) by country, as the gold's
  lives were split, if shard 5 is still the last after the cuts.
- **The gate's test:small** repeats what the branch's full run proved, minus the rebase. Keep it (two minutes, and the
  rebase is exactly where interactions appear); but run check:fast and test:small concurrently on the gate's machine
  when the lock allows two (about a minute saved a landing).
- **The ratchets' ledger comments** in general (spec-horizons is the worst, but test/reads-census and others carry
  them too): history belongs to git. A floor ("max") ratchet could be raised by the nightly run's own commit (as the
  health page is) rather than by every branch, which would remove most ratchet conflicts between parallel builders.
  A decision for the owner's standing ruling that every ratchet moves only by a branch's measured change; held.
- **Landings in parallel:** the queue lands one line at a time because each push restarts main's run. Batching is the
  answer already in use (stack.sh); a nightly-style "train" (every green branch at a fixed hour, one stack) would
  make it the default rather than the lead's hand work.

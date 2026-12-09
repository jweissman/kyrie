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

7. **check:fast's memory** (the owner, 12 December: "Why does check:fast exhaust 2gb heap? Doesn't it just run
   ultrafast tests?"). It does not: check:fast is the haystack, tsc twice (the root and the web), ESLint with
   type-aware rules, then test:ultrafast (bun test --no-isolate, in parallel workers). Measured peaks:

   | Step | Warm | Cold (a new worktree, a gate) |
   |---|---|---|
   | haystack | 157 MB, 0.4 s | the same |
   | tsc (root, web) | 1.5 GB, 10.8 s both | 2.6 GB and 42 s (root), 1.3 GB and 19 s (web) |
   | ESLint (type-aware) | 245 MB, 3.1 s | 3.5 GB, 73 s |
   | test:ultrafast | 545 MB, 3.6 s | the same |

   The heap goes to the two TypeScript programs (tsc's, and typescript-eslint's own, 5,232 files each), not to the
   tests. Every gate ran them cold: the cache seed had stood from 27 November (tsc rechecks every file a changed one
   reaches, and twelve days of landings reach nearly all), and ESLint's cache is valid only for the root it was made
   in, which a gate named for each landing never repeated. Cut (loop2-1212): the gate keeps the seed fresh after each
   check:fast it passes (a seed at most one landing behind), and gates in one fixed worktree (wt-gate) whose ESLint
   cache the seed keeps.

8. **check:fast typechecks with TypeScript 7's native compiler** (tsgo, @typescript/native-preview, which the owner
   added on 12 December). Measured cold on the whole tree:

   | Project | tsc 5.9 | tsgo 7 |
   |---|---|---|
   | root (5,225 files) | 2.3–2.6 GB, 41–53 s | 2.3 GB, 6.7 s |
   | web (1,884 files) | 1.1–1.3 GB, 18–19 s | 1.0 GB, 2.7 s |

   Two differences mended so both pass: the ambient types named in tsconfig.json (TypeScript 7 includes no @types
   package unless named; 5.9 had included every one installed, three.js's and WebXR's globals in the root's program),
   and one flatMap's element type said (src/presentation/typography.ts: 7 infers a union of arrays where 5.9 had
   widened). CI's `typecheck` stays tsc 5.9, the parity check until 7 is released; ESLint's typed rules keep their own
   TypeScript 5.9 (typescript-eslint), so the two never meet. Memory is the same; the time falls about sevenfold.

   **Not taken, measured:** kyr-lang as a prebuilt library (project references) would take 15,000 of the 352,000 lines
   tsc reads out of its program, a few per cent: the program is the tests, the scripts and src itself. Every importer
   already names it `kyr-lang` (1,053 files, none by a path into packages/); renaming it `@kyr/lang` is mechanical when
   the packages are lifted. Untyped JSON (a `.d.json.ts` beside each large data file, so tsc reads a declared type and
   never parses the data) would save about 400 MB and a few seconds of tsc's; with tsgo's 9 s it is not worth the
   churn of typing each importer.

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

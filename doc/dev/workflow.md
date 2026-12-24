# Working in Kyrie: the inner loop, the gates, landing and the register

This guide is for a capable engineer or AI builder who is new to this codebase. It says how work is done here: how to
set up, what to run while you work, which lane of CI sees what, how a change lands on main, how the register of
defects and features is kept, and how cold play is run. Its last part is a table of the rules the project learned the
hard way. Each rule is marked by whether a mechanism enforces it or whether it is only written down.

The owner's standing rulings are in [AGENTS.md](../../AGENTS.md), and they win over this guide. Where a note and a
script disagree, this guide follows the script and says so. What is current (the slice's defects, the nightly's
readings) is in [STATUS.md](../STATUS.md) and the planning views, never here. The engine is described in
[architecture.md](architecture.md), and Kyr, data and Deem in [authoring.md](authoring.md).

Every command below was run in a fresh worktree on 21 December 2026 unless it says otherwise. Long suites, browsers
and world walks were not run; their behaviour is read from the scripts.

## 1. Setup

### The owner's checkout is not yours

`/home/jweissman/work/kyrie` belongs to the owner. Do not edit it, stash in it or run git in it. The one exception is
the fast-forward that landing does for you. Their uncommitted edits are requirements, and files they leave untracked
are checked in byte for byte from a worktree. Run git as `git -C <path>`, and guard every `cd` that precedes a git
command: `cd <worktree> || exit 1`.

### A worktree

```sh
cd /home/jweissman/work/kyrie && git fetch -q origin \
  && scripts/machine/worktree.sh 2026-12-28-mything origin/main mything-1228
# prints: /var/tmp/kyrie/2026-12-28-mything (without assets/)
```

[scripts/machine/worktree.sh](../../scripts/machine/worktree.sh) `<name> <base> [<new branch>]` does all of the
following:

- It makes the worktree under `/var/tmp/kyrie`, or under `KYRIE_WORKTREES` if that is set. Without a branch it
  makes a detached worktree.
- It makes a sparse checkout without `assets/`, the owner's 1.7 GB of paintings. The setting is made for that
  worktree alone, never in the shared `.git/config`. `FULL=1` makes a full checkout, which you need for painting work
  and the images lane.
- It sets the merge drivers for this worktree ([merge-drivers.sh](../../scripts/landing/merge-drivers.sh)): the
  ratchets, the kept times and `features.json` merged by key, the registers by row. A plain `git rebase` uses them.
- It runs `bun install --frozen-lockfile`, which makes the generated files the code loads, then seeds tsc's and the
  Kyr parse store's caches from `/var/tmp/kyrie/cache-seed` ([cache-seed.sh](../../scripts/machine/cache-seed.sh)).
  The parse store is shared by hard links, so a new tree costs little of the disk.

Use a dated name, and check that it is free first; the script refuses a path that exists. Remove the worktree once
its branch has landed. [sweep.py](../../scripts/machine/sweep.py) says which idle worktrees can go with nothing lost,
and `--apply` gives them back; their branches stay. `scripts/support` names every tool in one word: `scripts/support help` lists them.

### Generated files

[scripts/generated-outputs.json](../../scripts/generated-outputs.json) lists them, in two kinds. What the code reads as
it loads (the generated tables, the encyclopedia's names, the page's copy of `data/`) is made at install, and again by
`bash scripts/bootstrap-artifacts.sh` or `bun scripts/build-bundles.ts` after an edit to `data/`: a few seconds. The
reports (the feature map's Markdown, the handbooks, the lookbook, the SRD and Orsino readings, the doc inventory) are
made when you ask: `bun scripts/reports.ts`, or `bun scripts/reports.ts handbook` for one. Generated files are never committed; `test/small/doc-links` fails if one is
tracked. `bun install` skips the bootstrap when nothing changed (OR-7780), so run it yourself after a rebase.
worktree.sh, land.sh and stack.sh already run it.

### Heavy runs and the machine

[scripts/machine/heavy.sh](../../scripts/machine/heavy.sh) `<command…>` runs a heavy command in one of three slots.
Each slot is a `flock` on `/var/tmp/kyrie/heavy*.lock` and runs under a `systemd-run` memory ceiling (5 GB, or
`KYRIE_HEAVY_MAX`). A runaway run is killed with exit 137 rather than hanging WSL. Where there is no lock directory or
no systemd (CI, a cloud builder), it simply runs the command. Inside a slot (`KYRIE_HEAVY_HELD`) a nested call runs in
place.

- `bun run check:fast` wraps itself in heavy.sh. **`bun run test:small` does not**: call it as
  `scripts/machine/heavy.sh bun run test:small`, as gate.sh and finish.sh do.
- heavy.sh takes one of three slots (5 GB each), not the machine whole.
- On this machine, run no long suites, browsers, tours or world walks. They are CI's load.

## 2. The inner loop

| Command | What it runs | Measured |
|---|---|---|
| `bun run check:fast` | all at once, under heavy.sh: `haystack verify`, `tsgo` over `.` and over `web`, `lint:fast` (eslint over the files changed against origin/main), and the ultrafast specs | 16 s warm |
| `scripts/machine/heavy.sh bun run test:small` | every spec in `test/small/` and `packages/*/test/`, minus the quarantine, in three `--no-isolate` shards ([test-small.sh](../../scripts/test-small.sh)) | 5 min, beside another suite |
| `bun test test/small/gold-contract.test.ts` | one spec | 1.7 s |
| `bun run test:lang` | the language alone: `packages/kyr-lang` typechecked and its specs run from its own folder, nothing of Kyrie loaded ([its README](../../packages/kyr-lang/README.md)) | 4 s |
| `bun run test:for [component or file]` | the specs nearest what differs from origin/main, or a component's ([test-for.ts](../../scripts/test-for.ts)): 90 s of kept time, nearest first; it replaces nothing in the gate | about a minute |
| `bun run test:changed` | the quick specs whose imports reach what you changed since HEAD, plus the world canary when the change can move every world ([test-changed.ts](../../scripts/test-changed.ts)) | varies |
| `bun run lint` | the full type-aware eslint, as CI's check job and land.sh run it | about 2 minutes cold |

- **The ultrafast suite** ([test-ultrafast.ts](../../scripts/test-ultrafast.ts)) is the spec files that start no
  world, or a declared horizon, and took under 0.25 s by their kept times. They run in `--no-isolate` mode.
- **A single spec:** guard the path. A bare `bun test` with an empty `$f` runs the whole suite:
  `f=test/small/x.test.ts; test -n "$f" && bun test "$f"`. Use `-t '<name>'` for one test.
- **Gate on the exit status,** read in its own call, before you commit. Never grep the output for "0 fail".
- **The lint limits** are the owner's ([eslint.config.mts](../../eslint.config.mts)). They are 120 characters a line,
  380 lines a file, 55 lines a function, four parameters and one class a file, with no stray functions or arrows
  assigned to variables. Split the code to meet them; never loosen them. `lint:fast` lints only the changed files,
  so run `bun run lint` before you land anything that changes types or config.

### Cheap proofs: Tiny fragments

Pay only for the semantics under test. [test/support/tiny.ts](../../test/support/tiny.ts) starts the smallest world a
rule can be proved in: one Kyr module written in the spec, on the shared rules, in about 0.2 s warm against 7 to 10 s
for a generated country. Its ids are the module's own under `t__`, and its company must be called `party`. With a
horizon, it installs only the kernel of the shared rules and the packages you name, and a read beyond the horizon
fails.

```ts
const t = await Tiny.start(`Place yard "the yard" is room at 0, 0 outdoors. Company party "You" of 1 at yard.`);
const h = await Tiny.start(kyr, { horizon: ['needs'] });   // the kernel, food and sleep, nothing else
```

`test/small/gold-contract.test.ts` is a good model: a twelve-line country, one aim followed, and the contract's
reader shown to catch each way of breaking it. [scripts/spec-horizons.ts](../../scripts/spec-horizons.ts) classes
every spec by the dearest thing it starts: `none`, `horizon`, `rules`, `world` or `corpus`. The
`spec-horizons.horizon` and `spec-horizons.rules` ratchets hold those counts, so the horizon specs do not fall and the
whole-rules specs do not rise. A failure found at a higher rung (a walk, a browser, a cold run) becomes the cheapest
reliable fragment that reproduces it.

## 3. The lanes and what each runs

### The key fact

**Main's push CI runs the push lane only. A green push run is not a green suite.** On 21 December the push lane held
1,789 spec files and 43 kept CI-minutes. The branch lane held 2,562 files and 598 kept minutes. About 770 slower
files, the world-level walks among them, run only on a dispatched branch run, on a pull request, and in the nightly.
Main went red four times on 26 December this way. Each time, a helper's behaviour change broke a world pin that only
the full suite runs.

`bun scripts/test-lane.ts <lane> [--sum]` prints a lane's files, or with `--sum` its count and kept minutes.

| Lane | What it holds |
|---|---|
| `push` | Every file under `push.under` (10,000 ms) by [test/timings.json](../../test/timings.json), all of `test/small/` and `packages/*/test/`, every untimed spec, and the sentinels (none now). It excludes the files listed in `push.away` (each with its reason), browser and images specs, and the quarantine. |
| `rest` | The non-browser specs outside `push`. |
| `all` | Every non-browser, non-images spec outside the quarantine. The nightly runs this. |
| `branch` | `all` minus `night` (specs that measure the corpus rather than a change). A dispatched or pull-request run takes this. |
| `browser` | `*-browser.test.ts`. These skip without `KYRIE_BROWSER=1`. |
| `images` | `*-images.test.ts`. These skip without `KYRIE_IMAGES=1` and run only on a full checkout. |
| `quarantine` | The files in [test/quarantine.json](../../test/quarantine.json). |

The adventures' own specs (`test/adventures.test.ts`) are in no lane. Each CI shard runs its share through
[scripts/test-adventures.sh](../../scripts/test-adventures.sh).

### The ten-second rule

The owner's rule is that no test over ten seconds runs on the push suite. Lane selection enforces it: a file goes on
the push lane by its kept time. `test/small/push-lane` fails if a push file, or any `test/small` file, is over ten kept
seconds, and it holds the world canary ([test/canary.json](../../test/canary.json)) to its budget of about two
minutes. A slow spec is made cheaper, or it moves out: add it to `push.away` with a reason, or move it out of
`test/small`.

### CI ([.github/workflows/ci.yml](../../.github/workflows/ci.yml))

It runs on a push to main (except a push touching `assets/bg/**` alone), on a pull request, and on
`workflow_dispatch`. A push to any other branch starts nothing.

| Job | On a push to main | On a dispatch or a pull request |
|---|---|---|
| lint and types (`bun run lint`, `bun run typecheck`) | yes | yes |
| player contracts (`test:intent`, `test:honest`), and the small worlds in two parts (`test:small`) | yes | yes |
| the language (`test:lang`, then `test:lang:corpus`: the corpus's digest and `bin/kyrie lint`) | yes | yes |
| the images (full checkout, `KYRIE_IMAGES=1`) | yes | yes |
| the page boots (Chromium, `frame-browser` at 820 × 1180) | yes | **no** (push or pull request only) |
| suite | the `push` lane in 8 shards | the `branch` lane in 16 shards |

Ask for the full run on your branch:

```sh
git -C <worktree> push -q -f origin HEAD:<branch> && gh workflow run ci.yml --ref <branch>
```

`scripts/support finish <worktree>` does the same and more. It regenerates the generated files, builds the web, runs
check:fast and test:small under heavy.sh, force-pushes the branch, dispatches CI and prints the run id.
[scripts/landing/full.sh](../../scripts/landing/full.sh) `<sha>` pushes to a `check-<sha>` branch, waits for the full
run, and lands with land.sh only if it is green.

The Pages deploy ([pages.yml](../../.github/workflows/pages.yml)) runs only after a green CI run on a push to main.

### The nightly ([.github/workflows/nightly.yml](../../.github/workflows/nightly.yml))

It runs at 08:00 UTC on main. On a dispatch with no `only`, it runs every job, and on main alone. A branch must name
its jobs, and that is the lead's call: `gh workflow run nightly.yml --ref <branch> -f only="quality browser"`.
Builders dispatch `ci.yml` only.

| Stage | Jobs |
|---|---|
| 1 | `suite`: the `all` lane in 16 shards |
| 2 | `quality` (the experience gate) and the cold-start shield; `quantity` (the world gate); `paintings`, `starts` and `earnings` (quantity groups of their own); `honesty` (every mark led with, pressed and held to its promise, in three parts); `kyr-lint` over every campaign and three drawn worlds |
| 3 (evidence) | `play`: autoplay and the experiential matrix |
| 4 | `long` (long descents); `browser` (the browser lane in 6 shards); `webkit` (the first hour in WebKit); `tour` (the reference hour, evidence) |
| outside the funnel | `health`: the health meter, the Atlas census's strict pass, and the exit page. It commits health.json, health.md and STATUS.md's head to main. It is a window, never a gate. |

The `funnel` job reads every stage and is red if any non-evidence job is not green. Every job runs whatever the others
do. Other scheduled workflows are [soak.yml](../../.github/workflows/soak.yml) (every six hours: each calling's longest
life), [contact-sheets.yml](../../.github/workflows/contact-sheets.yml) (09:30 UTC) and
[haystack-shadow.yml](../../.github/workflows/haystack-shadow.yml) (informational).

### The browser and images lanes

Browser specs need Chromium. They run in the nightly's `browser` job, and the one boot spec runs on every push. On this
machine, a cold-play session or a contact sheet needs the NSS libraries:
`LD_LIBRARY_PATH=$HOME/.cache/kyrie-nss/root/usr/lib/x86_64-linux-gnu`. Image specs read `assets/` and need a `FULL=1`
worktree: `KYRIE_IMAGES=1 bun test $(bun scripts/test-lane.ts images)`.

### The quarantine

A flaky spec goes into [test/quarantine.json](../../test/quarantine.json) with `since`, `why` and `lower`, the
cheaper test that would replace it. It is held out of every gating lane and out of test:small. It runs only in
[quarantine.yml](../../.github/workflows/quarantine.yml), after a green CI run on main, and that workflow never fails.
A spec leaves the quarantine by being rewritten lower, or by passing there run after run.

### Timings

[test/timings.json](../../test/timings.json) (`{version, files}`, in ms) balances the shards and decides the push lane.
A new or moved spec lands with a real kept time in the same commit. In practice:

- Measure it (`bun test <file>` prints the time) and add one line for the file by hand. **Do not run
  `bun test --update-timings` locally**: it rewrites and reorders the whole file.
- Or take the times from a CI run: `bun scripts/timings-from-ci.ts <run id>` (untimed files only; `--all` for every
  file), or `bun scripts/timings-from-junit.ts <dir>` over downloaded reports.
- The `untimed-specs` ratchet (51 on 21 December, outside `test/small`) is held by `test/small/untimed-held`. Never
  raise it by hand.
- An untimed file runs on every push whatever it costs.

## 4. Ratchets, gates and contracts

### The ratchet ledger

[ratchets.json](../../ratchets.json) holds about 550 keys, each `{direction: "min" | "max", value}`. A `min` may only
fall and a `max` may only rise. Census specs in `test/small` read the ledger and fail when a measure passes its value.

- `bun scripts/ratchets.ts update` measures the censuses that can be read from code: layers, cycles, canon reads and
  ports, presenter reads, engine word-reads, empty words, Kyr writers, spec horizons, label lint and others. It writes
  only gains. It fails if a measure went back. Every landing runs it, so a branch need not write its own falls.
- In a census counted by file, edge or chapter (`RatchetMerge.none`), a key the ledger does not hold is held at none.
  A new one is refused unless the census as a whole has not risen, as when a file is split.
- `bun scripts/ratchet-census.ts [--each]` lists every ratchet by family, with its gap to zero.
- The merge driver ([scripts/ratchet-merge.ts](../../scripts/ratchet-merge.ts)) keeps the stricter value of a key
  that both sides moved, and refuses one weaker than main's, naming it. rebase-register.sh then measures again
  and prints the commands for keys it cannot measure (the quality and quantity walks).
- Ratchets may move on a branch. On main they only ever fall. The merge driver catches a loosening only when both
  sides touched the file; the rebase says every key held weaker than main's (`LOOSENED AGAINST`), for a person.

### The experience gate: `bun run quality`

[scripts/quality/quality.ts](../../scripts/quality/quality.ts) reads, from one replay of the warrior's golden walk:

- the slice's P0/P1 count;
- the start and the first act;
- the median and p95 turn, still turn, decision and journey leg;
- the heap a turn keeps;
- the words read and the screens' crowding;
- the continuity census's breaches and the told contract's breaches;
- main's CI minutes;
- and more.

Each is compared with [scripts/quality/baseline.json](../../scripts/quality/baseline.json), which has separate `ci`
and `local` sections. A count may not rise. A time may pass its baseline by its slack: half again for a median, more
for a p95. Lower a baseline with `--update` when a number falls; `--update --from=<run id>` takes CI's readings from a
nightly's log. Never widen a band to pass. `--only=slice,turn,…` reads a part. It is a heavy walk: it runs in the
nightly, not on this machine.

### The world gate: `bun run quantity`

[scripts/quantity/quantity.ts](../../scripts/quantity/quantity.ts) reads the world over generated countries and walked
runs. It covers combat density and fairness, the economy, Atlas density, reach, situations, errands, the first dungeon
and stranded content. Each measure is a band (hand-written in [baseline.json](../../scripts/quantity/baseline.json)
with its reason in `measures.ts`) or a ratchet. `--only <groups>` reads part of it. `--update` writes the ratchets
that moved the right way. `--rebase` writes every ratchet as read, for a change meant to move one the wrong way; say
why in the commit. A band passes because the world is right, never by widening it. See
[quantity.md](../architecture/quantity.md).

### The trust contracts

The contracts are invariants that hold whatever the content. They are the alternative to pins that assert exact
labels.

| Contract | Mechanism |
|---|---|
| **The told contract**: what an act's telling says matches what the act did. Its breaches are a change of note left untold, a false state drawn, and a row's promise broken. | [test/support/told-contract.ts](../../test/support/told-contract.ts), walked at every turn by the golden walks, HonestPlayer and GoldRounds. It is held by `test/small/told-contract` and many `*-told` specs, and counted by the quality gate's `told` measure (0). |
| **The gold contract**: with an aim followed, every turn has exactly one of a witnessed gold step, a grave but led step, or a stated frontier. | `GoldRounds.breach` ([test/support/gold-rounds.ts](../../test/support/gold-rounds.ts)), held by `test/small/gold-contract` and `test/gold-rounds*`. |
| **Client parity**: the page's engine host and the terminal session, given the same commands from one world, offer the same things for the same reasons. | `test/client-parity`, `test/client-parity-fight`, `test/focus-parity`, `test/offer-parity`. The health page reports parity. |
| **The Atlas census**: every coloured row or likeness has a ground the company has. | [scripts/atlas-census.ts](../../scripts/atlas-census.ts) `[--strict]`, `test/atlas-epistemology` (suite) and `test/small/atlas-grounds`. The nightly's health job runs the strict pass as a window. |

`test/support/told-contract.ts` is one of the hot files that every branch touches. When several branches edit it,
rebase each later branch onto the earlier branch's head.

### Kept traces

[test/traces.test.ts](../../test/traces.test.ts) replays each trace in `test/fixtures/traces` and holds it to where it
came. A change that alters every world underneath (a new shared rule, a new kept fact) moves the step checksums while
play still comes where it came.

- `bun scripts/trace-repin.ts <trace>` plays the trace again without its checksums. It writes them only if the trace
  reaches the same place, watch and words, and it fails (exit 1) if play goes elsewhere.
- Say "re-pin the kept trace" and record why in the spec's header comment.
- rebase-register.sh and stack.sh run [traces-repin.sh](../../scripts/landing/traces-repin.sh) on a trace whose
  checksums both sides moved, and stop only where play goes elsewhere.

### Contact sheets

Every change to the page lands with a contact sheet at 1280 and 390 that its builder has looked at, page by page.
[scripts/contact-sheets.ts](../../scripts/contact-sheets.ts) needs Chromium. Because browsers are CI's load on this
machine, dispatch the workflow and download its artifact:

```sh
gh workflow run contact-sheets.yml --ref <branch> -f sizes=1280x800,390x844 -f walks=hole,ravine
gh run download <run> -n contact-sheets -D <dir>      # then open <dir>/index.html
```

A whole run holds two ratchets in `ratchets.json`:

- `contrast.<sizes>`: lines below WCAG AA ([contact-sheet-contrast.ts](../../scripts/contact-sheet-contrast.ts));
- `geometry.<sizes>`: the frame's breaches, such as text under another slot, overlap, a control outside the safe zone,
  `wrap` and `height` ([contact-sheet-geometry.ts](../../scripts/contact-sheet-geometry.ts)).

A run of some walks only says its counts and holds nothing. The contact-sheets workflow is evidence: it fails no CI and
holds no deploy.

## 5. Landing

### The pieces

| Script | What it does |
|---|---|
| [rebase-register.sh](../../scripts/landing/rebase-register.sh) (`scripts/support rebase`) | Rebases the worktree onto origin/main. It resolves the register's conflicts by row (`resolve-register.py`), `planning.json` (`planning-merge.py`), `feature-map.json`, the ratchets (by key), timings, the corpus digest and kept traces (re-pinned). It runs `ratchets.ts update`, `features.ts migrate --apply` and a duplicate-id check. Any other conflict aborts with `STOP: <file>`. It refuses the owner's checkout. |
| [reverts-guard.sh](../../scripts/landing/reverts-guard.sh) | Refuses a stack that deletes a file main touched in the last three days. `REVERTS_OK=1` passes it knowingly. Delete a spec only by judgment, never to hide a red. |
| [gate.sh](../../scripts/landing/gate.sh) (`WT= TAG= SHA=`) | Works in a throwaway worktree (`/var/tmp/kyrie/wt-gate`) at the sha. It rebases, installs, runs the reverts guard, then check:fast and test:small under heavy.sh, each retried once on failure. If main moved it rebases again; it calls land.sh with `KYRIE_LAND_FF` set to the owner's checkout. Logs are in `/var/tmp/kyrie/logs/<tag>-*.log`. |
| [land.sh](../../scripts/landing/land.sh) `<sha>` | Under a lock, in `/var/tmp/kyrie/wt-land`, it waits until main's push and Pages runs are idle. If main moved, it rebases with the merge drivers, re-bootstraps and runs check:fast. It runs the full `bun run lint`, then lists the register rows that cite a changed spec (`READ AGAIN:`). It pushes and watches its own CI run by head sha, printing `CI GREEN` or `CI RED`. It fast-forwards `KYRIE_LAND_FF` only to a green main. |
| [stack.sh](../../scripts/landing/stack.sh) `<sha>…` | Cherry-picks a batch onto the current worktree's HEAD, resolving the register's files as the rebase does. Any other conflict stops with `STOP at <sha>: <file>` (exit 2). It refuses the owner's checkout. |
| [queue.sh](../../scripts/landing/queue.sh) `[--watch] <file>` | Lands a queue file's lines in order (below). |
| [finish.sh](../../scripts/landing/finish.sh), [full.sh](../../scripts/landing/full.sh) | Run the branch's full CI lane (section 3). |

Land an explicit sha, never `HEAD`. A landing rebases, so the sha changes: never wait for the old id to appear on
main. To ask whether a commit has landed, run `git cherry origin/main <sha>`; no `+` means it has.

### The queue

Use the active queue file when another landing is in progress. All queues use the same
`wt-gate` checkout. The gate takes `gate.lock` before touching that checkout and holds it
through cleanup. Restart older queue runners after upgrading to pick up this protection.

One runner over one file replaces hand-made chains of waits:

```
# a comment; a line the runner has taken becomes "# done <tag> …", "# failed <tag> …" or "# red <tag> …"
mytag  2026-12-28-mything  <sha>          a branch's head, gated and landed as it is
batch  -                   <sha>,<sha>    a batch, stacked by stack.sh in a fresh worktree off main, gated once
mend-x 2026-12-28-mend     <sha>          a mend: lands alone, and runs even while main is red
solo-y 2026-12-28-y        <sha>          lands alone
```

```sh
scripts/support queue-add /var/tmp/kyrie/queue.txt mytag 2026-12-28-mything <sha>
cd /var/tmp/kyrie/<a worktree> || exit 1; scripts/landing/queue.sh --watch /var/tmp/kyrie/queue.txt
```

- **Before each landing,** the queue reads main's last push run. If it is red, the queue stops (exit 3) unless the
  tag begins `mend`.
- **Batching:** plain lines waiting in a row land together. They are stacked, gated once, and main's CI is waited on
  once. A batch that fails its gate is taken again, one line at a time, so that the failing line is named.
- **After a red:** if a landing leaves main red, the queue marks the line `red` and stops (exit 4). A person mends or
  reverts it, then restarts the queue.
- **Branch evidence.** Before stacking, the queue checks each submitted head against the merge base with
  origin/main. Changes to player, runtime, Kyr, world, canon, game data or browser play code need a green
  dispatch of ci.yml at that commit with every suite shard present and green. The check covers each input
  branch. The combined and rebased tree still goes through the local gate and main's push CI. A missing or
  incomplete run stops the queue before it edits the file (exit 5). Dispatch the full run and restart the queue
  once it passes. A hand-picked batch gives each listed commit separately, so prefer a single tested branch
  head for a series. A red scheduled nightly on main warns here to keep the repair path open.

### Reading CI

```sh
gh run list --workflow ci.yml --branch main --event push --limit 3
gh run list --workflow nightly.yml --branch main --limit 3
gh run view <id> --log-failed            # the failing steps' logs
gh run watch <id> --interval 60          # one watch at a time
gh run rerun <id> --failed               # rerun only the failed jobs
bun scripts/ci-status.ts [--all]         # what is queued and running, and what looks stuck
scripts/support red                      # exit 0 if main's last push run is red
```

- **Read the nightly every morning.** A red nightly is a red main for the slice. Read the funnel's summary, then each
  failing job's annotations, job by job, before you say what is mended.
- **A cancelled job is unknown, never green.** A shard that runs out of its time is marked cancelled, and its reds
  are hidden. Split or cheapen it first.
- **Compare like with like.** Before you blame a branch's full-lane red, compare it with main's same lane on the last
  nightly. About 26 full-lane reds once piled up on main unseen.
- **GitHub's network flakes:** checkout and install failures are common. Rerun the failed jobs with
  `gh run rerun <id> --failed` before you believe a red.
- **Runners vary:** read a slower start against the compute control before you call the game slower.
- Docs-only commits land once a day, in a batch.

## 6. The register

The model is [doc/architecture/registers.md](../architecture/registers.md): features as files, a buglist and a
record. [haystack.md](../architecture/haystack.md) describes the control plane over them.

### Feature files

Each capability of [feature-map.json](../architecture/feature-map.json) has its file,
`doc/features/<aspect>/<capability>.feature`; the aspects are `I-play` to `VI-platform`. A file holds scenarios of
two kinds.

A **met scenario** names its proof:

```
  Scenario: is taken from in the pack, not the scene, for every client
    Spec: test/features/interface/fallen-pack.pin.test.ts
    In: a fallen companion's pack
    Test: is taken from in the pack, not the scene, for every client
```

`Spec:` is a path from the repository root. Each `In:` is a `describe`, outermost first. `Test:` is the `it` or
`test` name. It runs as `bun test <spec> -t '(^| )<In…> <Test>$'`. `haystack verify`, part of check:fast, fails the
proof if any of these hold:

- the spec does not exist;
- the spec is quarantined;
- the spec has no such test or describe;
- the test is declared `it.todo`, `it.failing` or `it.skip`;
- the test failed on its last recorded run.

A **wanted scenario** has no `Spec:`. It carries tags (`@OR-1203 @P2 @direction`) and the lines `Wanted:` (what to add),
`How:`, `Status:` and `When:`. Requirements and directions live here, never in the buglist.

- `bun scripts/features.ts run <capability | aspect | all>` runs the met scenarios' specs. Never run `all` locally:
  it is a whole suite.
- `bun scripts/features.ts census [--write]` reports the capabilities without a representative, that is, without a
  met scenario whose spec passes. Its ratchet, [feature-census.json](../architecture/feature-census.json), only falls,
  and haystack fails on a capability that newly lacks one.
- `bun scripts/features.ts migrate --apply` moves rows filed in the record to the two registers. rebase-register.sh
  runs it.

### The buglist

[doc/architecture/bugs.md](../architecture/bugs.md) holds defects only. A defect is an observed violation of a claimed
contract. Its sections follow the aspects, and its columns are:

`| id | what | sources | status | pri | blocked by | capability | when |`

File a defect at the end of its capability's aspect, with the next id of your id block; the lead gives each builder
one. Never put a `|` inside a cell. A row is `open`, `closed`, `duplicate`, `deferred` or `reference`, and nothing
else. There is no "partly": close on the proving spec, and split the remainder into a row of its own.
`test/small/closure-lint` checks that a closure cites specs that exist and answers each clause.
`bun scripts/register-archive.ts --apply` moves closed rows to the record.

**The record** is [record.md](../architecture/record.md): one line for every row no longer live, sorted by id, `| id |
what | status | pri | capability |`, its words to twelve and its status as the state word and date with the proof spec
or where it went. It is an index, not a register: nothing live is filed there, and the closure lint reads a closure
while it stands in the buglist, never again once it has moved. A row's full text is in git's history at the commit
before it moved; the rows moved on 28 December, with the record in full (open-register.md) and its archive, are at the
tag docs-compact-2026-12-28 (`git show docs-compact-2026-12-28:doc/architecture/bugs.md`). The readers read the record
and the buglist as one (`RegisterTickets.text()`), so a row's state, priority and capability read as they did.

### The slice and the queue: planning.json

[doc/architecture/mission-22/planning.json](../architecture/mission-22/planning.json) declares:

- `slice`: its `scope`, its `members` (the row ids in the supported first hour) and `outside`
  (`{id: reason}`);
- `active`: at most ten `blockers` and three `platform` items, each `{id, owner, accept}`, and `urgent`
  (`{id, why, displaced}`).

Only the lead edits the active queue. `bun scripts/planning-views.ts` prints the registers' counts, the slice's gate
(live P0/P1 against every declared row) and the queue against its limits.

### features.json placements

[doc/architecture/features.json](../architecture/features.json) places every register row on a feature. A row is
placed by its entry in `rows`, then by the first `byText` rule its words match (for the prefixes in `textFirst`), then
by its id's prefix in `byPrefix`. `test/small/register-tickets` fails on a row placed on a feature that does not
exist, or on a file that is not in key order. It merges by key; the merge driver is
[features-merge.ts](../../scripts/landing/features-merge.ts).

### The instruments

```sh
bun scripts/planning-views.ts                       # registers, the slice's gate, the active queue
bun scripts/planning-instruments.ts defects|atlas|roadmap|trend|next|exit|dividend|health [--no-record]
bun scripts/haystack.ts verify                      # planning · proofs · census · ratchets (in check:fast)
scripts/support health                              # the health page, instant
bun scripts/health/tracks.ts                        # the language, expressivity and maturity tracks, read now
```

A row's kind (defect, requirement or direction) comes from its register. A reclassification goes in
[register-kinds.json](../architecture/register-kinds.json) with its reason. The common blockers are listed in its
`blockedBy`. Take the numbers in a hand-over from these commands on the day you write it, never carried over from an
older note.

### The owner's asks

Every ask is saved **verbatim** on the day it is made, in `doc/architecture/mission-22/beta/asks/<date>-<slug>.md`,
with the lead's call beneath it. Its work items are filed as rows the same day, and each row cites the ask by its file
name. On 28 December a mechanical check found 53 of 176 asks cited by no row, ledger or rule. A direction is dropped
by a decision, never by a migration; the register of decisions is [DECISIONS.md](../DECISIONS.md).

### Common failures and their fixes

| Failure | Where it shows | Fix |
|---|---|---|
| `OR-n is a live P1 and neither in the slice nor said to be outside it` | haystack (check:fast) | Add the id to `slice.members` in planning.json, or to `slice.outside` with a reason. |
| `OR-n is outside the slice with no reason` or `is both in the slice and outside it` | haystack | Give the reason, or remove one of the two entries. |
| `proof: <cap>: no test "<name>" in <spec>` or `no describe …` | haystack | Copy the `it` and `describe` names exactly. The `In:` chain is outermost first. |
| `"<name>" is declared todo` (or failing or skip) | haystack | The scenario is not met: make it a wanted one, or make the test pass as a plain `it`. |
| `<cap>: newly lacks a representative` | haystack | A met scenario's proof broke, or its spec moved: mend the proof. Do not edit the census. |
| features.json out of order | `test/small/register-tickets` | `bun scripts/features-format.ts --write` |
| a row placed on a feature that does not exist | `test/small/register-tickets` | Place the row on a real feature in features.json's `rows`. |
| `duplicate issue id` or `DUPLICATE ROWS` | haystack, rebase-register.sh | Two branches used one id. Renumber yours from your block. |
| `STOP: <file>` in a rebase or stack | rebase-register.sh, stack.sh | A conflict outside the register. Rebase by hand in your worktree, then queue again. |
| `RATCHET MEASUREMENT WENT BACK` | rebase-register.sh | Your code made a census worse. Fix the code, not the ledger. |

## 7. Cold play

Cold play is rung four of the acceptance ladder: blind agents of stated kinds play the rendered page. Their success is
never reported as human acceptance, and no gate waits on a human. The method is in
doc/cold-play/regimen.md (archived: docs-prune-2026-12-28) and [rubric.md](../cold-play/rubric.md). The kit is in
mission-22/beta/cold (doc/architecture/mission-22/beta/cold/README.md (archived: docs-prune-2026-12-28)).

- **A session.** The lead starts it, not the agent:

  ```sh
  KYRIE_BROWSER=1 LD_LIBRARY_PATH=$HOME/.cache/kyrie-nss/root/usr/lib/x86_64-linux-gnu \
    bun scripts/cold-play/blind-page.ts /var/tmp/kyrie-cold/<date>-<kind>-<n> --world iscoed --size 1280x800 \
    --brief doc/architecture/mission-22/beta/cold/briefs/<kind>.md
  ```

  [blind-page.ts](../../scripts/cold-play/blind-page.ts) builds the page and serves it over http as Pages does. It
  waits on `in.txt`. The agent gets the folder alone and plays only through `play.sh look | press <words> | hold
  <words> | key <key> | shot`. It sees the page's words and the mark colours, never an id, a selector or the source.
  `echo quit >> <folder>/in.txt` ends the session. [scripts/cold-play.sh](../../scripts/cold-play.sh) is the older
  runner for the terminal or the deployed page.
- **The briefs.** `common.md` goes with every kind; the kinds are `careful-reader`, `impatient-presser`, `wanderer`,
  `gold-follower` and `gold-ignorer`. Rotate the kinds so that rounds are independent readings.
- **Judging.** The reference loop's rubric is now version 3. The judge, briefed by `briefs/judge.md` and a second agent
  that does not play, first decides whether the run passed. A single failure of the basic elements makes it a
  `FAILED RUN` with no score. Those failures are a softlock, a lost or false state, an act that lies, a dead control or
  an untold consequence, the gold going round, an unforeseeable death, or any P0. Only a run that passes is scored on
  fourteen criteria, `TOTAL: n / 100`. [scripts/cold-play/judge.sh](../../scripts/cold-play/judge.sh) judges a
  terminal round on the older version 2.
- **Results.** Results go in `results/<date>-<kind>-<n>/`: log.md, report.md, turns.txt, about.txt, judge.md. Each
  failure is triaged into the register (checked against main, deduplicated, given a priority and a verification),
  never straight from a report. A failed run is patched, and the same run is played again on the patched main.
- **Families.** Since 26 December
  ([asks/2026-12-18-structure.md](../architecture/mission-22/beta/asks/2026-12-18-structure.md)), a cold-run failure
  is classed into a family, and each family is one missing invariant of the engine. There are four:
  1. the telling is written apart from the change (OR-10210);
  2. one fact has several reckonings (OR-10211);
  3. an act has nothing behind it, or a told event is told again (OR-10212);
  4. the world does not keep the words (OR-10213).

  A failure is mended by the family's invariant, at the one command lifecycle or the one query a fact has, never as a
  case. Its row closes on the family's proving spec. The told contract is where the families become mechanisms.

## 8. The rules learned

A lesson is kept only when it becomes a mechanism. The same three lessons were written on 7 December, again on
16 December, and learned again on 26 December, because they stayed prose. In the table, **Enforced** names the
mechanism that stops a breach. **Partly** names what is caught and what is not. **Written** names where the rule lives
as words only. The written rows are the next revision's work.

| # | Rule | State | Mechanism, or where it is written |
|---|---|---|---|
| 1 | Main's push CI is not the full suite: a change to the gold, forecasts, fights, lives, rows, presentation, rules or data goes green on a dispatched full-lane run (`ci.yml --ref <branch>`) before it is queued | **Enforced** | scripts/landing/evidence.ts checks the submitted revisions before queue.sh stacks them. |
| 2 | Read the nightly every morning; a red nightly is a red main for the slice | **Partly** | The queue warns on a red scheduled night. The nightly reports failed gate stages in STATUS.md. The lead still reads the failed jobs. |
| 3 | Work single-file, or nearly: parallel builders collide in the hot files (told-contract.ts, bugs.md, timings.json, ratchets.json) | **Written** | AGENTS.md (one builder at a time, the owner, 26 December); retro-2026-12-07.md; handoff-r4.md. The merge drivers soften the collisions. |
| 4 | A cancelled CI job is unknown, never green | **Written** | retro-2026-12-16.md, postscript |
| 5 | Never land onto a red main, except a mend | **Enforced** | queue.sh stops before a line while main's push run is red, unless the tag is `mend…` |
| 6 | Fast-forward the owner's checkout only to a green main | **Enforced** | land.sh (`FF HELD`) |
| 7 | Batch landings: one gate and one CI wait for what is ready | **Enforced** | queue.sh batches the plain lines waiting in a row |
| 8 | Never edit, stash or rebase in the owner's checkout | **Partly** | rebase-register.sh, stack.sh and finish.sh refuse it. Edits and `git stash` are stopped by AGENTS.md alone. |
| 9 | No test over ten seconds on the push lane | **Enforced** | test-lane.ts picks files by kept time; `test/small/push-lane` |
| 10 | Every new spec lands with a kept time | **Enforced** | the `untimed-specs` ratchet, `test/small/untimed-held` (outside test/small). Not raising that ceiling by hand is written only (AGENTS.md). |
| 11 | Ratchets only fall on main | **Partly** | The census specs fail above the ledger. The merge driver refuses a weakened key. `ratchets.ts update` in the rebase fails a regression. A value raised by hand on one branch is said by the rebase (`LOOSENED AGAINST`) and stopped by nothing. |
| 12 | Never widen a quality or quantity band to pass | **Written** | AGENTS.md. The nightly fails on a breach, but a widened band in baseline.json is not detected. |
| 13 | Gate on the exit status, never a grep of the output | **Partly** | gate.sh and queue.sh use exit statuses. Commands run by hand rely on AGENTS.md. |
| 14 | Guard spec paths: a bare `bun test` runs the whole suite | **Partly** | CI fails on an empty lane. By hand: handover-2026-12-07.md and AGENTS.md. |
| 15 | Heavy runs go through heavy.sh | **Partly** | check:fast, gate.sh and finish.sh use it. `bun run test:small` and `bun test` do not. |
| 16 | Flaky specs are quarantined with why and a lower replacement | **Partly** | test-lane.ts and test-small.sh hold quarantined specs out, and test-lane.ts fails on a quarantined spec that is not there. Nothing checks that `why` and `lower` are filled. |
| 17 | A stack must not delete what main touched lately | **Enforced** | reverts-guard.sh in gate.sh (`REVERTS_OK=1` to pass knowingly). Deleting a spec only by judgment is written only. |
| 18 | The register's conflicts are resolved by row, never by taking one side | **Enforced** | merge-drivers.sh, rebase-register.sh, stack.sh, resolve-register.py, planning-merge.py |
| 19 | A kept trace is re-pinned only where play comes where it came | **Enforced** | trace-repin.ts; traces-repin.sh in the rebase and the stack |
| 20 | A new live P0/P1 is declared in or out of the slice | **Enforced** | `PlanningViews.faults` in haystack (check:fast) |
| 21 | Every row is placed on a real feature, and features.json stays in key order | **Enforced** | `test/small/register-tickets` |
| 22 | A met scenario's Spec, In and Test name a real, plain, passing test | **Enforced** | haystack's proofs (check:fast) |
| 23 | Every capability keeps a representative; the census only falls | **Enforced** | haystack's census; feature-census.json |
| 24 | No "partly"; a closure cites its proving spec and answers each clause | **Enforced** | `test/small/closure-lint`; register-tickets ("holds no more rows partly") |
| 25 | Row ids never collide | **Partly** | Duplicates are caught by haystack and rebase-register.sh. Id blocks per builder are a convention (handover-2026-12-07.md). |
| 26 | Only the lead edits planning.json's active queue | **Written** | handover-2026-12-07.md |
| 27 | An owner's ask is saved verbatim the same day, and a row cites it | **Written** | AGENTS.md (the ask itself is a habit). The citation census proposed on 28 December is not built. |
| 28 | Builders dispatch ci.yml only, never the nightly | **Partly** | nightly.yml runs nothing on a branch unless `only` names jobs. A builder can still name them. |
| 29 | No long tests, browsers or world walks on this machine | **Partly** | heavy.sh's memory ceiling kills a runaway. Running them at all is stopped only by AGENTS.md. |
| 30 | Generated files are never committed; doc links resolve; entry points carry no dates | **Enforced** | `test/small/doc-links` |
| 31 | Lint limits are never loosened | **Partly** | CI's `bun run lint` enforces the limits. Leaving eslint.config.mts alone is written only. |
| 32 | Never read `process.env` at module load in shared src | **Written** | AGENTS.md (a bare `process.env` once stopped the page loading; the boot job catches the symptom) |
| 33 | One projection: clients never diverge | **Enforced** | client-parity, focus-parity and offer-parity specs (the suite) |
| 34 | An act's telling matches what it did | **Enforced** | told-contract.ts at every walked turn; quality's `told` measure |
| 35 | The gold is continuous | **Enforced** | GoldRounds, `test/small/gold-contract` |
| 36 | Colour belongs to indicators; nothing flashes | **Enforced** | `test/small/colour-grammar`, `test/small/no-flash` |
| 37 | Every page change is looked at in a contact sheet at 1280 and 390 | **Partly** | The contrast and geometry ratchets hold on a whole contact-sheets run, which gates nothing. Looking at it is written only (AGENTS.md). |
| 38 | A cold-run failure is mended by its family's invariant, not as a case | **Written** | asks/2026-12-18-structure.md. The told contract carries the families that have become mechanisms. |
| 39 | A higher-rung failure becomes the cheapest lower-rung test | **Written** | AGENTS.md (the acceptance ladder) |
| 40 | Cold-agent success is never reported as human acceptance | **Written** | AGENTS.md; the wording of STATUS.md's generator |
| 41 | A census over a set asserts that the set is not empty | **Written** | retro-2026-12-16.md, postscript |
| 42 | Numbers in a hand-over are read from the tools on the day | **Written** | retro-2026-12-16.md, the close |
| 43 | Rebase a later branch onto an earlier branch's head when both edit told-contract.ts | **Written** | handoff-r4.md |
| 44 | Copy fields through the kind's own constructor, and pin a new field at its reader | **Written** | handoff-r4.md (`Act.binds` lost in ChoiceList's copiers) |
| 45 | Rerun the failed jobs before believing a red | **Written** | handoff-r4.md |
| 46 | Pins assert properties, not exact labels, so content changes cost little | **Written** | retro-2026-12-28.md. The told and gold contracts are the model. |

The nightly writes the gate verdict from the funnel into the health page and STATUS.md together.
A dispatch of selected jobs cannot clear the full night's verdict. The report names failing stages.
Individual shard logs remain in the run.

The next candidates for automation are:

- a check that a hand edit raises no ratchet against origin/main (rules 10 to 12);
- a quarantine-fields spec (rule 16);
- a census of asks cited by no row (rule 27);
- a lint rule against `process.env` at module scope (rule 32).

## Appendix: notes this guide supersedes or contradicts

These notes are left as they are. Where they disagree with the scripts, this guide follows the scripts.

- doc/architecture/ways-of-working.md (archived: docs-archive-2026-12-28):
  - Its worktree recipe (`git worktree add` and a symlinked `node_modules`) is superseded by worktree.sh.
  - Its "check:fast about 70 s" is now about 16 s warm.
  - "A new row needs a feature in features.json" predates the feature files: requirements now go to feature files.
  - Its register section names open-register.md as the record of every promise, which registers.md has replaced.
- doc/architecture/landing.md (archived: docs-archive-2026-12-28): it is still accurate on land.sh and full.sh. It omits
  the queue, gate.sh, stack.sh and finish.sh, and names `bun scripts/m22-status.ts` and `register-state.ts` as the
  status readers, where the planning views and `scripts/support health` now serve.
- AGENTS.md: its heavy.sh lock, check:fast's time, the subagent count and the six pillars were stale when this guide
  was written. They were corrected in the same batch that landed it (28 December).
- [handoff-r4.md](../architecture/mission-22/beta/handoff-r4.md) says a features.json placement out of id order makes
  "check:fast's haystack" fail. The check is `test/small/register-tickets` (test:small), not haystack.
- [retro-2026-12-16.md](../architecture/mission-22/beta/retro-2026-12-16.md) names "both browser groups" and
  "browser group 4/4". The nightly's browser job now runs six shards.
- doc/architecture/mission-22/beta/handover-2026-12-07.md (archived: docs-archive-2026-12-28) and
  [retro-2026-12-07.md](../architecture/mission-22/beta/retro-2026-12-07.md): their process lessons are carried into
  section 8 with their current state.
- doc/architecture/mission-22/beta/handover-2026-12-15.md (archived: docs-archive-2026-12-28): its landing mechanics are
  superseded by section 5.
- `retro-2026-12-28.md` (on its own branch when this was written, not yet on main): its three lessons are rules 1 to 3
  above, and its r5 asks are listed at the end of section 8.
- [doc/cold-play/rubric.md](../cold-play/rubric.md), versions 1 and 2, and judge.sh's version-2 prompt are superseded
  for the reference loop by version 3, a failed run first.
- The test:timings package script (`bun test --update-timings`) rewrites the whole of test/timings.json. Add one line
  by hand, or use timings-from-ci.ts.

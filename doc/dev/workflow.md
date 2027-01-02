# Working in Kyrie: the inner loop, the gates, landing and the register

This guide is for a capable engineer or AI builder who is new to this codebase. It says how work is done here: how to
set up, what to run while you work, which lane of CI sees what, how a change lands on main, how the register of
defects and features is kept, and how cold play is run. Its last part lists the rules the project learned the hard way,
by whether a mechanism enforces each or whether it is only written down.

The owner's standing rulings are in [AGENTS.md](../../AGENTS.md), and they win over this guide. Where a note and a
script disagree, this guide follows the script and says so. What is current (the slice's defects, the nightly's
readings) is in [STATUS.md](../STATUS.md) and the planning views, never here. The engine is described in
[architecture.md](architecture.md), and Kyr, data and Deem in [authoring.md](authoring.md).

## 1. Setup

### The owner's checkout is not yours

`/home/jweissman/work/kyrie` belongs to the owner. Do not edit it, stash in it or run git in it. The one exception is
the fast-forward that landing does for you. Their uncommitted edits are requirements, and files they leave untracked
are checked in byte for byte from a worktree. Run git as `git -C <path>`, and guard every `cd` that precedes a git
command: `cd <worktree> || exit 1`.

### A worktree

```sh
cd /home/jweissman/work/kyrie && git fetch -q origin \
  && scripts/machine/worktree.sh <date>-mything origin/main mything
# prints: /var/tmp/kyrie/<date>-mything (without assets/)
```

[scripts/machine/worktree.sh](../../scripts/machine/worktree.sh) `<name> <base> [<new branch>]` does all of the
following:

- It makes the worktree under `/var/tmp/kyrie`, or under `KYRIE_WORKTREES` if that is set. Without a branch it
  makes a detached worktree.
- It makes a sparse checkout without `assets/`, the owner's paintings. The setting is made for that
  worktree alone, never in the shared `.git/config`. `FULL=1` makes a full checkout, which you need for painting work
  and the images lane.
- It sets the merge drivers for this worktree ([merge-drivers.sh](../../scripts/landing/merge-drivers.sh)): the
  ratchets, the kept times and `features.json` merged by key, the registers by row. A plain `git rebase` uses them.
- It runs `bun install --frozen-lockfile`, which makes the generated files the code loads, then seeds tsc's and the
  Kyr parse store's caches from `/var/tmp/kyrie/cache-seed` ([cache-seed.sh](../../scripts/machine/cache-seed.sh)).
  The parse store is shared by hard links, so a new tree costs little of the disk.

Use a dated name; the script refuses a path that exists. Remove the worktree once its branch has landed.
[sweep.py](../../scripts/machine/sweep.py) `[--days 1]` says which idle worktrees can go with nothing lost (clean, and
their commits held by a branch or tag), and `--apply` removes them; their branches stay. An idle tree with edits only
gives back its `node_modules`. `scripts/support help` lists every tool in one word each.

**Read code by its name, not by the page:** `scripts/support outline <file>` says what a file holds, a line each (a spec's
cases and a module's Kyr among them), and `scripts/support show [<file>] <name>` prints one of them whole, wherever it is.

### Generated files

[scripts/generated-outputs.json](../../scripts/generated-outputs.json) lists them, in two kinds. What the code reads as
it loads (the generated tables, the encyclopedia's names, the page's copy of `data/`) is made at install, and again by
`bash scripts/bootstrap-artifacts.sh` or `bun scripts/build-bundles.ts` after an edit to `data/`: a few seconds. A
spec worker writes the page's copy again itself where a rebase or an edit left it stale (`test/support/fresh-copy`). The
reports (the feature map's Markdown, the handbooks, the lookbook, the SRD and Orsino readings, the doc inventory) are
made when you ask: `bun scripts/reports.ts`, or `bun scripts/reports.ts handbook` for one. Generated files are never
committed; `test/small/doc-links` fails if one is tracked. `bun install` skips the bootstrap when nothing changed
(OR-7780), so run it yourself after a rebase. worktree.sh, land.sh and stack.sh already run it.

### Heavy runs and the machine

[scripts/machine/heavy.sh](../../scripts/machine/heavy.sh) `<command…>` runs a heavy command in one of three slots,
each under a memory ceiling (5 GB, or `KYRIE_HEAVY_MAX`), so that a runaway run is killed with exit 137 rather than
hanging WSL. A run waits until a slot frees; a landing's gate goes before every run that waits. Where there is no lock
directory or no systemd (CI, a cloud builder), it simply runs the command, and a call nested in a slot runs in place.
`bun run typecheck` has a slot of its own, one at a time, so that it never stands behind a suite.
A measure of time takes them all: [scripts/machine/alone.sh](../../scripts/machine/alone.sh) `<command…>` waits for what
runs, holds every slot for four minutes at most, and says before and after whether anything begun outside the slots was
busy beside it. Numbers taken when it says NOT ALONE are not kept.

- `bun run check:fast` wraps itself in heavy.sh. **`bun run test:small` does not**: call it as
  `scripts/machine/heavy.sh bun run test:small`, as gate.sh and finish.sh do.
- On this machine, run no long suites, browsers, tours or world walks. They are CI's load.

### The hosted play server

`bin/kyrie play-server status | start | restart | stop` keeps up the game others reach from outside (`kyrie serve
--http` and the tunnel to it), run from a tree of its own. `restart` copies its rooms aside, brings that tree to
`origin/main` and begins it again, going back to the version before if the new one does not come up; `restart --as-is`
keeps the version. `logs` prints what it has logged, a request to a line, `--tail` goes on as more comes, and `--tunnel`
is the tunnel's own. Whoever is playing is interrupted, so ask first unless it is yours. Where it runs is this machine's
own, in `~/.config/kyrie/play-server.json`, never in the repository:

```json
{ "tree": "<worktree>", "sessions": "<work>/sessions", "port": 19086,
  "tunnel": { "client": "<tunnel-client>", "id": "<tunnel id>", "port": 19087, "env": "<.env file>", "key": "<name in it>" } }
```

`tunnel` may be left out. The logs are beside `sessions`.

## 2. The inner loop

| Command | What it runs | About |
|---|---|---|
| `bun run check:fast` | under heavy.sh, the typecheck and then at once the rest: `bun scripts/haystack.ts verify` (section 6), `lint:fast` (eslint over the files changed against origin/main), and the ultrafast specs | 7 to 15 s, 2.2 GB; a declaration many files read changed, or a tree with nothing kept, 20 to 30 s more |
| `bun run typecheck` | the whole tree by its parts, by tsgo, in a slot of its own ([typecheck.ts](../../scripts/typecheck.ts), OR-13822): each package, the sources with the page, the tools, the specs, each reading those beneath it by their declarations and checked again only where a change reaches it. `bun scripts/typecheck.ts packages/kyr-lang` checks a package alone. The night's is `typecheck:tsc` | a second or two after an edit, 0.8 GB; with nothing kept 22 to 27 s, 2.5 GB |
| `scripts/machine/heavy.sh bun run test:small` | a budget's worth of `test/small/` and `packages/*/test/`: the cheapest by their warm times ([small-warm.json](../../test/small-warm.json)) until 50 s of a CI runner's time are spent, with every one changed since main or not yet timed, in three `--no-isolate` processes ([small-lane.ts](../../scripts/small-lane.ts), DR-412); its last line counts what it left to CI | a minute, beside two other heavy runs |
| `scripts/machine/heavy.sh bun run test:small:all` | every one, minus the quarantine, as CI runs them in two parts; here only to chase a red | 9 min |
| `bun test test/small/gold-contract.test.ts` | one spec | seconds |
| `bun run test:lang` | the language alone: `packages/kyr-lang` typechecked and its specs run from its own folder, nothing of Kyrie loaded ([its README](../../packages/kyr-lang/README.md)) | seconds |
| `bun run test:for [component or file]` | the specs nearest what differs from origin/main, or a component's ([test-for.ts](../../scripts/test-for.ts)): 20 s of kept time, nearest first (`--budget=60` for more); between edits, and it replaces nothing in the gate | some twenty seconds |
| `bun run test:combat` | the rules and the fights alone: compiled with only what they import, and their specs that need no campaign ([combat-alone.ts](../../scripts/combat-alone.ts)) | seconds |
| `bun run test:changed` | the quick specs whose imports reach what you changed since HEAD, plus the world canary when the change can move every world ([test-changed.ts](../../scripts/test-changed.ts); `--list` prints them and runs none) | varies |
| `bun run lint` | the full type-aware eslint, as CI's check job and land.sh run it | about 2 minutes cold |

- **The ultrafast suite** ([test-ultrafast.ts](../../scripts/test-ultrafast.ts)) is the spec files that start no
  world, or a declared horizon, and took under 0.25 s by their kept times. They run in `--no-isolate` mode.
- **A single spec:** guard the path. A bare `bun test` with an empty `$f` runs the whole suite:
  `f=test/small/x.test.ts; test -n "$f" && bun test "$f"`. Use `-t '<name>'` for one test.
- **Gate on the exit status,** read in its own call, before you commit. Never grep the output for "0 fail".
- **The lint limits** are the owner's ([eslint.config.mts](../../eslint.config.mts)). They are 120 characters a line,
  380 lines a file, 55 lines a function, four parameters and one class a file, with no stray functions or arrows
  assigned to variables; a spec has 500 lines a file and 160 a function. Split the code to meet them; never loosen them.
  `lint:fast` lints only the changed files (the whole tree where the lint's config, the lockfile or a tsconfig changed),
  so run `bun run lint` before you land anything that changes types.

### Cheap proofs: Tiny fragments

Pay only for the semantics under test. [test/support/tiny.ts](../../test/support/tiny.ts) starts the smallest world a
rule can be proved in: one Kyr module written in the spec, on the shared rules, in about 0.2 s warm against 7 to 10 s
for a generated country. Its ids are the module's own under `t__`, and its company must be called `party`. With a
horizon, it installs only the kernel of the shared rules and the packages you name, and a read beyond the horizon
fails.

```ts
const t = await Tiny.start(`Place yard "the yard" is room outdoors. Company party "You" of 1 at yard.`);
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

**A push is checked in about a minute, and a green push is not a green suite** (DR-521). The gate and the push's three
jobs are all a landing waits on. The whole suite, the gates and every measure run once a night on main; a red found
there is mended the next morning, first. A lane can be asked for on any branch, by hand, and nothing waits on it.

`bun scripts/test-lane.ts <lane> [--sum]` prints a lane's files, or with `--sum` its count and kept minutes.

| Lane | What it holds |
|---|---|
| `push` | The quick ones, held to it so that they stay quick: every file under `push.under` (10,000 ms) by [test/timings.json](../../test/timings.json), all of `test/small/` and `packages/*/test/`, and every untimed spec. It excludes the files listed in `push.away` (each with its reason), browser and images specs, and the quarantine. |
| `rest` | What `all` holds outside `push`. |
| `all` | Every non-browser, non-images spec outside the quarantine and the week's. The nightly runs this. |
| `week` | The few long walks whose claim cheaper specs hold each night: `week` in [test/lanes.json](../../test/lanes.json), each with why and with those specs. [weekly.yml](../../.github/workflows/weekly.yml) plays them on Sunday, and no night does. |
| `branch` | `all` minus `night` (specs that measure the corpus rather than a change). The suite asked for by hand takes this. |
| `browser` | `*-browser.test.ts`. These skip without `KYRIE_BROWSER=1`. |
| `images` | `*-images.test.ts`. These skip without `KYRIE_IMAGES=1` and run only on a full checkout. |
| `quarantine` | The files in [test/quarantine.json](../../test/quarantine.json). |

Every spec is in one of `all`, `week`, `browser`, `images` and `quarantine`, and in no two (test/small/push-lane).
The adventures' own specs (`test/adventures.test.ts`) are in no lane. Each shard of the suite runs its share through
[scripts/test-adventures.sh](../../scripts/test-adventures.sh).

### The ten-second rule

The owner's rule is that no quick spec takes over ten seconds. Lane selection enforces it: a file goes on the push
lane by its kept time. `test/small/push-lane` fails if a push file, or any `test/small` file, is over ten kept
seconds, and it holds the world canary ([test/canary.json](../../test/canary.json)) to its budget of about two
minutes. A slow spec is made cheaper, or it moves out: add it to `push.away` with a reason, or move it out of
`test/small`.

### CI ([.github/workflows/ci.yml](../../.github/workflows/ci.yml))

It runs on a push to main (except a push touching `assets/bg/**` alone), on a pull request, and on
`workflow_dispatch`. A push to any other branch starts nothing.

| Job | What it runs |
|---|---|
| lint and types | `scripts/check-fast.ts` over the whole tree: ESLint with its cache kept between runs, the typecheck by tsgo, the ultrafast specs, the register |
| the small worlds | `test:small`: the cheapest of test/small and the packages' specs, within its budget |
| the page boots | Chromium, `frame-browser` at 820 × 1180 |

Each is held to about a minute (OR-13305). A step that would take one past it goes to the night. Before a landing, the
same checks run here: `scripts/support finish <worktree>` regenerates the generated files, builds the web, runs
check:fast and test:small under heavy.sh, force-pushes the branch and prints the commit to land. Where this machine's
slots are taken, `gh workflow run ci.yml --ref <branch>` gives the same four jobs on a branch in two or three minutes.

The Pages deploy ([pages.yml](../../.github/workflows/pages.yml)) runs only after a green CI run on a push to main, and
then checks the deployed page's health.

### The nightly ([.github/workflows/nightly.yml](../../.github/workflows/nightly.yml))

It runs at 08:00 UTC on main, every lane of [lanes.yml](../../.github/workflows/lanes.yml), and takes no dispatch: the
nightly is last night's run and no other. A night that fell to its runners is run again with
`gh run rerun <run> --failed`. A red one says on its own page what each red lane failed at first, whether that is new, and
the cheapest spec that shows it; `bun scripts/health/reds.ts <run>` says it here ([reds.ts](../../scripts/health/reds.ts)).

| Stage | Jobs |
|---|---|
| 1 | `suite`: the `all` lane in 16 shards; `small` (every small world in two parts, and the player contracts: `test:intent`, `test:honest`); `language` (`test:lang`, `test:lang:corpus`, the whole tree's lint and `typecheck:tsc`); `images` (a full checkout, `KYRIE_IMAGES=1`) |
| 2 | `quality` (the experience gate); `quantity` (the world gate); `paintings`, `starts` and `earnings` (quantity groups of their own); `met` (the census of led lives, below); `held` (the same lives, each aim and job held to until it is over, and each thread lost named: [held-night.ts](../../scripts/census/held-night.ts)); `honesty` (every mark led with, pressed and held to its promise, in three parts); `kyr-lint` over every campaign and three drawn worlds, and the reference interpreter beside the runtime |
| 3 (evidence) | `play`: autoplay and the experiential matrix |
| 4 | `long` (long descents); `browser` (the browser lane in 6 shards); `webkit` (the first hour in WebKit); `tour` (the reference hour, evidence) |
| outside the funnel | `start-shield` (the badge of the start's time); `health` (the health page and the exit page, committed to main as health.json, health.md and STATUS.md's head). Windows, never gates. |

### On demand ([.github/workflows/on-demand.yml](../../.github/workflows/on-demand.yml))

What a person asks for, on any branch: `gh workflow run on-demand.yml --ref <branch> -f run="quality browser"`. It
takes any of the lanes above by name, several at once, or a reading that no night runs and that holds nothing:
`watched`, every press the specs make held to the telling's contract and the breaches summed
([watched.ts](../../scripts/watched.ts)), and `loops`, the five colours over a week
([five-loops.ts](../../scripts/five-loops.ts)). `specs` runs the spec files named, together in one job, in place of a
heavy slot on somebody's machine: `-f run=specs -f specs="test/gold-thread.test.ts test/gold-rounds-b.test.ts"`. Some twenty
runners serve every branch at once, so ask for one lane, once for a batch, and never as a condition of landing.

### The funnel

The `funnel` job reads every stage and is red if any of its jobs is not green, but for the evidence. Every job runs
whatever the others do. Other scheduled workflows are [soak.yml](../../.github/workflows/soak.yml) (every six hours:
each calling's longest life), [contact-sheets.yml](../../.github/workflows/contact-sheets.yml) (09:30 UTC),
[weekly.yml](../../.github/workflows/weekly.yml) (Sunday: the week's
numbers beside the last week's, gating nothing, and the week's own walks, whose page says what was played, what failed
and what was not reached: a red there gets its row the same day) and
[haystack-shadow.yml](../../.github/workflows/haystack-shadow.yml) (informational).

### Led lives

Three readings play lives by the page's own leads, with no knowledge of the world. Content they never meet, a player
does not meet either. The stages before a life can meet it are read without a world by `scripts/support content`
([content-flow.md](content-flow.md)).

| Reading | What it plays | Held by |
|---|---|---|
| `test/adventures-entered.test.ts` | a commoner on s4 and a thief on s7, each to be in an adventure within 120 moves of open ground, by gold that keeps its contract; it prints how far each came | the spec itself (`bun scripts/adventure-census.ts` says where each adventure lies) |
| `bun scripts/census/met-night.ts` (the night's `met`) | sixteen lives, four countries by four callings: the foes, things, sites and spells met, the walking, and the lives that ran out of anything to do or fell; it names what is placed and never met. Its four on s0 and on s4 go on, past what is counted, till they are in an adventure | `met.*`, within a tenth; `test/led-lives.test.ts`, run on what it wrote: the gold's contract over all sixteen, and `adventure-census.<seed>.entered` on s0 and s4, which only rises |
| `bun scripts/census/met.ts [--moves=n] [--callings=…] [seed…]` | the same, for the seeds and callings you name | nothing: a reading |
| `bun scripts/census/ends.ts [--moves=80] [--from=0] [--lives=16]` | the same sixteen lives: each aim that ended, by what act, and whether the page told it as met, as past doing or as led on (OR-13180) | test/small/aims-ended-told, which counts the aims whose end no page can tell: a static reading |
| `bun scripts/census/differs.ts [--show=calling] [--of=calling,birth] [--json] [seed…]` | what difference it makes who somebody is (OR-11380): lives one thing apart in people, calling, birth or temper stood in the same rooms, and the share of the offers, words, greetings, aims and ways past a danger that one has and the other has not | nothing: a reading |

### The browser and images lanes

Browser specs need Chromium. They run in the nightly's `browser` job, and the one boot spec runs on every push. On this
machine, a cold-play session or a contact sheet needs the NSS libraries:
`LD_LIBRARY_PATH=$HOME/.cache/kyrie-nss/root/usr/lib/x86_64-linux-gnu`. Image specs read `assets/` and need a `FULL=1`
worktree: `KYRIE_IMAGES=1 bun test $(bun scripts/test-lane.ts images)`.

### The quarantine

A flaky spec goes into [test/quarantine.json](../../test/quarantine.json) with `since`, `why` and `lower`, the
cheaper test that would replace it. An entry is a file of one case: a flaky case is first moved to a file of its own, so
that the steady ones beside it stay in their lane. It is held out of every gating lane and out of test:small. It runs only in
[quarantine.yml](../../.github/workflows/quarantine.yml), once a night after the nightly, and that workflow never fails.
A spec leaves the quarantine by being rewritten lower, or by passing there run after run.

### Timings

[test/timings.json](../../test/timings.json) (`{version, files}`, in ms) balances the shards and decides the push lane.
The browser specs' times are apart, in [test/browser-timings.json](../../test/browser-timings.json), which balances the
browser lane; `suite.minutes` holds the one file and `browser.minutes` the other.
A new or moved spec lands with a real kept time in the same commit. In practice:

- Measure it (`bun test <file>` prints the time) and add one line for the file by hand. **Do not run
  `bun test --update-timings` (`bun run test:timings`) locally**: it rewrites and reorders the whole file.
- Or take the times from a CI run: `bun scripts/timings-from-ci.ts <run id>` (untimed files only; `--all` for every
  file), or `bun scripts/timings-from-junit.ts <dir>` over downloaded reports.
- The `untimed-specs` ratchet (outside `test/small`) is held by `test/small/untimed-held`. Never
  raise it by hand.
- An untimed file runs on every push whatever it costs.
- A small spec's time is kept apart, as it is in a process already warm (test/small-warm.json). `bun
  scripts/small-lane.ts --time` reads those with none, beside thirty that have one, and lets go of those gone;
  `test/small/small-lane` fails while there is one of either, and holds the sum of them (`small.whole`).

## 4. Ratchets, gates and contracts

### The ratchet ledger

[ratchets.json](../../ratchets.json) holds one key a measure, each `{direction: "min" | "max", value}`. A `min` may only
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
- the median and p95 turn, still turn, decision and journey leg, each over a fixed reckoning run between the turns
  ([reckoned-beside.ts](../../scripts/quality/reckoned-beside.ts)), so that the runner is not what is judged. Their
  milliseconds are reported beside what they are owed, met or unmet, and hold nothing;
- the heap a turn keeps;
- the words read and the screens' crowding;
- the continuity census's breaches and the told contract's breaches;
- main's CI minutes;
- and more.

Each is compared with its key in `ratchets.json`, CI's and this machine's apart (`quality.ci.*`, `quality.local.*`);
`scripts/quality/baseline.json` is generated from them. A count may not rise. A time may pass its baseline by its slack
(`Quality.slack`): half again for a median, more for a p95. Lower a baseline with `--update` when a number falls;
`--update --from=<run id>` takes CI's readings from a nightly's log. Never widen a band to pass. `--only=slice,turn,…`
reads a part; any other call runs the whole walk (there is no `--help`), which is the nightly's, not this machine's.

### The world gate: `bun run quantity`

[scripts/quantity/quantity.ts](../../scripts/quantity/quantity.ts) reads the world over generated countries and walked
runs. It covers combat density and fairness, the economy, Atlas density, reach, situations, errands, the first dungeon
and stranded content. Each measure is a band (hand-written in [bands.json](../../scripts/quantity/bands.json) with its
reason in `measures.ts`) or a ratchet (`quantity.*` in `ratchets.json`). `--only <groups>` reads part of it. `--update`
writes the ratchets that moved the right way. `--rebase` writes every ratchet as read, for a change meant to move one
the wrong way; say why in the commit. A band passes because the world is right, never by widening it. See
[quantity.md](../architecture/quantity.md).

### The trust contracts

The contracts are invariants that hold whatever the content. They are the alternative to pins that assert exact
labels.

| Contract | Mechanism |
|---|---|
| **The told contract**: what an act's telling says matches the changes the act made. Its breaches are a change of note left untold, a false state drawn, and a row's promise broken. | [test/support/told-contract.ts](../../test/support/told-contract.ts), walked at every turn by the golden walks, HonestPlayer and GoldRounds. It is held by `test/small/told-contract` and many `*-told` specs, and counted by the quality gate's `told` measure (0). |
| **The gold contract**: with an aim followed, every turn has exactly one of a witnessed gold step, a grave but led step, or a stated frontier. | `GoldRounds.breach` ([test/support/gold-rounds.ts](../../test/support/gold-rounds.ts)), held by `test/small/gold-contract` and `test/gold-rounds*`. |
| **Client parity**: the page's engine host and the terminal session, given the same commands from one world, offer the same things for the same reasons. | `test/client-parity`, `test/client-parity-fight`, `test/focus-parity`, `test/offer-parity`. The health page reports parity. |
| **The Atlas census**: every coloured row or likeness has a ground the company has. | [scripts/atlas-census.ts](../../scripts/atlas-census.ts) `[--strict]`, `test/atlas-epistemology` (suite) and `test/small/atlas-grounds`. The nightly's health job runs the strict pass as a window. |
| **The Atlas's honesty**: a mark led with keeps its promise when pressed. | [scripts/atlas-honesty.ts](../../scripts/atlas-honesty.ts), the night's `honesty` (`atlas-honesty.all`). |

`test/support/told-contract.ts` is one of the hot files that every branch touches. When several branches edit it,
rebase each later branch onto the earlier branch's head.

### Kept traces

[test/traces.test.ts](../../test/traces.test.ts) replays each trace in `test/fixtures/traces` and holds it to the place,
the watch and the words it came to. A trace is kept by its commands and no checksum, so a new rule or a new kept fact
does not turn it red (OR-14016). Where play goes elsewhere on purpose, keep it again and say why in the commit.

### Contact sheets

For CPU-only rendering measurements, run
`scripts/machine/heavy.sh bun scripts/performance/effects.ts`: it records batch preparation times, distinct uniform
arrays and submitted boxes without a GPU. Compare the same machine's before and after readings; these are not frame
times or GPU costs.

`scripts/machine/heavy.sh bun scripts/performance/monuments.ts --wood=1,2 --monument=2,6` measures repeated great trees
and a many-storeyed structure: geometry, compressed file size, light cells, and culling from overhead and own eyes.
Use `--json=<file>` to keep its readings. Larger defaults belong to On demand or the nightly. Leaf cards are counted
separately from solid faces; GPU overdraw and rendering passes require the browser's own measurements.

`scripts/machine/heavy.sh bun scripts/performance/rendering.ts` measures solid-light selection and records solid
uniform/sampler calls, shader-readiness queries, warm-up resource retention and ten simulated minutes of hidden frame
telemetry. Its GL context and DOM are recording stubs: it proves call counts and retained objects, not pixels, GPU
times or FPS. Compare the same fixtures before and after, including their light-value checksums. Solid programs keep
value snapshots so mutable uniform arrays remain safe; texture bindings are still established at every use.
It also measures own-eyes culling of 512 boxes and stationary loose-solid bookkeeping across four floors and three
display passes. Compare complete `visible` block lists and `placements`, not only checksums and draw counts.
Those snapshots are taken outside the timed loops. Unchanged loose rows and
their rounded shadow signature are retained; the signature includes shape identity so breakage at the same pose
still redraws shadows. These instruments do not measure the driver or establish an atmosphere budget.
Warm-up retention includes textures and releases its temporaries even when a draw fails; cached program readiness
still reports context loss.

For a component's look, begin with the lookbook: `bin/kyrie lookbook --watch [--port 8090]` draws every component's
states on one page here, takes up a saved stylesheet in place and draws a saved component again.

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

What there is to look at on a page (DR-631) is counted in both dresses by
[looks-census.ts](../../scripts/looks/looks-census.ts), from two saves it makes itself: the boxes, the columns, the sizes of
letter, the facts said twice or with no row that turns on them, and how long a press's new words take to be read. Sixty
ratchets hold them (`looks.<dress>.<page>.<what>`), which only fall; the night reads them.

```sh
scripts/machine/heavy.sh bun scripts/looks/looks-census.ts --site=<a site built> --list --shots=<dir>   # --update to lower
```

## 5. Landing

### The pieces

| Script | What it does |
|---|---|
| [rebase-register.sh](../../scripts/landing/rebase-register.sh) (`scripts/support rebase`) | Rebases the worktree onto origin/main. It resolves the register's conflicts by row (`resolve-register.py`), `planning.json` (`planning-merge.py`), `feature-map.json`, the ratchets (by key), timings, the corpus digest and kept traces (re-pinned). It runs `ratchets.ts update`, `features.ts migrate --apply` and a duplicate-id check. Any other conflict aborts with `STOP: <file>`. It refuses the owner's checkout. |
| [reverts-guard.sh](../../scripts/landing/reverts-guard.sh) | Refuses a stack that deletes a file main touched in the last three days. `REVERTS_OK=1` passes it knowingly. Delete a spec only by judgment, never to hide a red. |
| [gate.sh](../../scripts/landing/gate.sh) (`WT= TAG= SHA=`) | Works in a throwaway worktree (`/var/tmp/kyrie/wt-gate`) at the sha. It rebases, installs, runs the reverts guard, then check:fast, test:small and check:reads (the rules asked again over the golden walk and the corpus's digest, some fifty seconds) under heavy.sh, ahead of every run that waits, each retried once on failure. If main moved it rebases again; it calls land.sh with `KYRIE_LAND_FF` set to the owner's checkout. It holds `gate.lock` throughout: one gate at a time. Logs are in `/var/tmp/kyrie/logs/<tag>-*.log`. |
| [land.sh](../../scripts/landing/land.sh) `<sha>` | Under a lock, in `/var/tmp/kyrie/wt-land`, it waits until main's push and Pages runs are idle. If main moved, it rebases with the merge drivers, re-bootstraps and runs check:fast. It lists the register rows that cite a changed spec (`READ AGAIN:`). It pushes and watches its own CI run by head sha, printing `CI GREEN` or `CI RED`. It fast-forwards `KYRIE_LAND_FF` only to a green main. |
| [stack.sh](../../scripts/landing/stack.sh) `<sha>…` | Cherry-picks a batch onto the current worktree's HEAD, resolving the register's files as the rebase does. Any other conflict stops with `STOP at <sha>: <file>` (exit 2). It refuses the owner's checkout. |
| [entry.sh](../../scripts/landing/entry.sh) `<sha>…` | What `hs landing` runs for each entry of the queue (below): it says what last night's run found, stacks several commits off main where there are several, then calls gate.sh. |
| [finish.sh](../../scripts/landing/finish.sh) | Makes a rebased branch ready to land: regenerated, checked, pushed (section 3). |
| [fold.sh](../../scripts/landing/fold.sh) `<since> <branch>` | Cherry-picks a helper's commits onto the branch checked out here, with the mechanical conflicts resolved; it stops at any other. |

Land an explicit sha, never `HEAD`. A landing rebases, so the sha changes: never wait for the old id to appear on
main. To ask whether a commit has landed, run `git cherry origin/main <sha>`; no `+` means it has.

### The queue

`hs landing` keeps the queue (DR-435) and our own scripts do the landing. Each entry is an exact commit, with its state
and its reason in a log that is only added to. One runner works at a time. Run it from a worktree on main's newest
scripts, never from the owner's checkout, and leave that worktree's `scripts/landing` alone while it runs:

```sh
git fetch -q origin
scripts/support landing enqueue <sha> --reason "what it is" --apply                 # one branch's head
scripts/support landing enqueue <sha>,<sha> --batch --reason "…" --apply            # a batch: stacked, gated once
scripts/support landing enqueue <sha> --tag mend --reason "…" --apply               # a mend: runs while main is red
scripts/support landing run --apply                                                 # in the background, to a log
scripts/support landing queue --all                                                 # what stands where, and why
```

- **Before each landing** it reads main's last push run and stops if that is red (exit 3), but for an entry tagged
  `mend`. It waits for no run of the branch's own (DR-521).
- **After a red:** if a landing leaves main red the runner stops (exit 4). A person mends or reverts it.
- **What it refuses for a person to settle:** a ref that has moved, a loosened ratchet, a deletion of what main touched
  lately. The entry says what to do next. A newer commit of the same branch is a new entry: retire the old one
  (`landing retire <id> --reason … --apply`).
- **A runner that dies** leaves its entry where it stood, and the next run goes on from there.
- **It says "landed on local main only, not pushed"** of every landing, because it does not know that land.sh pushes.
  Read `PUSHED` and `CI GREEN` in `/var/tmp/kyrie/logs/q-<sha>-land.log`.
- **Last night.** A red nightly is said before each landing and holds nothing, to keep the way open for its repair
  ([evidence.ts](../../scripts/landing/evidence.ts), asked by entry.sh).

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
- **Compare like with like.** Before you blame a branch for a lane's red, compare it with main's same lane on the last
  nightly.
- **GitHub's network flakes:** checkout and install failures are common. Rerun the failed jobs with
  `gh run rerun <id> --failed` before you believe a red.
- **Runners vary:** read a slower start against the compute control before you call the game slower.
- Docs-only commits land once a day, in a batch.

## 6. The register

The model is [doc/architecture/registers.md](../architecture/registers.md): features as files, a buglist and a
record. [haystack.md](../architecture/haystack.md) describes the control plane over them. Its authority is
`bun scripts/haystack.ts verify`, in check:fast: planning, the scenarios' proofs, the census and the ratchets. The
installed tool `hs` reads the same (`.haystack`, [haystack-provider.ts](../../scripts/haystack-provider.ts)):
`hs verify` asks it here, `hs next` and `hs stats` read it, and nothing gates on it.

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
what | status | pri | capability |`. It is an index, not a register: nothing live is filed there, and a row's full text
is in git's history before it moved (for the rows moved on 28 December, at the tag docs-compact-2026-12-28). The readers
read the record and the buglist as one (`RegisterTickets.text()`).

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
bun scripts/planning-instruments.ts defects|atlas|roadmap|trend|turnover|next|exit|dividend|health [--no-record]
bun scripts/haystack.ts verify                      # planning · proofs · census · ratchets (in check:fast)
scripts/support health                              # the state of things on one screen (--all: the whole health page)
scripts/support health night                        # what still fails of last night, and who has it
bun scripts/health/tracks.ts                        # the language, expressivity and maturity tracks, read now
```

A row that answers a gate's failure says so in its state, by the lane and what failed there (`Answers: undertakings,
stopped`), and the screen gives that failure to it.

A row's kind (defect, requirement or direction) comes from its register. A reclassification goes in
[register-kinds.json](../architecture/register-kinds.json) with its reason. The common blockers are listed in its
`blockedBy`. Take the numbers in a hand-over from these commands on the day you write it, never carried over from an
older note.

### The owner's asks

Every ask is saved **verbatim** on the day it is made, in `doc/architecture/mission-22/beta/asks/<date>-<slug>.md`,
with the lead's call beneath it. Its work items are filed as rows the same day, and each row cites the ask by its file
name. A direction is dropped by a decision, never by a migration; the register of decisions is
[DECISIONS.md](../DECISIONS.md).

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

  The page is drawn painted unless `--render spectrum` is given, though the Spectrum is the page's own default.
  `--at https://jweissman.github.io/kyrie/` plays the deployed site in place of a build: from its front page, in its own
  default dress, its revision read from its `version.json` into `about.txt`. With `--world` as well it opens the
  game's own page, for the front page carries no world on. Ended by `quit`, a session leaves `transcript.json`, the
  life's seed and commands, and `about.txt` says the world it `played`.

  [blind-page.ts](../../scripts/cold-play/blind-page.ts) builds the page and serves it over http as Pages does. It
  waits on `in.txt`. The agent gets the folder alone and plays only through `play.sh look | press <words> | hold
  <words> | key <key> | shot`. It sees the page's words and the mark colours, never an id, a selector or the source.
  `echo quit >> <folder>/in.txt` ends the session. [scripts/cold-play.sh](../../scripts/cold-play.sh) is the older
  runner for the terminal or the deployed page.
- **The briefs.** `common.md` goes with every kind; the kinds are `careful-reader`, `impatient-presser`, `wanderer`,
  `gold-follower` and `gold-ignorer`. Rotate the kinds so that rounds are independent readings.
- **Judging.** The reference loop is judged by the rubric's version 3. The judge, briefed by `briefs/judge.md` and a
  second agent that does not play, first decides whether the run passed. A single failure of the basic elements makes it
  a `FAILED RUN` with no score. Those failures are a softlock, a lost or false state, an act that lies, a dead control
  or an untold consequence, the gold going round, an unforeseeable death, or any P0. Only a run that passes is scored on
  fourteen criteria, `TOTAL: n / 100`. [scripts/cold-play/judge.sh](../../scripts/cold-play/judge.sh) judges a terminal
  round on the older version 2.
- **Results.** Results go in `results/<date>-<kind>-<n>/`: log.md, report.md, turns.txt, about.txt, judge.md. Each
  failure is triaged into the register (checked against main, deduplicated, given a priority and a verification),
  never straight from a report. A failed run is patched, and the same run is played again on the patched main.
- **Families** ([asks/2026-12-18-structure.md](../architecture/mission-22/beta/asks/2026-12-18-structure.md)). A
  cold-run failure is classed into a family, and each family is one missing invariant of the engine. There are four:
  1. the telling is written apart from the change (OR-10210);
  2. one fact has several reckonings (OR-10211);
  3. an act has nothing behind it, or a told event is told again (OR-10212);
  4. the world does not keep the words (OR-10213).

  A failure is mended by the family's invariant, at the one command lifecycle or the one query a fact has, never as a
  case. Its row closes on the family's proving spec. The told contract is where the families become mechanisms.

## 8. The rules learned

A lesson is kept when it becomes a mechanism; written as words alone, it is learned again. So these are listed by the
mechanism each has.

### Enforced: a breach is stopped

| Rule | By |
|---|---|
| Never land onto a red main, except a mend | hs landing (`--tag mend`) |
| Fast-forward the owner's checkout only to a green main | land.sh (`FF HELD`) |
| What is ready lands in one batch: one gate, one wait for CI | hs landing (`--batch`) |
| A stack must not delete what main touched lately | reverts-guard.sh in gate.sh |
| The register's conflicts are resolved by row, never by taking one side | merge-drivers.sh, rebase-register.sh, stack.sh |
| No test over ten seconds on the push lane; every new spec has a kept time | test-lane.ts, `test/small/push-lane`, `test/small/untimed-held` |
| A kept trace comes to the place, the watch and the words it was kept at | `test/traces` |
| A live P0/P1 is declared in or out of the slice; row ids never collide | haystack (check:fast) |
| A met scenario names a real, plain, passing test; every capability keeps a representative | haystack (check:fast) |
| A row is placed on a real feature; features.json stays in key order | `test/small/register-tickets` |
| A closure cites its proving spec and answers each clause; no row is "partly" | `test/small/closure-lint`, `register-tickets` |
| Generated files are never committed; doc links resolve; entry points carry no dates | `test/small/doc-links` |
| One projection; an act's telling matches its changes; the gold is continuous | the trust contracts (section 4) |
| Colour belongs to indicators; nothing flashes | `test/small/colour-grammar`, `test/small/no-flash` |

### Enforced in part: know what is not caught

| Rule | What is not caught |
|---|---|
| A red nightly is a red main | The queue only warns, and the health page names the failing stages: the lead still reads each failed job. |
| Never edit, stash or rebase in the owner's checkout | The landing scripts refuse it. An edit or a `git stash` by hand is stopped by nothing. |
| Ratchets only fall on main | A value raised by hand on one side is said by the rebase (`LOOSENED AGAINST`) and stopped by nothing. |
| Never widen a quality or quantity band to pass | The nightly fails on a breach. A widened band is not detected. |
| Heavy runs go through heavy.sh; no long tests, browsers or world walks on this machine | check:fast, gate.sh and finish.sh use it. `bun run test:small` and `bun test` do not. |
| Gate on the exit status; guard spec paths | The scripts do. A command run by hand is yours to read. |
| Flaky specs are quarantined, with why and a lower replacement | The lanes hold them out. test/small/push-lane holds each to one case, with `why` and `lower` filled. |
| Builders ask for the push's four jobs alone; the lead asks On demand for one lane at a time | Anyone can ask for any lane. |
| Lint limits are never loosened | CI holds the limits. An edit to eslint.config.mts is not detected. |
| Every change to the page is looked at, at 1280 and 390 | The contact sheets' ratchets hold contrast and geometry, and gate nothing. |

### Written only: yours to keep

- Work in one place, or nearly: parallel builders collide in the hot files (told-contract.ts, bugs.md, timings.json,
  ratchets.json). Where two branches edit told-contract.ts, rebase the later onto the earlier's head.
- A cancelled CI job is unknown, never green. Rerun failed jobs before you believe a red.
- Only the lead edits planning.json's active queue. An owner's ask is saved verbatim the same day, and a row cites it.
- Never read `process.env` at module load in shared src: it stops the page loading.
- Delete a spec only by judgment, never to hide a red.
- A failure on a higher rung becomes the cheapest test on a lower one; a cold run's failure is mended by its family's
  invariant, not as a case. Cold-agent success is never reported as human acceptance.
- A pin asserts a property, not an exact label, so that a change of content costs little.
- A census over a set asserts that the set is not empty.
- Copy fields through the kind's own constructor, and pin a new field at its reader.
- Numbers in a hand-over are read from the tools on the day.

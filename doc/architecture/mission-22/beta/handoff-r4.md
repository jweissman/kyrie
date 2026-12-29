# r4 spun down: hand-off to the next builder (28 December)

*Kept as history. [handoff-r6.md](handoff-r6.md) takes its place (29 December).*

For whoever picks up M22-beta next. Read [AGENTS.md](../../../../AGENTS.md) first; it overrides anything here.
doc/architecture/mission-22/beta/closure-r4.md (archived: docs-prune-2026-12-28) is r4's contract against BRIEF §11;
this page is where the work actually stands, what is
half-done, and what to watch out for.

## State at the hand-off (main 08f90c2f2)

- **Main is green on the push lane.** The queue is empty, no helpers are running, and nothing is in flight.
- **Exit conditions (`bun scripts/planning-instruments.ts exit`):** 4 of 7 structurally proved.
  - Proved: 2, trust and integrity; 5, authorial leverage; 6, portable platform; 7, independent acceptance.
  - Open: 1, the defect gate; 3, responsive play; 4, played quality.
- **The slice's gate (`bun scripts/planning-views.ts`):** 16 live P0/P1, down from 21 on 26 December.
- **The latest nightly (run 50599711621 at b71e0ab7d).** The experience gate is green, its told measure included.
  These are red, all known:
  - **The slow start, in the page:** "A new world in the page" (ahead, drawn) and WebKit's "Set out now". These
    predate r4's last week: OR-1138, OR-7110, OR-7850.
  - **The first descent:** the repetition census and "something in the first town worth saving for" (both cases).
    See OR-10295 below.
  - **The world gate, older:** aims seen through by arriving alone, 24 against ≤ 20; a first-hour aim not met in
    every seed, rooke_aim_seal.
  - **The purse, older:** lives whose second return can buy a new ware, 69 against ≥ 75.

## The owner's standing instructions from the last days (all saved verbatim in asks/)

- **2026-12-18-structure.md:** structure first. A cold-run failure is mended by the invariant behind it, never as a
  case.
- **2026-12-18-arch-review.md:** adopted as the sequence. Finish "one command, one truth", then incremental
  projection from the delta, then one scenario authored whole. Package extraction is held behind the review's gate.
- **2026-12-18-close-r4.md:** no more cold runs this round. Close against §11.
- **The latest, 26 December evening:** **one agent, single file, on maturity work.** No parallel builders. The reason
  is the next section.

## What went wrong on 26 December, and the rules it left

- **Main went red four times, each from a helper's behaviour change breaking a world pin that only the full suite
  runs.** Main's push CI runs the push lane alone; the full suite runs in a dispatched branch `ci.yml` and in the
  nightly.
  - Rule: a branch that changes the gold, forecasts, fights, lives or what rows say gets
    `gh workflow run ci.yml --ref <branch>` and goes green there BEFORE it is queued.
  - Compare a branch run against main's same lane before blaming the branch: about 26 full-lane reds had piled up
    on main unseen.
- **Fields copied one by one drop new fields.** `Act.binds` was lost in ChoiceList's copiers until mend-binds-1226.
  Copiers now go through `ChoiceKind.of`; pin a new field's arrival at its reader with a spec.
- **Rebase each later branch onto the earlier branch's head when several edit test/support/told-contract.ts.**

## What r4's last week built (all on main)

- **One command, one truth:**
  - A command's result carries, by value:
    - the world's delta and each creature's (hit points, slots, conditions, gear, experience, mana, coin, uses);
    - typed consequences;
    - its authored lineage (`CommandLineage`, read with `kyrie inspect --why command`).
  - Fight lines come from one record per blow (`src/blows/blow-record.ts`).
  - A changed forecast says why (`ForecastCause`).
  - Each fact has one reckoning, held by `DangerSense`, `CompanyBed` and `WeaponMeasure`.
  - Forecasts are calibrated against the fight engine (`src/autoplay/forecast-calibration.ts`).
- **The told contract (`test/support/told-contract.ts`)** reads what the page draws, and checks:
  - inert acts and retold events;
  - places told, times told, banner claims;
  - lens ways out, blows against hit points, and bodies.
  The gate's `told` measure is 0.
- **The first incremental families with cold oracles:** the legal actions (`test/small/offered-equals-cold`) and the
  chart beside the screen (`test/small/chart-equals-cold`). The profile says a still turn's time is the frame:
  - the glance, about 26 ms;
  - observe, about 14 ms (asked five times a turn);
  - the chart, now incremental.
- **Rows:** one line and one height (OR-8558, OR-8485); the engine shortens a title that will not fit. The contact
  sheets' geometry ratchet counts `wrap` and `height` breaches.

## The slice's 16 live P0/P1, grouped, with where to start

- **P0 OR-9660, the iPad hang.** It waits on the owner's device record (the flight recorder and watchdog are in;
  OR-9661). Do not guess at it.
- **Performance, a direction by the owner's ruling of 18 December:** OR-1138, OR-7110, OR-7614, OR-9214, OR-9665,
  OR-23.
  - Each is measured and said unmet, never dropped.
  - The start's deferral (OR-7850) comes first.
  - The incremental rows OR-10281 (the glance), OR-10283 (observe) and OR-10290 (keep across a take-up) are the frame's
    share.
- **The gold:**
  - **OR-10295 is the next thing to do.**
    - The s0 gold-follower goes forecourt ↔ back-stone ↔ robbers' camp from turn 23, saying nothing. The mixed
      forecast reads the halls' foot "hard, you could fall".
    - `bun scripts/repetition-census.ts --steps 40 --json out.json` shows it in the s0 gold walk's turns.
    - Ruled out: `AimContinuity.led`'s guard branch (adding `|| !!back` changed nothing). The decision is made
      upstream, at the forecourt; find who leads there.
    - The fix leads a cautious company to help (Lambert waits at the stair) or home. It never softens the forecast's
      words.
    - Closing it should green the repetition census and both cases of `test/worth-saving-for`. The latter's economy
      overshoot (358 against 315) may need its own look once the walk descends again.
  - **OR-9542:** the gold loops at a way within the hex. Its proof is the night's adventures-played census.
- **The world:**
  - **OR-8125:** almost no adventures in the hex.
  - **OR-8129:** combat is trivial.
    - The audit is doc/architecture/mission-22/beta/combat-audit-2026-12-26.md (archived: docs-prune-2026-12-28).
    - The SRD breeds exist but were held back: placing them moved 44 tests world-wide, because the barrow and mine
      tables are every country's first dungeon.
    - OR-10327 plans it one place at a time, the oubliette first, each with a branch CI run.
- **Page-side, needing the browser lane** (which only the lead dispatches: `nightly.yml -f only=browser`):
  OR-9898, OR-10041, OR-10045.
- **Instruments:** OR-8672, main's nightly green. It is the reds listed above.
- **Maturity:** OR-9547, the engine reading meaning from words, now 53 semantic reads.
  - Next family: speech by words (SaidBy, SpeechOwed, Barks, Telling).
  - OR-10293: the census misses escaped regex reads (`DoableJourneys.reached` still reads `go(`).

## The maturity track, in order (the owner asked that it not drop)

1. OR-9547 family by family (above).
2. OR-10216: begin as a census of offered acts whose only effect is words; it falls before the lifecycle refuses them.
3. OR-10281 and OR-10283: the glance and observe made incremental, each with a cold oracle and before/after timings.
4. OR-9743 (the presenter graph) and OR-9913 (each change names what wrote it).
5. OR-10215 and OR-10294: a drawn world's opening read back to its script line, and a restored module holding every
   semantic record. Today lineage moves Situations' phases alone because of OR-10294.
6. OR-10218: the oubliette authored whole through the spine, the review's vertical proof.

## Worktrees left in /var/tmp/kyrie

Worktrees whose branches are wholly on main were removed. The ones left hold commits `git cherry` does not find on
main. Most were superseded or landed with changed patches; judge each before deleting it.
- The 26 December branches left with one commit each (reckon-1226) landed rebased.
- The older ones (2026-12-09 to 12-25) are the previous rounds' leftovers.

`git cherry origin/main <branch>` lists what is unique.

## Mechanics you will need

- **Worktrees:** `scripts/machine/worktree.sh <dated-name> origin/main <branch>`. Heavy runs go through
  `scripts/machine/heavy.sh`.
- **Landing:** append `name worktree sha` to /var/tmp/kyrie/queue-r4.txt (a `mend…` name lands alone and runs even on
  a red main). Run the watcher with
  `cd /var/tmp/kyrie/2026-12-18-queue && scripts/landing/queue.sh --watch /var/tmp/kyrie/queue-r4.txt`. It stops on
  a red main; read the run, mend, restart.
- **GitHub's network:** it flaked repeatedly on 26 December (checkout failures). Rerun failed jobs
  (`gh run rerun <id> --failed`) before believing a red.
- **The register:** a new P1 row must be declared in or out of the slice (doc/architecture/mission-22/planning.json)
  and placed on a feature in doc/architecture/features.json, in id order: haystack checks the first, and
  test/small/register-tickets the second. bugs.md's
  columns are: id | what | source | status | priority | blocked by | capability | when.
- **Cold play** (paused): scripts/cold-play/blind-page.ts with the briefs in mission-22/beta/cold/briefs/; judge with
  judge.md's brief; the runs of 26 December are in /var/tmp/kyrie-cold/.

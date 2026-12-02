# The maturity line, the night of 1 December (maturity-1201)

The owner, 1 December late: exploration held behind performance work, a maturity line kept going all night. This is
its running log: each slice, what was measured before and after, the ratchet that holds it, and the CI lane run.
Branch `maturity-1201`, stacked commits; not landed by its builder.

## Slice 1: a rule held idle is held across a module joined to the world (OR-127)

**Where a first way's engine time went.** FEEL (spine2-1201) had the first ways' engine time as the bulk of their
settling: `exit:region__s1_green` 312–389 ms, `exit:region__s1_s4_way` 812–830 ms. Headless, the same acts through the
worker's host (EngineGuard; scripts/performance/first-ways.ts, and the crossing profile's layers over a1's walk), on
main at af8f12fae, loaded machine (load 5–6):

| a1, the way to the tower (`travel:region__s1_s4_way`) | life 1 | life 2 |
|---|---|---|
| engine | 579–764 ms | 558–637 ms |
| of it expanded (PendingPlacements.nearing: three placements taken up, seven modules) | 413–535 | 412–464 |
| of that, the world's rules settled (three settles) | 139–190 | 140–164 |

What the first taking of that way computes that a second does not: three placements held back (the tower, the den,
the drover and his oxen, each with its word) are taken up as the company comes within a hex of them. Each is
installed, settled and caught up. Settling asks every rule of the country once (`CampaignTick.prime`), and every rule's
idleness was kept by the module it was found idle in (`Idle.module`, `RuleWakes.of(module)`): a world joined to one
module more is a new module, so each settle solved the country's every rule afresh, three times in the act.

**The change.** An installation only adds: its entities, relations, rules and queries are new, what was there is kept as
it was (KeyedList's union, the left's first kept), and its facts are written into the world as writes, each stamped
(`joining.apply(initial)`); `World.withModule` keeps the world's line and stamps. So a rule held idle in the module a
world was joined from is held in the joined one on the same keys, asleep where none was written since and woken where
one was. `RuleWakes.joined(from, to)` is recorded where an installation is joined (ModuleInstallations.prepare), held
weakly so that no module is kept alive by those joined from it. `CampaignTick.instances` carries an idle rule from an
ancestor module (`carried`: filed again in the new module's wakes at the stamps it was held at, its timer with it).

**Measured** (a1's way to the tower, two lives a run, interleaved A/B with the carry off and on, load 5–6):

| | settled (3×) | expanded | engine |
|---|---|---|---|
| before, run 1 | 190 / 152 ms | 535 / 434 | 719 / 597 |
| after, run 1 | 26 / 32 ms | 379 / 384 | 610 / 579 |
| before, run 2 | 156 / 164 ms | 502 / 464 | 764 / 637 |
| after, run 2 | 23 / 28 ms | 302 / 341 | 462 / 545 |

The settles fall 150–190 → 23–32 ms; the act's engine time by about 100–170 ms.

**Held by:**
- test/small/rule-joined (the fragment): a rule held idle is passed over in the joined module where nothing it reads
  was written, the oracle solving it afresh behind; asked again where the join wrote what it reads; asked afresh in a
  module not joined from its own. The carry turned off, it fails.
- test/lazy-placements (CI's lane): the lazy walk under ReadsOracle from first step to last, the rules carried across
  the placements' joins (more than fifty), every one passed over held to the full computation.
- An a1 walk under ReadsOracle (scratch, not a spec: an hour of the oracle over a1's start): the first ways, the tower,
  w6 and its gate and bailey, 46,976 rules held to the full computation, 6,251 carried across joins, none differing.
- The golden walk carries nothing (its start is assembled whole, and it takes up no placement): test/reads-oracle and
  test/reads-census are unchanged by it.

**Lane:** CI dispatched on the branch at f308393e7, run 46798667599: green.

## OR-5411: composing a module, tried and not taken

Measured on main after spine2-1201 (OR-5410's check carried to the join): kite's crossing into the country beyond,
lives 2 and 3 of a process (crossing-profile, `--lives=3`), its eight modules composed in 87–158 ms, of it the module
instantiated 57–119 ms, nearly all its validation (52–118 ms over nine). Two changes were written and measured
against it, interleaved, two rounds each at load 5–6:

- **The lowering keeping identity** (Settling copying a part only where a roll changes it; `instantiate` giving a
  declaration that rolls nothing back as itself; ModuleNamespace passing the shared rules' acts through as themselves
  where it names everything they name as they do), so that nothing of the shared rules is copied at an install.
- **What a module sets at the start checked once** while its lookups hold (CheckedActions, as its acts are), with its
  pursuits and aims. Counted, deterministic: the changes checked whole in a crossing's composing 38,494 → 3,913.

Times: composed 143/145 and 113/87 ms before against 152/152 and 105/92 after (lives 2, 3); validated 102/118 and
56/52 against 130/137 and 89/80; the first life's validation slower (94–110 → 174–197 ms: notes kept for each of the
thousands of facts) and the heap after three lives 820 → 851 MB. A fact's check is about as cheap as re-answering its
lookups, so keeping it buys nothing; the copies were not where the time is. Both deleted. What would cut validation is
not asking the shared rules' kept checks again at every compose (about seven thousand acts, rules and observations
held, each re-answering its notes): a check kept by the answers it depends on as a whole (the composing's entities,
kinds and functions the shared rules name, which no situation can redefine) rather than note by note. Left open on
OR-5411.

## OR-4881: the leg, reprofiled on this branch

scripts/performance/leg-profile.ts --legs over the golden walk's 17 legs (load 5): median 35.4 ms, p95 172.5 ms, the
middle half 42.7 ms a leg. Of the middle half: the watches 24.2 ms (the rules woken, solved and fired 14.8, the
people's plans 2.5, a watch begun 2.4 and settled 2.3, the creature facts 2.3), the attention where a leg comes 4.1,
what is told 3.4, the way's rows 3.0, and 7.6 ms no layer names (the session's: the command's bookkeeping about the
leg). The floor, a quiet leg: 15–19 ms (rules 5.6–6.4, the watches' rest about 1, the rows 2–4, the attention 1–2, the
session's 7–8). The heavy legs: the country beyond drawn (109, 140 ms: the p95), and four legs where something is said
whose attention asks 13–39 ms (ArrivalAttention.asks: the rows of the schemas its reasons read, grounded). Nothing
was cut: no layer alone is a factor of seven, and of what a profile proves only these remain open, each its own
measure: the session's unnamed 7–8 ms a leg (now read by its receipts, spine2-1201's parts), the attention's asks
where something is said, and a watch's rules where one fires every watch (lingers: `lingered(party)` is read by two
rules in the whole of data/, bound-howe's bells and undertown's crypt bats, and written every watch the company
stands).

## OR-2070

Its status still opened on "open (28 Nov) · closed (29 Nov, perf-1129)", and the 29 November note that read as its
closing is OR-2071's (the clock's timers, RuleTimers), copied onto it. Its own fix is spine-1201's (55784003d, landed):
rules held on what their solve read, the rules woken by at read whole 606 → 0 over the golden walk, proved by
test/small/rule-solve-held (its mutants killed), test/reads-oracle and test/reads-census. Closed on those.

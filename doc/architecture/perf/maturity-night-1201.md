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

## OR-2070

Its status still opened on "open (28 Nov) · closed (29 Nov, perf-1129)", and the 29 November note that read as its
closing is OR-2071's (the clock's timers, RuleTimers), copied onto it. Its own fix is spine-1201's (55784003d, landed):
rules held on what their solve read, the rules woken by at read whole 606 → 0 over the golden walk, proved by
test/small/rule-solve-held (its mutants killed), test/reads-oracle and test/reads-census. Closed on those.

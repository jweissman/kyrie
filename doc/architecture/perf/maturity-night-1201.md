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

## maturity2-1201, slice 1: what a projection reads of a module joined, carried (OR-127's remainder)

**Where the projection's time went at a join.** a1's way to the tower, by layer (scratch profiler over
Projection.refresh, dirty, stale, Redeclared, CreatureFacts.declared, Environment): of the act's refreshes (30, 55–75
ms), the dirty scan of all 410 actors at each of the three joins was not the cost (stale 9 ms, Environment.of 6,
Redeclared.reads 1); Redeclared.between was, 25–35 ms over the three joins, of it CreatureFacts.declared 15–25 ms:
each module joined read the world's ten thousand entities again for what a projection reads of them, and
`between` compared the two modules' thousands of things and bindings whole.

**The change.** The module lineage moved to its own class (src/campaign/module-line.ts: ModuleLine.joined, from,
nearest, added; RuleWakes delegates). What a projection reads of a module joined (DeclaredJoined, from
CreatureFacts.declared) is carried from the nearest module it was joined from that was read (a batch of installs
projects only its last), with what the join appended read alone; the temperaments' words likewise. Where the
declarations of the two modules `between` compares were carried one from the other, the kinds, capabilities, items and
creature bindings that differ are read off what the join added (nothing is gone).

**Measured** (interleaved A/B, two rounds, two lives each, against maturity-1201 at load 5–6):

| a1's way to the tower | before | after |
|---|---|---|
| CreatureFacts.declared (39 asks) | 16.7–24.6 ms | 3.2–3.8 ms |
| Redeclared.between (3 joins) | 25.3–35.3 ms | 4.5–6.3 ms |
| the refreshes (30) | 55.7–75.6 ms | 34.1–43.0 ms |
| the act's creature facts projected (crossing profile's layer) | 57–59 ms | 32–36 ms |

**Held by** test/small/declared-joined (the fells with the outlaws' modules joined: each join's declarations carried,
none read whole, equal entry for entry and in order to the declarations read whole, and the words and `between` equal
to theirs with CreatureFacts.afresh; the carry turned off, it fails), with test/small/projection-joined and
install-batched, test/lazy-placements' oracle.

## OR-4881's leads (maturity2-1201)

- **`lingers`** (the lead's (a)): the costliest rule by its firing over the golden walk, 243 fires for 35.5 ms of the
  walk's 415 ms of rules fired (about 0.15 ms each), so about 1–1.5 ms of a 35–45 ms leg. Its readers are three
  (bound-howe's bells, the undertown crypt's bats, the lingering probe), but `lingered(party)` is documented authoring
  vocabulary (the guide, the probe's spec reading the measure). Making it derived means a measure Kyr computes (a
  `Measure lingered(g) means watch(clock) - arrivedAt(g)` its readers are keyed through to the clock and arrivedAt,
  which RuleTimers can hold); having the readers ask the clock means taking the word out of the language. Neither is
  taken for 3% of a leg; filed as the measure, not built.
- **The 7–8 ms no layer named** (b), attributed (leg-profile with each part of the command wrapped): within the
  world's act but outside its watches, what the company perceives and learns (Perceptions.settle 2.7 ms a leg, of it
  KyrObservations.read 1.8), the act's own completion about 2, the checkpoint 0.6, the digest 0.6, the aims 0.3.
  Diffuse: no part is a factor.
- **The attention's asks on telling legs** (c): ArrivalAttention.asks 13–39 ms there is AttentionReads.schemas, which
  swings 3–35 ms by when it is asked: its parts (AimLeads.schemas, AimAdvances.schemas' scan of every act, the
  families' first naming and typing of the module's acts, AttentionReads.fixed) are each kept by module, so the first
  telling leg after a join (a crossing, a placement taken up) reads every act of the world again for each. The same
  carrying across a join (what was found of the module joined from, with the acts the join appended) is what would
  cut it: the next slice, if the lead wants it before the frame's.

## maturity2-1201, slice 2: the attention's schemas carried across a join (OR-4881's lead (c))

**Where.** On the golden walk's telling legs, AttentionReads.schemas 4–35 ms by leg, its parts each kept by module:
the families' naming and typing of the world's every act (SchemaFamilies, made again with the operators whenever the
module is joined to more or grows by a thing given), AimAdvances' scan of every act for what the aim waits on, and
AttentionReads.fixed. Two kinds of telling leg pay them: the first of the life (nothing found yet), and the first
after the operators are made again.

**The change.** The families are made from the operators made before (CampaignGrounding passes them): where the module's
acts begin with those the families were made over (ModuleLine.added), what they named, typed, found searching, spoken
and required is carried, the appended acts read alone. AimAdvances' found schemas and AttentionReads.fixed are carried
the same way from the nearest module joined from that has them.

**Measured** (leg-profile with the attention's parts wrapped, interleaved A/B, two rounds, load 5–6): the first
telling leg of the life is unchanged (20.5–32.5 against 20.6–21.4 ms: nothing is found before it); the telling leg
after the country beyond's join 10.1–11.1 against 16.9–18.4 ms (families.on 1.4 against 6.4–9.7, AimAdvances 4.5
against 6.7). The leg's median within the load's noise (34.0–59.4 against 42.2–46.0 ms). A small cut, kept because it
is exact and removes work; the first telling leg's cold scans (some 20 ms once a life) would be paid while the player
reads (the host's idle work) if the lead wants that next.

**Held by** test/small/families-carried (the fells, every entity asked of, the outlaws' modules joined: the carried
families answer for every thing what families made afresh answer; with the carry turned off, it fails on what was
carried), test/small/arrival-attention and test/reads-oracle (the attention's verdict held to the whole frame's at
every leg).

## maturity3-1202: what the world holds back, taken up between frames (OR-6680, built)

**The design as built.** A step of the session's own, `take-up:<ids>` (PlaySession.takeUp, takingUp), kept in the
transcript with its digest as `follow:` is, and replayed where it stands; a transcript without it (a runner, a game kept
before) takes the placements up after the command that nears them, as before (Frontier.expand: nearing). What is due
(PendingPlacements.due): every placement held back within two hexes of the company, or within a hex of a place one act
could bring it to (where its offered acts go, Crossing.whither, and the host's walks, journeys, way bound for and way
asked after): a journey is one command, with no frame between its legs, and a1's way to the tower, a walk of three
hexes, had taken three placements up as it came. What they say in the watch they are taken up in is told with the
next command (nearing's heard). In the page's host (EngineTakeUp): once the game is kept after a frame and the player
has been reading for a moment (400 ms grace), the step is taken in the background, charged to the last receipt, and
the game kept again; what the company perceives is worked out again behind it (PlayerView.observe), so that the next
command finds it as it found the frame's. A command pressed meanwhile gives it up at the next module's install
(yieldTo, PendingPlacements.stopped), the world put back whole (Campaign.undo to the step's mark), and takes up what it
comes near itself. Frontier.prepare now parses a hex further (ahead 3, taking 2).

**Measured.**

| a1, first-ways (one second's reading between acts) | before (maturity2) | after |
|---|---|---|
| the way to the tower, engine | 449–764 ms | 81–116 ms |
| the way to the tower, handled | 607–1730 ms | 175–236 ms |
| the way to the green (the world now holding the tower's people: its itinerary 31–55 → 81–137 ms) | 113–233 ms | 127–189 ms |
| a way into a place first come to, median engine | 64–104 | 59–64 |

FEEL (test/input-answered-browser, a hand pressing on at once, served, interleaved with maturity2 on this machine):

| | 1280×800 settled p50 / p95 | 390×844 settled p50 / p95 | the tower's way settled |
|---|---|---|---|
| maturity2 (two runs) | 228–324 / 491–533 | 287–373 / 552–563 | 732–934 ms |
| taken up at once, no grace, not yielding | 355 / 803 | 391 / 646 | 400 |
| taken up at once, yielding | 254 / 621 | 263 / 615 | 263–288 |
| as built (grace, yielding) | 237 / 532 | 292 / 446 | 664–813 |
| as built, the head (words told by nearing), read again | 237 / 457 | 395 / 470 | |

Without the grace, the rapid hand waited on the taking up where it pressed first (the life's first act 615–1449 ms,
the green 621–1000): the cost moved, it did not go. With it, the rapid hand is answered as before (its p95 within the
runs' spread) and the tower's way keeps its cost there (the taking up given up for it); a player who reads for a
moment finds the tower's way at a journey's cost. All passes in each run.

**Lane.** test/kept-at-receipt counted every receipt as a command's: a take-up is a step committed and kept of its
own, so the spec puts it off (EngineTakeUp.grace) and counts the commands' keeps alone (CI run 46830531776 had failed
there; fixed in fd626f3f9, whose lane, run 46832543126, is green).

**Acceptance.** (a) test/lazy-placements: taken up between frames by a step of its own, the world at every step the
world installed whole (rows, words, the company), its transcript replayed to the same digests, and played without the
step the same world; given up for a command, put back whole (digest and steps as before). (b) ReadsOracle over a1's
first ways with the step taken between frames (scratch): 46,868 rules held to the full computation through the tower,
w6, its gate and bailey, none differing. (c) The tower's way 81–116 ms against a way into a place come to before
27–51 ms and a journey of its kind (the way to w6) 77–102 ms: within 30 ms of the second, not of the first; the
remainder is the journey's legs (OR-6681). (d) FEEL read again: the tower's way is no longer its p95 for a player who
reads; for the hand that presses at once nothing moved (OR-6681).

## OR-2070

Its status still opened on "open (28 Nov) · closed (29 Nov, perf-1129)", and the 29 November note that read as its
closing is OR-2071's (the clock's timers, RuleTimers), copied onto it. Its own fix is spine-1201's (55784003d, landed):
rules held on what their solve read, the rules woken by at read whole 606 → 0 over the golden walk, proved by
test/small/rule-solve-held (its mutants killed), test/reads-oracle and test/reads-census. Closed on those.

## maturity4-1202, slice 1: the operators' tables carried across a join (OR-6681)

**Where a rapid hand's tower way went.** first-ways with nothing taken up between frames (`--rapid`: a hand that
presses at once, EngineTakeUp's grace never reached), a1's way to the tower, by layer (a scratch profiler over the
install, the catch-up and the planner; load 4–5): engine 455–531 ms, of it the three placements taken up as the journey
comes (PendingPlacements.nearing) 270–370 ms: their seven modules installed 210–290 (the bundle loaded about 100: its
composing 40, its namespace 30, its symbols 15–20; the join prepared 30, declared 20, populated 15; settled 25), and
the catch-up 55–70, of it the placements' people planning through the watches they waited 50–63, nearly all of it
**the operators made again** (CampaignGrounding.operators: 43–45 ms, three times, once for each placement's module):
Operators' labels, schemas, entities' types and order and the labels' check, each over the world's ten thousand
entities and every act, made whole for a module that only appended to the one before.

**The change.** OperatorTables (src/campaign/operator-tables.ts): what Operators looks up by id, carried from the
operators made before where the module's entities, facts and acts begin with those the tables were made over (an
installation's join appends), what the join appended read alone; made whole where they do not, or where a label read
before left a `{ref}` unresolved that the join could name. ActionSchemas.labelled is the labels' one derivation.

**Measured.** The operators made in the tower way's catch-up 3 × 15 ms → 3 × 2.7 ms (43.7–45.0 → 8.0–8.6 ms; the
catch-up 55–57 → 19.5–20.7). first-ways `--rapid --ways 2`, three rounds interleaved with the carry turned off (load
4–5), the tower way's engine:

| | life 1 | life 2 | handled, life 1 |
|---|---|---|---|
| whole (off) | 421, 422, 426 ms | 363, 373, 384 | 641, 630, 598 |
| carried (on) | 415, 383, 389 ms | 375, 359, 353 | 601, 567, 562 |

**Held by** test/small/operator-tables (the fells, the outlaws' hold and folk joined one by one: each carried, and
each table equal entry for entry to tables made whole, in order but the labels, which are only looked up; a label
naming what the join adds made whole; a pronoun and a `{ref}` to what was there resolved), with test/lazy-placements
and test/reads-oracle.

## maturity4-1202, slice 2: the first telling leg's cold scans read while the player reads

**Where.** The golden walk's first telling leg (leg-profile with the attention's parts wrapped): AttentionReads.schemas
20.0–23.7 ms, of it the families' answer for the marvels and signs 9.5–11.3 (what names each, a scan of every act for
each: 3.9–6.1; their typing 1.2–1.5), the aim's schemas 6.4–8.7 (AimAdvances' scan for what the aim waits on),
AimLeads' teaching acts (every act scanned for `knows`, at every telling leg) and the schemas' fixed shape 1.3–1.8.

**The change.** AttentionReads.ready: what is fixed by the schemas' shape, the acts that teach (AimLeads.teaching, now
kept by module and carried across a join as `fixed` is), the families' typing, searching and what names the world's
marvels, worked out in the host's idle slot (EngineTakeUp.at, before the take-up, after the grace; charged to the
background) and in the runner's idle, as the danger ahead is. Each is kept by module and carried to what a join makes.

**Tried and not taken.** (a) The module's schemas filed by the relations they bring, the coin they raise and what they
teach (an index read for every aim's key): the first telling leg's aim schemas 6.4–6.9 → 3.9–4.2 ms, but a later
telling leg's 4.0–4.4 → 5.5–5.6 (a common relation's candidates sorted and matched, where the found schemas had been
carried across the join), and a whole index of the schemas' changes is the heap a turn keeps (AimAdvances.found's
note). (b) The aim's schemas found while the player reads (AimAdvances.schemas in the slot): 6.8 → 5.2 ms at the
first telling leg (what the aim waits on is read again after the leg's watches). Both deleted.

**Measured** (leg-profile, interleaved A/B against slice 1, two rounds, load 4–5), the first telling leg:

| | AttentionReads.schemas | families.on | the whole frame asked of it | the leg |
|---|---|---|---|---|
| before | 23.0, 23.7 ms | 11.3, 10.4 | 32.7, 35.0 | 78.6, 93.1 |
| after | 12.0, 12.0 ms | 2.9, 3.0 | 21.7, 22.5 | 73.6, 67.8 |

The other telling legs unchanged (their parts are of the world as the leg left it: what the aim waits on, who sells
it, what is bindable); the leg's median within the load's noise.

**Held by** test/small/attention-ready (the fells, readied and not, before and after the outlaws' joins: the schemas a
leg grounds the same; the teaching acts carried are those the joined module's acts say), test/small/arrival-attention,
test/reads-oracle and test/reads-census (unchanged), FEEL (test/input-answered-browser, served): 1280 settled p50/p95
222/482, 390 237/465, all passes (a first run had a reply settle in 819 ms with a take-up's receipt counted in it,
`[1, 1, 2]`; not seen again, nor on slice 1).

## maturity4-1202: the stable reckoning's cost, measured (reckon-1202, OR-6803)

reckon-1202's note had the median turn 98 → 109 ms and what is reckoned ahead between turns 836 → 2262 ms against
dice-1201, on a loaded machine. Read again over the golden walk, reckon-1202 (282276028) interleaved with the main it
is made on (64e2337a8), two rounds each, every fight played counted by where it was played (a scratch count over
DangerSense's fights, the runner's idle as the page's host reads ahead):

| | turns, all (ms) | median turn | p95 | fights in turns | fights between turns (ms) |
|---|---|---|---|---|---|
| main | 7736, 6220 | 97, 79 | 447, 333 | 21 (114–147 ms) | 186 (550–661 ms) |
| reckon-1202 | 6695, 6504 | 84, 80 | 334, 340 | 60 (266–273 ms) | 492 (1228–1391 ms) |

- **Nothing is reckoned twice.** Over the walk no fight was played again (every fight's seed and place recorded: none
  seen twice), and neither cache was ever cleared (DangerSense.tried at 2,000, reckoned at 200): a place reads the
  same each visit from what is kept.
- **The read-ahead is the host's idle work already** (Runner.idle and the page's DangerAhead, one fight at a time):
  its 2.6 times the fights (186 → 492) are played while the player reads.
- **The fights in turns** are two acts that change the key the read-ahead had reckoned under: the way down to the
  staithe (Outmatched.beyond of the Rooke men, 30 fights) and the blow at the conger after the candle is lit (30), the
  company's light part of who fights as they stand. Reckoning them ahead would mean guessing the act's outcome; the
  key is the seed of the trials (the dice), so it is not narrowed here.
- **The median turn** is within the machine's noise in the interleaved runs (97/79 against 84/80 ms). Nothing changed.

## maturity4-1202, slice 3: a world forked without copying what it shares (OR-4881)

**Where the watches' time went, read again.** A CPU profile of the golden walk's legs (leg-profile under `bun
--cpu-prof`, its windows), the rules woken, solved and fired 226 ms of the walk's 880 ms of legs: of it the rules'
instances 143 (no rule a lever: the temperaments' twenty rules 37 ms over 354 asks, each asking `faced()` or
`waylaid()` afresh where the company had moved; the deep's dwellers' wanderings 15 ms over 1,234 asks, solved 9;
lingers 6), and **the world forked** for every change written: 829 forks over the 17 legs, 69 ms (about 84 µs each,
4 ms a leg), each copying the world's five maps of names (its facts and measures by name, its stamps by name and by
first and second argument: some two thousand entries) to write one or two of them.

**The change.** ForkedMap (packages/kyr-lang/src/forked-map.ts): a fork shares its parent's map (never written once
shared) and keeps what it writes apart, copying those few (at most 64) at the next fork; made whole once it has
written many, or been read 128 times (a watch's world, read by every rule it wakes; a rule's world, forked again
after a few reads, never is). It reads as the map copied would: the same entries in the same order (a name kept in
its place, a new one after those before it; a key of the base deleted makes it whole first). World's facts and
measures by name and Stamps' three maps are ForkedMaps.

**Measured.** The forks over the walk's legs 69 → 9 ms (the stamps' 33 → 4). The walk's times (scripts/quality's
WalkTimings, three rounds interleaved with the head before it, load 4–5):

| | leg median | leg p95 | decision p95 | page legs, median / p95 | heap |
|---|---|---|---|---|---|
| before | 35.5, 29.8, 28.4; 31.3, 29.2, 29.7 | 146, 140, 131; 131, 133, 135 | 57, 59, 58; 51, 52, 50 | 50–96 / 211–314 | 1963–1964 |
| after | 40.6, 32.2, 30.5; 28.4, 32.3, 28.3 | 135, 125, 124; 127, 122, 123 | 49, 50, 44; 44, 54, 49 | 49–79 / 208–274 | 1953–1965 |

(the second three rounds with the reads' threshold). The leg's p95 falls about 10 ms in every round; its median and
the turn's do not move beyond the noise (the reads of a world forked are two lookups until it is made whole: the
read-heavy legs gain what the forks lose). Not 5 ms: the watches' rules remain most of a leg.

**Held by** test/small/forked-map (forty seeded rounds of sets, deletes and forks in chains and trees, every map
equal entry for entry and in order to a map copied at every fork, past the few and the reads), the whole of
test:small, test/reads-oracle, test/reads-census (the walk's counts unchanged), test/lazy-placements and the
first-hour pins.

## OR-5411: kept checks asked as a whole (compose-1202, 2 December)

A pass of the compiler (one validation) now keeps its checks as a pack: every lookup any of them made, each once
(CheckedActions.pack, sealed as the pass ends). Met again in a later pass (a module composed again, or its copies at
the join, renamed for the installation), a pack is asked as a whole once its members' own notes asked in that pass
would come to as many as the whole's; where every lookup answers as it did, each member is passed without its own
notes asked, and where one answers otherwise each is asked on its own as before. Never more than twice the fewer.
Exact: a member's notes are a subset of its pack's (test/small/check-packs: the same held, the same refusals in the
full check's words under CheckedActions.oracle, mutation-checked; a crossing of the fells to the same digest).

Measured (crossing-profile --asked --beyond --lives=3, kite's southern crossing, life 3; interleaved against main,
four rounds each at load 3 to 6):

- the lookups asked again to pass kept checks, the joined whole: 114,835 -> 20,157 (deterministic; the fells'
  crossing 5,190 -> 3,918);
- the joined whole checked: 45 / 156 / 90 / 46 ms on main against 33 / 35 / 38 / 183 here (medians 68 -> 37);
- a module validated (×9): 57 / 101 / 113 / 68 against 50 / 53 / 58 / 195 (medians 85 -> 56);
- composed (instantiated, ×8): 92 / 102 / 105 / 107 against 90 / 97 / 100 / 124: not moved.

The quality gate's heap, same machine and load: begun 210.7 -> 207.4 MB, plateau 315.8 -> 317.4 MB (no composed world
kept; a pack holds only references to the interned notes). Composing itself is not moved: what is left of it is each
declaration's own pass through the check (a few WeakMap reads, 8,000 of them at the join), the initial facts checked
(27,442 at the join, 15–21 ms), and the lowering. OR-5411 stays open on those.

## leg2-1202: the rules pass reads what is awake, and what a leg takes up (OR-4881)

**Where, read again.** A CPU profile of the golden walk's legs, windowed to the legs (leg-profile `--windows`, load 5–7):
the rules pass's own bookkeeping besides solving and firing was about 15% of the in-leg time: the pass going through
every rule to find it asleep (`sleeps` and the clock's `due`, 206,712 rules passed over asleep over the 17 legs, for
5,026 asked), the asleep rules read again after each write (`asleep`, 1,110 readings, half of it `Stamps.written`
making a union of two sets to read a few names), and each rule held again (`held`, 5,120: `file` 7,403 times, and
RuleTimers.of taking the rule's condition apart and writing each comparison out as JSON to search it). The placements
taken up in legs (`loading`, `caughtUp`) were two legs, not the median: den2 at leg 4 and the unquiet tower at leg 16,
about 100 and 130 ms of `nearing` each, the walk's leg p95.

**The change.**
- RulePass (src/campaign/rule-pass.ts) and ReadDependents' `awake`: a pass reads the rules that may be awake off those
  filed nowhere (`loose`, kept by RuleWakes' wakes as rules are freed and filed, and the rules it is told of: `know`),
  those woken, and those held to the clock, in their order (each rule's place by a weak map validated as it is read),
  and asks each, as before, whether it is asleep as it comes to it. After a write, only what the write woke (the
  asleep reading's `fresh`, numbered against the reading before it) is merged into what is still to come; where the
  wakes cannot say (some rule filed in another line, a list with a rule twice), every rule is asked as it comes. Under
  the oracle every rule passed over is still told to it, and one passed over that was not asleep throws.
- Stamps.written reads the names written off the sets as they are, each once, with no union made first.
- RuleTimers.of: a rule's clock readings (the part, its key, the rest, whether the rest reads the reading) made once
  a rule and module.

**Counts** (deterministic, the walk's legs): rules passed over asleep 206,712 → 16,299 (those left are the rules held
to the clock, each read for its timer as the pass meets it, as before); rules asked 5,026, fired 5,640, instances
8,289, stays 1,319, still 4,232, files 7,403, asleep readings 1,110: each unchanged.

**Times.** On a machine at load 4–8 the walk's leg median does not move beyond the noise. Interleaved, the pieces
(wrapped, three rounds each): the pass's own time beside firing 80.0 / 73.3 / 140.5 ms over the walk's legs before,
58.6 / 72.3 / 118.0 after; the asleep readings 32.8 / 29.5 / 64.1 → 22.7 / 29.9 / 49.0 ms. The gate's walk (WalkTimings,
the page's legs left out), three interleaved rounds: leg median 47.6 / 40.2 / 40.0 before, 48.7 / 53.7 / 63.6 after;
p95 157.5 / 142.8 / 166.9 → 174.5 / 167.2 / 151.5: the load's noise is ten times what moved. Not 5 ms: the pass's
bookkeeping was a few milliseconds of a 35–60 ms leg.

**Heap.** The heap a turn keeps 1,844 / 1,857 / 1,742 KB before, 1,846 / 1,848 / 1,856 after; plateau 287.6–288.4 →
288.1–288.9 MB. A first version kept each list's places in a map by list, which held some 10 KB a turn more (1,849–1,862
against 1,841–1,848): taken out (the places now one weak map by rule).

**The placements a leg takes up.** den2 was due between frames (PendingPlacements.due from the walk's first turn):
the page's host takes it up while the player reads (EngineTakeUp), and only the runner, which takes nothing up between
turns (Runner.idle), pays it in a leg. The unquiet tower was due before no turn of the walk (beyond `taking` and a hex
of where an offered act goes): it would need the journey's route, not its end, to be due. Neither taken here: making
the runner take up as the page does moves the gate's leg p95 into its untimed idle and adds take-up steps to every
runner transcript, the lead's call; widening `due` along a journey's route is its own row.

**Held by** test/small/rule-pass-awake (new: over forty seeded walks of writes, every rule not asleep is among those
`awake` says; write by write, those found before with those a write woke hold every rule still to come that is not
asleep, a bell rung by an earlier rule waking a later one; mutants dropping the freed rules or the freshly woken fail
it), test/reads-oracle (every rule passed over solved afresh, and held to be asleep), test/rule-wakes-watches,
test/rule-wakeups, test/reads-census (unchanged), test/lazy-placements and the small rule specs (idle-held,
rule-timers, rule-wakes, rule-joined, keyed-reads).

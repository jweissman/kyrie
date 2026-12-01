# From project health to a 9–9.5 reference experience

**29 November 2026 · evidence review, diagnosis and mitigation programme**

## Executive judgment

Kyrie's machinery is becoming more trustworthy faster than its reference game is becoming pleasurable. The project
has repaired important structural failures—one engine-owned row set, atomic commands, a visible dungeon, honest fight
warnings, one flat menu, a working economic ladder, secured descent and stronger first-minute guidance—but the
experience still asks the player to spend too much attention administering movement and rows, gives too little stable
orientation in town, and depends too heavily on unresolved mysteries to create continuation.

That distinction explains the apparently conflicting evidence:

- the health report reads **26.2**, principally because feature commitments are only 42.06 and the score subtracts
  eighteen aging P1s and sixteen points of ratchet debt;
- six rubric-v1 cold rounds on 28 November read **75–80**, and two 29 November rounds read **80 and 85**;
- nevertheless, the owner's 29 November judgment was that the game was "miserable" and "not fun to play yet really at
  all", causing rubric v2 to add **economy, anchors and pleasure**.

These readings are not mutually exclusive. Version 1 measured whether a blind player could begin, understand the
offers, trust many of them, discover interesting material and name unfinished business. It did not sufficiently ask
whether the minute-to-minute activity was enjoyable. The 80–85 scores therefore show real progress in legibility and
discovery, but they do not establish a good game.

The project should now run three judgments separately:

1. **Delivery health:** commitments are owned, current, proved and landed without accumulating stale rows.
2. **Product trust:** the supported reference path is fast, authoritative and makes no false promise.
3. **Compelling play:** the reference loop provides economy of attention, reliable anchors, expressive decisions,
   escalating expeditions, attachment and pleasure.

The first two make a reliable 8 possible. The third is the work from 8 to 9–9.5. A better health number cannot stand
in for it.

## Self-review: corrections to the first draft

This report began as an evidence synthesis. A code-level review changed several recommendations. These corrections
are important because the wrong description of the seam would produce duplicate systems or local fixes.

1. **Routine compression is built, not merely proposed.** `DeepKnown` writes a one-act passage over known unchanged
   ground; `QuantityDescents` takes a secured descent; `test/features/world/known-way.pin.test.ts` and
   `the-way-made-sure.pin.test.ts` prove the time and legs are preserved. The current defect is reach and result:
   `scripts/quantity/baseline.json` still ratchets routine at **76%**, and `doc/features/I-play/journeys.feature`
   records that only the counterweight presently makes a useful place below sure. The plan must extend earned staging
   points and remove above-ground routine, not invent another shortcut system.
2. **Pile gathering and one-haggle trade are built.** `test/features/interface/routine-in-one-act.pin.test.ts` proves
   `take_pile` and one haggle per trader. Any further batching must begin from the remaining command census in
   `QuantityExpeditions.kind`, not repeat these features.
3. **The deep is no longer spent on the fifth trip in the original OR-1622 sense.** OR-1622 is closed: the old dark,
   carried treasure and renewed bands moved the median fifth return above its floor. The current concrete failure is
   seed s4, OR-2823, where dug-in newcomers hold the party at the adit and the fifth trip loses coin. The plan should
   repair forewarning, alternate access or encounter scaling there, while protecting the median ladder.
4. **Conversation has a substantial first proof.** `test/owain-talk.test.ts` already holds one short, focused,
   question-and-answer conversation through engine frames. `SessionFocus`, `TalkQuestion` and `TalkLines` own the
   focus, paging and durable transcript. The next slice is not “build one conversation”; it is to make one exchange
   alter a later expedition and to close the remaining OR-149/OR-165 obligations without creating another dialogue
   state machine.
5. **Non-combat engagement is already generalized.** `Engaged.screen` narrows both threats and `Screen.engaged`
   occasions, and the generated riddle uses `engaged_in`. The cards are still a linear `Thing` state chain, so the
   work is to author a real small hand on the existing engagement contract, adding runtime vocabulary only if a
   failing fragment proves it necessary.
6. **Transactional receipts are not player feedback.** `OpenCommand.Receipt` intentionally contains only command id,
   revision and outcome. `CommandResolution` already holds body diffs, world changes, elapsed time and combat events;
   player-visible telling is produced later by `RuleWords`, `Telling`, `SceneTold` and talk lines. OR-1137 should be
   solved by auditing that projection for material changes, not by bloating or repurposing `Receipt`.
7. **The 1.5-second opening target needs its qualifier.** OR-23 records a warm prepared-world path at roughly
   147–167 ms, while an immediate cold press remained around 16–18 seconds in the last browser measurement. “Meet
   1.5 seconds” therefore means cold Play or an honestly prepared immutable start, not re-proving the already-fast
   warm handoff.

The implementation plan below supersedes any broader wording later in the report where the two conflict.

## Scope and evidence

This report applies the mission doctrine—help the player forget the interface and become interested in what happens
next—to the compact reference experience: creation, the opening, the first town, the nearby deep place, repeated
expeditions and returns. It does not recommend another country, a larger map, a general dialogue framework, a catalog
import or broad content expansion.

The principal evidence is:

- `doc/architecture/mission-22-beta/BRIEF.md`: beta's purpose, acceptance ladder, performance targets and trust
  contracts;
- `doc/STATUS.md`: the declared state of the product and its outstanding acceptance;
- `doc/architecture/health-measured-2026-11-28.md`: the audited 26.2 health reading;
- `doc/cold-play/regimen.md`, `rubric.md` and `calibration-2026-11-28.md`: the accepted method, score anchors and six
  calibration rounds;
- `doc/cold-play/rounds/2026-11-29-aim-follower.json` and `2026-11-29-careful-reader.json`: the latest 85 and 80;
- `doc/design/cold-play-8-to-8-5-2026-11-27.md`: the measured trust, administration, economy, danger, conversation and
  editorial failure families;
- `doc/design/playtest-2026-11-25.md` and `playtest-2026-11-26.md`: the owner's findings on chaos, thin sites,
  progression, busy towns and irrelevant rows;
- `doc/design/first-hour-beats.md`: the directed emotional shape of the first hour;
- `doc/design/focus-activity-engagement.md`: the gap between fictional activity and actual participation;
- `doc/design/golden-thread.md`: the desired life beyond a level;
- the generated planning views and instruments on 29 November: 15 live P0/P1 rows in the supported slice, 53 wanted
  scenarios there, and an active queue of four blockers and two platform rows.

## 1. What the health reading really says

The 28 November health calculation was:

```text
78.33 / 2 + 42.06 / 2 - 18 - 16 = 26.2
```

Each component is meaningful, but their sum is not a single product judgment.

| Component | What it measures well | Where it can mislead |
|---|---|---|
| Cold play, 78.33 | recent blind legibility and continuation evidence | rubric v1 omitted economy, anchors and pleasure; runner defects also affected early rounds |
| Features, 42.06 | whether aged commitments have passing representative pins | it rewards declared coverage, not importance or experiential force; Simulation's 100 was vacuous because nothing was due |
| P1 age, -18 | neglected urgent promises | several rows probably moved and need re-checking or pinning rather than engineering |
| Ratchet debt, -16 | known structural deficits above zero targets | 562 cycle edges and 417 closure-lint findings cannot sensibly be treated like eight immediately actionable product failures |

The number is useful as a warning that commitments are not being retired cleanly. It should not order work by itself.
In particular, `planning-instruments next` offers cheap feature-representative gains in Language. Those may improve
the meter by 0.71 each without changing a single minute of the supported experience. They are legitimate maturity
work only when they prove an obligation the reference loop needs; they are not the path to a 9.

### Health mitigation H1 — separate the dashboard into three gates

Keep the existing headline for historical continuity, but publish its components under three explicit gates:

| Gate | Required reading | Failure response |
|---|---|---|
| Delivery | main green; queue within limits; every active row owned with acceptance; no stale omnibus row | recheck, split, close or assign before adding work |
| Trust | no supported-path P0/P1, softlock, lost state, false consequence or client disagreement | invalidate the round; lower the failure to the cheapest proof; repair before another milestone round |
| Experience | rubric v2, longitudinal expedition evidence and human judgment | redesign the loop or content; do not add mechanical pins for subjective weakness |

An aspect with no due commitments should read **nothing asked**, not 100. Slow architecture counts should remain
visible as maturity debt but be reported separately from immediately actionable age debt.

**Acceptance:** the dashboard can answer independently: Is delivery under control? Is the reference path trustworthy?
Is it good? No single number is used to answer all three.

### Health mitigation H2 — perform a bounded P1 truth pass

The health audit identified up to seven aging P1s likely moved by one-menu work or already held in code: FH-07,
AP-07, CL-31, FM-03, OR-37, OR-71 and CL-01. Recheck each against current main:

1. close it on an existing or new narrow proof if the claimed defect is gone;
2. split any live remainder into its own row rather than keeping a partly-solved row;
3. archive CL-01 as the record of a round once its individual findings are placed;
4. do not weaken scope because a structural failure was first observed outside the current route.

This can remove as much as seven points of age debt. It is housekeeping, not experience improvement, and should be
reported that way.

**Acceptance:** every aging P1 has a current reproduction date, owner and acceptance, or is closed/split on a proof.

### Health mitigation H3 — refresh the current account

`doc/STATUS.md` still describes the project as of 23 November. It should be rewritten after the next integrated
milestone to include compactification, one menu, the health meter, rubric v2, the current supported-slice count and
the 29 November human judgment. This is important operationally: a new builder currently receives an obsolete picture
before reaching the newer design and cold-play evidence.

**Acceptance:** STATUS and the generated planning views describe the same supported slice, queue and acceptance
method on the same revision.

## 2. What the 7s, 80s and 85 actually mean

The cold evidence has improved in a specific order.

### The opening is no longer the primary weakness

In the six calibration rounds, beginning scored 4/4 in four rounds and 3/4 in one later careful-reader round. The
opening's letter, named person and given way repeatedly worked. On 29 November the aim-follower again scored beginning
4/4. `first-hour-beats.md` had asked for a charge in the player's hands, a wrong, and only a few initial acts; the
current opening now often supplies that.

The remaining opening work—OR-23, OR-127 and OR-1138—is chiefly speed and visible settlement: first meaningful action
within 1.5 seconds, no worker wait that feels absent, and browser cost closer to headless cost. It matters because lag
breaks trust, but rewriting the opening again would attack the strongest part of the experience.

### Discovery is strong enough to expose the next bottleneck

The latest rounds scored discovery 4/4. Players noticed the humming stone, kerb-stones, glyph, casket, jar of day,
jammed counterweight and stair below. These are concrete, specific and causally available. They show that Kyrie can
repay attention.

But much of continuation is still **deferred completion**: a player wants to see what the jar, door or lower stair
contains. That is valuable pull, but it is not the same as enjoying the acts between discoveries. A game can generate
many unresolved questions and still feel laborious.

### Trust rose, but is not yet at the acceptance bar

Trust moved from 2/4 in the first calibration rounds to 3/4 after runner rows, danger forecasts and fight warnings
were mended. The two latest rounds scored 3 and 2. Some deductions belonged to the instrument rather than the game,
but live game failures remain: an aim described as already read for thirty turns, consequences that appeared only
after Back, repeated onslaught prose, timeouts around examination, and receipts that did not settle what happened to
the examined object.

The accepted 8–8.5 rule already requires trust 4/4 and invalidates any round with a P0/P1, softlock, lost state or
false promise. A 9 cannot be achieved through averaging while trust remains mixed.

### Rubric v1 overvalued operability

Rubric v1 asked whether the player could begin, exercise agency, trust the game, discover and continue. An agent can
score those highly by patiently reading, following rows and naming a remaining mystery. The owner instead judged the
felt activity: too much at once, weak anchors and too little fun. Rubric v2's economy, anchors and pleasure are
therefore not optional refinements. They describe the missing product.

The project should treat the old 7s and new 80–85s as the same broad band: **understandable, promising and sometimes
beautiful, but not yet consistently pleasurable**.

## 3. The principal causes of the ceiling

### 3.1 Attention is still spent on operation rather than intention

OR-1440 first measured traversal and administration at 79% of moves after expedition one; successive work moved one
reference life from 74% to 71%. Once the measure was correctly rebased across s0, s4 and s7, the current ratchet became
76%. The one-menu work removed a serious presentation cause, but the loop still repeats cleared descent, lighting,
pickup, commerce and other solved inputs.

This directly harms three rubric-v2 criteria:

- **economy:** too many presses and too much repeated telling;
- **anchors:** the next meaningful intention is lost among local operations;
- **pleasure:** the player remembers the interface and the route rather than the expedition's question.

### 3.2 The town lacks a dependable dramatic anchor

The owner found the first town busy and full of questions the character had no grounds to ask. Compactification
removed unearned surfaces and multiple menus, but a quiet menu is not yet a stable reason to care. The opening has a
named person and charge; ordinary town play often falls back into traders, generic topics and scattered activities.

A reliable anchor is not a gold arrow or quest board alone. It is a person, place or institution whose function the
player understands, which recognizes what happened and turns a return into a new decision. `golden-thread.md` already
names people who remember; `fun-fridays.md` contains small examples of recognition. The reference loop needs this
quality attached to consequential expedition play.

### 3.3 Later expeditions do not change their dramatic job enough

The economy now has rungs, buyers and rare finds, but the fifth trip brings only 24 coin after an earlier return of
285. The second rung's top would take roughly twenty expeditions. Cleared rooms may refill, but newcomers carry
nothing specific, and the same descent dominates the player's account.

This is why the reference question—would a player willingly make a fifth expedition?—remains unanswered. Greater
numbers will not fix it. Each return must alter what can be attempted, whom the player can recruit, what preparation
matters, or what the dungeon has become.

### 3.4 Combat alternates between trivial compression and illegible slog

The evidence contains both sides: trivial fights that feel administrative, and sudden lethal or resistant bands.
The calibration's banshees lasted sixteen to twenty-seven rounds; the warning did not reveal what the lever would
wake, ordinary weapons repeatedly failed, and the intended new turn was not proved in the actual reference encounter.
The buglist's OR-1391 names the structural result: difficulty is bimodal.

The best fights instead formed a causal chain: visible preparation, a known threat, an ability that mattered, a
decision to stay or retreat, and an exact aftermath. The project needs one excellent complete arc before more combat
variety.

### 3.5 Conversation provides information more often than opposition or change

The rounds praise environmental discovery more often than people. Existing conversation frequently presents topics,
repeats history, or opens an aim. `focus-activity-engagement.md` makes the broader diagnosis: many activities
fictionalize participation without modelling an expressive choice, stakes or resolution.

OR-149 and OR-165 already define the right target: one scrolling, engine-owned dialectic in which another person
asks, tests, refuses or decides, and the outcome changes later play. A general dialogue system is unnecessary. One
proof conversation tied to the dungeon is sufficient.

### 3.6 The world contains pleasures, but they are shallow or poorly composed

The repository has strong small pleasures: the seal coming nearer, the fiddle remembered, cards left dealt, a dog
recognizing the player, a place made at the bench. Yet the activity audit found much of the system fiction-only: a
linear state chain says the player participated, while no decision expresses how it went.

These pleasures are also presented among other rows instead of forming a deliberate rhythm. A 9–9.5 game does not
need more ambient activities. It needs fewer activities with stakes, focus, expression and a later echo, composed
between danger and obligation.

## 4. Code-grounded implementation plan

The implementation unit is a small landing that closes or materially advances one register row. The work packages
below name the existing seam, the change, its cheapest proof, the integrated proof and the condition for stopping.
They are ordered by dependency; World authoring may proceed beside the critical path where it does not depend on an
unfinished contract.

| Package | Depends on | Primary stream | Exit unlocks |
|---|---|---|---|
| WP0 record | — | Instruments | an honest queue and baseline |
| WP1 authority/reach | WP0 for row truth | Game + Instruments | a valid rendered baseline |
| WP2 consequence telling | WP1's authoritative question increment | Game + Instruments | trust judged without hidden results |
| WP3 routine | WP1; independent of WP2's prose fixes | Game + World | later trips with room for decisions |
| WP4 renewal/preparation | WP3 measurements; may author beside WP2 | World | a five-trip strategic arc |
| WP5 danger arc | WP2 for aftermath, WP4 for preparation | Game + World | one complete tactical payoff |
| WP6 consequential talk/anchor | WP1 focus contract, WP4's later state | Game + World | social causality across a return |
| WP7 ordinary pleasure | WP1 engagement/question parity | World + Game | a direct test of rubric-v2 pleasure |
| WP8 integration | WP1–WP7 at their stop conditions | Game | milestone cold and human judgment |

The critical path is WP0 → WP1 → WP2 → WP4/WP5 → WP8. WP3 begins after WP1 and should run beside WP2. WP6's
content can be drafted while WP4 settles but cannot be accepted until it changes the same later state. WP7 is
deliberately last among construction packages: pleasure matters, but an ambient card hand must not displace trust,
the repeated-expedition game or the danger arc.

### WP0 — reconcile the record before changing behavior

**Purpose:** make the plan operate on current facts rather than the older review's snapshot.

**Repository work**

- Re-run the read-only planning views and inspect each supported-slice P1 against `doc/architecture/bugs.md` and its
  capability file. The 29 November view showed 15 live P0/P1 rows and eleven not queued; that is a snapshot, not a
  number to copy indefinitely.
- Recheck the seven age candidates named by `health-measured-2026-11-28.md`. Close on an existing proof where one now
  exists, otherwise split the exact remainder. Do not turn CL-01's historical round into a permanent defect.
- Rewrite `doc/STATUS.md` only after the row changes, so it reports the generated counts rather than hand-preserving
  the numbers in this report.
- Amend the health reader so an aspect with no due commitment renders “nothing asked”. Keep slow ratchets visible in
  a separate subtotal instead of changing their targets to improve the score.

**Likely files:** `scripts/health/read.ts`, `scripts/health/trees.ts`, their small tests, `doc/STATUS.md`, the affected
feature files and register rows.

**Proof:** health-reader unit tests for the empty-aspect case; `bun scripts/planning-views.ts`; `bun
scripts/planning-instruments.ts next`; `bun scripts/features.ts census`. This is instrument work, so it must not
claim an experience gain.

**Stop condition:** every aging P1 examined has a current reproduction/proof and a single state; STATUS and the
generated views agree.

### WP1 — finish the active authority and reach critical path

**Purpose:** remove known blockers before interpreting another cold round.

**Existing seams**

- `MenuTree.question` builds the engine-owned question; `PlaceQuestion` limits the first page to four and pages the
  rest; `TalkQuestion` owns conversation rows. TB-09 remains open because some workflows and the terminal still
  compose their own behavior.
- OR-2080 is concrete: a thing with one act is named as the thing in terminal/runner and requires another press,
  while the page substitutes the act through `GlanceStage.called`.
- OR-2109 requires gold alone to reach the stair from every creation origin.
- OR-23's remaining problem is cold construction, not warm frame handoff.

**Changes**

1. **OR-2080:** change the engine's `PlaceQuestion`/menu-tree construction so a single-act thing contributes the act's
   label and command directly. Delete the page-only substitution. Do not infer this from command strings: use the
   `Choice` already produced for the child act and preserve the thing as its subject/depth.
2. **OR-2109:** add the feature pin from each page-selectable origin to the reference stair, following only rows whose
   engine marks include the undertaking witness. Repair the earliest missing witness or world connection; do not add
   a client route.
3. **TB-09:** continue reducing `scripts/frame-marks.ts` on product paths. The next changes should consume the existing
   `Question`, `MenuTree`, `SceneTold` and `SheetTree`, not add parallel client models.
4. **OR-23:** follow `hexes-on-approach.md` and the horizons plan: measure country drawing/composition and placement
   separately, then move only the expensive unvisited construction behind deterministic, identity-keyed realization.
   A prebuilt start is acceptable only if restart, resume and seed identity remain exact.

**Cheapest proofs**

- OR-2080: a `Tiny` place-question spec plus terminal/runner conformance for the cart case.
- OR-2109: one feature pin iterating page-selectable origins, with a bounded act count and the stair as a world fact,
  not a label match alone.
- TB-09: `test/small/frame-marks`, `client-decisions`, existing creation/talk/fight parity specs.
- OR-23: the existing fresh-start and Play-to-first-act measures, cold and warm reported apart.

**Stop condition:** the active rows close on their stated acceptance; no workaround is added to a page component;
the next baseline begins from creation and reaches the dungeon without privileged ids.

### WP2 — make material consequence telling complete

**Purpose:** close OR-1137 without confusing transaction integrity with prose.

**Existing seam**

`Campaign` records a `CommandResolution` with body before/after state, world changes, elapsed time and combat events.
`PlaySession.perform` then calls `RuleWords.tell` and `Telling.tell`, stores the resulting `voiced` lines on the event,
and commits one small `OpenCommand.Receipt`. `SceneTold` orders what every page client sees; `TalkLines` composes an
exchange while talk holds focus.

**Changes**

1. Introduce a setting-independent **material-change classifier** over `CommandResolution`, or extend the closest
   existing classifier if one exists after implementation begins. Its output should identify only player-relevant
   changes: purse, ownership/location/equipped state of items, party membership, wounds/conditions, durable knowledge
   and notes. It must not narrate every internal relation write.
2. Add a completeness comparison at the presentation boundary: each classified material change is either represented
   by an event/told part or explicitly suppressed by a named policy (for example, a tally visible in the persistent
   purse and log). The comparison is an audit/test helper first; do not make production commands fail on prose until
   false positives are understood.
3. Fix missing families at their shared teller (`Telling`, rule words, membership/item/coin feedback), never in one
   page. `SceneTold` should only order authoritative parts; it should not reverse-engineer state changes.
4. Sample the reference walk, including acts performed while looking at a thing and talking, because the 29 November
   rounds found consequences visible only after Back.

**Likely files:** `src/campaign/command-resolution.ts`, a new narrow presentation audit module,
`src/narrative/telling.ts` and family-specific tellers, `src/frame/scene-told.ts`, `src/frame/talk-lines.ts`, and a
walk-based feature pin. Do **not** expand `src/session/open-command.ts::Receipt` unless transaction replay itself
requires new data.

**Proof:** fragment tests for one example of each material family; rollback tests remain green; a seeded reference
walk asserts zero unexplained classified changes; page and Spectrum consume the same told parts.

**Stop condition:** OR-1137's walk-based acceptance passes with a small, reviewed suppression list; no duplicate
line is introduced; transaction receipts remain one per command.

### WP3 — reduce routine from the measured 76%, using existing compression

**Purpose:** improve economy of attention without erasing simulation cost.

**Existing seam**

- `QuantityExpeditions` classifies every move and press and reports routine after trip one.
- `DeepKnown` supplies a one-act known-level passage, stopped by changed danger.
- `QuantityDescents` uses `Screen.around[].descent` and the compass's secured way out.
- `take_pile` and one-haggle trade are pinned already.
- `scripts/quantity/baseline.json` holds routine at 76; `kept` reports watches and rooms beside it.

**Changes, in measured order**

1. Add a diagnostic breakdown to `QuantityExpeditions`: routine presses by command family and by above/below ground.
   It already records `routine.below` and `routine.above`; expose the top commands so the next edit attacks the actual
   remainder rather than the old 71% account.
2. Extend staging only through world facts. OR-1912 names the next candidates: a rope left, camp secured or companion
   recruited below. Implement one at a time with `securedBy`/`secureWhen` or the existing `secured` relation, and make
   `Screen.around` offer it through the same descent contract.
3. Remove the largest above-ground family after measurement. Likely candidates are repeated town-to-woods walking or
   resupply, but the diagnostic decides. A batched resupply act is valid only when price, quantity, capacity and buyer
   are already known; otherwise the choice is still meaningful.
4. Preserve interruption and delay. Newcomers, barred routes, darkness without a light and world changes must stop
   the compressed act exactly as `known-way` and `delay-costs` presently prove.
5. Lower the baseline only from a recorded quantity run after a landed semantic change. Never widen the band.

**Proof:** extend `known-way`, `the-way-made-sure`, `delay-costs` and `routine-in-one-act`; add command-family reporting
tests; run the changed small specs locally. The quantity gate itself belongs to CI under the machine rules.

**Stop condition:** first ratchet below 60, then below 50, with watches/rooms preserved and no new interruption
breach. Forty percent remains the product target; one-fifth remains the direction, not a fabricated immediate gate.

### WP4 — repair the current fifth-trip and preparation failures

**Purpose:** improve the loop that exists rather than reimplement closed OR-1622.

**Existing seam**

`QuantityExpeditions.lives` reads s0, s4 and s7; `QuantityLadder` derives rung timing; `DeepTime` moves and digs in
newcomers; `QuantityCaution` decides what the automated delver avoids. The quantity gate floors the fifth return at
26 and the median currently passes, but OR-2823 records s4's party repeatedly entering a dug-in band it does not dread,
then falling and losing coin. `prepared` and `renewed` remain report-only because the desired behavior does not hold.

**Changes**

1. Reproduce OR-2823 in a narrow seeded reference test around the adit arrival. Determine whether the fault is the
   sign, the danger reckoning, the cautious policy's interpretation, or encounter placement. A policy-only fix is not
   acceptance unless the page exposes the same evidence a player uses.
2. Prefer world-legible remedies in this order: a sign at the way in that carries a danger witness; an alternate
   secured approach earned earlier; newcomers scaled or composed by the company that emptied the room. Do not simply
   grant coin or make the policy avoid a hidden id.
3. Turn `prepared` into a ratchet only after four genuinely distinct preparations are observed and used or declined.
   `QuantityExpeditions.trip.prepared` currently infers new inventory since departure; extend the record to associate
   a preparation with the later command/fight/world obstacle that consumed or justified it. Buying another torch is
   not a new kind.
4. Turn `renewed` into a ratchet only after trips 2–5 each show a new legal option and persistent world change. Use
   the existing `Trip.changed` fields, but inspect whether their counts represent meaningful topology rather than
   incidental facts before gating them.

**Likely files:** `src/world/deep/deep-time.ts`, the deep generation/placement source responsible for the s4 band,
`scripts/quantity/caution.ts`, `scripts/quantity/expeditions.ts`, `scripts/quantity/measures.ts`, and new/extended
world feature pins.

**Proof:** the narrow s4 regression first; then all three reference lives in CI's quantity gate. Protect `fifth >=
26`, `rung1` 1–2, `rung2` 3–6, the fairness measures and the old-dark take.

**Stop condition:** no reference life falls into the same forewarnable entrance twice; all three bring home a
non-negative meaningful fifth return; at least four preparations have an evidenced use; trips 2–5 change subsequent
decisions.

### WP5 — prove one warning–preparation–fight–aftermath chain

**Purpose:** close the experiential part of OR-1391 at the structural seam already used for forecasts.

**Existing seam**

`DangerSense` simulates a keyed lineup and classifies the fight; its key includes health, mana, conditions, equipped
items, daily uses and local darkness. `Engaged` narrows warnings to their answers. The feature file still has a wanted
pin for stakes in words, and OR-1447 asks for preparation for the halls' hazard to change what is met and be read on a
later trip.

**Changes**

1. Select the actual halls encounter exposed by the reference walk, not a synthetic new monster.
2. Author or expose evidence before it: sound, remains, shrine counsel or material sign. The evidence must be a world
fact that justifies the warning and preparation row.
3. Provide at least two answers already expressible by the rules (for example fire/light, suitable weapon, companion,
   avoidance or parley). Do not add a bespoke combat verb if an authored act can invoke an existing capability.
4. Ensure the pre-fight text is derived from the same `DangerSense` reckoning the fight uses. Add the missing
   `combat-and-stakes` pin rather than duplicating odds prose in data.
5. Cap or interrupt grind through the existing fight semantics: morale, changed reckoning and `PressOn` must hand
   control back when resistance or danger changes. Add a reference-case regression for the banshee-like long fight;
   do not globally shorten combat by waiving rounds.
6. Audit aftermath through WP2's material-change coverage.

**Proof:** extend `test/features/conflict/fights-foretold.pin.test.ts` or fulfill the named
`combat-and-stakes.pin.test.ts`; add an OR-1447 world pin showing prepared/unprepared paths and later reading; retain
`danger-verdict`, `danger-grind`, `fight-press-on` and client-parity tests.

**Stop condition:** three core calling shapes can identify the danger and at least one non-attack answer before
commitment; preparation materially changes the encounter; no tested path exceeds the declared round budget without
handing control back.

### WP6 — extend the existing conversation into later consequence

**Purpose:** make conversation alter expedition play rather than proving focus again.

**Existing seam**

`SessionFocus` stores engine focus and the conversation; `TalkQuestion` selects and pages replies; `TalkLines` keeps
the exact text the player saw and suppresses repeated speech; `test/owain-talk.test.ts` proves a focused exchange with
Owain and three answers to his question. The missing value is a later world consequence and stronger other-person
agency.

**Changes**

1. Choose the reference anchor who already knows about the halls or keeps the shrine. Add one question they put to
   the player, with two to four grounded answers. Reuse Kyr topics/actions and `SpeechOwed`; do not create a second
   conversation phase field.
2. One answer may invoke calling, evidence or companion through ordinary `Requires`. State the stakes before a check
   using existing row depth/stakes machinery; award experience once through the normal result.
3. Write the result to a durable world relation read later by a price, warning, route, truce, companion response or
   preparation. Refusal must leave another playable route.
4. On return, one observation or topic reads the consequence once. Let `TalkLines` and `SceneTold` compose it; no
   page-only recap.

**Proof:** a `Tiny` fragment for success/failure/refusal and knowledge legality; extend the reference-loop pin to show
the later dungeon difference; `talk-focus`, `talk-lines`, `owain-talk` and terminal/page conformance remain green.

**Stop condition:** a cold transcript can answer what the person wanted, what the player chose and what later changed;
the result is visible in both clients from the same question.

### WP7 — deepen one ordinary pleasure on the existing engagement contract

**Purpose:** test pleasure as play, not add more fictional state chains.

**Existing seam**

`Engaged.screen` already handles a non-threat `Screen.engaged`; `data/generation/town/pleasures.kyrt` uses it for the
old woman's riddle. The cards at lines 37–50 are currently a deterministic `patience → dealt → beaten → won` chain.
The existing window-table pin should be inspected and changed rather than adding another pleasure.

**Changes**

1. Make sitting assert `engaged_in(party, cards)` and record the participant and stated button stake.
2. Offer two or three decisions in a hand—play plainly, watch her hands, cheat back, resign—using ordinary Kyr
   actions/checks. A check changes the hand's state; it does not replace the hand with one opaque roll.
3. Every terminal state retracts engagement. Walking away also retracts it and records forfeiture/refusal.
4. Give honest play, being caught and resigning different remembered greetings or access to one grounded rumor.
5. Ensure `Engaged.screen` removes unrelated green activities and preserves only the hand and ways out. Add runtime
   code only if a failing fragment shows the generic `engaged_in` machinery cannot express the state.

**Proof:** revise `test/features/pleasure/the-window-table.pin.test.ts`; add frame assertions like the existing riddle
engagement tests; success, loss, caught, resignation and interruption; no new browser test unless rendering diverges.

**Stop condition:** the activity contains an informed choice, stated stakes, resolution and durable social response;
rubric-v2 cold evidence, not the pin, judges whether it is actually pleasurable.

### WP8 — integrate and judge, without optimizing the score

**Purpose:** verify that individually correct slices compose into a better hour.

1. Extend the reference journey only where an invariant is missing. Do not make one enormous five-trip push test:
   keep fragments and feature pins cheap, the five-expedition player in the quantity/CI lane, and rendered cold play
   at milestones.
2. Add the five-beat editorial sheet as evidence, not executable machinery: for each trip, the unique image, find,
   changed question and later echo, each linked to the Kyr/world source and proving walk.
3. Produce contact sheets at 1280 and 390 for every page change and inspect them. Nothing in the plan relaxes this
   standing requirement.
4. Run one rubric-v2 careful reader after WP1–WP3, one phone impatient presser after WP4–WP5, and the remaining kinds
   after WP6–WP7. A repeated structural failure is repaired and lowered before spending another round.

**Stop condition:** three consecutive milestone rounds and the longitudinal expedition meet the acceptance in §6;
only then request fresh human judgment.

## Product design rationale

The programme is ordered by dependency and expected experiential effect. Each wave should land in small increments,
close or advance named rows, and carry the cheapest reliable proof. Cold play occurs at integrated milestones, not
after every commit.

### Baseline discipline

The existing v1 rounds should stand as recorded. Do not convert them retrospectively. Run the next reference round
under rubric v2 after the current critical-path fixes have integrated.

WP8 owns the integrated baseline. Record, in addition to the rubric:

- time from Play to first meaningful act;
- lines and selectable rows on the first scene;
- moves to the dungeon mouth;
- total presses and consequential decisions per expedition;
- traversal/administration share after trip one;
- distinct preparations and whether each mattered;
- return anchors used;
- fights by forecast danger and actual duration;
- exact reasons for stopping and continuing;
- at least three moments the player found pleasurable, or an explicit finding that fewer occurred.

This baseline establishes truth; it is not an implementation wave and claims no gain.

### No-bounce path

Close the trust gap before adding content.

1. Every material company change classified from `CommandResolution` is represented in the engine's told parts or
   covered by an explicit presentation policy, as WP2 specifies. The small transactional receipt is unchanged.
2. The result is visible on the page that accepted the command; Back is never required to learn what the act did.
3. A selectable row retains stable identity and meaning until the engine accepts or explicitly refuses it.
4. Examination, talk and fight settlement cannot time out silently.
5. Save and restore at town, secured depth and focused engagement reproduce offers, state and durable narration.
6. Death, defeat, retreat and victory each lead to an explicit engine question or ending.
7. Page, terminal and runner render the same authoritative question and rows; instrument-only failures are filed
   against the instrument and excluded from trust scoring.

This advances the mission's authority, continuity and integrity contracts, TB-09, OR-1137, OR-2080 and the current
examination findings.

**Lower-rung proofs:** setting-independent receipt completeness; command rollback; client parity; save/restore
equality; a seeded reference walk asserting every offered command's identity and every material state write's
receipt.

**Cold acceptance:** trust 4/4; no sentence of the form “the row said X but the game did Y”; no reachable P0/P1.

### Economy of attention

Treat every press between decisions as a cost to justify.

1. Begin from the current routine ratchet of 76%, diagnose its remaining command families, and ratchet first below
   60%, then 50%, then toward 40%. Do not claim the eventual one-fifth ambition before it is measured.
2. Extend the existing secured-route and known-ground acts through earned staging facts. Preserve time, light, keyed
   interruptions and world simulation; a changed obstruction returns to ordinary legs.
3. Keep the existing pile-gather and one-haggle contracts. Batch another operation only if WP3's command census shows
   it remains material and its choices are already settled.
5. Ask for a leader, tool or light choice only where it changes odds or consequences.
6. Keep the one flat menu outside fights, at most four promoted items, exits last, and no duplicate telling.
7. First-scene and ordinary resting pages should observe the beat sheet's standard: little at once, a dominant
   painting, short description and the meaningful acts in view.

**Proof:** the existing `known-way`, `the-way-made-sure`, `delay-costs` and `routine-in-one-act` pins remain green;
compressed and ordinary traversal agree in destination, elapsed time, resources, interruptions, history and state.

**Cold acceptance:** economy at least 3/4; by trips three to five no player names the descent, pickup, light rows or
store repetition as a principal reason to stop.

### A reliable town anchor

Choose one existing person or institution connected to the dungeon. The anchor should not become a conventional
quest dispenser. It should perform five functions:

1. orient the player toward one immediate, grounded opportunity;
2. say why that opportunity matters in the town;
3. give or help discover preparation without guaranteeing success;
4. recognize the material result on return;
5. open a different question after each meaningful expedition.

A tally-keeper, shrine-keeper, delver's company or known townsperson could fill this role. The correct choice is the
one already implicated in the dungeon's material life. Work should be discovered through evidence or a present need,
not presented as a catalog of jobs.

The anchor must live independently: keep hours, have obligations, refuse under intelligible conditions, and respond
once to changes. Its rows remain quiet when it has nothing new to say.

**Proof:** a headless return trace for five expeditions showing five different anchor states; knowledge gates before
specific questions; no repeated reward or greeting; the anchor's state changes even when the player does not follow
gold.

**Cold acceptance:** anchors at least 3/4; a blind player can say where to return and why without relying on the
interface's aim alone.

### Five expeditions with different jobs

Use the same dungeon. Do not add a second attraction to conceal thinness.

| Trip | Dramatic job | Preparation | Central decision | Durable change | Invitation onward |
|---|---|---|---|---|---|
| 1 | find and survive the mouth | light and basic gear | press on or withdraw | entry and first route secured | evidence of older works below |
| 2 | learn the dungeon's material rule | counsel, tool or weapon learned from evidence | how to answer the first resistant obstacle | mechanism repaired, passage opened or truce made | a named threat and reward at depth two |
| 3 | make deliberate preparation pay | a chosen answer from trip two | spend, bargain, risk or retreat | keeper changed, defeated or bypassed | side chamber and deeper threshold acquire meaning |
| 4 | meet the dungeon after absence | supplies for a changed level | respond to newcomers or aftermath | mercy, violence or neglect is read back | a person, route or truth appears |
| 5 | claim a new capability or stake | chosen from the economic rung reached | take, leave, promise, recruit or awaken | town and dungeon both answer | trip six is imaginable for a new reason |

The table is a design check, not a forced quest order. Wanderers may encounter beats differently. What must differ is
the question being answered, not merely enemy rank and treasure value.

OR-1622's deep renewal and fifth-return floor are already built. WP4 instead repairs OR-2823's s4 failure and makes
the report-only `prepared` and `renewed` measures strong enough to ratchet. At least four trips should involve distinct
preparation, and the prepared thing must be used or consciously declined.

Use the intervention matrix as an audit of this one arc: include at least three credible modes across the five trips
(for example physical repair, intellectual discovery and social bargain), all changing the same world state. Do not
build a general matrix framework during beta.

**Proof:** a five-return seeded walk; persistence and strategic-change record; economy readings per return; at least
one material manipulation, inference, conversation, dangerous fight and chosen retreat/refusal across controlled
seeds.

**Cold acceptance:** continuation 4/4; the player can explain how each expedition differed and voluntarily makes or
plainly desires the fifth.

### One complete danger arc

Repair OR-1391 through a single reference encounter rather than a global rebalance.

1. Evidence above names the danger or its material nature.
2. A grounded source explains what ordinary preparation will fail.
3. At least two credible answers are obtainable: gear, knowledge, companion, tactic, bargain or avoidance.
4. The encounter's description and forecast agree.
5. The enemy telegraphs one dangerous intention.
6. The prepared answer materially changes odds, duration, cost or available actions.
7. Retreat remains visible before catastrophe.
8. The aftermath tells wounds, spent uses, surrender, death and loot exactly once.

Slight fights may compress only when the simulation proves them decided; compression stops if danger, leadership or
available resources materially change. Hard fights remain in the player's hands.

**Proof:** warning-to-aftermath pin in the actual reference encounter; prepared and unprepared seeded comparisons;
manual/compressed equivalence for slight fights; victory, retreat and loss paths; a duration ceiling that exposes
another banshee-like slog.

**Cold acceptance:** a player identifies the threat, why the preparation mattered and the decision that decided the
encounter. No unexpected lethal encounter and no principal complaint of trivial or interminable fighting.

### A conversation that changes the expedition

Extend the `SessionFocus`/`TalkQuestion`/`TalkLines` contract and the existing Owain proof so a person is an active
participant whose answer changes later play:

- the person asks why the company is going below;
- two to four grounded responses express approach or character;
- one response invokes a real calling, background, learned fact or companion;
- one check states its stakes and awards experience once;
- refusal remains interesting and leaves another route;
- success changes a later price, warning, truce, route, companion response or available preparation;
- the person remembers and responds once on return;
- questions appear only when grounded in what the character has seen, heard or inferred.

The conversation owns focus while it is happening. Unrelated rows recede; leaving is always clear and last. This is
an engagement with participants, moves, stakes and withdrawal, not a row of topics.

**Proof:** success, failure and refusal; knowledge legality; experience once; later dungeon offers differ; page and
terminal receive the same question and rows.

**Cold acceptance:** the player describes what the person wanted, tested or decided, and names the conversation as
part of what worked.

### Turn ambient pleasure into participation

Do not add more pleasure templates. Deepen the existing window-table activity on `Engaged.screen` and `engaged_in`:

- a real invitation and recorded participants;
- two or three intelligible choices per turn;
- small stakes said beforehand;
- an expressive honest, watchful or deceptive approach;
- win, loss, resignation and interruption;
- a remembered social consequence and one thing learned;
- no unrelated room acts while the hand holds focus.

Place it deliberately after strain or on return, where it gives contrast. The object is not a minigame quota. It is
proof that ordinary life can be pleasurable in play rather than merely described as having occurred.

**Proof:** a feature pin through the ordinary rows; frame narrowing; stakes and outcomes; interrupted and resumed or
ended cases.

**Cold acceptance:** pleasure at least 3/4; a player voluntarily chooses the activity or recalls it as enjoyable,
not merely comprehensible.

### Edit for five memorable beats

For each expedition's decisive moment, require:

1. one concrete image unique within the five trips;
2. one find with a name, material and use, buyer or implication;
3. one line that changes the player's question;
4. one later echo from a person, place or returning inhabitant.

Everything between these beats should be terse. Remove repeated filler only where controlled walks expose it; repair
mechanical repetition at its generator. Paintings must agree with place and visible weather and be reviewed in the
required 1280 and 390 contact sheets.

The target emotional rhythm follows `first-hour-beats.md`: charge, curiosity, competence and moral choice, fear and
awe, clever danger, then relief, belonging and longing. Do not attempt constant intensity. Composition by contrast
requires sparse passages around the moments meant to rise.

**Proof:** a five-trip beat sheet linking every image, find, question and echo to the state and source that caused it;
prose-economy and identity pins for repeated templates; contact sheets.

**Cold acceptance:** independent players recall at least two specific finds, people or images and can describe why
they mattered. Repeated filler, garbled navigation and copied people are absent from their main confusions.

## 5. Queue and portfolio recommendation

The current queue has four blockers and two platform rows. OR-23, TB-09, OR-1436, OR-2109, CL-31 and OR-2080 are
legitimate critical-path work: responsiveness, one projection, incremental settlement, dungeon reach, inferred
opportunity and engine-owned naming all remove trust or interface costs.

But the next blocker capacity should not be filled only by platform maturity. As those rows close, replace them in
this order:

1. supported-path material-consequence truth through WP2;
2. the WP3 command census and extension of earned staging, not another route system;
3. OR-2823 and the preparation/renewal measures in WP4;
4. one stable town anchor, built from an existing dungeon-connected person;
5. OR-1391's complete danger arc;
6. OR-149/OR-165's consequential conversation;
7. one participatory ordinary pleasure.

The stream balance should be explicit:

| Stream | Immediate obligation |
|---|---|
| Game | trust, pace, focus, combat arc, conversation and rendered acceptance |
| World | anchor, five differentiated expeditions, persistent responses and decisive editorial beats |
| Instruments | TB-09, incremental evaluation, parity, receipts and the measurements that protect the Game and World work |

Instrument work earns priority when it removes a measured product tax, prevents a recurrent false promise, or makes
the next Game/World slice cheaper. Physical package extraction, broad catalog coverage and cheap representative pins
do not displace this sequence.

## 6. Acceptance for a 9–9.5 claim

A 9 cannot be an average that hides a broken criterion. The following is deliberately stricter than the accepted
8–8.5 bar.

### Mechanical and delivery preconditions

- main and all gating lanes green;
- the supported slice has no encountered P0/P1, softlock, lost state or false promise;
- first meaningful act within 1.5 seconds on a cold Play, or from an honestly prepared immutable start whose identity,
  restart and resume contracts are proved; warm handoff and cold construction reported apart;
- ordinary browser acts settle within the mission's p95 target or a published action-class exception;
- routine traversal/administration at or below 40% after trip one;
- save/restore and client parity pass at town, depth and engagement boundaries.

### Cold evidence

- three consecutive rendered-page milestone rounds under rubric v2;
- at least 90/100 in each round, not merely on average;
- trust 4/4 in every round;
- economy, anchors and pleasure each at least 3/4 in every round, with at least two of those three reaching 4/4 in
  each round;
- clarity and wanting to go on each at least 9/10 in two rounds and never below 8.5;
- at least one 390-wide round;
- at least two player kinds voluntarily make or plainly desire the fifth expedition;
- reasons for continuation include a planned action, relationship or capability, not only an unopened door.

### Longitudinal evidence

One persistent life completes five expeditions and records:

- a distinct strategic purpose and preparation for at least four trips;
- a material world change and meaningful return from every trip;
- at least one retreat that informs later preparation;
- one relationship changed through play;
- one capability, access or stake gained on trip five;
- an affirmative, specific reason for trip six.

### Human acceptance

The owner or another fresh human judge must find the reference experience pleasurable, coherent and worth continuing.
Agent rounds remain engineering evidence and never stand in for this judgment. Human attention should be requested
only after the lower-rung evidence above passes, so it evaluates quality rather than rediscovers mechanical failures.

## 7. Expected movement and risks

The effects are hypotheses, not additive promises.

| Mitigation | Expected movement | Principal risk | Control |
|---|---|---|---|
| no-bounce path | trust 2–3 to 4 | local guards conceal structural divergence | parity and receipt contracts across clients |
| attention economy | economy, agency and continuation +1 | compression erases material travel | keyed equivalence and interruption fallback |
| stable anchor | anchors +1–2 | becomes a quest dispenser | independent life, grounded asks and refusal |
| five expeditions | continuation and pleasure +1 | five scripted quests replace openness | dramatic jobs as invariants, order remains free |
| danger arc | trust, agency and pleasure +1 | global rebalance destabilizes world | one encounter first, compare controlled seeds |
| consequential conversation | agency, anchors and attachment +1 | general dialogue framework delays proof | one person, one later consequence |
| participatory pleasure | pleasure +1 | shallow minigame detached from world | ordinary focus, real stakes and persistent social response |
| editorial beats | discovery and pleasure +1 | prose expansion recreates clutter | four products only at decisive beats; terse between |

The largest risk is organizational: the project can improve the health meter, language coverage or architectural
shape while leaving the reference game unchanged. The countermeasure is simple: every active maturity slice states
the visible player or author dividend it enables, and the Game/World queue never goes empty while the owner has not
accepted the reference experience.

## 8. Immediate sequence

1. WP0: reconcile the rows, health display and STATUS.
2. WP1: finish OR-2080, OR-2109, the active TB-09 increment and the measured cold-start slice.
3. WP2: build the material-change audit and close reference-path consequence omissions.
4. Run the first audited rubric-v2 baseline on that integrated painted page.
5. WP3: expose the remaining routine command families, extend one earned staging point and ratchet 76 below 60.
6. WP4: repair OR-2823 and make preparation/renewal causally measurable.
7. WP5: prove the complete danger arc in the actual reference encounter.
8. WP6: extend the existing conversation machinery into one later dungeon consequence and stable anchor response.
9. WP7: deepen the existing window-table pleasure on the existing engagement contract.
10. WP8: compose the decisive beats, inspect both contact sheets and run the remaining v2 milestone matrix.
11. Ask for human acceptance only when three cold rounds and the longitudinal expedition satisfy the bar.

## Conclusion

Kyrie does not need a broader world to move from 7 to 9–9.5. It needs the world it already has to ask less
administration, make its promises exact, offer a reliable human and institutional center, let preparation and
character difference change play, and answer each expedition with a more interesting next possibility.

The first-order product test is no longer “can the player find something intriguing?” The recent rounds show that
they can. It is now:

> Does every return make the player more attached, more capable and more curious while requiring fewer empty presses?

Project health is in order when commitments are current and the machinery protects that answer. A 9–9.5 is earned
when the answer is repeatedly yes—and when a human player wants the sixth expedition not because a door remains
closed, but because the life on both sides of it has become their own.

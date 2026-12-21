# III. Simulation › Consequence.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Choices that change what follows

  Scenario: a dramatic choice (spare or kill) and a mundane one (which town first) each change what follows
    Wanted: a dramatic choice (spare or kill) and a mundane one (which town first) each change what follows
    Toward: test/features/choice/consequence.pin.test.ts (Choice & Consequence › Branching at multiple scales:
      it.todo)

  Scenario: a fluff choice lets the character say what they think, and it is remembered
    Wanted: a fluff choice lets the character say what they think, and it is remembered
    Toward: test/features/choice/consequence.pin.test.ts (Choice & Consequence › Branching at multiple scales:
      it.todo)

  Scenario: tells a choice's outcome in its own words, and the world and a save keep what came of it
    Spec: test/features/choice/consequence.pin.test.ts
    In: Choice & Consequence › Visible consequence tracking
    Test: tells a choice's outcome in its own words, and the world and a save keep what came of it

  Scenario: a spared enemy reappears later, as what being spared made of them
    Wanted: a spared enemy reappears later, as what being spared made of them
    Toward: test/features/choice/consequence.pin.test.ts (Choice & Consequence › Visible consequence tracking:
      it.todo)

  Scenario: a promise broken resurfaces in what someone says or will do
    Wanted: a promise broken resurfaces in what someone says or will do
    Toward: test/features/choice/consequence.pin.test.ts (Choice & Consequence › Visible consequence tracking:
      it.todo)

  Scenario: does what the world as it stands makes of one act, and says so in its own words
    Spec: test/features/choice/watched-consequence.pin.test.ts
    In: Choice & Consequence › A consequence that turns on the world
    Test: does what the world as it stands makes of one act, and says so in its own words

  Scenario: is not offered before the company knows what it would tell, and is once it does
    Spec: test/features/choice/a-telling-moves.pin.test.ts
    In: Choice & Consequence › A telling that moves someone
    Test: is not offered before the company knows what it would tell, and is once it does

  Scenario: finds the reeve's act it would cause, with a witness of the evidence, the telling and the act
    Spec: test/features/choice/a-telling-moves.pin.test.ts
    In: Choice & Consequence › A telling that moves someone
    Test: finds the reeve's act it would cause, with a witness of the evidence, the telling and the act

  Scenario: is led with for that reason, green, grounded on what the company learned, and first in her talk
    Spec: test/features/choice/a-telling-moves.pin.test.ts
    In: Choice & Consequence › A telling that moves someone
    Test: is led with for that reason, green, grounded on what the company learned, and first in her talk

  Scenario: settles its write, and the next frame shows the world changed, the same row and mark in the terminal
    Spec: test/features/choice/a-telling-moves.pin.test.ts
    In: Choice & Consequence › A telling that moves someone
    Test: settles its write, and the next frame shows the world changed, the same row and mark in the terminal

  Scenario: claims no consequence when said again
    Spec: test/features/choice/a-telling-moves.pin.test.ts
    In: Choice & Consequence › A telling that moves someone
    Test: claims no consequence when said again

  @OR-355 @P2 @requirement
  Scenario: Choices that change what follows
    Wanted: Choices that change what follows: the capability as its pins hold it (tells a choice's outcome in its own
      words, and the world and a save keep what came of it; a spared enemy reappears later, as what being spared made
      of them; a promise broken resurfaces in what someone says or will do; a dramatic choice (spare or kill) and a
      mundane one (which town first) each change what follows; a fluff choice lets the character say what they think,
      and it is remembered) | the feature map, 24 Nov (doc/architecture/feature-map.md: a capability pinned that no
      request asked for)
    Status: open (24 Nov)
    How: 1 of 5 pins met; open: a spared enemy reappears later, as what being spared made of them; a promise broken
      resurfaces in what someone says or will do; a dramatic choice (spare or kill) and a mundane one (which town
      first) each change what follows; a fluff choice lets the character say what they think, and it is remembered
    When: M22-beta, feature map

  @WM-06 @P2 @direction @deferred
  Scenario: One metropolis many adventures add to
    Wanted: One metropolis many adventures add to: Dun Rìerdan only an identity; the King's Players builds its own;
      several adventures interleaved in one region; institutions as kits; modules coexisting in one Imbar
    Status: deferred (19 Nov, re-triaged)
    How: M23 candidate: one metropolis many adventures add to is the planes-and-metropolis breadth the M22 stop rule
      keeps out; CR-02 holds the two Dun Rìerdans' part. Was: Deferred / unverified since 8 Nov
    Sources: M19-77, M19-107, M19-123, BRF-42, BRF-54, BRF-79, BRF-107, capability-audit #10,
      mem:m19-owner-experience-pass
    When: later

  Scenario: Delayed fallout from a past act: a settled quarrel is answered some days on, from the family at court
    Spec: test/neighbours.test.ts
    In: the first town’s neighbours
    Test: answers a settled quarrel, some days on, from the family at court
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Offstage Causality &
      Delayed Consequences: "Delayed fallout from a past act"
    Note: the long delay (ten scenes or three journeys) stays wanted in this file: a spared enemy reappears later

  Scenario: Consequences that stick: a hut raised on a plot is found standing on coming back
    Spec: test/small/landholder.test.ts
    In: a landholder
    Test: buys a plot, has a hut raised on it, goes away, and comes back to find it standing
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Playing (Emergence You
      Can Actually Read): "Consequences that stick and echo"
    Note: crosses III holdings

  @OR-6207 @P3 @requirement
  Scenario: A module offered the weather as a rule's word
    Wanted: A module offered the weather as a rule's word: the weather is the state of each country's sky
      (state(<region>__sky, weather_*), read by Skies.over), so a module that imports that sky can read it, though
      none is offered it as a word of its rules | split from WM-07 (register-1201, 1 Dec); its sources: M19-256,
      UNT-215, UNT-241
    Status: open (1 Dec, register-1201, split from WM-07): as WM-07 said it (checked in code 17 Nov, round 5)
    When: later, lead

  @OR-8723 @P2 @direction
  Scenario: Choices as dilemmas: two or three ways that cost each other
    Wanted: "Decisions in general don't feel like di- or trilemmas; they're all just slight variations. It doesn't feel
      like a real choice is available. Some of this may be deeper simulationism; but some of it is just writing, too."
      A choice offered where it matters holds two or three ways that each give up something the others keep (a friend,
      coin, time, a way closed), said so before it is made; measured by a census of the first hour's choices by what
      each forecloses | the owner's playtest, 18 December, night (asks/2026-12-18-playtest-night.md (archived: docs-decisions-2026-12-28))
    Status: open (18 Dec)
    When: M22-beta, World

  @OR-8734 @P2 @direction
  Scenario: A situation as interlocking incidents, each to resolve before it goes on
    Wanted: "It might help to think about a Situation being several interlocking Incidents that each require resolution
      before it can progress." Kyr's Incident (resolved when …) composed into a situation whose next stage waits on its
      incidents; the oubliette the first written so | the owner, 19 December (asks/2026-12-19-opening-variation-economy.md (archived: docs-decisions-2026-12-28))
      The lead's reading (19 Dec): Kyr has it already, no new mechanism: `Situation … { Incident … resolved when …. Core …
      resolved when …. Turn … when …. Done when …. }` (packages/kyr-lang/src/situations.ts), a semantic record the lint
      and tools read, progress held by the ordinary declarations' own conditions (the adit opening is written so). The
      oubliette declares no Situation: writing it so is OR-8733's first step
    Spec: test/small/opening-scene.test.ts
    In: an opening in scene form
    Test: lowers the oubliette's stakes, talk, facts, witnesses, aims and clock from the script alone
    Status: closed (19 Dec, knot-1219): no new mechanism. The oubliette's ## Stakes lower to its Situation (mill_held),
      its incidents interlocking, each held by the acts' own conditions: the grate forced before the cellar, the race
      rats before the means (Aled's iron bar, an incident of its own), the means before Wenna, Morrow (the core,
      resolved when talked round, outwitted, paid or fought) before the ford road. The lowering pinned in
      test/small/opening-scene (the grate's and the means' incidents, the core's four resolutions); the interlock played
      in test/opening-players' knot (no bar before the rats, no Wenna before the bar). What the script
      cannot say, an incident that waits on another, is OR-8776 · before: open (19 Dec)
    When: M22-beta, Instruments

  @OR-8776 @P3 @direction
  Scenario: A situation's incident that waits on another, said where it is declared
    Spec: test/small/situations.test.ts
    In: a Situation of Incidents
    Test: opens an incident after another only once that one is resolved, and its acts wait on it unsaid
    Wanted: Kyr's Situation names its incidents and its core, but not their order: the oubliette's knot (OR-8733) holds
      "the means before Wenna, the grate before the cellar" only in the acts' own conditions, so the semantic record, the
      lint and a tool cannot show which incident is open now and which waits. A form such as `Incident wenna … after
      means resolved when …` (and in the script, `wenna will: …; after means; …`), lowered to nothing the runtime runs,
      its phases said over the facts (open only once what it waits on is resolved), and the lint refusing an order that
      cannot be met | split from OR-8734 by knot-1219, 19 December
    Status: closed (24 Dec, adit-1224, with OR-9506): `Incident … after <incidents> resolved when …` (Kyr.ohm's
      IncidentAfter; the script's `after means;`), lowered by SituationOrder to nothing the runtime runs: its phase open
      only once each it waits on is resolved (the current phase, the gold's cores), and each act of the module found to
      serve it (its success writes a fact its resolution reads) waits on what it waits on, named in the phase it serves
      (inspect --why process says both); an order that cannot be met refused as the module is made (an incident not of
      the situation, itself, a ring), and the lint says where a wait has no act to hold it. Proved on the oubliette
      (means after the rats, Wenna after the means) and the adit (Ivor after the badger, the prop after Ivor), their
      repeated conditions gone (test/small/opening-scene, test/opening-players' knot, under-the-fall.pin) · before:
      open (19 Dec)
    How: packages/kyr-lang/src/situations.ts and scene-stakes.ts; the oubliette its first user
    When: M22-beta, Instruments


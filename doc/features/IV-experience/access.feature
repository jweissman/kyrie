# IV. Experience › The page.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Accessibility and readability

  Scenario: A place's head holds at AA contrast
    Spec: test/small/contrast-measure.test.ts
    In: a place's head
    Test: holds when none of its lines is below AA, and fails a run where one is

  Scenario: the text can be made larger and higher in contrast, and motion reduced, from the options
    Wanted: the text can be made larger and higher in contrast, and motion reduced, from the options
    Toward: test/features/interface/persistence.pin.test.ts (Interface › Accessibility and readability: it.todo)

  @OB-06 @P2 @requirement
  Scenario: The owner's rulings of 16 Nov, their unverified remainders (owner-rulings-nov16.md's status)
    Wanted: The owner's rulings of 16 Nov, their unverified remainders (owner-rulings-nov16.md's status): #3 the held
      key and a screen reader's click untested; #4 the commander's orders not browser-checked; #5 bright and busy
      paintings, and the talk and fight panels, not checked on a phone (OR-28 is the labels' half); #1's fight-log
      roll as a hover title is BP-03; #6 the route end to end is CB-03
    Status: open (19 Nov, audit)
    How: implemented, unverified, the lead's browser lane: #3 the held key and a screen reader's click; #4 the
      commander's orders in a browser; #5 bright and busy paintings and the talk and fight panels on a phone (OR-28
      holds the labels' half). #1's roll as a hover title is BP-03; #6 the route end to end is CB-03
    When: M22, lead

  @OR-10 @P3 @requirement
  Scenario: No commit sound by default
    Wanted: No commit sound by default: `Tone` sounds only under `?ix`/`?touch`
    Status: open (19 Nov, audit)
    How: the tone now sounds under ?sound=1 (web/reader/instrument/tone.ts; ReaderApp's choose), the ?ix/?touch
      pipelines gone. Whether it sounds by default or by an Options switch is a decision for the owner (step 3)
    When: M22

  @OR-315 @P3 @direction
  Scenario: Rows partly beyond the safe area, a meaningful part (perhaps 20%) within it, for the…
    Wanted: Rows partly beyond the safe area, a meaningful part (perhaps 20%) within it, for the paintings' room,
      keeping readability, touch targets and access: a hypothesis to measure, never a clipping | the owner's
      playtests, 23–24 Nov (doc/design/playtest-2026-11-24.md (archived: docs-prune-2026-12-28))
    Status: open (24 Nov)
    When: M22-beta, research

  @UI-16 @P3 @direction @deferred
  Scenario: A living interface
    Wanted: A living interface: real time passing, motion and reaction
    Status: deferred (19 Nov, re-triaged)
    How: M23 candidate at most: real time passing and motion run against DOCTRINE's quiet page and ruling 3's honest
      holds; a mission must choose it. Was: deferred (19 Nov, audit, kept): to a mission that chooses it: real time
      passing and motion are against DOCTRINE's quiet page and ruling 3's honest holds
    Sources: user-notes, design-opp 6
    When: later, aesthetic

  Scenario: sets the paper's words in four sizes, and what is read at a measure of 45 to 75 characters
    Spec: test/features/interface/type-and-affordance.pin.test.ts
    In: Interface › Type and affordance on the paper
    Test: sets the paper's words in four sizes, and what is read at a measure of 45 to 75 characters

  Scenario: lays a faint light from above on the table, never a glow
    Spec: test/features/interface/type-and-affordance.pin.test.ts
    In: Interface › Type and affordance on the paper
    Test: lays a faint light from above on the table, never a glow

  Scenario: changes a companion by the engine's rows, each naming what it changes and to what, and no select
    Spec: test/features/interface/type-and-affordance.pin.test.ts
    In: Interface › Type and affordance on the paper
    Test: changes a companion by the engine's rows, each naming what it changes and to what, and no select

  Scenario: tells the one chosen in creation from the one considered, whether or not the keys are on it
    Spec: test/features/interface/type-and-affordance.pin.test.ts
    In: Interface › Type and affordance on the paper
    Test: tells the one chosen in creation from the one considered, whether or not the keys are on it

  @OR-141 @P2 @requirement
  Scenario: One focus that the keys, a hand and a hold all move
    Wanted: Three focus models on the page (split from OR-128): the keys' highlight (cursor, keyed), the browser's focus (a row focused by the hand or Tab), and a hold's own button (Hold.at), each moved by its own events; one model the keys, the hand and a hold all move
    Status: open (20 Nov)
    When: M22 steps 2-3

  @UI-11 @P2 @requirement
  Scenario: A screen reader's pass over the title, creation and a turn, its findings filed
    Wanted: Access: no screen-reader pass; no map path without the canvas; title and creation ignore the keyboard; no clock shown except while moving; no "wait until"; free play by keys without images | UNT-117, UNT-218, BRF-36
    Status: open · progress (19 Nov, audit): the title and creation take keys; waits until exist (data/rules/core.kyr); the stage says the part of day, sky and date. The map path without the canvas is against the owner's one-3D-map ruling (M19, 4 Nov) and is dropped; the Go lens lists the ways. Open: a screen-reader pass (none recorded); a keys-only walk with images off, as a spec · split (1 Dec, register-1201): a keys-only walk with images off is OR-6197; this row holds the screen-reader pass (none recorded)
    When: M21, aesthetic

  @OR-6197 @P2 @requirement
  Scenario: A walk of the first hour by keys alone, with no picture drawn, is held by a spec
    Wanted: No walk by keys alone with images off is held: free play by keys without images, as a spec | split from UI-11 (register-1201, 1 Dec); its sources: UNT-117, UNT-218, BRF-36
    Status: open (1 Dec, register-1201, split from UI-11): as UI-11 said it (19 Nov, audit): open
    When: M21, aesthetic

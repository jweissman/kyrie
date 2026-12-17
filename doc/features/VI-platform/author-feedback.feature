# VI. Platform › The engine.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Fast feedback while shaping content: a change seen in motion at once
  An author who changes a scenario, rule or setting sees it play out at once, not across a slow rebuild.

  Scenario: Fast feedback: a bare module played from the command line says why an act is refused, in Kyr
    Spec: test/small/single-module.test.ts
    In: a bare module, from the command line
    Test: is played, and says why an act is refused, in Kyr
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Platform › Authoring (Writing
      Rules, Situations, and Worlds That Compose): "Fast feedback loops while shaping content"
    Note: crosses V forms (kyrie lint)

  @OR-7958 @P3 @direction
  Scenario: Deem's callbacks gathered back into Kyr
    Wanted: Deem aggregates callbacks back into Kyr for later evaluation (how is open), on the language and maturity
      track | the owner, 7 December
    Status: open (7 Dec)
    When: M22-beta, Game

  @OR-9280 @P3 @direction
  Scenario: The authoring dividend measured
    Wanted: As the architecture matures, an unusual piece of content needs fewer native changes, less bespoke control
      machinery, faster tests, smaller authored expressions and less time to inspect and revise. The dividend is
      measured, per exercise: native files touched, Kyr lines written, forms used, time from edit to a passing check
      and the papercuts met, as the first authoring exercise (18 December) measured the herb-dealer's boar: no native
      change, fifteen lines, four minutes, four papercuts | the owner's archaeology, 21 December
      (asks/2026-12-21-archaeology.md, P14)
    How: recorded, not activated (doc/architecture/mission-22/beta/archaeology-reconciliation.md, P14): the exercise
      repeated on each gamma commission, its numbers kept beside it, read by the next mission; BRIEF.md §11's
      authorial leverage the condition it informs
    Status: open (21 Dec): recorded, not activated; in no slice or queue

  @OR-9994 @P1 @direction
  Scenario: From an entry to the line it is read from, edited and reloaded
    Wanted: From an encyclopedia entry to the line of data or script it is read from, edited and reloaded at once: the
      owner's "rope-works so that I can help you help me", the inner loop of authoring shortened; with the data
      folder's housecleaning and reorganisation (OR-8329, OR-9211) as its ground | the owner, 24 December
      (asks/2026-12-24-encyclopedia-design.md)
    Status: open (24 Dec)
    When: M22-beta, Instruments

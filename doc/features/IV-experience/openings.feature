# IV. Experience › Beginning.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Openings

  Scenario: learns light, food, help and risk by doing, by the offered rows alone, and comes out to the drove story
    Spec: test/features/world/under-the-fall.pin.test.ts
    In: a new life begun under the fall in the old adit
    Test: learns light, food, help and risk by doing, by the offered rows alone, and comes out to the drove story

  Scenario: lets a careless life out, without a light and without Dai, at a cost
    Spec: test/features/world/under-the-fall.pin.test.ts
    In: a new life begun under the fall in the old adit
    Test: lets a careless life out, without a light and without Dai, at a cost

  Scenario: is a bout by a light, a fight to the end in the dark
    Spec: test/features/world/under-the-fall.pin.test.ts
    In: a new life begun under the fall in the old adit
    Test: is a bout by a light, a fight to the end in the dark

  Scenario: tells the pans and the weir on coming down to them, and teaches what their lives begin knowing
    Spec: test/features/world/under-the-fall.pin.test.ts
    In: a new life begun under the fall in the old adit
    Test: tells the pans and the weir on coming down to them, and teaches what their lives begin knowing

  Scenario: has a drover's lad for the drover, and a bailiff's man for the debtor, each willing to come
    Spec: test/features/world/first-cast.pin.test.ts
    In: the first town's green, by the life begun
    Test: has a drover's lad for the drover, and a bailiff's man for the debtor, each willing to come

  Scenario: begins in the dark: one sentence heard, nothing drawn it cannot perceive, a light made by touch
    Spec: test/features/world/the-undercroft.pin.test.ts
    In: the undercroft, staged
    Test: begins in the dark: one sentence heard, nothing drawn it cannot perceive, a light made by touch

  Scenario: by the light holds five things, one for each promise, each grounded, the way out gold once taken up
    Spec: test/features/world/the-undercroft.pin.test.ts
    In: the undercroft, staged
    Test: by the light holds five things, one for each promise, each grounded, the way out gold once taken up

  Scenario: goes out by the old way, and closes the chain: a fight that pays and marks, the gear back, the stars
    Spec: test/features/world/the-undercroft.pin.test.ts
    In: the undercroft, staged
    Test: goes out by the old way, and closes the chain: a fight that pays and marks, the gear back, the stars

  Scenario: draws its storm, its coin and its instrument by the country, the same for the same staging
    Spec: test/features/world/the-undercroft.pin.test.ts
    In: the undercroft, staged
    Test: draws its storm, its coin and its instrument by the country, the same for the same staging

  Scenario: holds its beats, by act, in the strict grounds
    Spec: test/features/world/the-undercroft-opening.pin.test.ts
    In: the undercroft, opened in the reference country
    Test: holds its beats, by act, in the strict grounds

  Scenario: is begun only when asked: the country keeps its own start
    Spec: test/features/world/the-undercroft-opening.pin.test.ts
    In: the undercroft, opened in the reference country
    Test: is begun only when asked: the country keeps its own start

  @OR-2310 @P1 @requirement
  Scenario: Openings: several confined beginnings, each a staging (the undercroft beneath the shrine, the…
    Wanted: Openings: several confined beginnings, each a staging (the undercroft beneath the shrine, the ravine in
      the arcology, the hole as an army passes over, caught below, the flood, the childhood errand), each beginning in
      the dark, showing the five colours within seconds in one constrained place, giving a companion in the first
      moments, and releasing onto an explorable place (never the town first) with the colour chain closed in the first
      loop | the owner, 28 November, night (doc/design/direction-2026-11-28-openings.md)
    Status: open (29 Nov)
    How: the undercroft built (OR-2320, closed); the hole and the ravine to come. acceptance: the undercroft, the hole
      and the ravine built as stagings, chosen by `--opening`, each held by a pin over its beats
    When: M22-beta, Game

  @OPR-06 @P2 @requirement
  Scenario: Names of the opening from mixed tongues
    Wanted: Names of the opening from mixed tongues
    Status: open, a decision for the owner
    How: finding, not changed**: towns are Common (dwarvish in a dwarf country: right); countries are Old English
      (Merscfaenn, Faennmeós, Muntecg) over Common towns; the makers' works are pseudo-Latin compounds (Dolorechies,
      Umidusspira, Tenebraetumulo, Nocscustod) and reach the first fifteen minutes as places to set out for
      (/var/tmp/kyrie/m20/tools/names.ts, five seeds). Proposed rule: a work is known first by the townsfolk's Common
      name, its makers' name learned (the alias mechanism already does this for a place's look), and a human country's
      name is Common. Renames places dozens of specs walk to: not tonight **Decided with T24-20** (the lead, 14 Nov):
      adopt the proposed rule; built with T24-20.
    When: M21, lead

  @ST-09 @P2 @direction
  Scenario: Clear opening beats, and the starting scenarios made variable
    Wanted: Clear opening beats, and the starting scenarios made variable: an origin's opening elaborated beat by beat
      (the predicament told, the first meaningful act, the first change of perception, the first investigation, the
      first obstacle, danger, reward and relationship, the wider world revealed), and each origin able to attach to
      more things in the world than the one place it was written for (the owner, 18 November; the M23 candidate:
      mission-23/beginning-in-the-dark.md)
    Status: open (18 Nov)
    How: a thread, not a commission; the assessment in mission-23/beginning-in-the-dark-assessment.md
    When: M22, lead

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

  Scenario: begins twenty lives on s0 in many first scenes and first acts, none of them every other life's
    Spec: test/small/opening-drawn.test.ts
    In: the opening, drawn
    Test: begins twenty lives on s0 in many first scenes and first acts, none of them every other life's

  Scenario: begins the same life the same way, and a life scripted without a sign meets what its country meets
    Spec: test/small/opening-drawn.test.ts
    In: the opening, drawn
    Test: begins the same life the same way, and a life scripted without a sign meets what its country meets

  Scenario: makes every answer of every meeting a choice that later play reads
    Spec: test/small/opening-drawn.test.ts
    In: the opening, drawn
    Test: makes every answer of every meeting a choice that later play reads

  @OR-4730 @P2 @requirement
  Scenario: More meetings on the way in, from the kits and situations
    Wanted: More meetings on the way in, drawn from the kits and situations (data/kits, data/situations) rather than
      written for the road: three meetings (the wagoner, the poacher's boy, the pedlar) and five reasons for coming
      give nine first scenes in twenty lives on s0 (test/small/opening-drawn's ratchet). A debt's and the brothers'
      lives begin under a roof, with no meeting, and walking on from a meeting changes nothing later play reads.
    Status: open
    How: decompose a kit's opening beat (the toll-road's toll, the tinker's cart, the bounty's notice) into a meeting
      section of data/origins/prologue.kyrt's shape; raise the ratchet as each lands.
    When: open-1130's follow-on, Game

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

  Scenario: begins in the dark: one sentence heard, nothing drawn it cannot perceive, a light let in
    Spec: test/features/world/the-hole.pin.test.ts
    In: the hole, staged
    Test: begins in the dark: one sentence heard, nothing drawn it cannot perceive, a light let in

  Scenario: goes out by the creep, and closes the chain: a fight that pays and marks, the head back, the old roads
    Spec: test/features/world/the-hole.pin.test.ts
    In: the hole, staged
    Test: goes out by the creep, and closes the chain: a fight that pays and marks, the head back, the old roads

  Scenario: leads a mage past the straggler by the drummer, who knows him, where the fight could fell her
    Spec: test/features/world/the-hole.pin.test.ts
    In: the hole, staged
    Test: leads a mage past the straggler by the drummer, who knows him, where the fight could fell her

  Scenario: talked round, the straggler gives up the tassel and where the head went, without the coins
    Spec: test/features/world/the-hole.pin.test.ts
    In: the hole, staged
    Test: talked round, the straggler gives up the tassel and where the head went, without the coins

  Scenario: draws its army, its crock and where the roads run by the country, the same for the same staging
    Spec: test/features/world/the-hole.pin.test.ts
    In: the hole, staged
    Test: draws its army, its crock and where the roads run by the country, the same for the same staging

  Scenario: climbs out by the service ladder, and closes the chain: a fight that pays and marks, the governor back, the count
    Spec: test/features/world/the-ravine.pin.test.ts
    In: the ravine, staged
    Test: climbs out by the service ladder, and closes the chain: a fight that pays and marks, the governor back, the
      count

  Scenario: draws its water, its purse and what the count runs to by the country, the same for the same staging
    Spec: test/features/world/the-ravine.pin.test.ts
    In: the ravine, staged
    Test: draws its water, its purse and what the count runs to by the country, the same for the same staging

  @OR-3984 @P3 @direction
  Scenario: A formative childhood episode
    Wanted: A formative childhood episode: three errands, the third goes wrong; the start confined, then emerging onto
      the world, and in a meaningful scene within fifteen seconds
    Status: open (29 Nov)
    Sources: the owner, 20 Nov (doc/design/directions-2026-11-20.md), §2, a proving experiment of the seven programs
      (kept whole, not commissioned; filed by the asks audit of 29 Nov)
    When: a direction kept whole

  @OR-4015 @P3 @direction
  Scenario: The first choices present in the first quarter hour
    Wanted: The first choices present in the first quarter hour (the owner's thought, 19 November): help someone or
      ignore them, a cave or the town, companions or alone; the one met on the way in recruitable, the cave talked of,
      an Explore… lottery over a deep site's hidden rooms, perhaps a start in the dark (content-thread.md, "The first
      choices")
    Status: open (29 Nov)
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was AT-08
      (doc/architecture/register-archive.md)
    When: re-heard, 29 Nov

  Scenario: keeps the first goal as the opening's note in the log, said on no page of the opening
    Spec: test/features/interface/notices-to-the-log.pin.test.ts
    In: Interface › Notices go to the log
    Test: says no first goal on any page of the opening

  Scenario: fades nothing that informs in: the opening's words, a thing seen through and a level gained come at once
    Spec: test/features/interface/notices-to-the-log.pin.test.ts
    In: Interface › Notices go to the log
    Test: fades nothing that informs in: the opening's words, a thing seen through and a level gained come at once

  Scenario: keeps the first goal as the opening's note in the log
    Spec: test/features/interface/notices-to-the-log.pin.test.ts
    In: Interface › Notices go to the log
    Test: keeps the first goal as the opening's note in the log

  Scenario: says no first goal on any page of the opening
    Spec: test/features/interface/notices-to-the-log.pin.test.ts
    In: Interface › Notices go to the log
    Test: says no first goal on any page of the opening

  Scenario: a fight begun from the opening's meeting asks the fight, never the opening's page over it, and settles
    Spec: test/small/fight-takes-the-question.test.ts
    In: a fight begun from the opening's meeting
    Test: asks the fight, never the opening's page over it, and the act settles when it ends

  Scenario: a fight on the road, ended, tells what the world says as it ends on the outcome's frame
    Spec: test/small/road-fight-told.test.ts
    In: a fight on the road, ended
    Test: on the opening's road tells what the world says as it ends, on the outcome's frame, and keeps it

  Scenario: a press while a fight waits on the player is answered by the fight's question, not refused
    Spec: test/small/road-fight-told.test.ts
    In: a press while a fight waits on the player
    Test: is answered by the fight's question, not refused, and the fight goes on to its end

  Scenario: says each page's words before its rows, in both dresses (OR-6601)
    Spec: test/hover-holds-browser.test.ts
    In: the frame holds its rows, and says its words first
    Test: spectrum: the opening's words before its rows; no row moved by the hand on how a new game begins over a game kept, nor on a life's first step

  Scenario: by the light holds five things, one for each promise, each grounded
    Spec: test/features/world/the-ravine.pin.test.ts
    In: the ravine, staged
    Test: by the light holds five things, one for each promise, each grounded

  Scenario: by the light, the way out gold once taken up
    Spec: test/features/world/the-ravine.pin.test.ts
    In: the ravine, staged
    Test: by the light, the way out gold once taken up

  @OR-7453 @P2 @direction
  Scenario: A life begins in the wake of a catastrophe, and its first act is sheltering the helpless
    Wanted: The game begins dramatically, not on a sunny day in a settled town: in the wake of a catastrophe, with
      people who need help and shelter. Finding them and bringing them to shelter is a baseline activity; the
      shelter becomes the company's safehouse, and from it the character is a level 0 adventurer leading a free
      company to protect the innocent. Companions who survive their arcs may live quietly there | the owner, 4 December
    Status: open (4 Dec)
    How: a direction; first proved as one opening of the reference game, the safehouse a place the world keeps
    When: M23, Game and World

  Scenario: tells the setting first, then forms the life, each answer a fact the sheet reads
    Spec: test/opening-formation.test.ts
    In: the opening
    Test: tells the setting first, then forms the life, each answer a fact the sheet reads

  @OR-7570 @P2 @requirement
  Scenario: One in-media-res arc as a life enters the country
    Wanted: One origin's way in as a dramatic arc with beats (at least three, a turn, a consequence the world keeps),
      never a single exchange (the owner, 5 December: "if we do want in media res incidents as you enter the country
      … they need to be dramatic arcs with beats, not single-shot interactions"). The road meetings (wagoner, poacher's
      boy, pedlar) are met in the first place since 5 December, no longer the opening's spine; they stay single-shot.
    Status: open
    How: an Occasion in one origin's module (the lost sister's, at the causeway) with three phases kept as facts, its
      turn read by a later topic in the town; proved on a fragment.

  @OR-7571 @P2 @requirement
  Scenario: The life's forming answered by its calling and standing
    Wanted: The forming's moments (data/origins/prologue.kyrt's formation: trade, bond, mark) offered by what the
      life is: a scribe's trades are not a warrior's; a trade settled grants what it says (a skill, a tool), and the
      bond is asked after by someone in the first town (the sister's coins, the friend's debt).
    Status: open
    How: Requires on the answers by calling and standing; a Topic in the reference town reading formed_sister and
      formed_owed; a skill granted by the trade's fact.

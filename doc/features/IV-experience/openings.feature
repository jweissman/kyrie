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

  Scenario: begins sixty lives on s0 in many first scenes and first acts, none of them every other life's
    Spec: test/opening-drawn.test.ts
    In: the opening, drawn
    Test: begins sixty lives on s0 in many first scenes and first acts, none of them every other life's

  Scenario: begins the same life the same way, and a life scripted without a sign meets what its country meets
    Spec: test/opening-drawn.test.ts
    In: the opening, drawn
    Test: begins the same life the same way, and a life scripted without a sign meets what its country meets

  Scenario: makes every answer of every meeting a choice that later play reads
    Spec: test/opening-drawn.test.ts
    In: the opening, drawn
    Test: makes every answer of every meeting a choice that later play reads

  @OR-4730 @P2 @requirement
  Scenario: More meetings on the way in, from the kits and situations
    Wanted: More meetings on the way in, drawn from the kits and situations (data/kits, data/situations) rather than
      written for the road: three meetings (the wagoner, the poacher's boy, the pedlar) and five reasons for coming
      give nine first scenes in twenty lives on s0 (test/opening-drawn's ratchet). A debt's and the brothers'
      lives begin under a roof, with no meeting, and walking on from a meeting changes nothing later play reads.
    Status: open
    How: decompose a kit's opening beat (the toll-road's toll, the tinker's cart, the bounty's notice) into a meeting
      section of data/origins/prologue.kyrt's shape; raise the ratchet as each lands.
    When: open-1130's follow-on, Game

  @OPR-06 @P2 @requirement
  Scenario: Names of the opening from mixed tongues
    Wanted: Names of the opening from mixed tongues
    Spec: test/place-names.test.ts
    In: the first country and its first town are named in Common
    Test: over a pool of worlds, of every folk
    Status: closed (24 Dec, triage-1224): the rule decided with T24-20 is built. A maker's work is called first by its
      name in Common, its old name told only at the place it is learned (src/world/old-places.ts; test/old-names, over
      ten countries, a case for each seed), and a human country's own name is Common (T24-26, closed on
      test/place-names) · before: open, a decision for the owner, decided by the lead on 14 Nov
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
      doc/architecture/mission-23/beginning-in-the-dark.md (archived: docs-compact-2026-12-28))
    Status: open (18 Nov)
    How: a thread, not a commission; the assessment in doc/architecture/mission-23/beginning-in-the-dark-assessment.md (archived: docs-compact-2026-12-28)
    When: M22, lead

  Scenario: begins in the dark: one sentence heard, nothing drawn it cannot perceive, a light let in
    Spec: test/features/world/the-hole.pin.test.ts
    In: the hole, staged
    Test: begins in the dark: one sentence heard, nothing drawn it cannot perceive, a light let in

  Scenario: goes out by the creep past the dog, and closes the chain: a fight that pays, the head back, the roads
    Spec: test/features/world/the-hole.pin.test.ts
    In: the hole, staged
    Test: goes out by the creep past the dog, and closes the chain: a fight that pays, the head back, the roads

  Scenario: offers a mage the drummer's word beside the bout with Hob
    Spec: test/features/world/the-hole.pin.test.ts
    In: the hole, staged
    Test: offers a mage the drummer's word beside the bout with Hob

  Scenario: talked round, the straggler gives up the tassel and where the head went, without the coins
    Spec: test/features/world/the-hole.pin.test.ts
    In: the hole, staged
    Test: talked round, the straggler gives up the tassel and where the head went, without the coins

  Scenario: draws its army, its crock and where the roads run by the country, the same for the same staging
    Spec: test/features/world/the-hole.pin.test.ts
    In: the hole, staged
    Test: draws its army, its crock and where the roads run by the country, the same for the same staging

  Scenario: The hole's knot: why the company is held said, Hob talked off the horse first by the gold (OR-7913)
    Spec: test/features/world/the-hole.pin.test.ts
    In: the hole's knot
    Test: says why the company is held, and leads first to the talk: Hob talked off the horse goes home

  Scenario: The hole's Hob tricked over the ridge, the horse heaved off by a roll each failure eases (OR-7913)
    Spec: test/features/world/the-hole.pin.test.ts
    In: the hole's knot
    Test: is tricked where the talk fails: Hob over the ridge, the horse heaved off by a roll each failure eases

  Scenario: The hole's Hob bought off with the farm's crock (OR-7913)
    Spec: test/features/world/the-hole.pin.test.ts
    In: the hole's knot
    Test: bought off with the farm's crock: Hob goes down the lane with it

  Scenario: The hole's first fight met at the creep's mouth, and Hob fought in the yard (OR-7913)
    Spec: test/features/world/the-hole.pin.test.ts
    In: the hole's knot
    Test: met in the yard by the creep, past the dog in its mouth, and fought: Hob sworn to tell the provost

  Scenario: The hole's Hob, winning, takes the drummer back to the army (OR-7913)
    Spec: test/features/world/the-hole.pin.test.ts
    In: the hole's knot
    Test: lost to in the yard: Hob takes the drummer back over the ridge

  Scenario: The hole begun by name, never drawn (OR-7913)
    Spec: test/features/world/the-hole-opening.pin.test.ts
    In: the hole, opened in the reference country
    Test: is begun by name, never drawn

  Scenario: The hole begun by name, talked out of by its own words (OR-7913)
    Spec: test/features/world/the-hole-opening.pin.test.ts
    In: the hole, opened in the reference country
    Test: begins a life in it, asked by name, and is talked out of by its own words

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
      (doc/architecture/record.md)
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

  Scenario: The road's meeting answered, the first place is told as first come to, with the life's first goal (OR-11021)
    Spec: test/first-goal.test.ts
    In: the first place after the road's meeting is answered
    Test: says the first goal and something of the place, whoever is met left to it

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

  @OR-7729
  Scenario: Captain Morrow a warrior again in the oubliette, beaten with the knots tied (OR-7729)
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: leads every step by gold on pufopude to the talk, refused, and Morrow fought for it: a warrior Morrow beaten, and the release

  @OR-7763
  Scenario: The forecast before the oubliette's yard reads beatable with the knots tied (OR-7763)
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: leads every step by gold on s0, out on his word and round by the water, to Morrow talked round and the release

  Scenario: The forecast before the oubliette's yard reads grave and asks with the knots untied (OR-7763)
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: reads the yard grave before it with the knots untied

  @OR-7744 @P1 @requirement
  Scenario: The screens to each first milestone counted
    Wanted: Within 2 screens an Atlas indicator; within 3 something valuable costing a point; within 5 combat or a deep
      conversation; within 10 a situation turned against the character; within 20 open-ended exploration | the owner, 2
      December (the pacing targets)
    Status: open (7 Dec, register-1207)
    How: a walk counting screens to each milestone, per standing
    When: M22-beta, Game

  @OR-7750 @P1 @direction
  Scenario: The opening contested: an inciting event within two minutes
    Wanted: "Give them an adventure first. Give them the world afterward." A strong contested premise; the inciting
      event within 2 minutes and fewer than 5 meaningful clicks; light the first act, a contested companion the second,
      a fight the third; the adversary a set of knots whose untying transforms the culminating fight; then release into
      the world; openings drawn across a range, constrained to expansive | the owner, 6 December
      (doc/design/direction-2026-12-06-contested.md (archived: docs-prune-2026-12-28), contest-1206)
    Note: asked again, 28 December: "start varying the opening (or just dropping oubliette entirely for now, but ideally
      it's part of a broader situation)" | the owner (asks/2026-12-23-first-hex.md). Done in part the same day (OR-10895): a new life begins at its
      origin, the oubliette only the condemned's; what is still asked is the oubliette one place in a wider trouble. After m22: §11.4 asks for a character who can begin, not for several ways
    Status: open (7 Dec, register-1207)
    How: the oubliette first (contest-1206, pit-1206), played cold; then further openings
    When: M22-beta, Game

  @OR-8559 @P1 @direction
  Scenario: The game simpler as a whole, the gate's own measure, not only clicks to a milestone
    Wanted: "The core things to focus on would be simplicity; maybe this is even part of the mission gate. Not just
      click-counts for specific milestones! We need a broader simplification." A measure of the whole: how many kinds of
      thing a player must hold (resources, currencies, menus, surfaces, verbs) over the first hour and the fifth
      expedition, each a count that may only fall on main; the five quasi-abstract resources (OR-7715) the economy's
      whole vocabulary | the owner, 13 December (asks/2026-12-13-priest-plates-simplicity.md (archived: docs-decisions-2026-12-28))
    Status: open (13 Dec)
    How: a census over the golden walk and the reference loop: distinct resources and currencies named, distinct
      surfaces opened, distinct verbs offered; a ratchet in scripts/quality, then the beta gate names it
    Note: first slice, 11 December (simple-1211): the census over the screen census's four first hours (warrior,
      mage, monk, thief; forty moves each), held by the experience gate as three counts that may only fall
      (scripts/quality/simplicity-census.ts), read from the menu the page draws and what its rows unfold to: 23 verbs
      (resolve, go, talk, wait, watch, look, take, say, pay, light, search, put, gather, attack, steal, help, prepare,
      cast, make, lever, stand, rest, listen; a way is going, whatever its words), 4 kinds of page asked from (the
      place, a journey, a talk, a trade), 2 kinds counted in the purse (coin, rations). Left: the fifth expedition's
      reading (the reference loop's walk), the beta gate naming the measure, and the cuts themselves
    Note: 27 December (DR-481, OR-12350): the verbs are held on a page, the most on any one (10) and the middle one's
      (6). Over all four hours they are said and held to nothing: 38, for the game has more in it to do
    Note: 28 December (DR-501): the two had come to read 13 and 7, and read 10 and 5 with four rows gone to whom or what
      they are of, and 30 over all four hours
    Note: what simplicity means, 14 December: "primarily information architecture, interaction design and economics
      (ie making five quasi-abstract resources to gate things, limiting actions per day with fatigue). Counting verbs
      is not the worst way to think about whether there's unification possible at the prose/narrative level" | the
      owner (asks/2026-12-14-one-world-simplicity.md (archived: docs-decisions-2026-12-28)). So the gate's measure is first the surfaces and the economy (OR-7715's five, fatigue a day's
      budget); the verb count stays as the prose's signal of acts that could be one
    When: M22-beta, Game

  @OR-10895
  Scenario: A new life begins on the way into its town, never on the debt, and never dealt the oubliette (OR-10895; OR-7910 before)
    Spec: test/condemned.test.ts
    In: how a new life of the reference game begins
    Test: is on the way into its town, whatever its calling and its name, never on the debt

  @OR-7910
  Scenario: The oubliette is for a life that takes the perk that means it, told its first dark as it sets out (OR-10895)
    Spec: test/condemned.test.ts
    In: the condemned
    Test: is chosen, never dealt, and begins and is told in the oubliette

  @OR-10898
  Scenario: A wager taken in the first town goes in, comes home by the gold with the proof, and is paid (OR-10898)
    Spec: test/road-meeting.test.ts
    In: the wager, followed by the page
    Test: goes down for the bell, is led home with it, and is paid at the counter

  @OR-10897
  Scenario: Someone never met, whom the aim's words place, is led to where they place them (OR-10897)
    Spec: test/road-meeting.test.ts
    In: the wager, followed by the page
    Test: goes down for the bell, is led home with it, and is paid at the counter

  @OR-7911
  Scenario: The light orchestrated: three matches against the draught, and Wenna's whisper when all fail (OR-7911)
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: lights the pit by three matches against the draught, and Wenna's flint when all three fail

  @OR-7912
  Scenario: A talk, a fight and a recruitment within twelve acts (OR-7912, order revised by OR-8733)
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: comes to a talk, a recruitment and a fight within fourteen acts, in that order

  Scenario: Speech in an event is its speaker's, and the light teaches the presses (OR-7920)
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: lights the pit by three matches against the draught, and Wenna's flint when all three fail

  Scenario: An event's quoted words said by a declared speaker are parted as their speech (OR-7921)
    Spec: test/small/said-by.test.ts
    In: speech said by a declared speaker
    Test: parts a line into its event and the speaker's words

  @OR-11019 @P1 @requirement
  Scenario: The oubliette plays well as itself, Morrow a person in it, before it is a shape
    Wanted: "Morrow isn't a _character_, just a gate at the end; the situation isn't complex, doesn't involve any knots,
      doesn't introduce the atlas colors really, doesn't have any puzzles or traps or anything really contesting your
      movement, not even a complex topology to worm your way out of" | the owner, 28 December
      (asks/2026-12-24-perfect-the-oubliette.md). Acceptance: Morrow met within the first acts, on the talk page, with
      his portrait and something he wants of the player, and what was said to him said back later; the mill with a loop,
      a drop, a way the player opens and someone about in it to be kept clear of; one puzzle whose parts are seen before
      they are understood and one alarm, each shown before it bites; two troubles taken in either order, each with more
      than one way through and each changing the talk with Morrow; each of the page's colours first met there, one at a
      time; fewer words than now. No slots or tables until it has been played and found good (DR-390)
    Status: open (28 Dec): built (pit-1228) and played headlessly by its builder to each of its endings; it waits on a
      cold player's account of it. Eight rooms, two ways into most, tied by the water; Morrow at the grate by the second
      act, on his own talk page; his round to hide from; the roped steps and the drain; Wenna and Aled in either order.
      Its proof: test/mill-morrow, mill-round, mill-water, mill-endings, mill-after, mill-colours, mill-page-words,
      and every state walked, which is the night's (test/mill-dead-ends and -b). Walked whole before the walk followed
      what is said with Morrow, 3,915 states left a way out of each; as it stands it is walked only in part: the night's
      first run of it was stopped with its runner before it ended (run 51668319640), and the next is to say the rest
    How: played as it stands, a design of two pages, then built (pit-1228)
    When: M22-beta, Game

  Scenario: Morrow comes down for the light and asks who holds it, and the page is his talk (OR-11019)
    Spec: test/mill-morrow.test.ts
    In: Morrow at the grate
    Test: comes down for the light, asks who holds it, and the page is his talk

  Scenario: Morrow's word lets the ladder down and is no victory (OR-11019)
    Spec: test/mill-morrow.test.ts
    In: Morrow at the grate
    Test: gives his word, which lets the ladder down, binds Kell, and pays nothing

  Scenario: Morrow's round heard first and lain hidden from (OR-11019)
    Spec: test/mill-round.test.ts
    In: Morrow's round
    Test: is heard first, and lain hidden from, and what he owes is overheard

  Scenario: Each room the water touches tells its state, and the act that moves the water tells the change before it is pressed (OR-11019)
    Spec: test/mill-water.test.ts
    In: the water in the mill
    Test: runs dry at the sluice, which says what will, and each room it leaves says so

  Scenario: The mill leaves a way out, and something to do, from every state it can come to (OR-11019)
    Spec: test/mill-dead-ends.test.ts
    In: the mill walked whole
    Test: leaves a way out, and something to do, from every state, knowing nothing

  Scenario: The mill leaves a way out from every state to one who knows all that each way with Morrow asks (OR-11019)
    Spec: test/mill-dead-ends-b.test.ts
    In: the mill walked whole, by one who knows it
    Test: leaves a way out, and something to do, from every state, knowing all that each way with Morrow asks

  Scenario: Morrow told of the silver goes below the last step for it, and the bolt is shot (OR-11019)
    Spec: test/mill-endings.test.ts
    In: the ways the mill ends
    Test: told Kell is at the silver, he goes below the last step, and the bolt is shot

  @OR-7922 @P2 @requirement
  Scenario: Morrow met by act 4, the road by act 20
    Wanted: The yard reached by the tenth act on the gold walk (the owner, 6 December: "target 10"), reworded on 28
      December, the mill made good (DR-390): Morrow is met at the grate and not in the yard at the last, and the
      road takes longer for the complexity the owner asked for | pulp-1211, 6 December; the lead, 28 December
    Spec: test/opening-players.test.ts
    In: the oubliette's promises
    Test: come to Morrow, a fight, a companion and the open country in no more acts than kept
    Status: closed (28 Dec, pit-1228): the gold followed from the first page on world 7, Morrow is met at act 2 and the
      road reached at act 19 · before: open (6 Dec, pulp-1211), the yard at twelve acts on s0 and pufopude
    When: M22-beta, Game

  @OR-7913 @P1 @requirement
  Scenario: A second constrained opening in the reference game's draw
    Wanted: The villa or the glade (doc/design/teleplays/ (archived: docs-prune-2026-12-28)) written as an opening and
      drawn beside the oubliette, so
      that lives begin in more than one constrained situation | the owner, 6 December (open-1210)
    Spec: test/features/world/the-hole-opening.pin.test.ts
    In: the hole, opened in the reference country
    Test: is begun by name, never drawn
    Status: closed (19 Dec, open-1219): the hole (the morning of the army), its knot brought to the oubliette's
      standard (OR-8733), drawn beside it for every new life in the reference game (StockOpenings.drawable: the hole, the
      oubliette; s0 keeps the oubliette). Why the company is held is a fact said at the hurdle: a dead horse on it, and
      Hob of the drummer's own company sitting on the horse to sell him to the army's provost. Hob resolved four ways,
      each a contested act or a price, each a world change: talked off the horse (persuasion, easier with the drummer;
      the gold's first step): he goes home down the lane; tricked (deception, the drummer beating the provost's call): he
      runs over the ridge, the horse left on the hurdle and heaved off by brawn, each failure easing it; bought off with
      the farm's crock: he goes with it; or met in the yard by the creep and fought, a bout: sworn to tell the provost,
      or, winning, he takes the drummer. The first fight, the army's dog, stands in the creep's mouth, met looking for
      the way out. Proved headlessly, each path played by its words, GoldRounds.breach read after every move: the
      hole's knot (test/features/world/the-hole.pin, five cases on a fragment), and a life begun where it is drawn
      (subotegi) talked out of it (the-hole-opening.pin). The census's openings 1 to 2 of 5. Not drawn: the undercroft
      (a confinement with no one holding the company, one way out and no talk), the ravine (staged only where the
      arcology stands, Iscoed) and the adit (Iscoed's own, its prose the fen's; one way past the badger, no talk);
      each wants its knot written first (OR-8801). The villa and the glade stay teleplays · before: open (6 Dec,
      open-1210)

  @OR-8801 @P1 @requirement
  Scenario: Every opening in the library brought to the knot's standard and drawn for a new life
    Wanted: "Once we have more openings you should hit every opening type": the undercroft, the ravine and the adit,
      each with someone or something holding the company said as a fact, at least three ways out (one by talk),
      contested acts, the first fight met looking for the means out and each resolution a world change, proved
      headlessly as the hole's and the oubliette's are; then drawn, and the census's openings ratchet raised to each.
      The undercroft wants a keeper of the shut way (it is a confinement with one way out and no talk); the ravine is
      staged only where the arcology stands (Iscoed), so it wants a staging in the reference country first; the adit is
      Iscoed's own, its prose the fen's | the owner, 19 December (asks/2026-12-19-opening-variation-economy.md (archived: docs-decisions-2026-12-28)), split by
      open-1219 from OR-7913
    Spec: test/features/world/the-undercroft-opening.pin.test.ts
    In: the undercroft, opened in the reference country
    Test: begins a life in it, asked by name, and is talked out of it by its own words
    Status: closed (19 Dec, open2-1219; the draw taken back by one-opening-1219, the owner, 19 December, after playing
      a drawn one: "Let's keep to one until we're sure we understand what beats are needed and then can work out the
      variances": every new life draws the oubliette alone, the others begun by name, their knots kept): every opening
      of the library brought to the knot's standard and drawn for a
      new life (StockOpenings.drawable: the hole, the undercroft, the ravine, the oubliette twice, the adit; s0, fresh1
      and 7 keep the oubliette, subotegi the hole). The undercroft: the keeper has salted the trapdoor against the dead
      (held, said at the trapdoor), resolved three ways: talked round through the boards (persuasion, eased by her
      novice: she lifts the beam, keeper_let), answered with the shrine's office (rites: keeper_blessed), or left, the
      company out by the old way past the rat in its arch (the first fight), the keeper come round to in the shrine
      (keeper_shamed). The ravine: Teague, the salvager's partner, holds the rope at the lip for the House's copper
      (held), resolved four ways: talked down (teague_home), bought with the scree's purse (teague_paid), tricked off the
      lip and the cut climbed by a roll each failure eases (teague_fled), or met at the top by the service ladder past
      the spider on its foot (the first fight) and fought (teague_sworn; won, teague_took); its rooms the town's in
      every world, Iscoed's too. The adit: Ivor Lloyd, a coal-thief, sits on the prop's far end (said as the
      drift is cleared and kept by the world, ivorHeard, not a note on the first day), resolved four ways: talked round
      (ivor_home), hailed by Dai (the world's ivorHailed, no note), tricked (ivor_fled, the prop then
      lifted) or paid the old pinch-bar (ivor_paid); the badger, the first fight, got past by a bout or the bread fed
      into its sett; its prose the road's and the hill's, not the fen's. Proved headlessly, each path by its words, the
      gold's contract read after every move: the-undercroft.pin and the-ravine.pin (fragments, GoldBreach),
      under-the-fall.pin (whole lives), and a life begun where each is drawn (tapagado, sutukeba, hetujedo) talked out
      of it (the-undercroft-opening, the-ravine-opening, under-the-fall). The census's openings 2 to 5 of 5
      (start-census.baseline, ratchets.json's quantity.openings, the world gate's baseline) · before: open (19 Dec)
    How: the hole's knot as the pattern (data/situations/hole: a holder on the way out, a dc_ eased by a companion, a
      failure met, the means guarded by the first fight); StockOpenings.drawable; scripts/quantity/baseline.json
    When: M22-beta, World

  @OR-8861 @P2 @requirement
  Scenario: The hole tells its own first lines over the dark while its world is made, as the oubliette does
    Wanted: a new life drawn into the hole sees nothing while its world is made (its manifest names no told lines,
      its first voice, the army over the hurdle, being its situation's, data/situations/hole's dark_heard); the
      oubliette's first voice is told there (OR-8078) | regress-1219, from OR-8826 (test/opening-read-browser now asks
      the oubliette)
    Status: open (19 Dec, regress-1219)
    How: StockOpenings.told reading an opening's staged situation's observations by id, its bindings said
    When: M22-beta, World

  @OR-7915 @P1 @requirement
  Scenario: Obvious exploration points: each new place found or searched visibly rewards
    Wanted: "You should get very obvious points for exploration so it's clear just wandering is advantageous": a new
      place reached or searched gives a find, a rumour, experience or a resource, said as it happens | the owner, 6
      December (open-1210)
    Status: open (6 Dec, open-1210)
    How: an engine rule over first visits and first searches (experience by the place's depth), shown in the act's line
    When: M22-beta, Game

  @OR-7916 @P2 @requirement
  Scenario: The oubliette's knots read as a puzzle, with more than one way through each
    Wanted: "The constraints need to genuinely feel like puzzles": what is blocked and why is said (the pit: Wenna
      tells it now, open-1210; the rope or her shoulders); the bell-rope and the yard each with a second way (the
      clapper muffled, Aled's word to the riders) | the owner, 6 December (open-1210)
      Archaeology (21 Dec, G05): the second ways composed, not branched: one obstacle answered by force, machinery,
      knowledge, money, magic or others' help through shared rules, without six bespoke branches repeating the
      scenario | the owner's archaeology, 21 December (asks/2026-12-16-archaeology.md, G05).
    Status: open (6 Dec, open-1210). The yard has two more ways now (14 Dec, mill-1214, OR-8022): the toll-silver given
      Morrow, the wheel-slot slipped through; and Wenna a third, by the life's own reason (own_why). The bell-rope's
      second way remains
    How: in data/openings/oubliette/opening.kyr, each knot's second way, held by the pin
    When: M22-beta, World

  @OR-7759 @P2 @requirement
  Scenario: The oubliette's knots connected and its toll-silver used
    Wanted: No violet means; the toll-silver Morrow asks for is never found or used; the knots do not interconnect (the
      miller does not tell of the bell-rope before it is cut); the fight's lines are the engine's, flat against the pulp
      above them | the oubliette's gap analysis (pit-1206)
      Archaeology (21 Dec, A05): each knot untied changes the culmination: who takes part, whether reinforcements
      come, whether flight is possible, what the company carries into it and which settlement it can reach after | the
      owner's archaeology, 21 December (asks/2026-12-16-archaeology.md, A05).
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: gives Morrow the toll-silver dug from the wheel-pit floor, and he rides
    Status: closed (31 Dec, register-1231): the toll-silver is found and used, and he rides (› gives Morrow the
      toll-silver). Wenna says that the gate-bell would wake his six before the rope is reached. The colours it does
      not show and Morrow as a person are OR-11019's; a second way through each knot is OR-7916's
    How: the teleplays played again
    When: M22-beta, World

  Scenario: on s0: the threat in the dark, light first, and Wenna won
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: on s0: the threat in the dark, light first, and Wenna won by rescue

  Scenario: on fresh1: the threat in the dark, light first, and Wenna won
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: on fresh1: the threat in the dark, light first, and Wenna won by rescue

  Scenario: changes the yard by the way up to it: past the rope the band is woken, and round by the ladder he is alone
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: changes the yard by the way up to it: past the rope the band is woken, and round by the ladder he is alone

  Scenario: is begun by the perk that means it, and by no other new life
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: is begun by the perk that means it, and by no other new life

  @OR-8022 @P1 @requirement
  Scenario: holds its premise as facts, the threat said in the dark before any press (OR-8022)
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: holds its premise as facts, the threat said in the dark before any press
    Status: closed (14 Dec, mill-1214): the premise as facts the world holds (the charter, the toll-pit, Morrow's band
      of six asleep after the night's ride, holds(captain, yard), hangsAt(miller) read against the clock), the threat
      heard through the grate before any press, the reason for coming the life's own (why.kyrt by origin), three ways
      out each kept by the world, proved by the scenarios below (the mill caused, the mill's reason for coming)
    Sources: OR-8022 (the owner's play, 8 December: "We're in a dungeon, but we can walk out? What even is the plot
      here?"; doc/design/proposal-2026-12-08-openings.md (archived: docs-prune-2026-12-28) §2, decided 8 December)

  Scenario: reads noon from the clock: Aled at the wheel at noon, hanged within the hour (OR-8022)
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: reads noon from the clock: Aled at the wheel at noon, hanged within the hour
    Sources: OR-8022 (the owner's play, 8 December: "We're in a dungeon, but we can walk out? What even is the plot
      here?"; doc/design/proposal-2026-12-08-openings.md (archived: docs-prune-2026-12-28) §2, decided 8 December)

  Scenario: lets the company slip out by the wheel-slot, at its cost: Aled hanged at noon, the mill held, the grudge (OR-8022)
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: lets the company slip out by the wheel-slot, at its cost: Aled hanged at noon, the mill held, the grudge
    Sources: OR-8022 (the owner's play, 8 December: "We're in a dungeon, but we can walk out? What even is the plot
      here?"; doc/design/proposal-2026-12-08-openings.md (archived: docs-prune-2026-12-28) §2, decided 8 December)
    Sources: OR-7772 (the ford road refused while Morrow holds the yard)

  Scenario: gives Morrow the toll-silver dug from the wheel-pit floor, and he rides (OR-8022)
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: gives Morrow the toll-silver dug from the wheel-pit floor, and he rides
    Sources: OR-8022 (the owner's play, 8 December: "We're in a dungeon, but we can walk out? What even is the plot
      here?"; doc/design/proposal-2026-12-08-openings.md (archived: docs-prune-2026-12-28) §2, decided 8 December)
    Sources: OR-7759 (the toll-silver found and used)

  Scenario: reads the life's own reason: the order's scribe wins Wenna by the brothers' sign (OR-8022)
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: has the life say its own reason when Morrow asks: the order's scribe carries the brothers' sealed letter
    Sources: OR-8022 (the owner's play, 8 December: "We're in a dungeon, but we can walk out? What even is the plot
      here?"; doc/design/proposal-2026-12-08-openings.md (archived: docs-prune-2026-12-28) §2, decided 8 December)

  Scenario: writes each reference origin its own reason, a known fact said in the dark and read again later (OR-8022)
    Spec: test/small/mill-why.test.ts
    In: the mill's reason for coming
    Test: writes each reference origin its own reason, a known fact that is an answer to Morrow
    Sources: OR-8022 (the owner's play, 8 December: "We're in a dungeon, but we can walk out? What even is the plot
      here?"; doc/design/proposal-2026-12-08-openings.md (archived: docs-prune-2026-12-28) §2, decided 8 December)

  Scenario: counts the band the prose says: six riders in the barn (OR-8022)
    Spec: test/small/mill-why.test.ts
    In: the mill's reason for coming
    Test: counts the band the prose says: six riders in the barn
    Sources: OR-8022 (the owner's play, 8 December: "We're in a dungeon, but we can walk out? What even is the plot
      here?"; doc/design/proposal-2026-12-08-openings.md (archived: docs-prune-2026-12-28) §2, decided 8 December)

  @OR-8023 @P1 @direction
  Scenario: Several openings, each a different puzzle on the same beats
    Wanted: More than one start, drawn so that a second life meets another: each exemplifies a different puzzle or
      kind of situation, all on roughly the same beats (find light, find companions, deal with a puzzle, a fight, the
      release), each with its premise caused (OR-8022). Built from the oubliette's kit as situations and kits, not
      copies of it; the contested openings' knots (owner-contested-1206) a source | the owner's play, 8 December:
      "it's already very dull doing this more than once; we need several different possible starts"
      (asks/2026-12-08-play-notes.md (archived: docs-decisions-2026-12-28))
    Status: open (8 Dec). A design proposed
      (doc/design/proposal-2026-12-08-openings.md (archived: docs-prune-2026-12-28)); its direction-level choices are
      the owner's
    When: M22-beta, Game

  @OR-8054 @P3 @requirement
  Scenario: A way past the adit's badger that is not a fight
    Wanted: A way past the adit's badger that is not a fight: bread from the bait-bag thrown to it, or backing
      off and waiting until it goes to its sett. The opening's `clear` already reads `routed` and `yielded`
      (opening.kyr:100), so a non-violent route should end in one of them. Feature file: openings | the wanderer
      cold round, 8 December (doc/architecture/mission-22/beta/cold/results/2026-12-08-wanderer-1 (archived: docs-archive-2026-12-28))
    Status: open (8 Dec)
    When: M22-beta, Game

  Scenario: lights the pit by three matches against the draught, and Wenna's whisper when all three fail
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: lights the pit by three matches against the draught, and Wenna's flint when all three fail

  Scenario: comes to a talk, the first fight below, then Wenna freed by what it found there (OR-8733)
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: comes to a talk, a recruitment and a fight within fourteen acts, in that order

  Scenario: throws the company's gear in a heap in the cellar, to be taken back there in one act
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: throws the company's gear in a heap in the cellar, to be taken back there in one act

  Scenario: leads every step by gold on s0, the knots tied, to a warrior Morrow beaten and the release
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: leads every step by gold on s0, out on his word and round by the water, to Morrow talked round and the release

  Scenario: leads every step by gold on pufopude, the knots tied, to a warrior Morrow beaten and the release
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: leads every step by gold on pufopude to the talk, refused, and Morrow fought for it: a warrior Morrow beaten, and the release

  Scenario: reads the yard grave before it with the knots untied
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: reads the yard grave before it with the knots untied

  Scenario: tells the yard won without Aled where the life left him bound
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: tells the yard won without Aled where the life left him bound

  Scenario: comes home with Wenna to the loft, by what the trip met, and looks to the level below
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: comes home with Wenna to the loft, by what the trip met, and looks to the level below

  @OR-8060 @P2 @requirement
  Scenario: Each origin's own reason for coming in the oubliette, beyond the reference country's
    Wanted: The origins outside the reference country (kin, courier, herbs, pans, drove, weir) take the oubliette's
      default reason; the proposal's kin (Aled your uncle), courier (Morrow has your letter) and herbs (feverwort for
      Wenna's brother) each a fact the opening reads, a deed that wins Wenna and a later line that answers it, as order,
      map and lost now are | mill-1214's remainder (OR-8022), 8 December
    Status: open (8 Dec)
    When: M22-beta, Game

  @OR-8061 @P2 @requirement
  Scenario: After a slip out of the mill, the world invites the company back
    Wanted: A life that slipped over the ford (Aled hanged at noon, the mill Morrow's, Wenna's grudge) meets the held
      mill again from the town: a hook or rumour that leads back, and the town's people reading the grudge and the
      hanging (what the world keeps, read later); today only the yard reads the grudge, and nothing leads back |
      mill-1214's remainder (OR-8022), 8 December
    Status: open (8 Dec)
    When: M22-beta, Game

  @OR-8062 @P3 @requirement
  Scenario: The hostage's knot whole: Aled cut down in the yard, freed when Morrow is paid
    Wanted: At noon Aled is put on the wheel and hangs an hour later unless Morrow is beaten or paid; wanted, the act
      that cuts him down in the yard, and once Morrow is paid Aled freed by an aim rather than left roped as an act; the
      radio's oubliette recordings (doc/design/teleplays/radio/oubliette-*) said again where they still say "granary" |
      mill-1214's remainder (OR-8022), 8 December
    Status: open (8 Dec)
    When: M22-beta, Game

  Scenario: holds its premise as facts, the threat said in the dark before any press
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: holds its premise as facts, the threat said in the dark before any press

  Scenario: reads noon from the clock: Aled at the wheel at noon, hanged within the hour
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: reads noon from the clock: Aled at the wheel at noon, hanged within the hour

  Scenario: lets the company slip out by the wheel-slot, at its cost: Aled hanged at noon, the mill held, the grudge
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: lets the company slip out by the wheel-slot, at its cost: Aled hanged at noon, the mill held, the grudge

  Scenario: gives Morrow the toll-silver dug from the wheel-pit floor, and he rides
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: gives Morrow the toll-silver dug from the wheel-pit floor, and he rides

  Scenario: reads the life's own reason: the order's scribe wins Wenna by the brothers' sign
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: has the life say its own reason when Morrow asks: the order's scribe carries the brothers' sealed letter

  @OR-8078 @P2 @requirement
  Scenario: The wait while the world is drawn filled by the opening's own first lines
    Spec: test/small/stock-opening-told.test.ts
    In: a stock opening's own first lines, told while the world is drawn
    Test: are the oubliette's voice in the dark, over the dark, in every reason for coming's place
    Wanted: A cold set-out into a stock opening waits about 14 s in the browser on the plain setting-out page (embers and
      its steps, no story) since flash-1214 withheld the origin's told pages, which an oubliette life never lives
      (OR-8021). Decided (the lead): the stock opening's own first lines (the voices through the grate, as data/openings
      says them) told over the dark while the world is drawn, engine-owned, then the first scene in the dark with no
      cut; never another scene's painting. The wait itself is OR-7774/OR-7850's | the flash builder (flash-1214),
      9 December
    Status: closed (9 Dec, wait-1214): an opening names the lines it tells over the dark (opening.json's told: the
      oubliette's dark_morrow, dark_aled, dark_noon), read from its own source (StockOpenings.told); the country gives
      them in every reason for coming's place, under the opening's title, dark (EngineForesight.drawn, Origins.told);
      the setting-out page draws them over the dark with no painting raised (LoadingPage.opening), and the first scene
      goes on after them in the dark, never saying them again (Prologue.dark leaves the lines the wait told out of it). test/first-scene-plates holds the way from Set out now: no plate, only
      the mill at the ford told; contact sheets at 1280 and 390 looked at
    When: M22-beta, Game

  Scenario: paints nothing but the first scene, the oubliette in the dark, and tells no opening the life is not in
    Spec: test/first-scene-plates.test.ts
    In: the way from Set out now to the first scene
    Test: paints nothing but the first scene, the oubliette in the dark, and tells no opening the life is not in

  Scenario: is never left, nor the road below the mill come to, by acts that earn nothing (OR-8092)
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: is never left, nor the road below the mill come to, by acts that earn nothing (OR-8092)

  Scenario: is never left for the road below the mill from the cellar by acts that earn nothing, the slip a stealth roll whose cost is said (OR-8092)
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: is never left for the road below the mill from the cellar by acts that earn nothing, the slip a stealth roll
      whose cost is said (OR-8092)

  Scenario: sees the pit by a mage's Light, no match struck, and Wenna says so
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: sees the pit by a mage's Light, no match struck, and Wenna says so

  Scenario: meets Kell's knife where the ruse misses: tied with his grate open, or the company back under it (OR-8733)
    Spec: test/opening-players.test.ts
    In: the oubliette's knot
    Test: meets Kell's knife where the ruse misses: tied with his grate open, or the company back under it

  Scenario: takes Kell off the ladder by Wenna's plan, and the grate stands open
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: takes Kell off the ladder by Wenna’s plan, and the grate stands open

  Scenario: misses Kell, and is met by his knife; bolted in again, it has the drain and Morrow
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: misses Kell, and is met by his knife; bolted in again, it has the drain and Morrow

  Scenario: meets a failed slip: Morrow sees, and the company is pitched into the ford
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: meets a failed slip: Morrow sees, and the company is pitched into the ford

  Scenario: drops the company back in the pit after a bout lost in the yard, and offers the attack on Morrow no more
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: drops the company back in the pit after a bout lost in the yard, and offers the attack on Morrow no more

  @OR-8322 @P1 @requirement
  Scenario: The oubliette rewritten as an introduction to the world, its onboarding beats kept
    Wanted: The owner, 12 December: "In terms of onboarding the beats are right but as a narratological device it's
      pretty miserable". The beats kept (dark, a scarce light, an ally won by a fact, a way forced, a hostage, a
      confrontation that ends without a death); the story rewritten: a dramatic question the player understands on its
      first page, why the mill, the ford and the toll-silver matter to the country beyond, what the player is to it by
      the origin chosen, told in speech first (in medias res, start at a 7), the world explained by what is done to the
      player. Amended the same day (asks/2026-12-12-oubliette-situation.md (archived: docs-decisions-2026-12-28): "why is it so easy to escape? … if it was
      easy for Wenna to turn on the light, she would have tried"): structured as a situation, each obstacle with its
      reason (doc/design/oubliette-situation-2026-12-12.md (archived: docs-prune-2026-12-28)): Wenna in the wet pen
      wakes you with a whisper, the light
      kept from the draught and Kell's eyes, the drain-grille worked loose under a guard who hears, Wenna's plan, the
      ruse that brings Kell down with his key, the drowned crawl only when the ruse fails; the grate's wrench, the
      straw rope as a way up and the persuasion removed. Acceptance: a teleplay first
      (doc/design/teleplays (archived: docs-prune-2026-12-28)), then the
      script; the opening's pins re-pinned on the new sequence; a cold reader can say why Wenna needed them, what they
      did to open the grate, and what the dispute is after the yard | the owner, 12 December
      (asks/2026-12-12-oubliette.md (archived: docs-decisions-2026-12-28); asks/2026-12-12-oubliette-situation.md (archived: docs-decisions-2026-12-28))
    Status: open (12 Dec)
    When: M22-beta, World

  @OR-8323 @P1 @requirement
  Scenario: A voice in the dark: who you are, how you came to this country, how you came to be here
    Wanted: Before the opening's first scene, one page: the scenario's ally speaks to you in at most three speeches,
      pulp register (the owner: "Prince Althaniel, that was quite a fall! Are you just coming around?"), saying your
      name and standing, the origin's reason for the country, and how the scenario put you here; composed from those
      parts, the same life the same words. Acceptance: in the oubliette first; a fragment that two lives of different
      standing and origin hear different words; a cold reader after the page can say who they are, why they came and how
      they came to be here | the owner, 12 December (asks/2026-12-12-openings-voice.md (archived: docs-decisions-2026-12-28);
      doc/design/openings-voice-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M22-beta, World

  @OR-8324 @P1 @requirement
  Scenario: The trapped start drawn among scenarios: the oubliette, the arcology's ravine, a mountain fall
    Wanted: One situation (the dark, a scarce light, a voice then an ally won by a fact, a way forced, something taken
      back, a stake above with an hour on it), several scenarios: the ravine (already in an arcology's works) and a
      mountain fall brought to the beats with their stakes and voices, then added to StockOpenings.drawable beside the
      oubliette. Acceptance: each scenario played through its beats by its pin; the reference game draws among the three
      | the owner, 12 December (asks/2026-12-12-openings-voice.md (archived: docs-decisions-2026-12-28);
      doc/design/openings-voice-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M22-beta, World

  @OR-8325 @P2 @requirement
  Scenario: The voice rolled from parts: tens of variations, perks and build among them
    Wanted: Deem tables for each of the voice's three speeches, keyed by name, standing, origin, calling, perks and
      scenario, a perk or build choice adding its own line where it has one; stable by identity. Acceptance: a census of
      the distinct voices over the reference seeds' lives, held to a floor that only rises | the owner, 12 December
      (asks/2026-12-12-openings-voice.md (archived: docs-decisions-2026-12-28); doc/design/openings-voice-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M22-beta, World

  @OR-8332 @P1 @requirement
  Scenario: A trapped scenario is a situation: each obstacle with its reason, each person with why they have not solved it
    Wanted: Before a trapped scenario is written (the oubliette, the ravine, the mountain fall), its table is filled in:
      each obstacle, who could solve it, why they have not, and what solving it gives the next step; an empty cell is a
      hole in the story. The table kept beside the scenario's teleplay, and the authoring guide teaches it. Acceptance:
      the oubliette's table (doc/design/oubliette-situation-2026-12-12.md (archived: docs-prune-2026-12-28)) and one for
      each scenario drawn; no way out opened by a single roll with nothing resisting it | the owner, 12 December
      (asks/2026-12-12-oubliette-situation.md (archived: docs-decisions-2026-12-28))
      Archaeology (21 Dec, A04): the table names the strategic adversary apart from the tactical one: the captain is
      fought, but the institution that imprisons, its interest in the prisoner and its hold on the country go on, so
      defeating Morrow does not by itself free the company (OR-9160 is the oubliette's defect of it) | the owner's
      archaeology, 21 December (asks/2026-12-16-archaeology.md, A04).
    Status: open (12 Dec)
    When: M22-beta, World

  Scenario: on s0: the threat in the dark, light first, and Wenna won by rescue
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: on s0: the threat in the dark, light first, and Wenna won by rescue

  Scenario: on fresh1: the threat in the dark, light first, and Wenna won by rescue
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: on fresh1: the threat in the dark, light first, and Wenna won by rescue

  Scenario: lights the pit by three matches against the draught, and Wenna's flint when all three fail
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: lights the pit by three matches against the draught, and Wenna's flint when all three fail

  Scenario: comes to a talk, a recruitment and a fight within fourteen acts, in that order
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: comes to a talk, a recruitment and a fight within fourteen acts, in that order

  Scenario: leads every step by gold on s0, out on his word and round by the water, to Morrow talked round and the release
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: leads every step by gold on s0, out on his word and round by the water, to Morrow talked round and the release

  Scenario: leads every step by gold on pufopude to the talk, refused, and Morrow fought for it: a warrior Morrow beaten, and the release
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: leads every step by gold on pufopude to the talk, refused, and Morrow fought for it: a warrior Morrow beaten, and the release

  Scenario: says the life's own reason in the dark: the order's scribe came with the brothers' sealed letter
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: has the life say its own reason when Morrow asks: the order's scribe carries the brothers' sealed letter

  Scenario: takes Kell off the ladder by Wenna’s plan, and the grate stands open
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: takes Kell off the ladder by Wenna’s plan, and the grate stands open

  @OR-8376 @P0 @defect
  Scenario: Morrow is not talked round: no generic parley in the yard, so no success that leads nowhere
    Wanted: The yard offered the band's generic parleys (ask to let you by, warn off, after the same thing); a talk-round that succeeded made Morrow tolerate the company and left the ford road shut ("while Morrow holds the yard") with nothing to do: the owner's soft stop ("when Captain Morrow lets you go no new path seems to open up … aren't you escaped prisoners?"). Morrow and his riders have said their piece (spokenTo from the start), so the yard offers its own choices alone: the fight, the silver, the way back down. Acceptance: no parley among the yard's rows on s0; the contested opening's pin green | the owner's playtest, 12 December, night, second (asks/2026-12-12-playtest-night-2.md (archived: docs-decisions-2026-12-28))
    Spec: test/opening-players.test.ts
    In: the oubliette's yard
    Test: offers Morrow no generic parley, and goes on by the fight or the wheel-slot
    Status: closed (13 Dec): the opening says the band already spoken to (Initially spokenTo(captain, party) and
      spokenTo(riders, party), opening.kyr), so the yard offers no parley; played from the pit to the yard in a drawn
      world (seed 7) as the gold leads, the yard offers Morrow's fight and none of the three; with the two facts taken
      out the same walk is offered all three
    When: M22-beta, Game

  @OR-8377 @P1 @requirement
  Scenario: The opening's onboarding measured: a fight within 5 acts, a companion within 10, the open world within 20
    Wanted: The constrained opening's promises measured on every reference start and held as ratchets: acts to the first fight, to the first companion, to the open world; and the opening's contest telegraphed (what is contested, by whom, why it matters) on its first pages; every Atlas colour met in it. Acceptance: a census of the three counts on the reference seeds, each under its bound; the colours the opening shows counted | the owner's playtest, 12 December, night, second (asks/2026-12-12-playtest-night-2.md (archived: docs-decisions-2026-12-28))
    Spec: test/opening-players.test.ts
    In: the oubliette's promises
    Test: come to Morrow, a fight, a companion and the open country in no more acts than kept
    Status: closed (13 Dec): measured on the oubliette, the gold followed from its first page (fighter, mage, thief and
      monk alike): a fight at act 12, a companion at 6, the open country at 17, each held where it is so that it only
      falls; the companion and the open country within their promise. The fight's promise split to OR-8428; the
      contest telegraphed and every Atlas colour met, to OR-8429
    When: M22-beta, Game

  @OR-8384 @P2 @defect
  Scenario: A page's first voices told over the dark are the lines every life hears there
    Spec: test/small/stock-opening-told.test.ts
    In: a stock opening's own first lines, told while the world is drawn
    Test: counts only the lines every life hears among a page's first voices
    Sources: the oubliette's rebuild (the lead, 9 December): `told: "the pit, dark: its first three voices"` counted the
      page's heard lines in order, the loft's reason (a guarded line) among them, so every life was told it over the
      dark, whatever its origin
    Status: closed (9 Dec, scene-traps-1209): StockOpenings.voices counts only the heard lines held by the page's least
      guarded condition; a line guarded besides (an origin's reason) is some lives' only, and is not counted. The
      oubliette's manifest (its first one voice) is told as before
    When: M22-beta, Instruments

  @OR-8380 @P2 @defect
  Scenario: A line that teaches, shown on a life's first page, is told once
    Spec: test/small/scene-traps.test.ts
    In: the scene dialect's traps, at the author's line
    Test: tells a line that teaches once, though the page it was shown on taught nothing until the first act
    Sources: the oubliette's rebuild (the lead, 9 December): a `[teaches …]` line on the dark page was read on the first
      page and again with the first act. Why: seeing is knowing only after a command (Perceptions.settle), and a life's
      first page is drawn before any; the first act witnessed it, taught, and TaughtSigns told the sign with what came
      of the act, as for a sign first seen on a turn spent staying. Not the lowering's: any module's first page
      (Kyr or script) did so
    Status: closed (9 Dec, scene-traps-1209): ActionFeedback.shown keeps the words the place showed before the act;
      TaughtSigns tells no sign that was shown so and that no earlier act perceived (a life's first page). A sign the
      act brings into view is still told as it teaches, and one perceived during a talk still once the talk is over
    When: M22-beta, Instruments

  @OR-8428 @P1 @requirement
  Scenario: The oubliette comes to a fight within five acts
    Wanted: The constrained opening's promise of a fight within 5 acts (the owner, 12 December): the oubliette, the gold followed, first fights at act 12 (the race rats, after the pit's matches, the grille and Wenna's hand up). A fight brought nearer without padding: Kell taken as he steps off the ladder made the first fight, or a threat in the pit itself. Acceptance: test/opening-players' kept fight act at 5 or fewer | the owner's playtest, 12 December, night (asks/2026-12-12-playtest-night-2.md (archived: docs-decisions-2026-12-28))
    Status: open (28 Dec): further off than it was. The mill made good (DR-390) first fights at act 13 on the gold's
      way (10 before it): the rats come up the race once it is dry, and nothing before them need be fought. A player
      who tries the ruse on Kell and misses fights at act 6 · before: open (13 Dec)
    When: M22-beta, Game

  @OR-8429 @P1 @requirement
  Scenario: The oubliette's contest telegraphed on its first pages, and every Atlas colour met in it
    Wanted: What is contested, by whom, and why it matters said on the opening's first pages (Morrow's hold on the mill and the noon hanging, Wenna's father), and every Atlas colour met within the opening. Split from OR-8377 (its measures closed 13 December). Acceptance: the first three pages name the contest; a census of the Atlas colours the opening's walk meets, all of them | the owner's playtest, 12 December, night (asks/2026-12-12-playtest-night-2.md (archived: docs-decisions-2026-12-28))
    Spec: test/mill-colours.test.ts
    In: the colours met in the mill
    Test: leaves no colour of the Atlas unmet
    Status: closed (28 Dec, pit-1228): the first three pages name the contest (in the dark, Wenna: "Morrow hangs my
      father at noon"; at the match Morrow himself, and what he wants of the company: the silver by noon), held by
      test/opening-players' "tells, at each step, only what the company has grounds to hear". The colours come one at a
      time: gold alone, then blue, then red; violet at the stone mouth in the pen, green at the toll-silver
      · before: open (13 Dec)
    When: M22-beta, Game

  Scenario: drops a company that loses the yard back in the pit, to hear the noon hanging and be let out
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: drops a company that loses the yard back in the pit, to hear the noon hanging and be let out

  @OR-8530 @P1 @defect
  Scenario: The yard tells Aled where he is
    Wanted: Up to the mill yard with Aled cut loose and in the company, the yard says "Aled Hale hangs from the rim of his own wheel". Acceptance: the yard's arrival tells Aled on the wheel only while he is roped there | the owner, 13 December, night (asks/2026-12-13-oubliette-sense.md (archived: docs-decisions-2026-12-28))
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: drops a company that loses the yard back in the pit, to hear the noon hanging and be let out
    Status: closed (28 Dec, defects-1228): mended on 13 December (ecdf488e7) and not closed then. A recruit's group
      had no members of its own once he joined, so it read dead, and the yard told Aled hanged as he stood in the
      company; its life is now read by the bodies in the company (JoinedLives, test/small/joined-life-projected),
      and the line waits on Aled slain (test/small/mill-told). Played again on s0, fresh1 and pufopude: up to the
      yard with Aled cut loose, nothing of the wheel or the noose is told of him · before: open (13 Dec)
    How: the yard's line conditioned on Aled bound (data/openings/oubliette/opening.scene); a pin over the freed walk
    When: M22-beta, Game

  @OR-8531 @P1 @defect
  Scenario: A bout is lost by most of a side, never by one fall
    Wanted: In a bout (Terms.yields) whoever fell first ended it for their side: one companion down, the whole company yielded with two still standing (Morale.yielded). Acceptance: a side yields when more than half of those who stood when it began are down; one who falls before that yields alone and stays down to the end; alone, the first fall is the side's | the owner, 13 December, night (asks/2026-12-13-oubliette-sense.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/a-bout-fall-stands.test.ts
    In: a fall in a bout
    Test: is lost by a side once more than half of it is down, one fallen staying down till then
    Status: closed (28 Dec, defects-1228): mended on 13 December (d3f46c287) and not closed then. A side yields once
      more than half of those who stood for it when it began are down; one who falls before that stays down to the
      end; one alone yields at the first fall (the same spec's first test). Played on s0, fresh1 and pufopude, each
      company of three yielded at the second fall · before: open (13 Dec)
    How: Morale.yielded counting each side's fallen against its upright; test/small/a-bout-fall-stands extended (a company of three, one down, the bout goes on)
    When: M22-beta, Game

  @OR-8532 @P1 @defect
  Scenario: A lost yard does not walk the company into town
    Wanted: Lost in the yard, the company was pitched into the ford and walked into the town at once, Aled still in it, while Wenna at noon said he was on the rope. Acceptance: a lost yard puts the company back in the pit and Aled back on the rope; at noon he hangs, the band rides, and only then is the company let out, into a mill that is Morrow's; never a softlock | the owner, 13 December, night (asks/2026-12-13-oubliette-sense.md (archived: docs-decisions-2026-12-28))
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: drops a company that loses the yard back in the pit, to hear the noon hanging and be let out
    Status: closed (28 Dec, defects-1228): mended on 13 December (45522b7e1) and not closed then. Lost in the yard,
      the company is dropped back in the pit, the grate bolted, and Aled is roped in the cellar; at noon he is
      dragged to the wheel and hanged; only then does Kell, or one of Morrow's riders where Kell is bound, let the
      company out on the ford road, the mill still Morrow's and somewhere to go. Never a softlock: played on s0,
      fresh1 and pufopude, a warrior, a thief and a mage, each was out within three acts of the loss. Morrow stays
      and holds the mill; his band does not ride off, as the ruling's last clause has it · before: open (13 Dec)
    How: the scene's thrown_out event rewritten; a pin over the lost yard on three seeds, its way out at noon held
    When: M22-beta, Game

  @OR-8533 @P2 @requirement
  Scenario: Who stays with the company after the pit stays for a reason
    Wanted: Freed, the other prisoners stay with the company for no reason the story gives (Wenna "to watch that face"). Acceptance: each who stays says why, by what the life did and where the story goes next (the road Morrow's riders took); one with no reason stays home | the owner, 13 December, night (asks/2026-12-13-oubliette-sense.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/mill-stays.test.ts
    In: who stays with the company once the mill is won
    Test: has Wenna say the road the riders took as her reason, and Aled stay by his mill
    Status: closed (24 Dec, triage-1224): Morrow beaten and his riders gone over the ford, Wenna gives her reason at
      the release, pointing forward ("They rode for {town}. I'm coming.", data/openings/oubliette/opening.scene), and
      goes on with the company; Aled, with no such reason, cuts the noose down and stays by his mill, of the company
      no longer. "To watch that face" is in the tree nowhere. Wenna and Aled are the two the opening frees
      · before: open (13 Dec)
    How: Wenna's line at the release given her own reason, pointing forward; Aled at his mill as now
    When: M22-beta, Game

  @OR-8534 @P1 @direction
  Scenario: The opening hangs together before it is multiplied
    Wanted: Variation in openings is wanted badly, and waits on the one there is making sense end to end: lost, won, slipped and paid, each told as a story. Acceptance: a story read of each ending of the oubliette (a cold player's account), no contradiction between what is told and what the world keeps | the owner, 13 December, night (asks/2026-12-13-oubliette-sense.md (archived: docs-decisions-2026-12-28))
    Status: open (13 Dec)
    How: OR-8530 to OR-8533, then a cold play of each ending
    When: M22-beta, Game

  @OR-8733 @P1 @requirement
  Scenario: The oubliette's knot: three ways to resolve it, none of them only killing Morrow
    Spec: test/opening-players.test.ts
    In: the oubliette's knot
    Test: is talked round: turned by what he owes, Morrow rides off whole before his six wake
    Status: closed (19 Dec, knot-1219): the oubliette's ## Stakes interlock (OR-8734): the grate forced (Wenna's ruse
      on Kell, or the grate climbed to by brawn, each failure loosening it) before the cellar; the race rats, the first
      fight, met with Wenna still behind the leaded grille, before Aled's iron bar; the bar before Wenna, levered out from
      under the race-grating; Morrow before the ford road. Why the company is held is said: Kell threw it down "on a
      sell-sword's word", and Wenna says Morrow calls himself captain and no lord sent him (a fact known, lawless).
      Morrow is resolved four ways, each a contested act or a fight, each a world change: talked round (persuasion, the
      charter or his lawlessness its grounds; likely with Morrow alone, the bell-rope cut, and then the gold's step): he
      rides off, the lord's share kept for the reeve; outwitted (deception, easier with Wenna): penned in his own
      toll-pit, the ladder drawn up; the silver given; or fought: his band sworn to remember the company (feud). A failed
      talk or trick is met (Morrow hears no more of it) and the other ways stand. Proved headlessly on s0, each path
      played by its words through the ordinary interface, the gold's contract held at every turn (GoldRounds.breach):
      test/opening-players' knot (six cases, the gold-led walk among them); the-contested-opening.pin's gold walks re-pinned
      (s0 talked round, pufopude refused and beaten); the rats a bout (a lone thief had died to them). The cold-play
      bots' three ways are OR-8777's · before: open (19 Dec)
    When: M22-beta, World

  Scenario: The oubliette's Morrow read his own charter by one he took for a clerk, the lord's share left for the reeve (OR-8733)
    Spec: test/opening-players.test.ts
    In: the oubliette's knot
    Test: is read his own charter by one he took for a clerk: the lord's share left for the reeve

  Scenario: The oubliette's Morrow outwitted, penned in his own toll-pit (OR-8733)
    Spec: test/opening-players.test.ts
    In: the oubliette's knot
    Test: is outwitted: Morrow penned in his own toll-pit, the ladder drawn up after him

  Scenario: The oubliette's Morrow fought where talk fails, his band sworn to remember the company (OR-8733)
    Spec: test/opening-players.test.ts
    In: the oubliette's knot
    Test: is fought where talk and the trick fail: Morrow beaten, his band sworn to remember the company

  Scenario: The oubliette's first fight met below, looking for the means to free Wenna (OR-8733)
    Spec: test/opening-players.test.ts
    In: the oubliette's knot
    Test: meets its first fight below, looking for the means to free Wenna, and frees her only by it

  Scenario: The oubliette led by its gold to the yard, the talk in gold beside the trick and the fight (OR-8733)
    Spec: test/opening-players.test.ts
    In: the oubliette's knot
    Test: is led by its gold from the dark to the yard, where the talk leads and the fight stands beside it

  @OR-8777 @P2 @requirement
  Scenario: The oubliette's knot resolved three ways by three cold-play bots on the page
    Wanted: OR-8733's last clause, split from it when it closed on its headless proof: three cold-play agents of stated
      kinds, blind on the rendered page, each resolving Morrow a different way (talked round, outwitted, fought), their
      reports read for whether each way was found and understood; never reported as human acceptance | the owner, 19
      December (asks/2026-12-19-opening-variation-economy.md (archived: docs-decisions-2026-12-28)), split by knot-1219
    Status: open (19 Dec): the page's half unmet (CI holds no agent to play it). Headless first (open-1219, on the
      runner at 5e1e56b2d, s0, the oubliette; results/2026-12-19-*-knot, judged on the reference loop's version 2): the
      impatient presser talked Morrow round (judged 39), the careful reader outwitted him into the toll-pit (judged 45,
      capped at 50 by OR-8802's line, mended), the gold-ignorer dug the silver and never reached the yard (judged 36,
      held at 1 HP after a cellar fight it had not chosen: OR-8805). No bot fought Morrow as its way out (the careful
      reader fought him after penning him). Again after OR-8803 to OR-8805 were mended (open2-1219, on the runner at
      0020e3772, s0, the oubliette; results/2026-12-19-*-mended): the impatient presser talked Morrow round (36, was 39),
      the careful reader talked him round (34, was 45), the gold-ignorer outwitted him into the toll-pit, resting whole
      on the pit's straw after the rats beat it (36, was 36). And over a drawn hole life (subotegi, the hole;
      results/2026-12-19-*-hole): the careful reader 45, the gold-ignorer 38, the impatient presser 39. What they met
      is filed (OR-8841 to OR-8847). Never human acceptance
    How: with the cold-play bots refreshed (OR-8738): scripts/cold-play.sh on the page where it can run, or the
      runner; scripts/cold-play/judge.sh for the score
    When: M22-beta, World


  @OR-8735
  Scenario: A hundred starts drawn, each the reference game's, in every terrain a first town is written for (OR-8735)
    Spec: test/small/start-census.test.ts
    In: a hundred starts, drawn
    Test: begins in the reference game every time, in every terrain a first town is written for

  Scenario: The terrains a hundred starts begin in, held by a ratchet that only rises (OR-8735)
    Spec: test/small/start-census.test.ts
    In: a hundred starts, drawn
    Test: holds the terrains begun in, never fewer

  Scenario: A start of each terrain: a town's basics, an unusual site, a dungeon in the hex, situations (OR-8735)
    Spec: test/start-census.test.ts
    In: a start of each terrain, begun
    Test: has a town with its basics and an unusual site, a dungeon in the hex, a reason for coming and situations

  Scenario: says why the company is held, and leads first to the talk: Hob talked off the horse goes home
    Spec: test/features/world/the-hole.pin.test.ts
    In: the hole's knot
    Test: says why the company is held, and leads first to the talk: Hob talked off the horse goes home

  Scenario: is tricked where the talk fails: Hob over the ridge, the horse heaved off by a roll each failure eases
    Spec: test/features/world/the-hole.pin.test.ts
    In: the hole's knot
    Test: is tricked where the talk fails: Hob over the ridge, the horse heaved off by a roll each failure eases

  Scenario: bought off with the farm's crock: Hob goes down the lane with it
    Spec: test/features/world/the-hole.pin.test.ts
    In: the hole's knot
    Test: bought off with the farm's crock: Hob goes down the lane with it

  Scenario: met in the yard by the creep, past the dog in its mouth, and fought: Hob sworn to tell the provost
    Spec: test/features/world/the-hole.pin.test.ts
    In: the hole's knot
    Test: met in the yard by the creep, past the dog in its mouth, and fought: Hob sworn to tell the provost

  Scenario: lost to in the yard: Hob takes the drummer back over the ridge
    Spec: test/features/world/the-hole.pin.test.ts
    In: the hole's knot
    Test: lost to in the yard: Hob takes the drummer back over the ridge

  Scenario: is begun by name, never drawn
    Spec: test/features/world/the-hole-opening.pin.test.ts
    In: the hole, opened in the reference country
    Test: is begun by name, never drawn

  Scenario: begins a life in it, asked by name, and is talked out of by its own words
    Spec: test/features/world/the-hole-opening.pin.test.ts
    In: the hole, opened in the reference country
    Test: begins a life in it, asked by name, and is talked out of by its own words

  Scenario: feeds the badger past, and talks Ivor off the prop, or pays him with the old bar where the words fail
    Spec: test/features/world/under-the-fall.pin.test.ts
    In: the knot under the fall
    Test: feeds the badger past, and talks Ivor off the prop, or pays him with the old bar where the words fail

  Scenario: begins a life in it, asked by name in the reference game, and is talked out of it
    Spec: test/features/world/under-the-fall.pin.test.ts
    In: the knot under the fall
    Test: begins a life in it, asked by name in the reference game, and is talked out of it

  Scenario: says why the company is held, and leads first to the talk: the keeper talked round lifts the beam
    Spec: test/features/world/the-undercroft.pin.test.ts
    In: the undercroft's knot
    Test: says why the company is held, and leads first to the talk: the keeper talked round lifts the beam

  Scenario: is answered with the office where the talk fails: the keeper lifts the beam and blesses the company
    Spec: test/features/world/the-undercroft.pin.test.ts
    In: the undercroft's knot
    Test: is answered with the office where the talk fails: the keeper lifts the beam and blesses the company

  Scenario: is left where both fail: out by the old way past the rat in its arch, the keeper come round to in the shrine
    Spec: test/features/world/the-undercroft.pin.test.ts
    In: the undercroft's knot
    Test: is left where both fail: out by the old way past the rat in its arch, the keeper come round to in the shrine

  Scenario: begins a life in it, asked by name, and is talked out of it by its own words
    Spec: test/features/world/the-undercroft-opening.pin.test.ts
    In: the undercroft, opened in the reference country
    Test: begins a life in it, asked by name, and is talked out of it by its own words

  Scenario: begins a life in the ravine, asked by name, and is talked out of it by its own words
    Spec: test/features/world/the-hole-opening.pin.test.ts
    In: the hole, opened in the reference country
    Test: begins a life in the ravine, asked by name, and is talked out of it by its own words

  Scenario: says why the company is held, and leads first to the talk: Teague talked down lets the rope down
    Spec: test/features/world/the-ravine.pin.test.ts
    In: the ravine's knot
    Test: says why the company is held, and leads first to the talk: Teague talked down lets the rope down

  Scenario: is tricked where the talk fails: Teague off the lip, the cut climbed by a roll each failure eases
    Spec: test/features/world/the-ravine.pin.test.ts
    In: the ravine's knot
    Test: is tricked where the talk fails: Teague off the lip, the cut climbed by a roll each failure eases

  Scenario: bought off with the purse from the scree: Teague goes with it
    Spec: test/features/world/the-ravine.pin.test.ts
    In: the ravine's knot
    Test: bought off with the purse from the scree: Teague goes with it

  Scenario: met at the top by the ladder, past the spider on its foot, and fought: Teague sworn to have the copper yet
    Spec: test/features/world/the-ravine.pin.test.ts
    In: the ravine's knot
    Test: met at the top by the ladder, past the spider on its foot, and fought: Teague sworn to have the copper yet

  Scenario: Wenna's knowledge paced: told when the company has grounds, each telling naming its script line (OR-8721)
    Spec: test/opening-players.test.ts
    In: World › Wenna's knowledge, paced
    Test: tells, at each step, only what the company has grounds to hear

  Scenario: has the life say its own reason when Morrow asks: the order's scribe carries the brothers' sealed letter
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: has the life say its own reason when Morrow asks: the order's scribe carries the brothers' sealed letter

  Scenario: The gold under the oubliette's aims leads each aim's own step, Aled cut loose under the aim that says so
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: leads every step by gold on s0, out on his word and round by the water, to Morrow talked round and the release

  Scenario: Each line of the oubliette's yard told once as the company comes up into it, Aled cut loose
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the oubliette's yard, as told
    Test: tells each line of the yard once on arrival, Aled cut loose

  Scenario: tells each line of the yard once on arrival, Aled cut loose
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the oubliette's yard, as told
    Test: tells each line of the yard once on arrival, Aled cut loose

  Scenario: leads from a search to the spider and the ladder without denying the way
    Spec: test/features/world/the-ravine.pin.test.ts
    In: the ravine, staged
    Test: leads from a search to the spider and the ladder without denying the way

  Scenario: has no dog where it was told gone, and no band's parley for Hob beside his own
    Spec: test/features/world/the-hole.pin.test.ts
    In: the hole, staged
    Test: has no dog where it was told gone, and no band's parley for Hob beside his own

  @OR-13436 @P1 @defect
  Scenario: Whoever is met on the road is answered by the answers to them, and by nothing else that is done meanwhile
    Wanted: a gatherer was up a tree with dogs under it, with four ways to help her. Her sister's letter read out of the
      pack first, the four were gone and the letter stood in their place: any act had counted as the answer | the careful
      reader's cold play, 29 December (v3-16, P50 to P52)
    Spec: test/small/opening-question.test.ts
    In: a new game's opening
    Test: waits for its answer while a thing of the pack is seen to
    Status: closed (29 Dec, first-rooms-1229): Focusing.after. An act that leads the company off, or a fight, ends it still
    When: M22-beta, Game

  @OR-13437 @P2 @defect
  Scenario: What a letter says is told on the page it is read from, and not on the page of who reads it
    Wanted: the sister's letter stood on four pages running: the pack's, the sheet's, the pack's again and the road's | the
      careful reader's cold play, 29 December (v3-16, P46 to P49)
    Spec: test/small/exchange-act.test.ts
    In: the act an exchange tells
    Test: is told on the page of whoever carries the thing, in lines, and an act of the place is not
    Status: closed (29 Dec, first-rooms-1229): SheetTold, for the painted page and the Spectrum alike. Read in a place, it is
      told once more as the pack is shut, as whatever was done last is
    When: M22-beta, Game

  @OR-13783 @P1 @direction
  Scenario: An opening is a scene of people who want things
    Wanted: A small set of openings begun in the middle of
      something: what has just happened, what is at stake, people who speak because they want something, disagree or
      hide something, and a demand at once upon who the player is. The talk carries what must be known; the narrator
      claims nothing of anybody's mind | the owner, 30 December (asks/2026-12-30-beta-to-gamma.md, DR-627)
    How: acceptance: three, by the scripts and assembly there are, each played by two callings that are asked for different
      things, and each leaving a consequence, a tie or a debt that later play reads; what the scripts could not say is
      filed as what is missing
    Status: open (30 Dec)
    When: M22-beta, World

  Scenario: offers the torch carried beside it, where what is carried is in play
    Spec: test/features/world/the-undercroft.pin.test.ts
    In: the undercroft, staged
    Test: offers the torch carried beside it, where what is carried is in play

  Scenario: offers the torch carried beside it, where what is carried is in play
    Spec: test/features/world/the-hole.pin.test.ts
    In: the hole, staged
    Test: offers the torch carried beside it, where what is carried is in play

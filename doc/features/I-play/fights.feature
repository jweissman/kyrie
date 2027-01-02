# I. Play › Conflict.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Fights that cost

  Scenario: The encyclopedia offers isolated automatic fights
    Spec: test/encyclopedia.test.ts
    In: the Encyclopedia of Imbar
    Test: tries a creature, a legal war band and four thieves from the book without a campaign

  Scenario: in a fight, no blow is offered at the warded one
    Spec: test/features/conflict/out-of-reach.pin.test.ts
    In: Conflict › Out of reach
    Test: in a fight, no blow is offered at the warded one

  Scenario: meets a fight on the golden walk, and it costs the company something past its first round
    Spec: test/features/conflict/fights-cost.pin.test.ts
    In: Conflict › Fights that cost
    Test: meets a fight on the golden walk, and it costs the company something past its first round

  Scenario: costs the company something in most fights that stand: hit in most trials, in nearly every band
    Spec: test/features/conflict/fights-cost.pin.test.ts
    In: Conflict › Fights that cost
    Test: costs the company something in most fights that stand: hit in most trials, in nearly every band

  Scenario: can kill where the company's reckoning says grave or deadly, and is won where it says fair or slight
    Spec: test/features/conflict/fights-cost.pin.test.ts
    In: Conflict › Fights that cost
    Test: can kill where the company's reckoning says grave or deadly, and is won where it says fair or slight

  Scenario: keeps a boss on its feet past the first round
    Spec: test/features/conflict/fights-cost.pin.test.ts
    In: Conflict › Fights that cost
    Test: keeps a boss on its feet past the first round

  Scenario: lets the first barrow's beasts and dead strike a warrior in mail at the SRD's rate, none one blow in twenty
    Spec: test/features/conflict/natural-blows.pin.test.ts
    In: Conflict › Fights that cost
    Test: lets the first barrow's beasts and dead strike a warrior in mail at the SRD's rate, none one blow in twenty

  Scenario: keeps a person of no calling to the blows its scores give it
    Spec: test/features/conflict/natural-blows.pin.test.ts
    In: Conflict › Fights that cost
    Test: keeps a person of no calling to the blows its scores give it

  @OR-7545 @P1 @requirement
  Scenario: The first dungeon's bands are a match for the company that comes, so a careful expedition is hurt
    Wanted: The reference expedition (the cold round RL1's play, s0, a warrior with the two warriors the barrow and the
      road offer) comes below 60% of the life's hit points at least once and nobody dies; the miss streaks shorter.
      Measured 5 December (scripts/fight-reading.ts): ten fights, the life's low 89%, foes landing 6 blows in 30; the
      barrow's dwellers are written for a company of one (DeepPacing, Parties company 1) and met by three warriors
      who draw each band out and wait for it (ready: +10 initiative), so the band is mostly dead before it swings. A
      lone delver at its own 13 hit points (scripts/quantity/delver.ts) falls in the same barrow, before and after.
    Status: open (5 Dec)
    How: a band's strength read against the company at the fight's start (its challenge against the company's
      levels, the forecast seeing it through Battle.encounter), not the generator's company of one; then the pin over
      fight-reading's replay, in the nightly lane (26 s)
      The world gate's `forced` (expeditions of five sent back hurt, or lost) read over several nights and given a band
      with it, and a warrior's three expeditions sent home hurt at least once (OR-7536)
    When: M22-beta, Game

  Scenario: are two in every life, and each leaves something the world keeps beyond the experience it gave
    Spec: test/first-fights.test.ts
    In: the first fights of the reference loop
    Test: are two in every life, and each leaves something the world keeps beyond the experience it gave

  Scenario: a fight won costs something kept after it (wounds, a spell spent) and changes what follows
    Wanted: a fight won costs something kept after it (wounds, a spell spent) and changes what follows
    Toward: test/features/conflict/combat-and-stakes.pin.test.ts (Conflict › Combat with outcomes, costs and
      consequences: it.todo)

  Scenario: says a fight a first-level warrior cannot win is grave before it starts, and never says less
    Spec: test/features/conflict/fights-foretold.pin.test.ts
    In: Conflict › Fights foretold
    Test: says a fight a first-level warrior cannot win is grave before it starts, and never says less

  Scenario: says a fight a first-level mage cannot win is grave before it starts, and never says less
    Spec: test/features/conflict/fights-foretold.pin.test.ts
    In: Conflict › Fights foretold
    Test: says a fight a first-level mage cannot win is grave before it starts, and never says less

  Scenario: says a fight a first-level thief cannot win is grave before it starts, and never says less
    Spec: test/features/conflict/fights-foretold.pin.test.ts
    In: Conflict › Fights foretold
    Test: says a fight a first-level thief cannot win is grave before it starts, and never says less

  Scenario: does not tell five rats as able to bring down a warrior they cannot bite through
    Spec: test/features/conflict/small-fights.pin.test.ts
    In: Conflict › Small fights said truly and settled quickly
    Test: does not tell five rats as able to bring down a warrior they cannot bite through

  Scenario: has a band of rats lose heart, and is over sooner for it
    Spec: test/features/conflict/small-fights.pin.test.ts
    In: Conflict › Small fights said truly and settled quickly
    Test: has a band of rats lose heart, and is over sooner for it

  Scenario: says after three rounds that the blows barely bite the banshees, and offers the way out beside the blow
    Spec: test/features/conflict/fights-turn.pin.test.ts
    In: Conflict › A fight blows cannot win has a turn in it
    Test: says after three rounds that the blows barely bite the banshees, and offers the way out beside the blow

  Scenario: counts a blow missed where it was likelier to miss as one that does not bite (OR-1971: cold round F6)
    Spec: test/features/conflict/fights-turn.pin.test.ts
    In: Conflict › A fight blows cannot win has a turn in it
    Test: counts a blow missed where it was likelier to miss as one that does not bite (OR-1971: cold round F6)

  Scenario: says nothing of it where the blows bite (zombies), nor before the third round
    Spec: test/features/conflict/fights-turn.pin.test.ts
    In: Conflict › A fight blows cannot win has a turn in it
    Test: says nothing of it where the blows bite (zombies), nor before the third round

  Scenario: says by the third round that the blows barely bite, with Flee among the ways out, as the page frames it
    Spec: test/features/conflict/the-banshees-turn.pin.test.ts
    In: Conflict › The banshees' fight turns
    Test: says by the third round that the blows barely bite, with Flee among the ways out, as the page frames it

  Scenario: stops pressing on at the turn, once, and goes on when pressed on again
    Spec: test/features/conflict/the-banshees-turn.pin.test.ts
    In: Conflict › The banshees' fight turns
    Test: stops pressing on at the turn, once, and goes on when pressed on again

  Scenario: offers words to the bands that would hear them, each at a turn it gives, and none to a band that comes at once
    Spec: test/features/conflict/words-before-blows.pin.test.ts
    In: Conflict › Words before blows
    Test: offers words to the bands that would hear them, each at a turn it gives, and none to a band that comes at
      once

  Scenario: says a parley whose failure is a fight that could end a lone thief is one, asks, and leads the way back
    Spec: test/features/conflict/words-at-a-cost.pin.test.ts
    In: Conflict › Words that could cost a life
    Test: says a parley whose failure is a fight that could end a lone thief is one, asks, and leads the way back

  Scenario: tells a lone mage, by the sound of it, that what she would draw out could end her, and leads her neither in nor at it
    Spec: test/features/conflict/words-at-a-cost.pin.test.ts
    In: Conflict › Words that could cost a life
    Test: tells a lone mage, by the sound of it, that what she would draw out could end her, and leads her neither in
      nor at it

  @OR-13194 @P1 @defect
  Scenario: Words at a toss are not led before a fight the company should win
    Wanted: Words to a band whose failure is a fight are led first, and gold, only where they are likely to come off. s4's
      thief, three beside her, was led to ask the goblins of the adit to let her by, at an even chance and one try, over
      the blow at a band the company should beat | batch 3's CI, 28 December
    Spec: test/small/words-at-a-toss.test.ts
    In: words at a toss, whose failure is a fight
    Test: come after the blow at a band the company should beat, and are never the aim's gold
    Status: closed (28 Dec, goblins-1231): such words stand after the blow, as the player's to choose, unless the aim
      followed waits on what they win; an act that answers a warning safely is never one of them
    When: M22-beta, Game

  Scenario: lets a thief steal through the forecourt past the dead of the mound, and not a warrior
    Spec: test/features/conflict/going-in-unseen.pin.test.ts
    In: Conflict › Going in unseen
    Test: lets a thief steal through the forecourt past the dead of the mound, and not a warrior

  Scenario: unseen, comes out by the far way with no fight, the dead still where they stood
    Spec: test/features/conflict/going-in-unseen.pin.test.ts
    In: Conflict › Going in unseen
    Test: unseen, comes out by the far way with no fight, the dead still where they stood

  Scenario: seen, is in the forecourt, and the dead fall on it
    Spec: test/features/conflict/going-in-unseen.pin.test.ts
    In: Conflict › Going in unseen
    Test: seen, is in the forecourt, and the dead fall on it

  Scenario: lands within the fist's 1d2 and the Strength behind it, and stuns no one by its kind
    Spec: test/features/conflict/bare-hands.pin.test.ts
    In: Conflict › A bare hand's blow
    Test: lands within the fist's 1d2 and the Strength behind it, and stuns no one by its kind

  Scenario: tells the rounds in order, each said once where it begins, and what came since the company acted as new
    Spec: test/small/fight-rounds-told.test.ts
    In: a fight told round by round
    Test: tells the rounds in order, each said once where it begins, and what came since the company acted as new

  Scenario: is the engine's word, and the page draws the company by its cards and the rounds as one log
    Spec: test/small/fight-field.test.ts
    In: the fight laid out as a field
    Test: is the engine's word, and the page draws the company by its cards and the rounds as one log

  Scenario: shakes the field once for a heavy blow the company took, keyed by that blow, and for nothing else
    Spec: test/small/fight-field.test.ts
    In: the fight laid out as a field
    Test: shakes the field once for a heavy blow the company took, keyed by that blow, and for nothing else

  Scenario: say the onslaught once where the act that drew it out ends on it
    Spec: test/small/fight-onslaught-once.test.ts
    In: the fight's opening lines
    Test: say the onslaught once where the act that drew it out ends on it

  Scenario: is held on the frame that ended it, and not told again by a command of the focus
    Spec: test/small/fight-over-stays-over.test.ts
    In: a fight that is over
    Test: is held on the frame that ended it, and not told again by a command of the focus

  Scenario: is drawn by it on its card where the registry gives a face, and lettered where it gives none
    Spec: test/small/fight-foe-plates.test.ts
    In: a foe's plate on its card
    Test: is drawn where the registry gives it a face, and lettered where it gives none

  Scenario: is hidden by no rule of the fight's stylesheets
    Spec: test/small/fight-foe-plates.test.ts
    In: a foe's plate on its card
    Test: is hidden by no rule of the fight's stylesheets

  Scenario: is said of no foe once the fight is over
    Spec: test/small/fight-over-no-intent.test.ts
    In: a foe's intent
    Test: is said of no foe once the fight is over

  @CP-19 @P1 @requirement
  Scenario: Split from CP-18
    Wanted: Split from CP-18: the first hour's fights on the representative route (the content thread's 3x to 10x,
      more combat in the first fifteen minutes): the warrior's route now has one, the gate-well's conger by night
    Status: open (20 Nov)
    When: M22, lead

  @R10-01 @P1 @direction @deferred
  Scenario: Combat as a mode of the scene (amendment 6 E, amendment 7 (1))
    Wanted: Combat as a mode of the scene (amendment 6 E, amendment 7 (1)): the fight is still its own page; no
      tactical foreground (attack, the abilities and spells that apply, a manoeuvre, a retreat), no passage from
      exploration to threat, parley, fight and aftermath within the scene
    Status: deferred (19 Nov, re-triaged)
    How: M23 candidate: combat as a mode of the scene is a redesign of the fight (planning-report §5's visual
      redesign); the owner's 18 Nov fight notes (OR-115, OR-116) work within its own page. Was: deferred (19 Nov,
      audit): to M23: combat as a mode of the scene is a redesign the M22 plan keeps out (visual redesign,
      planning-report §5); the owner's 18 Nov notes on the fight (OR-115's cards, OR-116's unfolding acts) work within
      its own page
    When: M21, aesthetic

  @OR-1077 @P2 @direction
  Scenario: The lenses' rail carries into a fight (the owner
    Wanted: The lenses' rail carries into a fight (the owner: "we could retain some of our idioms into combat; we
      could at least explore having the lenses rail carry over"): the map disabled in a fight, every other lens kept
      where it bears on the fight; Move toward environmental interactions, movement in the space and, later,
      formations, all abstract (no grid) | the owner, 26 November (on combat, after the playtest)
    Status: open (26 Nov)
    How: a direction for the combat stream; acceptance when commissioned: a fight's page shows the rail, the map's
      lens unavailable, each other lens reading the fight
    When: M22-beta, Game

  @OR-1078 @P2 @direction
  Scenario: Perception in a fight (the owner)
    Wanted: Perception in a fight (the owner): a Scan of the foes and the ground, keensense, divination, ranked up out
      of the spell and ability tree when a fight is on, so that what the company can learn about its foes is one
      choice away | the owner, 26 November (on combat, after the playtest)
    Status: open (26 Nov)
    How: a direction for the combat stream; acceptance when commissioned: in a fight a perception act is among the
      first choices where the company has one, and what it learns changes what the page tells of the foes (their
      telegraphs, their weakness)
    When: M22-beta, Game

  @OR-1079 @P2 @direction
  Scenario: A fight's choices ranked, and the gold its best move (the owner)
    Wanted: A fight's choices ranked, and the gold its best move (the owner): the fixed tree becomes the secondary
      instrument; the top four are ranked heuristically, and gold, if it can be solved for, is the best (or least bad)
      tactical move by its outcomes over a short simulation (ten turns), which would push the rules toward purity |
      the owner, 26 November (on combat, after the playtest)
    Status: open (26 Nov)
    How: a direction; first a measure of what a ten-turn rollout of each top choice costs under the rules as they are
      (Battle's simulation, headless), then the ranking, then gold only if it is cheap and honest (a pip has a
      witness: the simulation's outcome)
    When: M22-beta, Instruments

  @OR-1220 @P2 @requirement
  Scenario: A thing thrown in a fight lets nothing loose
    Wanted: A thing thrown in a fight lets nothing loose: Exposure reads the abilities used (Content.abilities), not a
      thing's use (`item-oil_firebomb`, ItemCatalog.used), so an oil firebomb thrown among the wrapped dead puts
      nothing there to the flame, where a torch held to it and a Fire Bolt do (OR-1100); reading it from
      src/campaign/exposure.ts adds an import within the folders' cycle (src/campaign → src/item-catalog) | the
      abilities builder, slice 2, 26 November
    Status: open (26 Nov)
    How: a thing's use read through a port or an edge outside the cycle; acceptance: a firebomb thrown in the
      embalmers' room burns the linen
    When: M22-beta, Instruments

  @OR-1434 @P2 @requirement
  Scenario: The fight's first frame says what was seen of the foe before, and offers the place's own means…
    Wanted: The fight's first frame says what was seen of the foe before, and offers the place's own means and
      preparation where the world allows them, as OR-1391 asks; the standing, the way out, what a skill tells and
      words before blows are in (OR-1430 to OR-1433) | the Game builder, 27 November (split from OR-1433)
    Status: open (27 Nov)
    How: a requirement
    When: M22-beta, Game

  @OR-1780 @P2 @requirement
  Scenario: A press on an enemy's card is no attack
    Wanted: A press on an enemy's card is no attack: the fight's cards carry no engine row, so a player who presses
      the foe they mean to strike is shown the foe, and must find Attack among the hand's rows and then the foe again
      (split from OR-181) | OR-181, 21 Nov
    Status: open (27 Nov)
    How: wanted, an engine row the card carries (the page invents no controls), its act the plain attack on that foe;
      acceptance: a pin that pressing a foe's card offers and takes that attack
    When: M22-beta, Game

  @OR-2432 @P2 @requirement
  Scenario: Striking first from hiding, and stealth met on s0
    Wanted: Striking first from hiding, and stealth met on s0: the barrow's one savage band in its first level, the
      dead of the mound, keeps the robbers' camp, a dead end, so stealing through (OR-2095) comes up only where they
      have wandered into a room with a way on; on the honest thief's sixty moves on s0 it was never offered. A company
      with stealth has no way to come on a band unseen and strike first (the SRD's surprise: the surprised lose their
      first turn) | OR-2095's remainder, 29 November
    Status: open (29 Nov)
    How: a requirement: a company with stealth may steal in on a band in a room beside it (Stealth against its watch,
      as stealing through is), and fight it with the band surprised for the first round, held by a fragment on the
      inhabitants' horizon; on s0 the honest thief meets the act in the barrow's first level
    When: M22-beta, Game

  @OR-1207 @P3 @direction
  Scenario: Spells that share DNA
    Wanted: Spells that share DNA: abilities as effect sentences are made of clauses, and knowing a spell's clauses
      brings its neighbours within reach, so learning is a graph the world teaches | the owner, 26 November
      (doc/design/direction-2026-11-26-transformations.md (archived: docs-prune-2026-12-28))
    Status: open (26 Nov)
    How: a direction, after OR-1105's round trip makes every ability a sentence
    When: M22-beta, Game

  @OR-1952 @P3 @requirement
  Scenario: Two bands to draw out of one room, neither of them the deep's newcomers, would still be two…
    Wanted: Two bands to draw out of one room, neither of them the deep's newcomers, would still be two acts of the
      same words, and the page would refuse to draw (OR-1950's remainder): draw_out names the room, never who is drawn
      | OR-1950
    Status: open (28 Nov)
    How: acceptance: one act draws out what is in a room whoever is there (all of it, or the first by a stated order),
      held by a fragment with two such bands; or no world places two drawable bands in one room, held by a census
    When: M22-beta, Instruments

  @OR-2159 @P3 @direction
  Scenario: Who chooses an act
    Wanted: Who chooses an act: every act records its author (who chose it) and its actor (whose body performs it),
      and persuasion, charm, domination, confusion (chance the author, keyed by identity), fear, raising the dead and
      possession are changes to one vocabulary, chooses(author, body) and allegiance(body, side), which narration,
      consequences, the Atlas and alignment read | the owner, 28 November, evening
      (doc/design/direction-2026-11-28-two-kyrs.md, Mercy's proving cases)
    Status: open (28 Nov)
    How: a direction, after the command census (OR-2157)
    When: M22-gamma, Instruments

  @OR-2623 @P2 @direction
  Scenario: Sizes beyond the peoples
    Wanted: Sizes beyond the peoples: no creature of the bestiary has a size (a giant's reach, a rat's smallness, the
      size variations runt and great not read as a size), and a side's front does not keep its rear from a blow in
      hand (built with OR-2622 and withdrawn: with no sizes a dragon could not reach the mage), nor does size move an
      attack roll (the SRD's ±1, left out: with it the reference game's goblin chief beat its warrior) | OR-2622's
      closing, 29 November (lizardfolk-1129)
    Status: open (29 Nov)
    How: acceptance: a species' size in its record read as a person's is (its reach, its armour class); then the front
      screening its rear and size's ±1 on attack, the world gate's combat fairness within its band and the reference
      walks mended to prove what they proved
    When: M23, rules

  @OR-2631 @P3 @direction
  Scenario: The high ground taken by the other side, and for melee alone
    Wanted: The high ground taken by the other side, and for melee alone: the tactics never take it (the player
      alone does), its +1 falls on every blow where the SRD's is a melee attack's, and a bank, a ledge or a dais that
      is no way's end gives none | OR-2630's closing, 29 November (lizardfolk-1129)
    Status: open (29 Nov)
    How: acceptance: a foe that can take the height takes it where it would win by it, the world gate's fairness within
      its band; the bonus to melee alone; a place's own feature (a dais) read as a height
    When: M23, rules

  @CB-06 @P2 @requirement
  Scenario: The Gaffer alone on his ledge dies in a round or without a choice
    Wanted: The Gaffer alone on his ledge dies in a round or without a choice
    Status: open (19 Nov, audit): a balance question, unmeasured since 11 Nov: the Gaffer alone on his ledge fought as
      novice-viability fights the bands (rounds lasted, choices had), then made to last or kept as one
    Sources: E52 (remainder), R4-F top1
    Note: moved from the buglist (29 Nov, map-1129): 29 Nov, map-1129: a balance question, unmeasured, as its status
      says: a fight's tuning to decide, not a claimed contract broken
    When: M22 (a balance question, after the challenge table's re-measure decided for M22), rules

  @CB-27 @P2 @requirement
  Scenario: The Bound Howe's camp is beyond a drawn company of four at the fourth level since the spell draw…
    Wanted: The Bound Howe's camp is beyond a drawn company of four at the fourth level since the spell draw by rank
      (SR-01, case 11): the crew downs all four, where the same four had won with fewer than three downed. Its drawn
      cleric no longer knows Entangle and Confuse. At the fifth level the foreman falls and no one is downed.
      test/bound-howe now fights it at the fifth; test/bound-howe-week-people has the crew suffer the company while it
      pays the boy. A balance question: how much a fight in a site should rest on which spells a drawn caster happens
      to know
    Status: open (19 Nov, audit): a balance question: how much a site's fight should rest on which spells a drawn
      caster knows (the Bound Howe's camp beyond four drawn at the fourth level since the spell draw by rank;
      test/bound-howe fights it at the fifth)
    Note: moved from the buglist (29 Nov, map-1129): 29 Nov, map-1129: a balance question (how much a site's fight
      should rest on a drawn caster's spells), as its status says
    When: M22, rules

  @CB-16 @P3 @requirement
  Scenario: Locks open with no visible roll or tension
    Wanted: Locks open with no visible roll or tension
    Status: open (19 Nov, audit): still so in the templates: a lock is opened by a Change "needing lockwork" or a
      crowbar (e.g. data/generation/works/tollhouse.kyrt:50–51) with no roll offered or told
    Sources: R6-J top2
    Note: moved from the buglist (29 Nov, map-1129): 29 Nov, map-1129: a lock's roll and tension wanted in the
      templates: a design request, no contract broken
    When: M21, rules

  @OR-3304 @P2
  Scenario: A wound-up blow answered
    Spec: test/small/heavy-blow.test.ts
    In: a heavy blow
    Test: is gathered by one of a band at a time, and leaves you one turn to answer it
    Status: closed (28 Dec: a guard turns it and leaves the striker open, a quarter of its strength breaks it; the
      study's share is OR-11030)

  @OR-11032 @P2
  Scenario: A guard turns a heavy blow
    Spec: test/small/heavy-blow.test.ts
    In: a heavy blow
    Test: is turned by a guard, which leaves the striker open on your next turn
    Status: closed (28 Dec: split from OR-3304)

  @OR-11142 @P2 @requirement
  Scenario: A foe calls for help, and the company may stop it
    Spec: test/small/foe-calls.test.ts
    In: a foe that calls for help
    Test: is lost to a blow that takes a quarter of its strength, and nobody comes
    Status: closed (25 Dec): a band's chief (the goblin chief, the robbers' captain, an outlaws' captain), a wolf, a
      hyena or a vampire, where two at least stand with it and its side is the fewer, gathers a call as a round opens,
      and one of its own (the vampire's, a wolf) comes as the next does, once in a fight; it is broken as a heavy blow
      is, and no guard answers it. Any other time it gathers a blow, as crocodiles, eels and the great cats do: one
      alone that called was struck, as it would have been anyway | DR-401: what a fight asks; scripts/fight-asks.ts
      reads it | how hard the wild is, as read then (wolves, then cats, won by plain blows / by the game's tactics): a
      leap does its bite and 2d6 + 5 besides (1d6 + 2 before), 54/94 and 58/93. Two ways to make good play lose more
      were read and not made, since a guard turns the whole blow (DR-386, kept by the lead): a guard that takes half,
      54/90 and 58/90; a smaller opening left by the striker a guard met (4 easier to hit, and no weaker to harm),
      55/88 and 58/93

  Scenario: A beast gathers no blow at prey too small for it
    Spec: test/small/heavy-blow.test.ts
    In: a heavy blow
    Test: is gathered by no beast at one so frail that two of its bites would bring them down, and by the dead at anyone
    Status: closed (25 Dec): a wolf that gathered itself to leap at a thief of seven hit points gave her the turn, so
      that packs were beaten by her alone the oftener for it (test/lone-thief-bands). Chiefs and the dead gather at
      anyone, so that the smallest has something to answer too
    Sources: OR-11142

  @OR-11143 @P2 @requirement
  Scenario: One of a band stands in front of another that gathers a blow
    Spec: test/small/foe-guards.test.ts
    In: one who stands in front of another that gathers
    Test: is found by a blow aimed at the other
    Status: closed (25 Dec): of a band that can guard (an outlaws' den, the king's men), the stoutest means as the round
      opens to stand in front of whoever gathers, and says so; from its turn to its next what is aimed at the one behind
      finds it, unless it falls on more than one or the guard cannot act; the row says whom a blow would meet | DR-401

  @OR-11148 @P2
  Scenario: A heavy blow already answered is not said to bring anyone down
    Spec: test/small/foe-guards.test.ts
    In: one of the company braced for a heavy blow
    Test: is not said to be about to fall to it
    Status: closed (25 Dec): "That could bring Dain down" stood under a swing Dain was on guard against; and the
      company's tactics no longer send another in front of one who is braced, on whom the swing had fallen whole

  @OR-11144 @P2 @requirement
  Scenario: A heavy blow is broken by the company together
    Spec: test/small/heavy-blow.test.ts
    In: a heavy blow
    Test: is broken by harm that comes to a quarter of its striker's strength, by one blow or by several
    Status: closed (25 Dec): the harm since it began adds up; a quarter by one act alone was past any of a first-level
      company against the robbers' captain, so that his rows had nothing to offer against it

  @OR-11033 @P2
  Scenario: What answers a heavy blow stands among the four rows on that turn
    Spec: test/small/heavy-blow.test.ts
    In: a heavy blow
    Test: raises what answers it among the four rows for that turn alone, with what it does
    Status: closed (28 Dec: split from OR-3304)

  @OR-11030 @P2 @requirement
  Scenario: In a grave fight, how you fight decides more than the dice
    Wanted: Fight by fight on the same dice, the best play and the plain blow end a hard or grave fight differently more
      often than the best play does on the next dice | the combat study, 29 November; split from OR-3304
    Status: open (28 Dec): over s0's deep, 16 trials a band, hard fights are at 41% against luck's 48% (21% against 47%
      before), grave ones at 52% against 69% (33% against 61%). What is left is in fights of one or two turns, where
      three or four foes each strike an ordinary blow and one lucky hit fells anyone
    How: scripts/fight-study.ts --trials 16
    When: M22-beta, Game

  @OR-3305 @P2 @requirement
  Scenario: Running is an honest choice
    Wanted: Running is an honest choice: a careful novice who runs at half strength or when warned wins less than one
      who stands in most bands of the reference dungeon (the drinker: 0 of 12 against 11 of 12; the alpha render 0
      against 7), since flight after the moment is an even chance and a failed one a free round for the foe | the
      combat study, 29 November (§3)
    Status: open (29 Nov)
    How: acceptance: the study's careful way fares no worse than the standing one in fair and hard fights, and better
      in grave ones (scripts/fight-study.ts), the odds said on the row as now
    When: M22-beta, Game

  @OR-3306 @P2 @requirement
  Scenario: The choice-mattered share held by the world gate
    Wanted: The choice-mattered share held by the world gate: whether the hand's best and the plain blow end a
      fight differently beyond the dice's own spread (15% of fights against 24% by luck alone, 29 November), and
      the company's hit points lost by encounter, read from the reference dungeon by scripts/fight-study.ts, held as
      quantity measures | the combat study, 29 November
    Status: open (29 Nov)
    How: acceptance: two quantity measures (combat's choice-mattered share and lost-by-encounter quartiles) with
      bands read from CI, the measure's soundness argued in
      doc/design/direction-2026-11-29-combat.md (archived: docs-prune-2026-12-28)
    When: M22-beta, Instruments

  @OR-6124 @P2 @requirement @deferred
  Scenario: One or two combats a game day off the core loop
    Wanted: The world gate's band (OR-6121) reads 2.18 combats a game day over the census walks, above the owner's one
      or two (1 December): the first hours are dense (a1's gold-follower meets 3 in its first 6.6 hours, iscoed's 3 in
      16), the long walks thin (thorn's 4 in 72 hours). Read what each walk's fights are (a road band, a place's, a
      story's) and even the first days out, so that the pooled rate comes within the band without either the dense
      start or the empty road being the whole of it | the meter-1201 builder, 1 December (scripts/quantity/days.ts)
    Status: deferred (28 Dec): overruled: the owner asks for ten times the fights (DR-397, OR-11133), and the band has a floor alone
    When: M22-beta, World

  Scenario: a fight's last blow, told with the harm it did, is said with each fall, its harm alone left to the log
    Spec: test/small/fight-last-blow-told.test.ts
    In: a fight's last blow, told with the harm it did
    Test: is said, with each fall, and only its harm left to the log

  Scenario: reads a build up a ladder of fights the same way every time, and the whole ladder fast
    Spec: test/small/yard.test.ts
    In: the yard
    Test: reads the same build the same way every time, and the whole ladder fast

  Scenario: reads plate as harder to strike and a quicker build as quicker, no lower on the ladder, under any seeds
    Spec: test/small/yard.test.ts
    In: the yard
    Test: reads plate as harder to strike and a quicker build as quicker, no lower on the ladder, under any seeds

  @OR-6305 @P2 @requirement
  Scenario: The yard as an act: try your arms against the storekeeper, and the company read as it is set up
    Wanted: The yard's reading (Yard.read, Sparring.words) asked in play, once fights run fast enough (the owner, 1
      December: the analysis "demands that we run fights extremely quickly to be efficient"): one place's row under
      compactification, the reference town's storekeeper who keeps arms on pegs ("Try your arms against Levan") and a
      town's master-at-arms in its drill-yard; nothing changes but the hour, and asked again in plate it reads the
      company in plate | yard-1201, 1 Dec
    Status: open (1 Dec)
    How: built and proved on yard-1201 then held back: a core action spar(actor, master, site) on a relation
      spars(group), asserted for the reference merchant (src/world/reference-settlement.ts) and every drill master
      (data/generation/town/teachers.kyrt), told by a teller in src/narrative/telling.ts (no Result line, so the
      reading is the told line kept whole); its pin read Levan's reading at s0, unchanged on asking again and changed
      in plate ("Hard to strike"); the ladder about 100 ms headless after the fight work (scripts/quality/fight-timings)
    When: M22-beta, Game

  Scenario: leaves one creature's dice as they were when another is quicker to act, whoever goes first
    Spec: test/small/fight-draws.test.ts
    In: a fight's draws
    Test: leaves the ogre's dice as they were when the warrior is quicker to act, whoever goes first

  @OR-6303 @P2 @direction
  Scenario: A constrained start is a build puzzle: its arena a ladder most builds cannot climb, its share counted
    Wanted: The yard's ladder is a parameter (Yard.read's ladder: a named run of seeded fights); a constrained start
      (the Gladiator first) gets its arena's ladder, scored by the same reading, and a census over the builds creation
      can make shows the share that climb it, held low ("most builds shouldn't be able to solve it": the owner, 1 Dec)
      Archaeology (21 Dec, D06): builds also designed backwards: a remarkable result chosen first, the combination of
      characteristics that makes it possible established, and that build made obtainable through ordinary play | the
      owner's archaeology, 21 December (asks/2026-12-16-archaeology.md, D06).
    Status: open (1 Dec)
    How: a Ladder in data beside the start; a census script over creation's builds (callings × perks × gear), its
      share a ratchet
    When: M22-beta, Game

  @OR-7114 @P2 @direction
  Scenario: A swarm of beasts' fight on a1 read as the dice or a defect
    Wanted: To settle whether a1's long swarm fights are the dice or a defect. The world gate's delver (a lone
      first-level warrior who fights whatever meets it, the reckoning never asked) fought three swarms of beasts in a1's
      first dungeon, the old workings under Lowmouth, of 3, 11 and 10 rounds (median 10, the band three or fewer;
      iscoed 2 2 7, thorn 2), and one other fight there ran 60 rounds, after a fight's draws were keyed by who draws
      them (OR-6302: 1,200 mixed fights kept their distribution). Each of those fights replayed from where it began over
      many fight seeds (a hundred or more) on the keyed dice: if its rounds' median is three or fewer and 10 and 11
      are its tail, the delve's reading is the dice and the band reads a median of too few fights (read it over more);
      if the median is long, a swarm is not losing heart at the first of it to fall as OR-1855 and OR-1864 say (the
      morale draw, the rout), and that is a defect to file with its fight | the world gate over reckon-1202, 2
      December (scripts/quantity/delver.ts a1 --trace)
    Spec: test/small/quantity-days.test.ts
    In: a life's days, read by the world gate
    Test: reads a swarm's rounds as each fight's median over its draws, not the one throw the delve fought (OR-7114)
    Status: closed (r5). Nightly 50756729877, job 156626036888. The swarm medians held at 3, 3 and 3 against the ceiling of 3. · before: open (21 Dec, gate-1221): settled by replay: each swarm fight played out from where it began over
      keyed draws (DangerSense.rounds), a1's rats at the head of the winze are 3 rounds at the median of 101, 401 and
      1,001 draws (4 at 200 under other keys: at the line), 11 their tail; the bats 3; iscoed's 3 and 3, thorn's 2
      and 3. The dice, then, and the band had read one throw: the gate now reads each swarm's median over 101 draws
      (scripts/quantity/delver.ts swarm, test/small/quantity-days.test.ts), 3 (3 / 3 / 3). What keeps the rats at
      the line is the warrior's Second Wind, back every turn, a blow given up three times in the 11-round fight
      (OR-9341: without it 3 in 142 of 200, the bats 2); to close once CI's quantity reads the band held · before:
      open (19 Dec, night-1219): the world gate's swarm band red on it every night; on the night's dispatch
      over main (49675242308) a1's delve fought two swarms, of 3 and 11 rounds (each delve's median the upper of two),
      iscoed 2 and 3, thorn 2 and 3; still to be replayed over many fight seeds; no band moved · before: open (2 Dec)
    When: M22-beta, Game

  @OR-7522 @P2 @requirement
  Scenario: A fight won by reasoning, not damage: the library's books, animated, talked down
    Wanted: The owner's fourth encounter (4 December): a spell has animated every book in the region's city's
      library, and they attack patrons; they are too valuable to destroy and must be reasoned with. The
      settled-encounter table draws it (library) and writes nothing until it is built
    Status: open (5 Dec)
    How: waits on a fight whose foes are beaten by argument (a persuasion or lore check as a fight's move that
      lowers a foe's resolve until it yields, with damage that costs the company something it values: a book
      destroyed is a loss written to the world), and a library in the region's city; then an afoot.kyrt group
      `library`, with a fragment spec that wins the fight with no book destroyed
    When: M22-beta, Game

  Scenario: calls each of a band by its kind, and numbers them only where one is picked out
    Spec: test/features/conflict/foes-by-kind.pin.test.ts
    In: Conflict › Foes by their kind
    Test: calls each of a band by its kind, and numbers them only where one is picked out

  @OR-11490 @P1 @requirement
  Scenario: have each one name from the first round, on the card, as a target, as whom another guards and in the order
    Spec: test/small/alike-foes.test.ts
    In: foes of one kind
    Test: have each one name from the first round, on the card, as a target, as whom another guards and in the order
    Sources: OR-11490 (the impatient presser of 24 December, P100: "Which beetle? Neither the list ('Beetle 1',
      'Beetle 2') nor the picture says"; the sheets of 25 December, "The revenant" three times over and one standing
      before "the revenant"). The owner's ruling of 4 December (OR-7456) stands: a number is given only where one of
      several is picked out, and the telling neither numbers nor counts them
    Status: closed (25 Dec)

  Scenario: keep them when one of them has gone
    Spec: test/small/alike-foes.test.ts
    In: foes of one kind
    Test: keep them when one of them has gone
    Sources: OR-11490

  Scenario: are told of as one and another, of two and of more
    Spec: test/small/alike-foes.test.ts
    In: foes of one kind
    Test: are told of as one and another, of two and of more
    Sources: OR-11490, OR-10871, OR-7456

  Scenario: is a sword and the round in words, and the fight page draws no red of its own
    Spec: test/features/conflict/fight-head.pin.test.ts
    In: Conflict › The fight's head
    Test: is a sword and the round in words, and the fight page draws no red of its own

  Scenario: draws its newest lines once on a phone: in Fresh, and not again in the log
    Spec: test/small/fight-fresh-once.test.ts
    In: a fight told once on a phone
    Test: draws its newest lines once: in Fresh, and not again in the log
    Sources: OR-8004 (cold play impatient-presser-1, 7 Dec: "Combat log lines printed twice"); contact sheet of the
      fight walk (KYRIE_FIGHT_BLOWS=1, 1x1 and 2x3) at 1280x800 and 390x844, before and after

  Scenario: heads the page with the round and the place alone, the round in the words the telling says it in
    Spec: test/small/fight-head-one-line.test.ts
    In: the fight page's head, one line (OR-8024)
    Test: heads the page with the round and the place alone, the round in the words the telling says it in
    Sources: OR-8024 (the owner's play, 8 December: "the top rail is chaos"); the combat design of 8 December, section
      3's six page fixes; contact sheet of the fight walk (KYRIE_FIGHT_BLOWS=1, 1x1 and 2x3) at 1280x800 and 390x844,
      before and after

  Scenario: keeps the heading's height, and scrolls Fresh within the turn's fixed region, no line of it cut
    Spec: test/small/fight-fresh-scrolls.test.ts
    In: the newest lines in the turn's own room, never under the telling's heading
    Test: keeps the heading's height, and scrolls Fresh within the turn's fixed region, no line of it cut
    Sources: the lead, 8 December (nothing floats over text: at 390 by 844 the telling's heading had stood over five
      lines of Fresh after the banshees' first round); the fight walk's sheets measure every blow (FightFit), 1280x800
      and 390x844, before and after

  @OR-7739 @P2 @direction
  Scenario: Asperity: tactics and terrain in a fight
    Wanted: "Combat unsatisfying, partly challengelessness and zero asperity": tactics and terrain that make a fight's
      choices matter | the owner, 5 December
    Status: open (7 Dec, register-1207)
    How: after the danger and match work (OR-7545)
    When: M23, Game

  @OR-7942 @P1 @direction
  Scenario: A fight with energy: sound and pacing
    Wanted: Combat needs energy: dynamism, pacing and sound, dramatic strings in mono and a pulsing synth bass in the
      Spectrum (procgen) | the owner, 7 December (asks: combat and build)
    Status: open (7 Dec)
    When: M22-beta, Game

  @OR-7943 @P1 @requirement
  Scenario: A dangerous new situation in a fight is unmistakably real
    Wanted: When a fire is started, a golem summoned, backup called or the pack falls on one for massive damage, it is
      shown that it happened: a beat, a line, the state on the page, legible risks and likely actions | the owner, 7
      December
    Status: open (7 Dec)
    When: M22-beta, Game

  @OR-7944 @P2 @direction
  Scenario: Fights beyond pure battle space
    Wanted: Dexterity challenges and environmental interactions in a fight, a few situation kinds modelled explicitly
      (fire, collapse, reinforcements, a hazard to use) | the owner, 7 December
    Status: open (7 Dec)
    When: M22-beta, Game

  @OR-7945 @P2 @direction
  Scenario: Each effect's victory points measured by the simulation
    Wanted: The win-point delta of each skill, item, spell, ability, perk and effect estimated by the simulation (the
      sparring analysis), a census grouping each with its real strength, for broad balancing | the owner, 7 December
      Archaeology (21 Dec, B12): the census over thousands of legal combatants and parties, the exceptional
      combinations among them, says which abilities matter, which choices are dominated, which reactions are
      pathological, the time to resolution and the different routes to victory | the owner's archaeology, 21 December
      (asks/2026-12-16-archaeology.md, B12).
    Status: open (7 Dec)
    When: M22-beta, Game

  @OR-7954 @P2 @direction
  Scenario: Command combat for nobles: quasi-realtime with maneuvers
    Wanted: For aristocrats and princes a fight feels different though mechanically the same: action points refill and
      individuals act in quasi-realtime, the player triggers maneuvers and casts freely while it runs, a laid-back
      autobattler fit for structured fights between regiments; groups of 8 named, given uniform orders, upgraded as a
      company with command points | the owner, 7 December
    Status: open (7 Dec)
    When: M22-beta, Game

  @OR-7955 @P3 @direction
  Scenario: The combat engine's other conflicts
    Wanted: The combat engine used for other conflicts: social combat (corporate, interpersonal), ship-to-ship,
      regiment-scale, duels and brawls | the owner, 7 December
      Again, 25 December (asks/2026-12-25-rehearsal-and-ensemble.md, §8): argument and debate, espionage, trade, ships, regiments and powers share who
      takes part, what they intend, opposition, commitments, costs, progress and an end, and not hit points, harm or
      rounds. A small common lifecycle with rules of each domain's own, found by way of practice without killing
      (OR-11609) and a company's fights (OR-11610), and not built ahead of them.
    Status: open (7 Dec)
    When: M22-beta, Game

  @OR-8025 @P1 @direction
  Scenario: Combat rethought, a design before the page
    Wanted: A design for the fight before another page is built: JRPG clarity (clear indications, little hidden); a
      play button (autobattle) that plays the fight on while showing plainly what happens, the player free to take a
      turn back; a pacing of action meters that count down and points built up in the fight spent on what is done (a
      spell two, for its concentration); the page's head coherent (OR-8024). Measured against the reference loop's
      fights and proved on the yard first | the owner's play, 8 December: "Combat is still really underwhelming … it
      needs a full rethinking … we need a clearer design" (asks/2026-12-08-play-notes.md (archived: docs-decisions-2026-12-28))
      Archaeology (21 Dec, B03): after a meaningful opening decision the fight may be committed to: its autoplay obeys
      the same mechanics, dangers and costs as a fight played by hand, and stops at a consequential change | the
      owner's archaeology, 21 December (asks/2026-12-16-archaeology.md, B03).
    Status: open (8 Dec). B03 is met by "Fight on" (OR-10893, 28 Dec: FightPace, PressOn). A design proposed
      (doc/design/proposal-2026-12-08-combat.md (archived: docs-prune-2026-12-28)); its direction-level choices are the
      owner's
    When: M22-beta, Game

  Scenario: offers to fight on once the company has made its opening choice, whatever the foes have done (OR-10893)
    Spec: test/small/fight-pace.test.ts
    In: the fight's pace
    Test: offers to fight on once the company has made its opening choice, whatever the foes have done (OR-10893)

  Scenario: Globe of Invulnerability and Aegis of Faith are executable
    Spec: test/features/conflict/out-of-reach.pin.test.ts
    In: Conflict › Out of reach
    Test: Globe of Invulnerability and Aegis of Faith are executable

  Scenario: the warded is no one a foe can aim at, nor caught with the rest; it can still aim at itself
    Spec: test/features/conflict/out-of-reach.pin.test.ts
    In: Conflict › Out of reach
    Test: the warded is no one a foe can aim at, nor caught with the rest; it can still aim at itself

  @OR-8130 @P3 @requirement @deferred
  Scenario: The SRD migration picked up again, and Orsino's orphans passed over
    Wanted: The SRD migration by proof slices again (a row migrates when the player can meet its defining behaviour), and a last
      pass over data/catalog/orsino for content no proof slice carries, each listed with what would prove it; no
      catalogue import | the owner, 9 December (asks/2026-12-09-living-hex.md (archived: docs-decisions-2026-12-28);
      doc/design/proposal-2026-12-09-living-hex.md (archived: docs-prune-2026-12-28))
    Status: deferred (17 Dec, the sprint's close-out: held for later sprints at its open, after OR-8129's combat)

  @OR-8171 @P1 @requirement
  Scenario: One beat of a fight made legible, and the rounds that change nothing kept short
    Wanted: The yard against Morrow (the open-ended playthrough, 8 December): several rounds of misses and full bars,
      only attack names varying, until Charge stunned him. Before a fight, the decisive thing said in physical terms
      (a lane to charge, a stance, a limb, cover, a companion's part); during it, the page leads with what changed (a
      weakness opened, a position, a stun, cover lost, a companion in danger, a way to retreat), the misses folded.
      Acceptance: the yard's fight read headlessly says its decisive thing before the first round, and no two
      consecutive rounds of the golden walk's fights are said alike; beside OR-8129 | the open-ended playthrough,
      8 December
    Status: open (11 Dec)
    When: M22-beta, Game

  @OR-8344 @P1 @requirement
  Scenario: Every SRD condition graded against the SRD, in one census
    Spec: test/small/srd-condition-manifest.test.ts
    In: Conflict › Fights that cost
    Test: grades every SRD condition against both catalogues, beside its source, under a falling ratchet
    Status: closed (9 Dec, codex/2026-12-09-srd-encyclopedia): 38 SRD conditions read against all 224 local records;
      the authored concordance states every difference, the generated audit places its grade beside the imported
      source and claim, and ratchets.json holds the 17 absent and 12 divergent conditions to fall
    When: M22-beta, Instruments

  @OR-8345 @P1 @requirement
  Scenario: The divergent conditions mended to the SRD: prone, paralyzed, deafened, blinded, fatigue, entangled
    Wanted: Prone as the SRD's (−4 melee attacks, +4 AC against ranged, −4 against melee, a move action to stand)
      instead of no actions; paralyzed helpless; deafened's −4 initiative and verbal spell failure instead of sonic
      resistance; blinded's miss chance, lost Dexterity and half speed; fatigue's and entangled's numbers. The modifiers
      they need added (a miss chance, Dexterity lost to AC, actions limited, speed, spell failure, helpless), each
      proved in a fragment. Then the SRD wolf's trip restored. Acceptance: each condition's fragment; the world gate
      read before and after | the owner, 12 December (asks/2026-12-12-conditions-sonic.md (archived: docs-decisions-2026-12-28);
      doc/design/conditions-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M22-beta, Game

  @OR-8346 @P2 @requirement
  Scenario: The remaining absent conditions on ladders: fear, sight, sickness, weariness, stunning, holding
    Wanted: shaken → frightened → panicked → cowering; blinded as dazzled's second rung; sickened → nauseated; fatigued
      → exhausted; dazed → stunned; entangled → grappling → pinned; and fascinated (ended by a threat) and helpless
      (coup de grace). A condition of the same kind and worse escalates; recovery steps back down. Acceptance: a
      fragment for each remaining ladder, escalation and recovery | the owner, 12 December
      (asks/2026-12-12-conditions-sonic.md (archived: docs-decisions-2026-12-28); doc/design/conditions-2026-12-12.md (archived: docs-prune-2026-12-28));
      dazzled split to OR-8484
    Status: open (12 Dec)
    When: M23, Game

  @OR-8484 @P2 @requirement
  Scenario: Dazzled, the first rung of sight, and the SRD Flare that lays it
    Spec: test/flare.test.ts
    In: Conflict › Fights that cost
    Test: casts the SRD Flare cantrip to dazzle for a minute, one less sure to hit, then end
    Status: closed (10 Dec, codex/2026-12-10-srd-breadth-unlock): Dazzled lowers attacks by one, Flare is an evocation cantrip with its Fortitude save and spell resistance, and ten rounds later the condition ends; sight-based checks remain named on the adapted condition until checks carry senses
    When: M23, Game

  @OR-8347 @P2 @requirement
  Scenario: How a condition ends, declared, not only told
    Wanted: Each condition's record says when it ends (rounds; minutes, hours or days on the world's clock; at rest;
      when cured by a named spell family or remedy; a save each round; until removed), replacing encounter/persistent;
      the words said match the record; a persistent condition kept by the world. Acceptance: a lint that no condition's
      prose names a duration its record does not; a fatigue that ends at rest and a curse that outlasts a fight, in
      fragments | the owner, 12 December (asks/2026-12-12-conditions-sonic.md (archived: docs-decisions-2026-12-28);
      doc/design/conditions-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M23, Instruments

  @OR-8422 @P1 @defect
  Scenario: A fight's end shows its last blow, and one who yielded is said to
    Wanted: At a fight's end the log was scrolled to its foot in a box three lines tall, so how it ended and what it cost pushed the blow that ended it out of view ("Naivara falls" with nothing of what felled her). And a bout to yielding (Morale.yielded) leaves the one beaten 1 HP, beaten, not killed, by design: their card drew that life as "hurt" with a bar not empty, and the page asked to go on. Acceptance: the end's last blows, how it ended and what it cost in view together at 1280; one who yielded said "yields" on their card and in the company, drawn as beaten | the owner's playtest, 13 December, morning (asks/2026-12-13-playtest-morning.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/bout-yielded-said.test.ts
    In: one beaten in a bout
    Test: is said to yield, with the little life the bout leaves
    Status: closed (13 Dec): an ended fight's telling takes the hand's room (fight.css, .ended) and scrolls to its
      newest blows' head; CombatantRow.yielded from the battle's record, said on the card and in the company. The
      fight sheet's end at 1280: the banshee's blow that felled Naivara, "The fight is lost.", what it cost
    When: M22-beta, Game

  @OR-8489 @P1 @direction
  Scenario: A fight is active: the hero in the hand, the rest on a timer
    Wanted: Combat active and engaging by default: the player controls the hero alone at first (a companion's casting and items in hand only at a certain intimacy, later), everyone else acting by themselves on a clock; the acts chosen go into a queue; automations that answer a condition, each role or archetype beginning with one (a healer heals one at 20%, a tank strikes the highest defence, a skirmisher the lowest hit points), the player able to set them | the owner's playtest, 13 December, evening (asks/2026-12-13-playtest-evening.md (archived: docs-decisions-2026-12-28))
      Archaeology (21 Dec, B05): a policy is equipment for the mind (protect, survive, conserve magic, focus the
      dangerous foe, retreat at a threshold), set for a companion or the company, and a part of a build | the owner's
      archaeology, 21 December (asks/2026-12-16-archaeology.md, B05).
    Status: open (13 Dec; after the fast combat simulation, OR-8477)
    When: M22-beta, Game

  @OR-8543 @P1 @defect
  Scenario: A bed and a place to rest can be found, and a safehouse set up
    Wanted: It is impossible to find a bed or a place to rest, much less to set up a safehouse. Acceptance: in the reference town a bed to be had (the inn's, paid), a place to rest outdoors (a camp, its risk), and a way to make a place one's own (the home of the basic fantasy: OR-7792), each found from the scene's menu | the owner, 13 December, night (asks/2026-12-13-coins-rest-combat-options.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/a-bed-found.test.ts
    In: a bed and a place to rest
    Test: is a loft of its own: said to be let, its keeper led to for it, and led home to at night
    Status: closed (28 Dec, defects-1228): test/small/a-bed-found.test.ts, in a small town with the reference town's
      own loft (RegionRoom.reference). At night the hostel's bed is led to and had for its coin; a camp in the open
      is among the four and says what goes about there after dark; the loft is said to be let, its keeper is led to
      for it, and once let it is the bed led to at night and the first row there. Its buying outright:
      test/features/world/the-loft-kept.pin.test.ts · before: open (13 Dec; again the owner, 18 December, night:
      "it's impossible to find: healing, rest, a hostel, never mind find a safe-house you can develop ... this is
      the whole point of the game really, it should be quite central")
    How: the reference town's inn and the camp offered where they are; the home's first form
    When: M22-beta, Game

  @OR-8544 @P1 @direction
  Scenario: Combat dangerous and understandable, never dull: the OSR posture
    Wanted: Combat is still incomprehensibly boring and terminally dull. The lead's call: slow and lethal, not a rush to level 3; fights the player can read before joining, choose against (parley, flight, a bout) and win by a plan, never by grinding; the dullness fixed in the fight's grammar and stakes (OR-8489, the active fight on a clock), magic users kept alive by companions and by choosing their fights | the owner, 13 December, night (asks/2026-12-13-coins-rest-combat-options.md (archived: docs-decisions-2026-12-28))
    Status: open (13 Dec)
    How: OR-8477 (a fast combat simulation) then OR-8489; the reference fights read against the encounter budget (OR-8129)
    When: M22-beta, Game

  @OR-9695 @P2 @direction
  Scenario: Challenge density and tactical diversity: encounter-pressure tables, not only monster tables
    Wanted: "The present combat and adventuring experience offers too little opportunity for character formation and too
      little reason to employ the available tactical repertoire. Ordinary melee attacks too often suffice. Develop
      encounter-pressure tables, not merely monster tables. Vary formations, numbers, enemy purposes, positioning,
      terrain, visibility, environmental hazards, protected objectives, reinforcement clocks, retreat, negotiation and
      other conditions of engagement. Each spell family must be exercised against situations in which its characteristic
      capabilities can matter. Use cross-cutting systemic problems with multiple legitimate solutions rather than
      arbitrary spell-specific locks. The dungeon's ordinary physical and social properties should provide opportunities
      for spells outside combat as well as within combat." Acceptance: the pressure tables in Deem, drawn by the
      reference dungeon; a census of the acts that won its fights by the cheap players, plain melee's share falling |
      the owner, 23 December (asks/2026-12-17-design-threads.md)
    Status: open (23 Dec)
    How: the fast combat simulation (OR-8477) reads each pressure's effect on the acts that win; the spell families'
      laws (OR-9692) are what a pressure tests
    When: M22-gamma, Game

  Scenario: says nothing where two blows landed whole, and names one of a people
    Spec: test/features/conflict/fights-turn.pin.test.ts
    In: Conflict › A fight blows cannot win has a turn in it
    Test: says nothing where two blows landed whole, and names one of a people

  Scenario: never says nothing more is open where a way on into the workings is offered
    Spec: test/features/conflict/fights-foretold.pin.test.ts
    In: Conflict › One fact, one reckoning
    Test: never says nothing more is open where a way on into the workings is offered

  Scenario: says why a band's forecast changed, on every surface that names them, from one reckoning
    Spec: test/features/conflict/fights-foretold.pin.test.ts
    In: Conflict › One fact, one reckoning
    Test: says why a band's forecast changed, on every surface that names them, from one reckoning

  Scenario: says why, where a light lit changes what is heard beyond the crossing
    Spec: test/features/conflict/fights-foretold.pin.test.ts
    In: Conflict › One fact, one reckoning
    Test: says why, where a light lit changes what is heard beyond the crossing

  Scenario: tells a level earned in a command's first fight where the command is told, and counts both fights' cost
    Spec: test/features/conflict/fights-foretold.pin.test.ts
    Test: tells a level earned in a command's first fight where the command is told, and counts both fights' cost

  @OR-10324 @P2 @requirement
  Scenario: The walks' fights hard some of the time, not only what the forecast calls fair
    Wanted: The walks' fights hard some of the time: over the reference slice's walks (the gold-follower and the
      careful player on s0 and s4, both openings), the fights an act begins are won 99% of the time on average as the
      forecast's own fights read them, a first-level life fell in 3%, because the page's player fights only what the
      page reckons fair and goes round the rest; the outcome distribution of the walks measures the forecast's
      choosing, not the fights
      (doc/architecture/mission-22/beta/combat-audit-2026-12-26.md (archived: docs-prune-2026-12-28)) | the combat
      builder
      (combat-1226), 26 December, from OR-8129
    Status: open (26 Dec)
    How: an aim of the reference loop that sends the company to a hard band it must meet (the barrow's robbers'
      captain, the workings' goblin chief), and the walks' fights read for it: a measure of the quantity gate beside
      'trivial' (scripts/quantity/budget.ts), the share of walked fights whose forecast is hard or worse
    When: M22-beta, Game

  @OR-10326 @P3 @direction
  Scenario: The reference company of two warriors in mail meets the SRD's numbers with ease
    Wanted: The reference company of two warriors in mail meets the SRD's numbers with ease: the warrior's company
      with Lambert loses a median 10% of its hit points to a reference band at the first level, where a thief's
      loses 32% and a mage's 26% (the fight budget, scripts/quantity/budget.ts); wolves at +3 need a 15 against
      chain mail and a shield. The SRD's arithmetic, not the bestiary's: a design call on the first hire (his calling
      or his gear) or on the bands the warrior's start is sent to | the combat builder (combat-1226), 26 December,
      from OR-8129
    Status: open (26 Dec)
    How: a direction; the call made and written down, then the budget read again by calling
    When: M22-beta, Game

  @OR-13662 @P2 @requirement
  Scenario: A fight of its own level costs a first-level company a fair share of its day, in any country drawn
    Wanted: A reference band costs a first-level company a median 12% of its hit points where the world gate asks for 15
      to 60: the longer bestiary drew two bands of the one country read anew, and one draw tips the reading under its
      floor | the world gate and the fight budget, 29 December
    Spec: test/small/fight-cost.test.ts
    In: what a fight costs a first-level company
    Test: counts what the company mended in the fight, and nothing a foe did
    Status: closed (30 Dec, nights-1230): the reading was short by what a company mends in a fight with a second wind, had
      once until a rest: s0's captain dealt 27 hit points, 14 of them mended, and had read as costing nothing. With that
      counted, the Company's own hands left out (they stand in the deep to be hired, and were read as its bands) and the
      world gate reading five countries for one (s0 and the four the page begins in), a reference band costs a first-level
      company a median 25%, by country 12 to 52. No fight was changed. That a warrior's costs the least is OR-10326's
    When: M22-beta, Game

  @OR-10377 @P2 @requirement
  Scenario: A fight met after another opens on what the company reckons of it, with the way back beside it
    Wanted: Bands come at the company one after another in the command that began a fight (Engagement.next, up to four):
      warned ones whose time runs out, and a level's wanderers, one watch in twenty each. Each opens on its reckoning
      and, where it is grave or deadly, with withdrawing beside the first blow, held by a spec over such a chain in the
      page's frame and the terminal; and the walks' players (HonestPlayer, which fights to the end by the game's
      tactics) withdraw from a fight reckoned beyond the company, as one who reads the page would | the trust floor, 28
      December: on s0 the monk's first hour won the fight it was told it would likely win (99 in 100, fought again 100
      times) and fell two bands later to the mouther, reckoned deadly
    Note: Read against the page: every turn of each fight is the player's to choose, so no act was untrue. Nor is it
      what lost the careful cold runs' "likely" fights: v3-2, v3-6 and v3-7 are all Captain Morrow's second winds
      (OR-10211).
    Status: open (28 Dec)
    When: M22-beta r5, trust floor

  Scenario: A band heard and hard is not said to be likely beaten where a band met is not (OR-10431)
    Spec: test/small/engine-word-reads.test.ts
    In: a value the engine made, read as the value, never back from its words
    Test: hears a hard fight as likely won only where the same fight met would be said so (OR-10431)

  Scenario: The fight's turn says to fall back only where the fight's standing is hard or worse (OR-3302)
    Spec: test/features/conflict/fights-turn.pin.test.ts
    Test: says the company could fall back only where the fight's standing is hard or worse

  Scenario: The game's own fighters hold a foe only where the turns it costs are worth a blow (OR-10500)
    Spec: test/small/a-hold-weighed.test.ts
    In: a hold, weighed by the tactics
    Test: of a turn, that may be saved against, is worth less than a harm; one of three turns, seldom saved, more

  @OR-10499 @P2 @requirement
  Scenario: Who beats whom goes round, by calling first
    Wanted: Loops of advantage as in rock, paper, scissors, ideally of five | the owner, 28 December
      (asks/2026-12-22-sheet-encyclopedia-loops.md)
    Spec: test/duel-loops.test.ts
    In: a loop of five paths at the sixth level
    Test: has each beat the next more often than not
    Status: closed (28 Dec): a loop of five at the sixth level, by a calling and its path: a cleric of light beats a
      strong-willed warrior, who beats a cleric of the wild, who beats a thief, who beats a conjurer, who beats the
      cleric of light, the weakest link at 55 in a hundred over 200 duels a pair (scripts/balance/duels.ts
      --of=paths); the loops kept before went with the tactics that held on with a hold seldom worth it (OR-10500) and
      with Orsino's modifiers (OR-1396: a strong-willed warrior beats an enchanter 13 times in 100 now). By calling alone there is still a ladder, warrior first: a warrior's charge could
      not miss and Second Wind came back every three turns, both mended; a thief never used what it knew. The rest is
      OR-10520
    When: M22-beta, Game

  @OR-10606 @P2 @requirement
  Scenario: A thief can beat somebody's better alone
    Wanted: Among ten strong paths the thief wins 16 duels in 100 at the third level and 12 at the fifth, and beats none
      of the seven of a warrior or a cleric; among all thirty-three the thief wins 40. No loop of advantage passes
      through the thief | the lead, 28 December (scripts/balance/duels.ts --of=paths, 80 duels a pair)
    Spec: test/duel-loops.test.ts
    In: a loop of five paths at the sixth level
    Test: has each beat the next more often than not
    Status: closed (28 Dec, body-1228): the thief is one of the kept loop of five: beats a conjurer, who beats a cleric of
      light, who beats a strong-willed warrior. The mend is the SRD's sneak attack (the scenario below). Over all the paths
      the thief wins 48 at the third level and at the fifth (40 and 35), and against the three warriors 31 and 33 (5 and
      4); a warrior or a cleric still beats a thief. The monk's half is OR-10670
    When: M22-beta, Game

  Scenario: A thief's Backstab lands on the blind and the helpless, as from hiding (OR-10606)
    Spec: test/small/backstab-openings.test.ts
    In: a thief's Backstab
    Test: is had at a foe the thief has blinded, turn after turn while it lasts, and not at one who sees it coming

  @OR-10670 @P2 @requirement
  Scenario: A monk can beat somebody's better alone
    Wanted: A loop of advantage passes through the monk's discipline, or it beats a path of a warrior or a cleric. Of all
      the paths it wins 40 duels in 100 at the third level and 39 at the fifth (47 and 46 before a body was the SRD's:
      its mean modifiers fall by half a point in each of the three scores it fights by), and its nearest loop is broken
      at 53 in 100 over 200 duels (discipline over conjurer over lightbringer) | body-1228, 28 December (split from
      OR-10606; scripts/balance/duels.ts --of=paths)
    Status: open (28 Dec): the SRD's monk adds Wisdom to armour class, stuns with a fist and strikes for more as it rises:
      what ours lacks of these is the place to look
    When: M22-beta, Game

  @OR-10520 @P2 @requirement
  Scenario: Advantage goes round among weapons, armour and peoples
    Wanted: Loops of three and of five among things borne and peoples too, as among the paths | the owner, 28 December
      (asks/2026-12-22-sheet-encyclopedia-loops.md)
    Status: open (28 Dec). Each kind of armour turns the wound of one kind of weapon now (metal a point's bleeding,
      leather a bludgeon's stunning, cloth has nothing to shred), and a bludgeon stuns for one turn, not three; so a
      quarterstaff no longer beats a greatsword three times in four, but armour's class still settles most duels, and
      no loop holds at 55 (--of=arms, 60 duels a pair at levels 1, 4 and 8). Among the paths it goes round at the
      third level now, warrior over mage over cleric over warrior (test/duel-loops). A swing of about 25 in 100
      closes one among arms: a bludgeon in studded leather over a point in mail, which beats a point in leather, which
      beats the bludgeon; an armour's class worse by two against a bludgeon in mail is the old game's own rule for it.
      Every fight of the game would move, so it waits for a week whose readings it can have to itself
    When: M22-beta, Game

  Scenario: says the company could fall back only where the fight's standing is hard or worse
    Spec: test/features/conflict/fights-turn.pin.test.ts
    In: Conflict › A fight blows cannot win has a turn in it
    Test: says the company could fall back only where the fight's standing is hard or worse

  @OR-10899 @P1
  Scenario: A fight opens on a threshold of two rows, and its page turns across
    Spec: test/small/fight-threshold.test.ts
    In: a fight's threshold
    Test: asks two things, Engage and the way out, and a third only where the foes would hear a call to yield
    Status: closed (28 Dec: DR-378)

  @OR-13043 @P1 @requirement
  Scenario: Before Engage, the page says what the foe has and what its blows could do to the company as it stands
    Wanted: beside "Engage" stood "22/22" and "4 to 9" in the Spectrum, and neither on the painted page; "That could bring
      you down" was said once Engage had been pressed | impatient-presser-v3-9, P86-P87, 28 December
    Spec: test/small/fight-threshold.test.ts
    In: a fight's threshold
    Test: says, before Engage, what they have and what they do, and whom that could bring down
    Status: closed (28 Dec, forecast-1229): "It has 22 health and hits for 4 to 9. It could bring you or Emeny Crane down
      in one turn." (FightThreshold.weight, Peril.fells), under how the fight is reckoned, in both dresses; its health not
      said in the dark, and none of it said of a fight that is no match for them
    When: M22-beta, Game

  Scenario: A creature known by report can teach a dream lesson before the company meets it
    Spec: test/small/hero-page.test.ts
    In: the hero page
    Test: learns a reported opponent in a dream and keeps only its first lesson

  Scenario: A victory in the physical glass admits the company’s doubles to rehearsal
    Spec: test/small/hero-page.test.ts
    In: the hero page
    Test: unlocks the doubles only by winning the local glass and remembers the band from an ordinary fight

  Scenario: A hireling acts on a company order while a sworn ally may choose a personal move
    Spec: test/turn-structure.test.ts
    In: commanding a live company
    Test: gives the protagonist and a sworn ally their own blows and lets a hireling carry out the company order

  Scenario: Engage starts the readiness clock and gives the company orders and a pause
    Spec: test/turn-structure.test.ts
    In: an active-time encounter
    Test: engages through the threshold, holding the same ready fighter and offering real orders and a paused clock

  @OR-10930 @P2 @direction
  Scenario: A fight in active time, the company leaned by one order
    Wanted: Time flows and everyone acts in their own moment by their own judgement; the player sets anyone's next act
      or stops the clock, and gives the whole company one order at a time (mend, strike, hold, fall back) that leans
      what each decides. The same clock may carry an argument or a rivalry of companies later (OR-7955) | the owner, 28
      December (asks/2026-12-23-fight-threshold-active-time.md; DR-378)
    How: first read without a page: whole fights by the game's own tactics under each order, over the reference fights;
      kept only if an order changes who wins or what it costs, then OR-8489's queue and clock on the page
    Status: open (28 Dec): gamma's first experiment in fights

  @OR-11007 @P1 @requirement
  Scenario: A life that follows the page stands after its first hour
    Wanted: A life of any calling that takes what the page leads with is standing after fifty moves, but for a fight the
      page had called grave and it chose. Measured 28 December (scripts/census/first-hours.ts): 4 of 19 fell with the new
      openings (s0's thief and ranger, s1's warrior, s4's mage at the fifth move), 4 of 15 before them; each came alone,
      led on a way with a band at its end that its row did not say, or led to search a room with a hard fight in it.
      s4's mage is the first page's own: alone, six hit points, her sister's pin found, the gold leads down the air
      shaft whose row says that something lies in wait in there, reckoned deadly (won in at most one fight of
      four), since a band never met nor heard is not weighed by the gold (Guarded.keeper)
    Status: open (28 Dec)
    How: the row of a way says the fight at its end; a company of one is led to whoever would come along before it goes
      down; the walks' player takes the threshold's way out of a fight reckoned beyond it (DR-378), so that the count is of
      the page and not of its own stubbornness. Moves every kept walk: a landing of its own
    When: M22-beta, Game

  @OR-11031 @P1
  Scenario: A fight that comes at you and is easily won is told in a line
    Spec: test/small/heavy-blow.test.ts
    In: a fight that comes at you
    Test: is fought through and told in a line where it is easily won, no turn of it asked
    Status: closed (28 Dec: split from OR-10938)

  @OR-10938 @P1 @requirement
  Scenario: A first fight asks for a decision worth making
    Wanted: In the first hour's fights, over many seeds, most rounds the player is asked about hold two choices that lead to
      different ends, and a fight with none is told in a line and not played out | the owner's play, 28 December ("Fights are
      dull"; asks/2026-12-23-playtest-you-and-aside.md, DR-383)
    Status: open (28 Dec): the heavy blow (OR-3304) gives a choice every third round, and one easily won is told in a line
      (OR-11031). Not shown to be most. The combat study plays whole fights and does not try both choices at a round: in
      s0's deep, where a fight is not reckoned deadly, 61% of the rounds asked are in fights that the best play and the
      plain blow end differently (35% before), and the best play on other dice does so in 70%; none where it is slight or
      fair. It closes on a reading by the round: at each round asked, over many seeds, each of two choices tried from
      the same moment and the fight played on alike, over the same dice, more than half ending differently. Active time
      is OR-10930
    When: M22-beta, Game

  @OR-11072 @P3
  Scenario: A fight's hit points are drawn in the one colour of health
    Spec: test/small/colour-grammar.test.ts
    In: the colour grammar
    Test: draws hit points in an oxblood, never danger's ember nor a glaring one, and experience in white
    Status: closed (25 Dec: the cards of a fight, the company's and the foes', draw what is left of the hurt in --hp;
      the fight's own green, --life, is gone)

  @OR-11108 @P1
  Scenario: is numbered and told of by what its name calls each of them (OR-11108)
    Spec: test/small/band-named.test.ts
    In: a band of people whose role is a sentence
    Test: is numbered and told of by what its name calls each of them
    Sources: OR-11108 (the owner's play, 28 December: two thieves on the road were "Human 1" and "Human 2"; asks/2026-12-24-playtest-footpads-more-combat.md)
    Status: closed (28 Dec)

  Scenario: is painted each in a face of their own, by their trade and as they are said to be, and the same every time
    Spec: test/small/band-named.test.ts
    In: a band of people whose role is a sentence
    Test: is painted each in a face of their own, by their trade and as they are said to be, and the same every time
    Sources: OR-11108

  @OR-11132 @P1 @requirement
  Scenario: A fight's rows are portraits with a fight beside them
    Spec: test/fight-fit-browser.test.ts
    In: a fight that fits its window
    Test: a company of 4 against 6, at every size
    Wanted: Each foe's picture fills its row's whole height at the left edge, no border and no plate round it, its name,
      its health and what it is about to do beside it; the rows closer, so that the whole field is seen at once at 390
      and 1280; blows land on the picture as they are struck | the owner's play, 28 December ("pictures should take up the
      entire height and be pinned to the lhs -- no borders … more compact, more tense, more active, happening on their
      own"; asks/2026-12-24-playtest-footpads-more-combat.md, DR-397)
    Status: closed (28 Dec): measured for one to four against one to six at five desks' sizes and a phone's: every picture
      from its row's head to its foot at its left edge, nothing with a border, every foe in view (six on a phone two and
      two); a blow is seen on the picture it lands on. The company's hit points in number are said to a hand over them.
      The fight that goes on by itself between choices is active time's (OR-10930)

  @OR-11151 @P1 @defect
  Scenario: What readies a company comes before the way into a hard fight
    Spec: test/small/readied.test.ts
    In: a hard fight ahead
    Test: is led to after a fight here that should be won, or else another way on with none
    Status: closed (28 Dec): a first-level thief and her friend, going as the page led, passed fights they would easily win,
      went a level down into the restless dead and on by the hardest of three doors, and fell within forty moves on
      three countries of four; the first quarter's thief stands again (test/features/character/first-hour.pin.test.ts).
      One hurt under half below, with nowhere to rest, is led home before the next room (AimHurt). And a snare on
      the way is looked at closely, and undone by what the look taught, before the page leads through it. Something
      lying in wait is reckoned at its way in by its sign, as a band heard there is by its sound, and asked of first
      where it could end someone (Provocation.arrival, test/small/aim-continuity): s4's thief and her friend had been
      led in gold into the spider's ore bin. Each of s4's four lives now enters an adventure

  @OR-11154 @P1 @defect @met
  Scenario: The hand leads with the fighter's own moves, and the way out never stands above them
    Wanted: "Why is 'flee' ever ranked above abilities?" The hand of a grave fight read Strike, Fight on, Flee, More…, and
      an ordinary one Strike, Abilities, Other, Fight this turn: no move of the fighter's own was named on it, though
      the tactics score every one each turn | the owner's play, 24 December (asks/2026-12-24-crunch-dungeons-active-fights.md, DR-401)
    Spec: test/small/fight-pace.test.ts
    In: the fight's pace
    Test: stands under the blow and a move of the fighter's own, the way out after them all

  @OR-11158 @P1 @requirement @met
  Scenario: A round is seen blow by blow
    Wanted: "We really need to explore ways to make it more active and engaging. It's very flat and boring … it just needs
      a lot more energy. We should think about how the Spectrum theme does this". A round's blows fall one after
      another on the page: who strikes leans to it, who is struck is knocked back, what it cost rises off them and their
      bar falls then, a miss is seen to miss; a press goes straight to the end of it, and stillness is kept where motion
      is unwanted. Nothing flashes a colour (DR-035) | the owner's play, 24 December
      (asks/2026-12-24-crunch-dungeons-active-fights.md, DR-401)
    Spec: test/small/round-beats.test.ts
    In: a round seen blow by blow
    Test: shows the fight as it stood when each had fallen, and says nothing before its time

  Scenario: Electric harm meets a defense as lightning: in the blow, on the row, and in a foe's own choice of target
    Spec: test/small/electric-is-lightning.test.ts
    In: electric harm
    Test: is weighed so by one who chooses for themselves: the grasp goes to the automaton, wherever it stands

  @OR-11184 @P2 @requirement
  Scenario: The Spectrum and the fight's sounds keep the same beats
    Wanted: The rest of OR-11158: the Spectrum's field plays a round by the same beats (RoundBeats), where it had shown
      only the last blow's number; and each blow is heard as it falls, not the round at once | the owner's play, 24
      December (asks/2026-12-24-crunch-dungeons-active-fights.md, DR-401)
    How: ZxField from RoundBeats.at in place of the last exchange alone; SoundCues asked a beat at a time
    Status: open (24 Dec)
    When: M22-beta, Game

  @OR-11181 @P1
  Scenario: A barrier, temporary hit points and absorption are told apart
    Spec: test/small/pools.test.ts
    In: what stands before anyone's hit points
    Test: is spent a barrier first, then an absorption of that harm, then temporary hit points
    Status: closed (24 Dec: Pools, a kind for each; temporary hit points do not add; Protection from Fire absorbs, and
      Stoneskin takes ten off each blow; the bar on the card is OR-11149)

  Scenario: A guard puts up a barrier, seen on its holder's row until their next turn, and what it takes is told
    Spec: test/small/pools.test.ts
    In: Defend
    Test: stands on its holder's row until their next turn, and each blow it takes names it

  @OR-11149 @P1
  Scenario: A barrier is seen on the card as its own bar, and as a shield with what it will still take
    Spec: test/small/pools-seen.test.ts
    In: what stands before anyone's hit points, seen
    Test: is drawn a shield with what it will still take and a bar of its own, temporary hit points another, and neither where there is none
    Status: closed (25 Dec: on the page; the owner, 24 December, "a very visible shield that absorbs damage", DR-402)

  Scenario: A guard is seen as the round is played, though it is down again before its holder chooses
    Spec: test/small/pools-seen.test.ts
    In: what stands before anyone's hit points, seen
    Test: is seen as the round is played, though a guard is down again by the time its holder chooses

  Scenario: The Spectrum's fight says what stands before anyone's hit points
    Spec: test/features/interface/spectrum-fight.pin.test.ts
    In: Interface › The fight in the Spectrum, broken apart
    Test: says what stands before anyone's hit points, a foe's guard by name too

  @OR-11145 @P2 @requirement
  Scenario: What a foe's blow will do is said wherever what is coming is said in words
    Wanted: the lines of what is coming (FoeIntents.lines), which the Spectrum, the terminal and the runner say, carry
      the harm the page's card does (CombatantRow.harm, one projection, DR-005); and the terminal's own fight, which reads
      the battle itself, says a guard and an act's likely harm | split from OR-11149 and OR-11182
    Status: open (25 Dec)
    When: M22-beta, Game

  @OR-11182 @P1
  Scenario: What a blow will do is said before the choice, on its row and on the card it is aimed at
    Spec: test/small/pools-seen.test.ts
    In: what a blow will do, said before it is chosen
    Test: is on each target's row and on its card in words: how likely, and what it then costs
    Status: closed (25 Dec: the owner, 24 December, "a projection of how much damage an attack is likely to cause",
      DR-402; before what stands before their hit points, which is drawn beside them, and without a telling blow's more)

  Scenario: What a foe means to do is on its card, with what the blow will cost whom it is meant for
    Spec: test/small/pools-seen.test.ts
    In: what a blow will do, said before it is chosen
    Test: is on a foe's card of the blow it means to strike, as that blow then does

  Scenario: What an act will cost the foe it is aimed at is on its row, and is what it then costs
    Spec: test/small/harm-ahead.test.ts
    In: what an act will cost the foe it is aimed at
    Test: is what it then costs, whoever strikes and whatever turns it, but a telling blow's more

  @OR-11183 @P2 @direction
  Scenario: A fight is played from a deck
    Wanted: "a realtime combat flow dispensing with most of the options. You just control your character. Actions are
      drawn from a deck, wildfrost style … The idea would be enemies are playing cards too", with every spell a card,
      artifacts awake in a place of their own on the table, and the whole a part a story includes or leaves out | the
      owner, 24 December (asks/2026-12-24-cards-realtime-combat.md, DR-402)
    How: design/fight-from-a-deck.md: read first without a page, over the reference fights; a page only if the choices
      matter there
    Status: open (24 Dec); an experiment, no part of beta's close

  @OR-11133 @P1 @requirement
  Scenario: A life meets ten times the fights, and they are harder
    Wanted: A led life of a hundred moves fights ten times where it fought once, whatever its calling, on the road, in the
      wild and below, against five kinds of foe or more, and is hurt by them: the median fight costs a quarter of the
      company's hit points, one in five is more than it should stand and fight, and a way out is always said. A foe's
      numbers are the SRD's, and so are the traits that blunt them (OR-11016, OR-11017, OR-11018) | the owner's play, 28
      December ("I want more combat, this really does need to be 10x-ed and it needs to be more challenging"; asks/2026-12-24-playtest-footpads-more-combat.md,
      DR-397)
    Status: open (28 Dec): read over sixteen led lives (scripts/census/met.ts), the median life strikes in one fight in a
      hundred moves and meets one kind of foe; a warrior in four to ten. The page's gold goes round whatever is reckoned
      beyond a company of one, and most rooms and all roads by day hold nobody. Since then a company is led to the hard
      fights it would likely win (DangerSense.shuns): the median life of the sixteen strikes in two, and three fell
      before and two after
    How: what comes to a life (the road, the camp, the rooms gone back through), then who stands in the rooms, then their
      numbers, then whom a life has beside it; each read by the nightly's met lane before the next
    When: M22-beta, Game

  @OR-11336 @P2
  Scenario: The company's card in a fight is the foe's, drawn by one component
    Spec: test/small/fight-card.test.ts
    In: the one card of whoever is in a fight
    Test: draws a friend and a foe by the same parts, a foe's with what it means to do, and neither with a number
    Status: closed (25 Dec: the owner's play, "the player card should be the same component as the enemy; there should be
      symmetry", asks/2026-12-25-fight-cards.md, DR-425); FightCard draws both, of one size and face to face on a wide
      screen, and how much a card says goes by its own box, never by whose it is

  @OR-11335 @P2
  Scenario: A condition is on the card of whoever has it, with the turns it has left
    Spec: test/small/condition-marks.test.ts
    In: what someone in a fight is under
    Test: is drawn on either side's card alike: a glyph each, its turns in a pip, and no pip where it has no count
    Status: closed (25 Dec: the owner's play, "if you have a condition, it should be right there on your card as a glyph
      with a pip holding the number of turns", asks/2026-12-25-fight-cards.md, DR-425); the names, the glyphs and the turns
      are the engine's rows (ConditionMarks), and the Spectrum and the terminal say the same

  @OR-11337 @P3
  Scenario: The resting scene's menu on the left and a fight's on the right, tried beside what stands
    Spec: test/lookbook.test.ts
    In: the lookbook
    Test: shows the resting scene and a fight with their sides exchanged, and the game has no switch for it
    Status: closed (25 Dec: the owner's play, "we could experiment with the opposite flow (normal resting scene menu on the
      left, and combat's on the rhs)", asks/2026-12-25-fight-cards.md, DR-425); the trial is lookbook/sides.html, both
      dresses of both pages at a desk's width, and the game is as it was until the owner has chosen from it

  @OR-12540 @P1 @requirement
  Scenario: A rehearsal is the fight itself, and nothing is lost by losing it
    Wanted: "The rehearsal was intended to be identical to the combat experience, just without consequences for losing --
      it shouldn't be a separate simulator environment." Acceptance: a foe met or heard of is chosen, and the fight opens on
      its own threshold, with the same page, hand, clock, orders, flight and end as a fight in the world, in both dresses and
      in the terminal; the campaign is the same before and after, byte for byte, won, lost or fled, but for the dream's
      lesson; the end offers it again, another opponent, or the way back; the rehearsal's own page and its timer are gone |
      the owner, 27 December (asks/2026-12-27-combat-screen-and-rehearsal.md, DR-482)
    Spec: test/small/rehearsal-fight.test.ts
    In: a rehearsal
    Test: leaves the campaign as it was, byte for byte, fled, won and lost, but for the lesson of a first bout
    Status: closed (27 Dec, rehearse-1227): a foe met or heard of is chosen from the list and its fight begins at once, on
      its own threshold (Engage, Flee, Fight by rounds). CompanyMirror's battle of copies goes to the host's one controller
      (EngineRehearsal, CompanyFight.through), so the page, the hand, the clock, the orders, the flight and the end are the
      fight's own, in both dresses. The page says "A rehearsal" where a fight says its place, and opens by saying the
      company brings the foe to mind. The campaign is the same before and after, byte for byte, won, lost or fled, but for
      the dream's lesson of a first bout won or lost; there is no captivity, death or ending of one lost, and a game saved,
      kept or left in the middle of it is the game before it. The end offers it again, another opponent, or the way back.
      The rehearsal's own page and its timer are gone, and with them the orders chosen beforehand and the foresight that was
      promised for a rank. In the terminal no rehearsal can be asked for, as none could before: split as OR-12544
    When: M22-beta, Game

  Scenario: A rehearsal opens on the threshold of a fight in the world, with its rows, hand and forecasts
    Spec: test/small/rehearsal-fight.test.ts
    In: a rehearsal
    Test: opens on the threshold of a fight in the world, with its rows, its hand and its forecasts, under its own name

  Scenario: A rehearsal is no part of the game saved, kept or left in the middle of it
    Spec: test/small/rehearsal-fight.test.ts
    In: a rehearsal
    Test: is no part of the game saved, kept or left in the middle of it

  Scenario: A rehearsal is drawn as a fight in both dresses, and its end leads back to the company
    Spec: test/small/rehearsal-fight.test.ts
    In: a rehearsal
    Test: is drawn in both dresses as a fight, says once that it is a rehearsal, and leads back to the company

  @OR-12544 @P3 @direction
  Scenario: A fight is rehearsed at the terminal too
    Wanted: The terminal and the runner offer the company gathered, the foes it can bring to mind, and the fight with one of
      them, by the same rows as the page. They have no page of the company at all, so no foe can be chosen there | split from
      OR-12540, DR-482
    How: the rows are the engine's (SheetMenu, DreamBook, RehearsalRows) and the fight is any controller's
      (CompanyFight.through); what is wanted is the company's pages in src/cli
    Status: open (27 Dec)
    When: M22-gamma, Game

  @OR-12920 @P2 @requirement
  Scenario: A trial of the books is played back on the fight's own page, or fought there
    Wanted: From a creature's, a people's or a calling's page, four heroes of a fitting level are made and meet it in a
      fight: "generate a party of heroes that could challenge it and then engage in a combat". "The rehearsals possible
      from the phb should be playbacks in the full combat interface, not just a sim -- we should be able to pause, replay
      etc." | the owner, 27 and 28 December (asks/2026-12-27-world-magic.md, DR-493;
      asks/2026-12-28-encyclopedia-pass.md, DR-507), under DR-482 and DR-487
    Spec: test/small/book-trial.test.ts
    In: a trial of the books
    Test: plays itself a blow at a time, and is paused, stepped, hurried and begun again
    Status: closed (28 Dec): an entry ends with two links, to watch the fight and to fight it. Each opens the game's own
      page at that fight (mono.html?trial=), in a worker of its own, so that no game under way hears of it. Watched, both
      sides play by the game's own tactics, a blow at a time: paused, taken a blow at a time, at twice and four times the
      pace, shown to its end, begun again by the same dice or by others. Fought, it opens on its threshold with the four
      in the player's hands. The way back is to the book, where it was left. The book's own bundle of the engine, 7.2 MB,
      is gone, and with it the list of a trial's lines
    When: M22-beta, Game

  @OR-12541 @P1 @requirement
  Scenario: The foes are the picture of a fight's page, from its threshold to its end
    Spec: test/fight-fit-browser.test.ts
    In: a fight that fits its window
    Test: in active time, 2 against 3, at every size
    Wanted: "Somehow lost a lot of what made it interesting as a screen." Acceptance: at 1280 by 800 and at 1920 by 1440
      each of three foes stands at least a sixth of the screen's height with its picture from head to foot, one alone or two
      stand larger, six are whole in view, and the threshold pictures who stands there; on a phone the pictures lead the
      page and the hand's four rows stay whole | the owner, 27 December (asks/2026-12-27-combat-screen-and-rehearsal.md,
      DR-482; asks/2026-12-23-fight-threshold-active-time.md, "approximately 1/5-1/6 the height of the screen")
    Status: closed (27 Dec, fight-1227): the foes hold the page's right half from the head to the foot, each card its
      picture running into the dark with the words at its foot. At 1280 by 800 each of three stands a quarter of the
      screen's height and two stand two fifths, one alone has the whole height, and six are whole in view two and two; the
      spec asks a sixth of each of three and a quarter of one or two, at six sizes up to 1920 by 1440. The threshold has the
      same pictures. On a phone they lead the page and the hand's four rows are whole. In the Spectrum each foe is lit out
      of the dark from its plate (test/fight-fit-browser.test.ts, test/features/interface/spectrum-foe-card.pin.test.ts).
      Since 30 December this is the painted page's alone: the Spectrum's foes are small again (DR-631, OR-13799)
    When: M22-beta, Game

  @OR-12615 @P2 @requirement
  Scenario: A fight is whole on a tablet held upright
    Spec: test/fight-fit-browser.test.ts
    In: a fight that fits its window
    Test: a company of 5 against 3, at every size
    Wanted: At 820 by 1180 the telling was an empty sliver with an arrow in it while its newest line was told under it, and
      at 768 by 1024 the hand's last row stood under the page's foot. Acceptance: at both sizes the newest blow is told
      once and whole, the hand's four rows stand whole, and no foe's name is broken | the lead, the browser lane of
      next-1227c (test/fight-geometry-browser) and pictures at both sizes, 27 December
    Status: closed (27 Dec, next-1227c): the newest lines of the telling stand once over the hand, whole at both sizes, as
      on a phone. The way to the whole fight ends the line that says whose turn it is, and opened it has the room the foes
      give up. The foes take what the hand's four rows leave them, so that every row stands whole at 768 by 1024. Five or
      more stand two abreast, no name broken. Contact sheets at a tablet's sizes are not made nightly, and the spec looks
      at both
    When: M22-beta, Game

  @OR-12542 @P1 @requirement
  Scenario: A fight's page says each thing once, and never in the engine's words
    Spec: test/small/both-dresses.test.ts
    In: what the engine tells, in both dresses
    Test: tells a fight whole on both pages
    Wanted: The one acting is named in the banner, on their card, in the order and over the rows, two of them with the same
      picture, and the page says "Time held", "Beat 0" and "Skirmisher". Acceptance: no banner; whose blow falls next is
      marked on that foe's own card; how near each is to acting is a bar that fills; no beat, role or "active time" is
      printed in either dress | the owner, 27 December (asks/2026-12-27-combat-screen-and-rehearsal.md, DR-482)
    Status: closed (27 Dec, fight-1227): the banner is gone, and the one acting is named over the rows and marked on their
      own card. The foe whose blow falls next says "Next" on its card, and a thin bar at each card's foot fills as its turn
      comes. The engine tells no page a beat, a role or the words active time any more (src/frame/fight-told.ts), so neither
      dress prints them (test/features/interface/spectrum-fight.pin.test.ts); what was reckoned at the threshold is not told
      again each round
    When: M22-beta, Game

  @OR-12543 @P1 @requirement
  Scenario: A fight's telling takes the room its lines fill
    Spec: test/fight-fit-browser.test.ts
    In: a fight that fits its window
    Test: in active time, 2 against 3, at every size
    Wanted: The largest thing on a fight's page is a black log with two lines in it. Acceptance: at a desk's width the
      telling stands at the left, over the hand, as tall as what it holds up to the room there is, its newest blow large;
      the whole fight a touch away; no empty panel at any round | the owner, 27 December
      (asks/2026-12-27-combat-screen-and-rehearsal.md, DR-482)
    Status: closed (27 Dec, fight-1227): at a desk the telling stands at the left between the company and the hand, as tall
      as its lines up to the room there is, its newest blow large, and the whole fight a touch away on its own heading. The
      spec allows no more than 48 px under its last line at any of six sizes, so no panel stands empty as the rounds go
    When: M22-beta, Game

  @OR-11600 @P2 @requirement
  Scenario: A workshop reading: the same fights fought by the company as it is set up, and nothing of the campaign touched
    Wanted: An instrument of the workshop, never a page of the player's: the player's rehearsal is a fight they fight themselves (DR-482, OR-12540). Here everything is automatic: opponents chosen from every creature there is, wherever they are, the company's gear, abilities and roles set beforehand, one fight or many run by the ordinary rules, and no command given in it. It takes no hour, spends nothing, gives no experience, moves no draw of the campaign's, and nothing seen in it is known to the character. Acceptance: one member's gear or role changed, the same set of fights fought again, the difference in how the company did shown, and the campaign's state the same before and after, byte for byte. It serves headless balancing first | the owner, 25 December (asks/2026-12-25-rehearsal-and-ensemble.md, §1)
    How: extend what is there: Yard.read fights a company up a ladder of foes on the ordinary engine from copies, three seeded trials a rung (src/autoplay/yard.ts), and the forecasts play fights out ahead (DangerSense). Wanted of it: the foes and the count chosen, one member changed between two readings, and the campaign held unchanged by a spec (as the player's rehearsal is: test/small/rehearsal-fight). An early user of OR-8473 (a branch of the state, DR-151); in the world, asking a master to try your arms is OR-6305 and is exercise
    Status: open (25 Dec)
    When: M22-gamma, Instruments

  @OR-11940 @P2 @direction
  Scenario: Five ways to deal the same harm, against five ways to guard, make a ring
    Wanted: The same harm in one blow, in many small ones, in a few, in linked ones or put off, against a parry, a cap on
      each blow, a skin that takes a little of each, a shared guard and a first blow slipped: fought through the ordinary
      resolution, each colour beating two others and losing to two, three of them first and then all five, with no colour's
      bonus and no table of winners. What the rules can already say, and what needed a general form, is told | the owner, 26 December (asks/2026-12-26-virtue-tournament.md; DR-438)
    Spec: test/virtue-ring.test.ts
    In: the same harm dealt five ways, against five guards
    Test: makes a ring of the first three, and of all five, each beating two and losing to two
    Status: closed (26 Dec, virtue-lab-1226): bun scripts/balance/virtue-ring.ts. Twenty-four harm of each of the five
      ways through each of the five guards comes, through the ordinary resolution, to the figures reckoned by hand, all
      twenty-five: red beats blue and gold, green red and gold, blue green and violet, gold blue and violet, violet red
      and green; red, green and blue are a ring by themselves. No colour has a bonus, no table names a winner, and the
      laboratory's conditions and acts are installed for its own fights alone (scripts/balance/laboratory.ts). The nine
      things asked of the rules are answered one by one in scripts/balance/virtue-kit.ts. One general form was added, to
      a reduction laid on its holder (LaidReduction): the least it leaves of a blow (a cap, or never the whole of it), a
      count of the harms it answers, and the kinds it answers; no content says any of them, and ordinary fights are as
      they were. Fought to the end the ring is a tendency: with harm thrown about its mean, guards renewed every turn
      and one of the two first to act throughout, it holds from 24 to 192 hit points, Green over Gold and Gold over
      Violet its weak links (85 and 66 in 100 at 96, give or take 5; at 24 Green over Gold is 53, no more than even).
      Gold's over Violet is a lead in time alone: about even at 384 and 768, and Violet's by 1,536 (69). With harm always
      the same Green and Gold are even up to 96, whoever acts first winning; and with guards renewed every third turn
      the ring does not hold from 96 up
    How: scripts/balance/duels.ts fights every pair and finds the rings; the laboratory is no part of the game
    When: M22-gamma, Instruments

  @OR-11941 @P3 @direction
  Scenario: One virtue changed on a real character changes how the character fights
    Wanted: The same virtue on a character of any calling, first level to ninth, with no work of its own for each, realized
      by what that calling can do (a heavy strike, a concentrated spell, a gathered blow); read with one virtue changed and
      nothing else: harm given and kept off, guards used, targets chosen and what was spent | the owner, 26 December (asks/2026-12-26-virtue-tournament.md; DR-438)
    Status: open (26 Dec)
    How: scripts/balance/virtue-borne.ts reads the first instance, one red virtue on a warrior and on a mage at levels 1, 5
      and 9, each against its own twin (test/virtue-borne); scripts/balance/virtue-company.ts reads two virtues of five on
      a warrior and on a cleric at the same levels, in a company of three, so that targets are chosen (OR-13630); wanted
      still, the other callings and levels
    When: M22-gamma, Instruments

  @OR-13630 @P2 @direction
  Scenario: The same character, bearing other virtues, strikes others, stands between or mends
    Wanted: Sword, Tree, Sun, Eye and Moon, two to a character, the same twice the stronger and two together a manner of
      their own; the same people on the same seeds, a warrior and a cleric alike, and what changes is whom they strike,
      whether they stand before another and when they mend, not their figures alone | the owner, 29 December
      (asks/2026-12-29-virtues-experiment.md; DR-592)
    Spec: test/virtue-company.test.ts
    In: the same character, and a warrior and a cleric alike, fights otherwise by what is borne
    Test: by Tree and Tree, stands before others for a great part of the fight, and takes their blows
    Status: closed (29 Dec, virtues-1229): bun scripts/balance/virtue-company.ts; every virtue is written in
      scripts/balance/virtues.json and none is named in the engine. The figures, and the virtues that did little, are in
      doc/design/2026-12-29-virtues-in-combat.md
    When: M22-gamma, Instruments

  @OR-13631 @P2 @direction
  Scenario: A condition inclines its holder toward a kind of act, by whom it is aimed at
    Wanted: The general form under a virtue's choosing: an authored weight on harm, mending, standing between, bracing or
      hindering, by the life left to either, whether the one aimed at is pressed or can mend, and what it is under; and
      the moment of harm done with no blow, so that a spell marks its foe as a blow does | the owner, 29 December
      (asks/2026-12-29-virtues-experiment.md; DR-592)
    Spec: test/small/leanings.test.ts
    In: what a condition inclines its holder to
    Test: is weighed by the one an act is aimed at: its life, its trade, and what it is under
    Status: closed (29 Dec, virtues-1229): Condition.leans, read by Leanings where the tactics choose, and Hooks.onHarm. No
      content says either, and four hundred seeded fights came out the same before and after, event for event
    When: M22-gamma, Instruments

  @OR-13632 @P3 @direction
  Scenario: Three ways of fighting answer one another at every level
    Wanted: Force spent early beats a guard that takes time to rise; reading a foe and unbalancing it beats one who lives by
      mending; and enduring and mending outlast the force once it is spent: for a warrior and a cleric, from the first
      level to the ninth, with no bonus of one against another | the owner, 29 December
      (asks/2026-12-29-virtues-experiment.md; DR-592)
    How: scripts/balance/virtue-company.ts --read=ring. All three hold at level 9 for both callings; at level 5 one link is
      even for each; at level 1 a fight is over before anything has had time (doc/design/2026-12-29-virtues-in-combat.md)
    Status: open (29 Dec)
    When: M22-gamma, Instruments

  @OR-13633 @P2 @defect
  Scenario: A guard nobody can see does not stop the fight
    Wanted: a blow aimed at one who is guarded goes to the guard, and where the guard was unseen it could be aimed at nobody,
      so that the fight broke off with an error ("No eligible ability target") | the laboratory of virtues, 29 December:
      a warrior made invisible while he stood before a mage
    Spec: test/small/leanings.test.ts
    In: a guard who cannot be seen
    Test: stands in no blow's way: it goes on to the one it is aimed at, and is not refused
    Status: closed (29 Dec, virtues-1229): the blow goes on to the one it was aimed at, unless its striker sees the unseen
    When: M22-beta, Game

  @OR-13634 @P3 @direction
  Scenario: A foe's mending of its own can be answered as it is done
    Wanted: A reaction to what a foe does for its own side (a cure broken in on), beside those to what it does to yours. The
      key is there (onEnemyHeal) and never sounds: a reaction is asked for only where an act falls on the other side
      (Reactions.provoke, in AbilityUse.effectOn), and no more than that is missing. So a virtue of reading spoils a
      mending beforehand and cannot break in on it | the laboratory of virtues, 29 December (DR-592)
    Status: open (29 Dec)
    When: M22-gamma, Instruments

  @OR-13635 @P3 @direction
  Scenario: What a virtue inclines its bearer to is as good for them as it is like them
    Wanted: A virtue's choosing wins as many fights as the same virtue with its choosing taken away, or more. The weights
      are fixed, and are blind to how the fight goes: a Tree stands between when a blow would have ended it. To be tried: a
      leaning that reads whether the act is worth it (the harm that is meant, and what one's own blow would take) | the
      laboratory of virtues, 29 December (DR-592)
    How: scripts/balance/virtue-company.ts --read=deaf reads the same without it
    Status: open (29 Dec)
    When: M22-gamma, Instruments

  @OR-13636 @P1 @direction
  Scenario: A virtue is a trait, set in one of a character's two places
    Wanted: Where the laboratory's gift is a condition laid on as a fight begins, a character's would be a trait it holds,
      granting what a trait grants already (abilities, and what is done as a fight begins), and leaning its holder from
      there; two places to a character, the first filled by the role until something is chosen. Shown only once a rule of
      the game is written for it, and no colour before then | the owner, 29 December
      (asks/2026-12-29-virtues-experiment.md; DR-592); "really refine combat so that the virtues matter more" | the
      owner, 30 December (asks/2026-12-30-hands-and-helpers.md)
    Status: open (29 Dec), raised (30 Dec)
    When: M22-gamma, Game

  @OR-14307 @P1
  Scenario: A shield is worn on the arm, turns blows by its armour class, and wears out as the books have things break
    Spec: test/shields-wear.test.ts
    In: a shield in the hall
    Test: is harmed only by a blow that it turned by its own bonus, and by what of it gets past its hardness, one at the least
    Sources: OR-14307; "A 'shield' should be an actual shield you equip with specific durability, not a three-hit damage-prevention boon" |
      the owner, 1 January (asks/2027-01-01-the-hall-played-on-friday.md; DR-710)
    Calls: each can be taken back. A shield is harmed by a blow that it alone turned, which would have landed without it: the SRD harms a
      shield only by a blow aimed at it, and nobody in Kyrie has that act, while the older books have this one. What the blow does to it is
      the SRD's: the weapon's harm less the shield's hardness, and half of it first from a thing shot or thrown. That it is never less than
      one is ours and not the books' (the lead, 1 January): a durability is to be seen to go, before rats too. Hardness and hit points are
      on the kind in the catalogue (a round shield's 5 and 15; 2 and 10 more to each point of enchantment), and what is left of them on the
      thing itself. Suits of armour have theirs too, and nothing harms them, for the SRD lets nobody strike at armour on a body
    Spec: test/shields-wear.test.ts
    In: a shield in the hall
    Test: breaks at the last of its hit points, and its bearer is as they would be without it
    Spec: test/shields-wear.test.ts
    In: a shield that was struck
    Test: is off the arm once broken, and is not put on again, in words; nor is it whole for having been set down
    Spec: test/shields-wear.test.ts
    In: a shield in a fight by turns
    Test: wears no more than it did
    Spec: test/shields-wear.test.ts
    In: a suit of wood
    Test: takes the whole of the first blow that lands, and of no other, and is gone from what its wearer has
    Spec: test/shields-wear.test.ts
    In: Shield, the spell, in the hall
    Test: is four points of armour for ten rounds of a first level, whatever strikes its caster, and then is gone
    Status: closed (1 Jan, wear-0101): src/rules/shields.ts and src/rules/breaking.ts. A suit of wood is a thing of the catalogue, neither
      sold nor found, and does the same in a fight by turns. Shield the spell was in the catalogue as the books have it, and nothing was
      changed in it. Of forty shields each, on a mage with no other armour, the middle one breaks at the 300th bite of a rat or so, and the
      285th stone of a kobold, fifteen of them turned by it. At a mage in bracers of defence too the dead ogre breaks one in some thirty
      blows, two of them turned; at a mage with the shield alone it misses only by a natural 1, so the shield turns nothing and never wears

  @OR-14317 @P3 @direction
  Scenario: Shields wear in the fights of the main game too, and can be mended
    Wanted: A shield there wears by the same rule as in the hall, by Breaking.inFights alone | DR-710 (the lead, 1 January: "shields there
      do not wear until I say so")
    How: what would change if they did: a blow turned by a shield throws the weapon's dice once more, so every kept trace with a shield in
      it plays otherwise from that blow on; shields are lost in fights, foes' among them, and are looted harmed; a forecast of a fight is
      kept by what the shield has left. Needed before it: a smith or a spell that mends (the SRD's Mending and Craft), a price that falls
      with the harm, the card's line on every page of things (WearTold), and no row that offers to put on a broken one.
      Shield the spell and a shield on the arm add up here, where the SRD takes the better of the two
    Status: open (1 Jan)
    When: M22-gamma, Game

  @OR-14300 @P2 @direction
  Scenario: A company of four goes down a made dungeon, and its virtues are seen in how it fights
    Wanted: Some ten rooms, one below another, with no town to go back to. Four companions, each bearing one virtue or two,
      fight by their own leanings, and the player gives few orders. The same descent can be gone down again from the same
      seed with one virtue changed, and the page tells what was done otherwise: who stood between, who mended and when, who
      struck first and at whom, and how deep each company came | the owner, 1 January
      (asks/2027-01-01-a-party-goes-down.md; DR-711)
    How: the forms in scripts/balance/virtues.json and the leanings of OR-13630; the fight that goes on by itself (OR-14114)
    Status: open (1 Jan)
    When: M22-gamma, Game

  @OR-11942 @P3 @direction
  Scenario: Two virtues of one colour win by different means
    Wanted: Courage, ardour, decisiveness and audacity are each plainly red and none another's copy: they differ in what they
      cost, when they come and how a foe may answer them, and each still has its colour's two advantages and two weaknesses | the owner, 26 December (asks/2026-12-26-virtue-tournament.md; DR-438)
    Status: open (26 Dec)
    When: M22-gamma, Game

  @OR-11943 @P3 @direction
  Scenario: Every calling, level and virtue is read by one standing laboratory
    Wanted: A suite with no page: otherwise equal characters of each calling and level with only the virtue changed, then
      across callings and in mixed companies, many seeds each, the advantage told as a tendency with its spread; and the
      builds that beat everything, the virtues that do nothing and the triggers that feed themselves are found by it | the owner, 26 December (asks/2026-12-26-virtue-tournament.md; DR-438)
    Status: open (26 Dec)
    How: after OR-11940 and OR-11941, and on the workshop's reading of a company (OR-11600)
    When: M22-gamma, Instruments

  @OR-11601 @P3 @direction
  Scenario: What a company can do is read from many fights, member by member
    Wanted: A reading of the workshop's, now that a player's rehearsal is one fight, fought by them (DR-482): its sum, by standard sets of opponents, so that two readings compare. More than harm done: how often it wins and who lives, harm given and kept off, healing and what was spent, foes' acts broken up, which acts were used and which never, how it does against each kind of foe, each member and the company as a whole | the owner, 25 December (asks/2026-12-25-rehearsal-and-ensemble.md, §1)
    How: after OR-11600; the measures are read from the fight's own record (CombatEvent), as Yard's tally is, and none is reckoned apart
    Status: open (25 Dec)
    When: M22-gamma, Game

  @OR-8013 @P3 @requirement
  Scenario: The fight's quick key takes the one way on at a fight's end
    Wanted: N12. (A requirement) T, the fight's quick key, does nothing on the fight's end. The impatient player pressed T after the last blow, and the page stayed (o019→o020, o128→o129→o130): `Go on` is the one row and T is not offered. Wanted: the fight's own quick key, held through a fight, takes its one way on at the end, as Enter does; or the page says Go on is the key. A wanted scenario of fights' feature file | cold play impatient-presser-1, 7 Dec: P19, P119–P120
    Status: open (7 Dec)
    When: M22-beta, Game

  @OR-12956 @P2 @defect
  Scenario: Whoever an aim or a thing known names, and would fight, can be rehearsed
    Wanted: A rehearsal offered the red dragon alone, a wolf just agreed to be killed not among its foes |
      careful-reader-v3-14, P84, 27 December
    Spec: test/small/hero-page.test.ts
    In: the hero page
    Test: brings to mind whoever an aim or a thing known names, and would fight
    Status: closed (27 Dec, cold14-1228): the foes are read from the words of the aims held and of what is known,
      never whoever would not fight the company, nor whoever a job turns on and does not name
    When: M22-beta, Game

  @OR-13018 @P2 @defect
  Scenario: Whoever took part in a fight that is won learns from it, standing at its end or not
    Wanted: a warrior who had hit the walled-up cantor hardest and fallen to it learnt nothing, and those behind them had
      1,980 each; nothing had told of the rule, "the thing most likely to make me stop" | impatient-presser-v3-10, P99 and
      P163, 28 December
    Spec: test/small/down-learns-too.test.ts
    In: whoever is down as a fight is won
    Test: learns from it as those who stand do
    Status: closed (28 Dec, join-1229): the experience of a fight is shared among all who took part and live, down at its end
      or standing, as the SRD has it, so the warrior who had fallen to the cantor has as much as those behind; the dead learn
      nothing of it, nor whoever was down before it began, and there is no rule left to tell
    When: M22-beta, Game

  @OR-13019 @P2 @defect
  Scenario: Whoever has the turn a blow from falling finds the way out one press past their own best moves
    Wanted: at 2 of 15, in a fight reckoned an easy one, Flee was reached by More…, More…, Other… and More other…, five
      presses for the one act wanted | impatient-presser-v3-10, P154 to P159, 28 December
    Spec: test/small/fight-way-out.test.ts
    In: a fight's way out
    Test: is then the first row past the moves of their own that would do most
    Status: closed (28 Dec, join-1229): at a quarter of their health or less, whoever has the turn finds Flee the first row
      under More…, whatever the fight was reckoned, and never above their own best moves, so it is two presses and not five

  @OR-13162 @P2 @defect
  Scenario: "Fight on" says that the player's own turn is fought for them too
    Wanted: "Fight on" spent the player's turn on a Cleave they had not chosen, and had not said it would |
      impatient-presser-v3-10, P90, 28 December
    Spec: test/small/fight-pace.test.ts
    In: the fight's pace
    Test: says before it is pressed that everyone fights by their own tactics, the player's own turn too
    Status: closed (28 Dec, cold15-1229): its note said "everyone by their own tactics, until something
      changes" (FightPace.on); how far it goes is on the row itself since OR-12267
    When: M22-beta, Game

  @OR-13460 @P1 @defect
  Scenario: The first fight of a life is seen, and so is one with whoever bars the aim's way
    Wanted: The church's dead cat, the first foe of a life and the best introduced, had fallen to one press and one sentence,
      since a fight easily won is told in a line | careful-reader-v3-16, P80, 29 December (DR-539)
    Spec: test/small/foregone-fight.test.ts
    In: a foregone fight
    Test: has its own page all the same where it is the first of a life
    Status: closed (29 Dec, first-fight-1229): the first fight of a life has its page whatever its reckoning, and so has one
      with a lone foe of a name or a painting of their own who stands in the way of the aim followed (FightShown), as the
      page, the terminal and the runner alike have it; in fifteen lives of the village it took two to four presses
    When: M22-beta, Game

  @OR-13462 @P2 @defect
  Scenario: A fight's page calls a foe by a short name, and says a thing once
    Wanted: "The dead cat of the bone-house" had stood in every line of its fight, under a head that says the bone-house, and
      cut the row that aims at it on a phone; "Coming up: You, You, The dead cat of the bone-house, Giles Hale"; "You unhurt ·
      Giles Hale unhurt" after "without a wound"; and "Isot candlelit." at the foot | the cat's fight photographed at 1280 and
      390, 29 December (DR-539)
    Spec: test/small/foregone-fight.test.ts
    In: a foregone fight
    Test: has its own page where whoever holds the way of the aim followed is called as nobody else is
    Status: closed (29 Dec, first-fight-1229): one named by the place the company stands in is called without it, in its fight
      and in what is told of it there (BandNames.there), and by the whole name elsewhere; "Coming up: you twice, the dead cat,
      Giles Hale"; no cost where nobody was hurt; the Spectrum's line of conditions leaves out a light carried
    When: M22-beta, Game

  @OR-13463 @P3 @defect
  Scenario: What a skill tells of the dead is not said of every creature of the kind
    Wanted: "Giles Hale's rites of the dead: cats are the worse for radiant." | the same photographs, 29 December
    Spec: test/small/foregone-fight.test.ts
    In: a foregone fight
    Test: has its own page where whoever holds the way of the aim followed is called as nobody else is
    Status: closed (29 Dec, first-fight-1229): "rotting cats are the worse for radiant harm", by the word the variation is told
      by (FoeLore, KindTold.varied)
    When: M22-beta, Game

  @OR-13464 @P3 @defect
  Scenario: A warning says how long it bears the company there, and "Stand your ground" what it does
    Wanted: "In 7 minutes the dead cat of the bone-house will be on you", of a cat across one room; and nothing on the page
      said what standing did that an attack did not | careful-reader-v3-16, P78, P79, 29 December
    Spec: test/small/stand-witness.test.ts
    In: a warned threat answered by standing
    Test: is reckoned on "Stand your ground" as on an attack on it, and asked before it is pressed
    Status: closed (29 Dec, first-fight-1229): "Stay, and in 7 minutes it will be on you", as a device's is said; and under
      "Stand your ground", "You wait for the grey shapes to come at you" (Patience.note)
    When: M22-beta, Game

  @OR-12265 @P1 @defect
  Scenario: A fight with the company's own doubles is red on its row, asked first, by their own faces, and worth something
    Wanted: "Stand before the glass and face your doubles" stood blue and violet, and went straight to round one of four on
      four; the doubles' faces were four empty black boxes, how hurt they were cut off under their names; and the win named
      no gain, where the owl and the render had each done | returner-v3-3, P165 to P176, 29 December
    Spec: test/small/rehearsal-fight.test.ts
    In: a rehearsal
    Test: is what a glass of the world shows: red on its row, asked at its threshold, by its own faces, and worth something
    Status: closed (29 Dec, doubles-1229): the row says "could be lost", since a company against itself always could be
      (ChoiceFight.doubles), and a thing whose one act is a risk bears that act's danger (Leaves.sole); Engage, Flee and
      Fight by rounds as before any fight; each double wears the likeness of whom it doubles, turned about; half of what
      foes as strong would be worth, once (FieldUse.doubled); and a foe's name that takes two lines is the figures' to make
      room for, never the numbers' (ZxStand)
    When: M22-beta, Game

  @OR-12266 @P1 @defect
  Scenario: A fight fought on stops only for what needs an answer, and says over the rows what stopped it
    Wanted: "Press on to the end" took one shot and stopped, the same row lit and nothing said | returner-v3-3, P154,
      29 December
    Spec: test/small/foe-intents.test.ts
    In: a killing blow said only where it is a chance worth weighing
    Test: is not said of five rats at a five-HP warrior
    Status: closed (29 Dec, doubles-1229): it had stopped for a blow that would have felled somebody at its hardest, fewer
      times than one in ten, and had then nothing left to stop for a real one; it stops now at one time in ten or more
      (Peril.material), and "Stopped: Perkin Reeve could fall to the grey render's next blow." stands over the rows in both
      dresses, where it had been a line of the log
    When: M22-beta, Game

  @OR-12267 @P2 @defect
  Scenario: "Fight on" says on its row how far it goes
    Wanted: "Fight on" ran the whole fight by itself; nothing on the row said so, "nor how it differs from 'Press on to the
      end'" | returner-v3-3, P174, 29 December
    Spec: test/small/fight-pace.test.ts
    In: the fight's pace
    Test: says before it is pressed that everyone fights by their own tactics, the player's own turn too
    Status: closed (29 Dec, doubles-1229): "Fight on until something changes", its note "everyone by their own tactics, you
      too"; "Press on to the end" is for a fight as good as won, and goes to it
    When: M22-beta, Game

  @OR-13468 @P2 @defect
  Scenario: A foe risen from the dead is not pictured as a live beast
    Wanted: The first fight's foe, the church's cat some months buried, was painted as a tabby washed and fed: a foe is a kind
      and what varies it, and its picture had been the kind's alone | the cat's fight photographed at 1280 and 390, 29
      December (DR-539)
    Spec: test/small/painted-as-it-is.test.ts
    In: the risen dead of a kind
    Test: are shown so on their cards in a fight
    Status: closed (29 Dec, fight-hand-1229): what varies a creature is read with its kind (CreaturePortraits), and a beast
      in its dead flesh or its bones is the skull there is, until a dead beast is painted (OR-12277)
    When: M22-beta, Game

  @OR-12277 @P3 @requirement
  Scenario: A dead cat is painted, and a dead beast beside it
    Wanted: A plate of a cat some months dead and up again: the thin hide sunk on the ribs and gone from the jaw, one eye, the
      head low and the back up, on the bestiary's pale ground, turned three-quarters to the left as the others are; and one of
      a four-footed beast's bones standing, for the rest of the risen. The first fight of a life begun in the village is with
      the cat. None of the 151 pictures kept nor of the creatures' plates is of a dead beast: the nearest are the skull and
      the skeleton of a man | OR-13468, 29 December; the owner paints, and none is generated in their place
    How: The plate named in the creatures' paintings for the cat's zombie, and the beast's bones for the others.
    Status: open (29 Dec)
    When: M22-beta, Game

  @OR-12278 @P1 @defect
  Scenario: A move of one's own named among a fight's first rows asks whom it is aimed at
    Wanted: "Spark", the third row of a mage's first turn against five centipedes, did nothing when it was pressed on the
      painted page, since there was more than one to choose from: it was drawn as an act of the scene, whose choices unfold
      under it, and a fight has no such place | the hand photographed with a mage at 1280, 29 December; so since the moves
      came to the first rows by name (OR-11154, 24 December)
    Spec: test/small/whom-in-place.test.ts
    In: whom to strike
    Test: is asked of a move named among the hand's first rows as of the blow
    Status: closed (29 Dec, fight-hand-1229): every row of the hand is drawn and taken one way (FightMoves.Row), whichever
      page of it the row is on
    When: M22-beta, Game

  @OR-12465 @P2 @defect
  Scenario: What a fight came to is read on a phone from the blow that ended it
    Wanted: A rehearsal's report at 390 opened at its last line, how the bout ended scrolled away over it | the cold plays of 28
      and 29 December, looked at again on 29 December
    Spec: test/small/fight-fresh-scrolls.test.ts
    In: the newest lines in the turn's own room, never under the telling's heading
    Test: is read, once the fight is over, from the blow that ended it, however much came of it (OR-12465)
    Status: closed (29 Dec, beside-fight-1229): a column kept at its end is never scrolled past the head of what it is to be read
      from, where a part of it is marked so (Scrolled.foot), which is the rule the log beside the field has had since
      OR-12537; and with three ways on under it or more, the fallen and the line of whose turn is next give it their room on
      a phone: six lines of it are in view under four rows, where there had been two and a half
    When: M22-beta, Game

  @OR-13516 @P2 @requirement
  Scenario: There is a yard to learn in, and always a fight to rehearse
    Wanted: A company that has met nobody has nobody to rehearse against. The village has a yard by its green, with
      straw men and butts: an exercise there on the first morning is a real act, which teaches something and earns a
      little, and its straw man can be rehearsed against ever after, as every foe met can | the owner, 29 December
      (asks/2026-12-29-playtest.md, DR-546)
    How: beside Exercise (III-simulation/training-trade) and the rehearsal as it is; the yard within the village's
      ten places, its rows no more than its page has now
    Spec: test/village-yard.test.ts
    In: the yard behind the smithy
    Test: gives a first bout that hurts nobody, and teaches a thing and earns a little, once
    Status: closed (29 Dec, yard-1229): behind the smithy, a path off the green, is a straw man on a post.
      "Fight the straw man in the yard" is a fight by a rehearsal's terms, on a page of its own turns, against something
      that draws back its arm before a great blow. The smith says what was seen of each calling, the rule of a great blow
      is kept in the notes, it earns some twenty experience once, and the straw man is in the company's rehearsals from
      then on (DR-565). It is one row on the smith's page, and none once it is done
    When: M22-beta, Game

  @OR-13517 @P2 @defect
  Scenario: Health is a meter in its own colour, and never "x of y"
    Wanted: A company's card, the roster, the sheet, the aside, a hireling's terms and the tending rows say "7 of
      12" yet. A meter stands for it, drawn only of whoever is hurt, still, and in view without a hand on it; a
      reader who hears the page is told "hurt", "badly hurt" or "near death". In the runner, which draws nothing,
      the figures stay | the owner, 29 December (asks/2026-12-29-playtest.md, DR-546)
    How: fight-card.tsx points, sheet-rows.tsx, party-aside.ts, recruit-said.ts, blow-asked.ts, character-sheet.ts,
      tending.ts, fight-change.ts
    Spec: test/small/health-is-a-meter.test.ts
    In: health
    Test: is drawn as a meter of the hurt alone, on each page that draws one of the company
    Status: closed (29 Dec, health-meter-1229): one reading of a body (Hurt) gives the part left and its word, and one
      meter draws it (HealthMeter; ZxBar on the Spectrum; block cells in the terminal), in the health colour, still,
      and not there of whoever is whole; the word is said where nothing can be drawn. The runner's figures stay
    When: M22-beta, Game

  @OR-13519 @P2 @requirement
  Scenario: The page's full height is a great enemy's alone
    Wanted: A lone beetle is drawn as tall as a dragon would be, because it is alone. A foe that could end the
      company, or that the country tells of, has the full height; any other stands as a card, one or many | the
      owner, 29 December (asks/2026-12-29-playtest.md, DR-547)
    Spec: test/small/great-foe.test.ts
    In: a great foe
    Test: is one that could end the company, or that any country tells of: never a beetle, however alone
    Status: closed (29 Dec, health-meter-1229): the engine says which are great (GreatFoe, CombatantRow.great), by a
      beast's measured challenge against the company's levels, a large people's counted double, and any beast of
      challenge twelve on; it has what height the others leave it, and one other alone is a card as each of three is
    When: M22-beta, Game

  @OR-13612 @P2 @requirement
  Scenario: The first foe of a life is nobody's dead pet
    Wanted: the church's cat, some months buried, was one of the eight foes a life first meets, and came at the company
      with its tail left behind | the owner, 29 December: "Why are we fighting a dead cat? This is kind of gross"
    Spec: test/small/crypt-lost.test.ts
    In: what the beast of the crypt had of the church's
    Test: is a thing that lies there, wherever the page says that one does
    Status: closed (29 Dec, no-dead-cat-1229): the church's cat is no foe of a life any more. A kite nests in the crypt in
      altar-cloths it has stolen, one of them whole and to be given back; it is beaten alone more often than not, as the
      other seven are, by sixty fights and no longer twenty (test/village-crypt.test.ts)
    When: M22-beta, Game

  @OR-13613 @P2 @requirement
  Scenario: What is terrible is told by dread and not by disgust
    Wanted: the risen dead were "dead flesh walking, slow and stinking, falling apart as it comes", a mouther was "a heap of
      flesh and mouths", a hand hung severed from a latch in the Mint | the owner, 29 December: "high, purged of the
      gross"
    Spec: test/small/foregone-fight.test.ts
    In: a foregone fight
    Test: has its own page where whoever holds the way of the aim followed is called as nobody else is
    Status: closed (29 Dec, no-dead-cat-1229): every line the game says was read for rot, slime, insides and stench, and how
      every foe is introduced; thirty were written again. The risen dead are up and walking with nobody left behind the
      eyes, a mouther whispers at the edge of the water, an empty gauntlet hangs from the latch in the Mint. Nine more words
      are kept back (data/editorial/reserved-words.json)
    When: M22-beta, World

  @OR-13520 @P2 @requirement
  Scenario: A foe is put as a fight only where there is something in it to lose or to win
    Wanted: A single beetle, "easily won", is a page of a fight with nothing at stake. Of the four things a fight
      may have (a cost that matters here, something wanted behind it, others with it, a way of its own to be met), a
      foe with fewer than two is passed as an obstacle or told in a line; the first hour's fights are counted by
      them, and none ends with nothing spent | the owner, 29 December (asks/2026-12-29-playtest.md, DR-547)
    How: doc/design/asperity.md; the crypt's tables of foes first (town/village.kyrt), then the roads and the deep's
      first level
    Spec: test/worth-fighting.test.ts
    In: a fight worth having
    Test: is one with two of the four, and one that could be the end of the company
    Status: closed (29 Dec, asperity-1229): a fight reckoned slight or fair with fewer than two of the four is told in a
      line (FightShown, Stakes). Every foe of the crypt, and every beast and dead thing of the roads, has a way past it but
      a blow: a calling's own, or a day's food thrown to a beast. The deep's bands had theirs. Counted by
      scripts/first-hour-fights.ts over the four countries of the site, a warrior's eighty moves in each: of 32 fights, 18
      were put on a page and 14 of those had two of the four; now 17 are, and all 17 have. That none ends with nothing
      spent is OR-13506 (DR-564)
    When: M22-beta, Game

  @OR-14219 @P1 @requirement
  Scenario: One who gets by the first foe meets another danger within twenty presses
    Wanted: A careful hand had the bone-house beetle on the way at press 8, "Should be won", and got by it with a stone
      thrown past, as the page offered. Then the vault (5 presses), the sale of what was in it (9), a hand hired (5),
      the boy in the crypt and his sister told (11), the voice (4) and the way down (9), and the eels, the next foe of
      any kind, at press 52 | careful of batch 67's plays, 31 December, its turns read one by one; the impatient player
      fought at press 6, the wanderer at 25
    How: another worth a fight, or the same one again, on the way that the gold leads; none put in anybody's way in the
      village
    Status: open (31 Dec)
    When: M22-beta, Game

  @OR-13506 @P2 @requirement
  Scenario: A fight put to the player spends something
    Wanted: Of the 17 fights put to a warrior in the site's four countries, nine ended with no wound, no spell and nothing
      of the day's drawn on: the crypt's in all four, each over in a round. The crypt's foes are a risk to a thief, a mage
      and a cleric alone, and cannot be stronger and still be beaten by them, so a warrior needs something else to pay
      with: the light, the hour, a thing had only of the living beast | split from OR-13520, asperity-1229, 29 December
      (DR-547, DR-564)
    How: data/generation/town/village.kyrt; scripts/first-hour-fights.ts --village
    Status: open (29 Dec)
    When: M22-beta, Game

  @OR-13619 @P2 @defect
  Scenario: The kite under the church is a first foe like the others
    Wanted: the kite that took the cat's place was called a hard fight to a lone warrior, and the aim's gold stopped before
      it (pufopude, the brothers' letter) | main's whole suite, 29 December (run 52629107360)
    Spec: test/features/world/gold-past-the-errand.pin.test.ts
    In: World › Gold past the errand
    Test: leads the jar of day from the shrine to the stair under the fallen stones by gold, at every place on the way
    Status: closed (29 Dec, first-foe-1229): the kite wore hide and had its scores rolled; it has a bird's stat block as the
      owl and the raven do, and a lone warrior is told the fight should be won, so the gold goes on past it
    When: M22-beta, Game

  Scenario: Reading a pending strike preserves replay
    Spec: test/small/heavy-blow.test.ts
    In: before a heavy blow lands
    Test: can pause at a declared blow and pass without changing either clock or the draws

  Scenario: A turn lost to daze still counts
    Spec: test/small/heavy-blow.test.ts
    In: before a heavy blow lands
    Test: charges exactly one lost turn for an owner-turn daze under either clock

  Scenario: A guard can meet the strike in rehearsal
    Spec: test/small/heavy-blow.test.ts
    In: before a heavy blow lands
    Test: rehearses a last instant guard against the declared target on a detached state

  Scenario: The threatened wizard can choose to act before the blow
    Spec: test/celerity.test.ts
    In: Celerity
    Test: offers two answers in the hand and replays both choices through the controller

  Scenario: Passing preserves the original attack
    Spec: test/celerity.test.ts
    In: Celerity
    Test: passes for free without shifting either clock or the striker’s dice

  Scenario: Defending costs the caster the next turn
    Spec: test/celerity.test.ts
    In: Celerity
    Test: pays once, guards before the blow and loses exactly the next turn

  Scenario: A borrowed shape never extends the daze
    Spec: test/celerity.test.ts
    In: Celerity
    Test: borrows a body but loses just one turn even with Faerie Charm

  Scenario: A spell without power stays out of the hand
    Spec: test/celerity.test.ts
    In: Celerity
    Test: never offers a reaction without a slot or under a casting ban

  Scenario: A blow cannot follow the wizard to another plane
    Spec: test/celerity.test.ts
    In: Celerity
    Test: loses the original blow when the caster leaves the material plane

  Scenario: A borrowed spell can break the blow
    Spec: test/celerity.test.ts
    In: Celerity
    Test: spends a second spell separately and cancels a broken blow

  Scenario: A spell with several ways to cast it is one row, which asks which way
    Spec: test/small/spell-forms.test.ts
    In: a spell with several ways to cast it
    Test: is one row, which asks who answers a summons: every one that may, each cast by its own command

  Scenario: The first foe a blow is lit at answers the danger the page has just named, or says why another is struck first
    Spec: test/lit-foe-answers.test.ts
    In: the foe a blow is lit at
    Test: is never one the page has not warned of, unsaid, in any turn; and the runner lists them the same

  @OR-14104 @P1 @defect
  Scenario: Flee, where its row says that it is sure, is a flight at the first press
    Wanted: In a fight begun on the long haulage the row said "Flee, sure, now, ends the fight for all". Pressed twice, it changed
      nothing and said nothing; after Second Wind the same row fled | a blind play of the painted page at 610724d3, 31 December (cold/r6-1231-impatient, turns 63 to 67)
    How: found again first, on the page and in the engine, with one of the company near death and a second's turn waited on
    Spec: test/fight-geometry-browser.test.ts
    In: a fight that holds still
    Test: at a fight's threshold lists the rows drawn, and flees at the first press as a click and the keys do
    Status: closed (31 Dec, faults-1231): the page's own row fled at the first press all along, by a click and by the
      keys; every Flee that did nothing, in both plays (impatient 64 and 65, wanderer-b 36 and 37), was the runner's:
      its driver found no lit row at the threshold and sent the act round the page, which a fight does not hear. It
      seemed to work after Second Wind or Engage since either had engaged the fight. The driver presses the row where it
      is drawn, and in a fight fails aloud where it finds none
    When: M22-beta, Spectrum

  @OR-14105 @P1 @defect
  Scenario: An order to the company spends nothing that is had once a day, and nothing that wounds whoever uses it
    Wanted: "Company, strike" had the player's own character use The Bride's Due on a bat: a power had once a day, which wounded
      them and tore their armour. No row had offered it, and the player took it for a dagger's blow told wrongly | a blind play of the painted page at 610724d3, 31 December (cold/r6-1231-impatient, turn 46)
    How: whoever is ordered uses a plain blow, or what may be used again and again; a power that costs is spent by its own row
    Spec: test/small/spared-uses.test.ts
    In: a turn fought for the company
    Test: spends no power had once a day, that wounds its bearer, whichever way it is left to them
    Status: closed (31 Dec, faults-1231): so too "Let … fight this turn", "Fight on until something changes" and the
      runner's and the terminal's own (SparedUses). A cure for one of theirs near death is still given, whatever it is
      spent from, and a hireling, who has no rows, casts as they judge best
    When: M22-beta, Spectrum

  @OR-14109 @P1
  Scenario: A row that may bring on a fight says so, and how hard a one
    Spec: test/failing-brings.test.ts
    In: a try that may bring on a fight
    Test: says so, where they fall on the company at once
    Sources: a blind play of the painted page at 610724d3, 31 December (cold/results, wanderer, turns 34 and 35)
    Status: closed (31 Dec): the row says "fail, and you fight: beyond you", or "fail, and you go or fight" where failing only
      ends their leave to be there, in the words a foe is judged by; every try in the data whose own failure brings one was read; and who casts a spell for
      it is said once. A fight brought later by a rule of its own is OR-14036

  @OR-14036 @P2 @defect
  Scenario: A try whose failure brings a fight by a later rule says so too
    Wanted: A failure that only sets a mark, which a rule reads a turn or more later, brings a fight its row does not name: the
      mint's fuse (the bailiff wakes), the Silent Lord's hunt, the tins of bound-howe (the foreman), the hum of the arcology |
      read from the data for OR-14109, 31 December
    How: the act says whom its failure rouses, and Provocation reads it as it reads whom a failure sets on the company
    Status: open (31 Dec)
    When: M22-beta, World

  Scenario: says on its row that failing means a fight, and how hard a one
    Spec: test/features/conflict/going-in-unseen.pin.test.ts
    In: Conflict › Going in unseen
    Test: says on its row that failing means a fight, and how hard a one

  @OR-14142 @P2 @requirement
  Scenario: The fires of a hall burn, by a small language of substances, shapes and moments
    Wanted: "a simple pattern language for expressing different elements and conditions"; "we can animate the flames in the
      braziers" | the owner, 31 December (asks/2026-12-31-a-language-for-effects.md; DR-688)
    How: from the page's embers (web/reader/ember-field.ts and its lookbook instrument); a page of the lookbook sets every
      substance against every shape; the arenas' braziers are the first use. Acceptance: fire, smoke and embers are each a line of
      plain values; the braziers burn with their light moving on the floor, seen near and far; the same key and time draw the
      same picture; sixteen fires cost under 2 ms a frame at 1280; still where less motion is asked for; nothing flashes
      (test/small/no-flash)
    Status: open (31 Dec)
    When: M22-gamma, Game, before OR-14113

  @OR-14113 @P2 @requirement
  Scenario: A spell is seen for what it is, by a few marks that every fight draws
    Wanted: "a small vocabulary of visual primitives driven by resolved combat events"; "this should also help us with
      visualization of magical attacks which could add a lot just to normal combat" | the owner, 31 December
      (asks/2026-12-31-a-row-a-classical-look-and-four-slots.md; DR-683)
    How: bolt, ray, burst, cone, aura, wall, chain and double, each drawn from the receipt of what was done: from whom, to
      whom, of what (fire, force, cold), how long, how strongly. The mark settles nothing. Made for the survival game's hall
      first and then for the fight's page. Acceptance: ten spells are told apart by somebody who has not been told their
      names; still where the player asks for no motion; nothing flashes (test/small/no-flash)
    Status: open (31 Dec)
    When: M22-gamma, Game

  @OR-14151 @P2
  Scenario: A bolt is seen to fly and to break, and lights whatever it goes by in its own colour
    Spec: test/small/effects.test.ts
    In: A bolt of a spell
    Test: lights whoever is near in its own colour, which the card has room to be told of
    Sources: OR-14151 (the first mark of OR-14113): a page tells of a bolt by plain values, where it is and which way it goes, and
      the hall draws it, its light and the shadows that it throws
    Status: closed (31 Dec): web/effects/spell-marks.ts, handed on by a thing's mark or a frame's marks (arena-painter.ts). Twenty
      in the air cost 1.5 ms of script a frame. With effects off a page's own picture of a bolt is drawn

  @OR-14152 @P2
  Scenario: A rat that is struck shrinks back and comes on, and dust flies from its coat the way the blow went
    Spec: test/small/figure-mesh.test.ts
    In: the joints as they go
    Test: a rat has fewer than two hundred and fifty faces, and is on the floor as it runs, smells about, is hurt and lies dead
    Sources: OR-14152: a blow that lands is seen on whoever it met, and never as gore (DR-589)
    Status: closed (1 Jan): how far through it a body is (Body.hurt, arena-painter.ts), and web/effects/blow-marks.ts for
      the dust, which gives no light. Nobody but a rat shrinks from a blow as yet

  @OR-14153 @P2
  Scenario: A ray, a burst, a cone, an aura, a wall and a chain are each seen for what they are
    Spec: test/small/effects.test.ts
    In: A spell over more than one place
    Test: goes as far as it is told to, and is hidden by whoever stands before it
    Sources: OR-14153 (the marks of OR-14113 after the bolt): a page tells of each by plain values, from where, to where, of
      what, how long since and for how long
    Status: closed (1 Jan): web/effects/spell-fields.ts, of fire, flare, cold, frost, force, veil, lightning, radiance and
      poison (substances.ts). With a hundred rats in view none costs the card more than .4 ms, but a fireball 1.6 and foul
      air .8. The double of somebody is not drawn yet, and nobody who did not make them has been asked to tell them apart

  @OR-14114 @P1 @requirement
  Scenario: Ten fights of a first evening are watched press by press, and what a fight asks of a player is said
    Wanted: "normal combat really needs a rethink"; "The normal condition of combat should be forward progression" | the
      owner, 31 December (asks/2026-12-31-a-row-a-classical-look-and-four-slots.md; DR-684)
    How: ten fights as four kinds of player meet them, on the page: presses, seconds in which nothing happened, choices that
      differed in what came of them, and what was seen of each blow. One page of findings with pictures; then one fight that
      goes on unless it is held, for the owner to play beside today's. Before OR-10930 and OR-8489, which it orders
    Status: open (31 Dec). Done (1 Jan): the ten watched and the page of findings (doc/design/2027-01-01-ten-fights-watched.md),
      and a first cut of the one that goes on, of four bats and a centipede, on a page of the lookbook
      (web/lookbook/fight-goes-on-page.tsx). Left: a fight that never stops, the rat; both measured against the ten; and the
      owner's judgment of it, before anything of it is in play
    When: M22-beta, Game

  @OR-14115 @P3 @direction
  Scenario: Charms, builds and the traditions of magic, come out of the survival game into a life
    Wanted: "make the underlying combat system expressive enough that several very different games and instruments can draw
      pleasure from it" | the owner, 31 December (asks/2026-12-31-a-row-a-classical-look-and-four-slots.md; DR-683)
    How: once the first slice has been played (OR-13983), in this order as it earns them: a charm that a life keeps for good;
      builds named by what they do, which what is found leans towards and nobody has to choose; spells sorted by what they
      are made of and how they are worked, to find the ones that are missing; a mathematician whose doubles, wards and
      conditions have to be understood to be beaten; companies and crowds on a drawn country. Each its own row when begun
    Status: open (31 Dec)
    When: M23, Game

  @OR-14202 @P2 @requirement
  Scenario: A mage and a foe fight in a hall with no page, on even ticks, by the rules and with places to stand
    Wanted: "the critical path to the survivor game so we can go about it in a structured way" | the owner, 31 December
      (asks/2026-12-31-the-path-to-the-survival-game.md; DR-683)
    How: a small engine apart from web/, which is given a floor's ground that can be walked, who stands where, and each tick where the player
      goes; the rules settle every spell and blow, and give back receipts. Acceptance: a bolt goes off by itself at the nearest in reach
      and is stopped by a wall; a round is about a second; the same key and moves end the same twice; a minute with one foe is resolved
      in under a second; the page draws from the receipts and settles nothing
    Spec: test/hall-fight.test.ts
    In: a fight in a hall with no page
    Test: the same key and the same hand make the same fight, and another key another
    Status: closed (31 Dec, survival-1231): src/survival, which the runtime owns and no page is known to. A spell's range is kept with the
      spell, for 378 of them (data/catalog/spell-ranges.json; test/small/spell-range), at five feet to a square; what lasts is counted by the
      round, which is a second; and a minute with one foe takes under a tenth of one. That the page settles nothing is held by OR-13983

  @OR-14203 @P2 @requirement
  Scenario: A hundred foes come on round the pillars, and neither stand in one another nor cost a path each
    Wanted: "crazy ragdoll physics magic-orb bullet hell" | the owner, 31 December (asks/2026-12-31-the-map-asks-the-world.md; DR-683)
    How: one field of ways to the player over the hall's ground, worked out again as the player moves and read by every foe; bodies push one
      another apart. Acceptance: none goes through a wall or stands for ever behind a pillar; a hundred come on from four doors and the hall
      keeps its frames (OR-14197); the same key ends the same twice with no page
    Spec: test/hall-fight.test.ts
    In: a fight in a hall with no page
    Test: a hundred come on round the walls, and none stands in another or for ever behind a wall
    Status: closed (31 Dec, practice-1231): one field of ways, found again when the player has come to another part of the floor (HallWays);
      bodies put off one another by squares (HallCrowd); a hundred in the practice hall (arenas/hall) take some 0.7 ms of a tick of 33

  @OR-14055 @P1 @requirement
  Scenario: A run in the hall begins with a few rats, and ends when whoever plays is down
    Wanted: "the critical path to the survivor game so we can go about it in a structured way" | the owner, 31 December
      (asks/2026-12-31-the-path-to-the-survival-game.md; DR-683)
    How: five rats at first, and a few more in each ten seconds than in the last, from out of sight; the books' hit points, and nobody made
      whole; a spark from each that falls, which comes from two squares off; a level for enough of them, by a table of ours, at which all
      stands still for a choice of three cards; the end told, and one press for another run. Acceptance: of a thousand runs with no page,
      the middle one of a hand that keeps its distance lasts three to five minutes; most of a hand's that stands are over inside one; no
      kind of hand is down before twenty seconds in more than one of ten; what the page plays is the same when played back with no page
    Calls: each can be taken back. A rat is half as quick as the mage, as the books have them, and bites only who it touches. A level gives
      hit points and no more missiles, which are a card. The longer reach is for sparks, since a missile already goes off as far as is seen.
      In the hall alone, a bite of a single point leaves no wound that bleeds; the rules of the game are as they were
    Spec: test/hall-run.test.ts
    In: a run in the hall
    Test: who only stands is down in a minute and a half, not in a quarter of one, and the run is then over
    Status: closed (31 Dec, loop-1231): src/survival/hall-run; the numbers are scripts/survival/hall-runs.ts's, a thousand to a hand.
      Whoever keeps a distance lasts 211 s in the middle of them (139 to 291 for the middle half), one who goes in a circle 115 s, and one
      who stands 51 s, 719 of those inside a minute; one of all three thousand is down before 20 s.
      The page is held to the same run by test/hall-replay

  @OR-14056 @P2
  Scenario: The mage and the rats of a run are seen in the round where the effects are on
    Spec: test/hall-hand.test.ts
    In: a run in the hall as a painter is told of it
    Test: tells whoever draws it whether a rat runs or stands, and how far down one is that has fallen
    Sources: OR-14056 (the lead, 31 December, of OR-14150's rats: "Take them as the next commit"): the hall tells each body by plain
      values, and keeps its plain picture for the bare painter, which X goes back to
    Spec: test/hall-hand.test.ts
    In: a run in the hall as a painter is told of it
    Test: keeps where a bolt broke and how the rat it met was struck, for whoever draws effects
    Status: closed (1 Jan, hall-round-1231): web/arenas/hall/hall-scene, and hall-marks for how a bolt flies and breaks, and for the dust of
      a blow (SpellMarks, BlowMarks). With a hundred rats, from a key to the screen is 24 ms in the middle and 32 at nine
      in ten, where the bare one is 14 and 28, and no frame is late.
      A number lost stands over the mage's head, as a wall beside them hid it

  @OR-14057 @P1
  Scenario: A run in the hall is begun from the title, by the arenas behind its sword
    Spec: test/hall-browser.test.ts
    In: the plain hall by hand
    Test: a run is among the places of the arenas behind the sword, and every way out of it leads up to the hall
    Sources: OR-14057 (the lead, 1 January; DR-234): "Rats in the hall" stands among the arenas' names, and is a page of its own. Escape and
      its Back lead to the arena it was left from, and Back there to the title
    Status: closed (1 Jan, hall-door-1231): ArenaPage's places. Each coming in is another run, by a key of its own

  @OR-14058 @P1
  Scenario: A run is played in the hall of the tree, and rats come by its gates and its stairs
    Spec: test/hall-floor.test.ts
    In: an arena played in as a hall
    Test: has all who come after the first five come in by a door that is not in view
    Sources: OR-14058 (the lead, 1 January): the floor as it was painted in place of plain squares; its pillars, its tree and its water in the
      way of mage and rats alike, and a bolt goes over water; the keys as quick as they were
    Calls: each can be taken back. The first five are in the hall already, out of sight, or nothing would come for ten seconds. A rat left sixty
      squares behind comes in again by a gate nearer by. What is loose in the hall is left out, as the rules know of none of it
    Status: closed (1 Jan, hall-tree-1231): HallRoom.told makes any arena a hall to play in, and HallTiles draws it. Of a thousand
      runs to a hand (scripts/survival/hall-runs.ts), whoever keeps a distance lasts 194 s in the middle of them (137 to 266 for the middle
      half), one who goes in a circle 112 s, and one who stands 68 s; none is down before 20 s. With a hundred rats, from a key to the
      screen is 19 ms in the middle and 30 at nine in ten with the effects off, and 20 and 29 with them on

  @OR-14059 @P1
  Scenario: Whoever plays in the hall sees each rat that comes for them, meets one soon, and is told no more than they need
    Spec: test/hall-hand.test.ts
    In: a run in the hall as a painter is told of it
    Test: has the leaves thinned for each living rat that is near, and its line drawn over them (OR-14059)
    Sources: OR-14059 (the lead, 1 January): "rats under the tree are hard to see, which is unfair in a game of not being touched"; "A player who
      walks should meet the first within eight seconds"; the help "stands over the floor all the while; let it go after the first step and the
      first fan"
    Calls: each can be taken back. The leaves go thin for a rat within ten squares of the mage as they do for the mage, and each rat beneath them
      has a pale line over them: thin leaves alone left a brown rat on brown boughs, and the line alone stood in the air over full ones. Where
      none has been near for two and a half seconds, the rat that is furthest off comes in from just out of sight, on the side that whoever
      plays goes to; indoors alone. None comes in nearer than eight squares, as on a phone it did. How to walk is told until one square has been
      walked, and the fan until it is used, or for twenty seconds of a run, at the foot of the page
    Spec: test/hall-floor.test.ts
    In: an arena played in as a hall
    Test: has whoever walks any way from the start meet a rat within eight seconds (OR-14059)
    Spec: test/hall-browser.test.ts
    In: the plain hall by hand
    Test: how to walk is told until the first step, and of the ring once it is full (OR-14059)
    Status: closed (1 Jan, hall-seen-0101): HallUnder, HallTide.meets and HallWords.ways. Of 128 walks from the start, sixteen ways each, in the
      hall of the tree, each met its first rat within 6.1 s. Of a hundred runs to a hand, whoever keeps a distance lasts 216 s in the middle
      (224 before), one who goes in a circle 139 s (136), and one who stands 72 s (68); none is down before 20 s. Under the tree with a
      hundred rats, from a key to the screen is 14 ms in the middle and 21 at nine in ten with the effects off, and 15 and 27 with them on.
      A run with no page takes a third of the time it did: the ways about the hall are found no further out than somebody asks

  @OR-14260 @P1
  Scenario: Three spells stand in the slots of a run, and differ in where one must stand for them
    Spec: test/hall-slots.test.ts
    In: what stands in the slots
    Test: flames go out the way one goes, on all within three squares there, and wait until there is somebody
    Sources: OR-14260 (the lead, 1 January; DR-683): "three spells that differ in where one must stand for them, and not in numbers: one that
      goes ahead, one round the mage, one that stays where it is laid", by the books and their Orsino facts; "the choice at a level changes
      how one walks for the next minute; judge every card by that, and drop any that fails it"
    Calls: each can be taken back. Burning Hands goes ahead, Flaming Sphere rolls about the mage three squares off, and Web is laid behind them
      and stays. Each is offered from the level at which a mage of the books can cast it, and one of three cards is a spell while a slot is
      free. The missile keeps the first slot and is one each second all the run: as it grew by the books, no other spell was worth taking.
      Another missile, a shorter wait and a shorter rest are no longer cards, as nobody walked otherwise for them. Fire burns a web, and all in
      it, by the books' two four-sided dice. To make up for the missile fewer rats come later on, and a few more at first; one who stands now
      outlasts a minute, where OR-14055 asked for less
    Spec: test/hall-slots.test.ts
    In: what stands in the slots
    Test: fire burns a web, and whoever is in it
    Status: closed (1 Jan, hall-slots-0101): src/survival/hall-slots and the three beside it, drawn by web/arenas/hall/hall-fires. No spell is the
      best for every hand. Of a hundred runs to each in the hall of the tree, each with one spell from the start, the middle one lasts,
      with none, the hands, the sphere and the web: 145, 152, 150 and 164 s for whoever keeps a distance; 114, 148, 120 and 123 s for one
      who goes in a circle; and 79, 108, 84 and 124 s for one who stands. Of forty by a hand that walks for the spell it has: 145, 148, 199
      and 176 s. None is down before 20 s. With the three as they are offered whoever keeps a distance lasts 182 s

  @OR-14261 @P1
  Scenario: Whoever sees a spell of a run knows at once whom it burns or holds
    Spec: test/hall-slots.test.ts
    In: the spells on the page
    Test: flames are held as long as the rules have it, go with whoever they go out from, and bend as they turn
    Sources: OR-14261 (the lead, 1 January): "Burning Hands does not read"; "a fan in front, bright at the hands and ragged at the edge, as
      wide as what it burns, so that somebody sees at once who will be caught; over in a third of a second"; of the ball, "does it throw
      light on the floor?", and of the web, "can one tell which rats are held?"
    Calls: each can be taken back. The flames go along with the mage, who had run through them and out before they were over. Rats stand
      dark before them. The ball lights the floor about it, and a rat that a web holds is wound in white threads, and is free once the
      rules have it so
    Spec: test/hall-slots.test.ts
    In: the spells on the page
    Test: the page is told which of them a web holds
    Spec: test/hall-slots.test.ts
    In: the spells on the page
    Test: whoever lets flames go straight across or down the floor is lit by them, and never black
    Status: closed (1 Jan, hall-flare-0101): web/arenas/hall/hall-flare draws each fan for the very way it goes, once, in 1 to 4 ms; looked at
      over the pale floor, the dark star and beneath the tree, each of four ways, with the effects off and on. With them on, the mage had
      been black for as long as flames went straight across or down: a light that reaches nowhere was divided by nought

  @OR-14334 @P1
  Scenario: Plain foes in the hall shoot plain arrows and sling plain stones
    Spec: test/hall-foes.test.ts
    Test: draws it for as long as is told before the arrow goes, and it hurts as a small bow of the books does
    Sources: OR-14334 (the owner, 1 January): "they need to be mundane arrows" (asks/2027-01-01-the-hall-played-on-friday.md; DR-725)
    Spec: test/hall-foes.test.ts
    Test: leaves its arrow in the floor behind one who stepped aside, or in a wall, or in whoever it harmed
    Spec: test/hall-foes.test.ts
    Test: an arrow goes up and comes down, and is left in what it met for a while
    Status: closed (1 Jan, hall-runs-0101): src/survival/hall-shooters, web/arenas/hall/hall-flights and hall-shafts, and web/arenas/beasts/two-bow

  @OR-14335 @P1 @requirement
  Scenario: The Shield spell is known for a shield at first sight, and for a spent one when it bursts
    Wanted: "not clear it's actually a shield at all" | the owner, 1 January (asks/2027-01-01-the-hall-played-on-friday.md; DR-725)
    How: a tall pane of force with a rim, off the body, turned to the nearest danger, before or behind the figure by where it stands. Acceptance: it
      goes through nobody from any of the eight sides; somebody told nothing calls it a shield; a blow turned aside is seen to be
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14336 @P1 @requirement
  Scenario: Each choice at a level changes how the next minute is played
    Wanted: "the choices need to be much more meaningful" | the owner, 1 January (asks/2027-01-01-the-hall-played-on-friday.md; DR-725)
    How: a level offers a spell, or a charm to graft where one will (DR-726); some pairs make a third thing. Acceptance:
      players who differ by one choice differ in where they stand, how near they let foes come and what they do; no choice is best in
      most runs; the owner, after three runs, can tell them apart by what was chosen
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14338 @P1 @requirement
  Scenario: A charm is grafted on any spell, and does there what suits its family
    Wanted: "grafted onto a spell to permanently enhance it" | the owner, 1 January (asks/2027-01-01-the-hall-played-on-friday.md; DR-726)
    How: one table of families by charms, with a worked-out default in every cell and hand-made cells over it. Acceptance: every charm does
      something one can see and use on every family; a charm or a spell is added by one entry, with no case written for a pair; two charms on a
      spell compose; the same graft does the same in a fight by turns
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14339 @P1 @requirement
  Scenario: Most of the wizard's spells can be learned and cast in the hall
    Wanted: "most wizard spells available soon even if the animations are rough" | the owner, 1 January (asks/2027-01-01-the-hall-played-on-friday.md; DR-726)
    How: families read from the books' entries, 375 of them the wizard's. Acceptance: every one whose entry says enough goes off by its family's
      rule and drawing, and the rest are listed by name with what is missing; no frame is lost to them
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14340 @P1 @requirement
  Scenario: Five slots say when, and each takes a spell, a thing's power or a charm alone
    Wanted: "there should be five slots" | the owner, 1 January (asks/2027-01-01-five-slots-and-an-algebra-of-combat.md; DR-727)
    How: primary, area, aura, reaction and signature; a charm alone works on the slot's own subject. Acceptance: fork in the aura gives mirror
      images to whoever has it, mage or not; each of the first charms does something one can see and use in each slot; a reaction goes off on
      its condition and at no other time; no colour is tied to a slot
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14341 @P2 @requirement
  Scenario: A weak effect coats them, blows stir it, it spreads, and something sets it off
    Wanted: "combine coating, agitation, propagation and detonation" | the owner, 1 January (asks/2027-01-01-five-slots-and-an-algebra-of-combat.md; DR-727)
    How: one substance on a foe, counted and bounded, had from several spells. Acceptance: the four steps are seen on the foes themselves; the
      burst goes by how much was laid; a build of it is played unlike one of plain blows, and neither is best in most runs
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14342 @P2 @requirement
  Scenario: Two effects that cross make a third, by a rule over what they are made of
    Wanted: "active effects participate in the world and interact with other effects" | the owner, 1 January (asks/2027-01-01-five-slots-and-an-algebra-of-combat.md; DR-727)
    How: fire on web, frost through fire, a missile through the shield of force. Acceptance: each is found in play without being told and named
      once; the rule says what is kept of owner, path, force and time, and is not in the drawing; no crossing goes on without end
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14343 @P1
  Scenario: A foe struck by fire may burn, and fire goes from one to another
    Spec: test/hall-burning.test.ts
    Test: whoever burns is told of it, loses hit points round by round, and it goes out by itself
    Sources: OR-14343 (the owner, 1 January): "a chance to catch enemies on fire, for fire to spread" (asks/2027-01-01-the-hall-played-on-friday.md; DR-728)
    Spec: test/hall-burning.test.ts
    Test: fire goes from one to another in a crowd, and one spark does not clear it
    Spec: test/hall-burning.test.ts
    Test: a web is burnt by whoever crosses it alight
    Spec: test/hall-burning.test.ts
    Test: whoever fire does nothing to does not burn
    Status: closed (1 Jan, hall-burning-0101): src/survival/hall-burning; that one burns, and for how long, is the catalogue's own condition, as in a fight by turns. Not
      done: in a fight by turns nobody who burns sets light to another, since nobody there stands at a place to touch from; and whoever plays
      in the hall never catches, neither from a foe alight nor from their own fire

  @OR-14346 @P1
  Scenario: A run in the hall rises from a kind first minute to a frenzy by the sixteenth level
    Spec: test/hall-slope.test.ts
    Test: it is seen where whoever runs will be, straight on or round; and in the first minute nobody looks
    Sources: OR-14346 (the owner, 1 January): "more frantic -- way more juice (at least by level 16) … faster enemies, more danger" (asks/2027-01-01-more-frantic-and-joined-up.md; DR-729)
    Spec: test/hall-slope.test.ts
    Test: a club comes down where one who runs round comes to, and not where one is who has turned
    Spec: test/hall-slope.test.ts
    Test: wolves come each from a side of its own, and some rats go to where whoever runs will be
    Spec: test/hall-slope.test.ts
    Test: all quicken together as the run goes on, and after the first minute a few rats more than the rest
    Spec: test/hall-slope-runs.test.ts
    Test: who only runs in a ring is down by the fourth minute, and who looks and turns comes to the sixteenth level
    Spec: test/hall-slope-few.test.ts
    Test: who only runs in a ring outlives the first minute, and two in three of them a quarter more
    Status: closed (1 Jan, hall-thirty-0101): src/survival/hall-going, hall-hunts, hall-bands, hall-tide, hall-levels. Over twenty-one seeds the hand that only
      circles has its middle run end at the 206th second, at the twelfth level; before, at the 367th, at the twentieth. Of four who came to the sixteenth
      level and then stood still, three were down in 6 to 13 seconds and one in 32. Since fire catches (OR-14410) the middle one of the twenty-one
      ends at the 209th second, at the twelfth level; the same day without it, at the 178th, at the eleventh. How the frames hold with so many kinds at once is OR-14344's

  @OR-14347 @P1
  Scenario: A blow throws whoever it strikes, and they strike what they are thrown at
    Spec: test/hall-thrown.test.ts
    In: the thrown
    Test: strike whoever they come against, who goes on less far; and it comes to an end
    Sources: OR-14347: "more effective use of ragdoll physics" (the owner, 1 January; asks/2027-01-01-more-frantic-and-joined-up.md; DR-729)
    Calls: each can be taken back. Who dies of a blow with a side to it is thrown at least seven tenths of a square, and who lives only by one
      that took most of what they had, or by its own push; a wide one goes a third as far. They lie half a second. Whoever they knock over takes
      the books' die of a fall for each two squares left, and knocks nobody over in turn. Fire throws all it reaches out past its edge. Jars by
      the walls break, and hold nothing. How a body falls is the page's alone (test/loose-body.test.ts), and what breaks is the rules'
      (test/hall-jars.test.ts)

  @OR-14348 @P1 @requirement
  Scenario: What is chosen in the hall makes a path, and there are many of them
    Wanted: "better upgrades, real development paths, way more build options" | the owner, 1 January (asks/2027-01-01-more-frantic-and-joined-up.md; DR-729)
    How: a level offers what deepens the path, what opens another and what crosses two; now and then a turning that changes how all is played.
      Acceptance: at least six paths of the mage alone are won by seeded runs that play unlike one another, and no offer is a bare number
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14355 @P1 @requirement
  Scenario: Each of the company has a large row of their own in a fight by turns
    Wanted: "separate your party into three big rows, not have them clustered together" | the owner, 1 January (asks/2027-01-01-the-explorer-joined-to-kyrie.md; DR-732)
    How: one under another, each with its portrait, how it fares and when its turn comes. Acceptance: looked at on 1280 and 390, the three are
      told apart at a glance, and the foes are still the picture
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14356 @P1 @requirement
  Scenario: A fight by turns shows its effects by what draws them in the hall
    Wanted: "use some of the animations we've designed to express effects" | the owner, 1 January (asks/2027-01-01-the-explorer-joined-to-kyrie.md; DR-732)
    How: from the one record of a blow. Acceptance: fire, force and a shield are seen where they happen; a turn is no longer for it; whoever asks
      for less motion has a still
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14357 @P1 @requirement
  Scenario: Time runs in a fight by turns unless whoever plays has turned it off
    Wanted: "use continuous combat time properly there unless you've opted out" | the owner, 1 January (asks/2027-01-01-the-explorer-joined-to-kyrie.md; DR-732)
    How: the readiness clock from the first beat. Acceptance: a quick one acts more often and is seen to; time waits while one chooses; off is
      kept from fight to fight
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14358 @P1 @requirement
  Scenario: Fire goes up a ladder from an ember to a field that burns, and one sees how far somebody has come
    Wanted: "embrace this opportunity to establish an entire progression of fiery techniques" | the owner, 1 January (asks/2027-01-01-overdoing-the-juice.md; DR-733)
    How: each step has its own shape and its own weight, and the first is small. Acceptance: the steps in one picture are put in order by whoever has
      not seen them; three builds at the fifteenth level are told apart in thirty seconds of film
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14359 @P1 @requirement
  Scenario: A web in the hall is ropes with height, which hold, sag, tear and burn
    Wanted: "the effects (for _flame hands_ and _web_ especially) don't seem right" | the owner, 1 January (asks/2027-01-01-overdoing-the-juice.md; DR-733)
    How: strung between walls, things and bodies, in front of some and behind others. Acceptance: who is held is seen to be held and pulls at
      it; fire runs along it; no flat picture lies on the floor
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14360 @P1
  Scenario: A heavy blow in the hall is felt: time stops for a moment, the view shakes by its weight, and pieces fly
    Spec: test/blow-felt.test.ts
    In: how heavy a blow is felt to be
    Test: a small one is nothing, and forty at once stop time once, for no longer than a tenth of a second
    Sources: OR-14360: "hit flashes and brief hit-stop … camera shake proportional to impact" (the owner, 1 January;
      asks/2027-01-01-overdoing-the-juice.md; DR-733)
    Calls: each can be taken back. Time stops for 40 to 90 ms, and no more than once in a third of a second; whoever plays walks on through it, and
      so do stones and arrows, which may yet strike them; the rules' clock never stops. Whoever asks for less motion has none of it

  @OR-14363 @P1 @requirement
  Scenario: What protects in a fight is known for one family, and each of it by its shape
    Wanted: "retain that pattern for other protective effects … wards, invulnerability globes" | the owner, 1 January (asks/2027-01-01-radiant-gardens-and-wards-of-glass.md; DR-735)
    How: the shield's panes, ringing and breaking, in the shapes of DR-735. Acceptance: a globe lets people through and stops a spell of the levels the
      SRD says, and is seen to; arrows hang and drop; three of the family at once are told apart in a picture
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14366 @P1 @requirement
  Scenario: A run in the hall goes on to the thirtieth level, and each level past the twentieth takes away a limit
    Wanted: "It should go at least to 30" | the owner, 1 January (asks/2027-01-01-two-goals-and-thirty-levels.md; DR-737)
    How: the books' table ends at twenty and the hall stopped with it; after that the body stays and a mastery comes with each level.
      Acceptance: seeded runs reach thirty and a few are won; no offer past twenty is a bare number; no one thing alone reaches it
    Status: open (1 Jan). In the hall (hall-thirty-0101; test/hall-levels.test.ts, test/small/masteries.test.ts): the thirty levels, foes past the twentieth
      that answer what is leant on, a last crowd that wins the run, and three masteries. Not done: a mastery for each of the ten levels, which now have a
      charm or nothing once those are had; and that no one thing alone reaches the thirtieth is not measured.
      Who aims, with what is offered and no plan (1 January): 7 of 21 won, at 702 to 713 s, with the first last crowd, and 5 of the 12 that were played to the
      end with that crowd doubled. Who circles falls at 128 to 327 s, the middle at 206, and none wins.
      A wing was a safe place (20 seeds, who circles, stopped at 420 s): in the chapel 14 stood at the end, in the round hall 5, the middle there 255 s. A dead
      ogre is wider than the chapel's door, and stood in it with all the others behind. Now it stoops, and the lesser run past it (test/hall-floor.test.ts).
      That alone did not mend it (17 stood in the chapel, 6 in the round hall): a narrow way holds many behind it. So those who wait there too long come down from
      the gallery at the walls of that very room (test/hall-leaps.test.ts, test/hall-leapt.test.ts). The same seeds: in the round hall none stands, the middle
      230 s; in the chapel 12 of 20 yet, and in two of those all 145 were held somewhere else for the last two minutes. So a wing is a better place yet
    When: M22-beta, Game

  @OR-14367 @P1 @requirement
  Scenario: There are twenty spells and more to choose from in the hall, of every family
    Wanted: "let you select more spells" | the owner, 1 January (asks/2027-01-01-two-goals-and-thirty-levels.md; DR-737)
    How: by the families, substances and sizes that the catalogue has by rule, rough at first.
      Acceptance: twenty can be had and seen at a glance; each differs from every other by more than its colour; none costs a frame
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14368 @P1 @requirement
  Scenario: One thing that is chosen in the hall makes what another uses, and the card says so
    Wanted: "start developing the configuration/buildlet side of things" | the owner, 1 January (asks/2027-01-01-two-goals-and-thirty-levels.md; DR-737)
    How: coat, stir, spread and set off first; then cold and a heavy blow, drawing together and one stroke, a guard and its answer.
      Acceptance: each is had from three spells or blows at the least; the record of blows shows one using what the other made; the page of a level says it in a line
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14369 @P1 @requirement
  Scenario: A warrior can go down into the hall, and wins by where they stand
    Wanted: "maybe get more combat classes online?"; "multiple magical and martial strategies" | the owner, 1 January (asks/2027-01-01-two-goals-and-thirty-levels.md; DR-737)
    How: strokes with a reach and an arc, a sweep, a stance, a parry with its riposte and a leap in the five slots; begun at the warrior's crystal.
      Acceptance: the wall, the scythe and the thrower each win some of twenty seeded runs by their own hand
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14370 @P2 @requirement
  Scenario: A virtue leans the whole of a run in the hall
    Wanted: "Develop the elementary combat mechanisms, virtues, charms and buildlets" | the owner, 1 January (asks/2027-01-01-two-goals-and-thirty-levels.md; DR-737)
    How: at the fifth level and the fifteenth: a thing one is rewarded for doing, a way to begin, and a change to the signature; with the forms of DR-592.
      Acceptance: with one virtue changed and all else alike, a hand that plays to it does other things and does better
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14371 @P1 @requirement
  Scenario: Two strategies in the hall are measured to be two
    Wanted: "make multiple magical and martial strategies materially different" | the owner, 1 January (asks/2027-01-01-two-goals-and-thirty-levels.md; DR-737)
    How: a hand for each on the same twenty seeds: nearness, ground covered, standing still, harm by slot, and the end of it; then the hands exchanged.
      Acceptance: one command tells it of all there are in a minute or so; a hand with another's things does clearly worse
    Status: open (1 Jan)
    When: M22-beta, Instruments

  @OR-14375 @P1 @requirement
  Scenario: A ranger goes down into the hall, with a shot, a volley and arrows that are made better by craft and by magic
    Wanted: "use the ranger as a design exercise for projectiles" | the owner, 1 January (asks/2027-01-01-the-ranger-and-a-broader-algebra.md; DR-739)
    How: the shot is very fast and direct; the volley goes up in an arc, three arrows and then more, and is told by its shadows; heads by craft, shafts by substance.
      Acceptance: nock, draw, loose and follow-through are seen; arrows stay where they stuck; every substance does a thing of its own; the ranger's hand cannot be exchanged with the mage's
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14376 @P1 @requirement
  Scenario: What is set down in the hall can act by itself: caltrops, a mine, and a box that opens into a turret
    Wanted: "your primary attack could be dropping caltrop or mines, or even tiny boxes that become turrets" | the owner, 1 January (asks/2027-01-01-the-ranger-and-a-broader-algebra.md; DR-739)
    How: one rule for every source: it has a sentence of its own, shares its maker's force, and there are only so many.
      Acceptance: a turret shoots any spell that a slot can hold, with its charms; seeded runs end; each of the three can be a primary
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14377 @P1 @requirement
  Scenario: An aura changes how near one wants to be
    Wanted: "Auras should be very powerful and variable -- pushing, pulling, dealing damage, imparting elemental or magical weaknesses" | the owner, 1 January (asks/2027-01-01-the-ranger-and-a-broader-algebra.md; DR-739)
    How: push, pull and lay bare first, each with its cost; then burn, slow and drink.
      Acceptance: with an aura changed and all else alike, the nearest foe stands clearly nearer or farther off, and a hand that plays to it lives longer
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14378 @P1 @requirement
  Scenario: Whatever makes a difference in the hall is shown, and a build is read on a sheet of its own
    Wanted: "if it makes a difference in the game it should be reflected in the UI" | the owner, 1 January (asks/2027-01-01-the-ranger-and-a-broader-algebra.md; DR-740)
    How: five lanes, a sentence in each, charms on the parts they change, threads from maker to user, and the last minute's work of each.
      Acceptance: every word that the rules know has a picture, a name and a place, by a spec; the hall itself has no more on it than before; looked at, at 1280 and 390
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14379 @P1 @requirement
  Scenario: A signature grows by choices, and a great spell is let go by the same key held
    Wanted: "use lvl 2/3 spells as signatures and build them up in different ways; but then let you drop higher-level spells as you level up" | the owner, 1 January (asks/2027-01-01-the-ranger-and-a-broader-algebra.md; DR-741)
    How: Fireball in three ways first; the meter's second ring; then two great spells, as Wall of Fire and Meteor Swarm.
      Acceptance: the three Fireballs are told apart with their names covered; a great spell comes once or twice in five minutes, and the frames hold
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14381 @P2 @requirement
  Scenario: Whoever strikes one who has thorns is struck
    Wanted: "Reaction should include simple thorns" | the owner, 1 January (asks/2027-01-01-the-ranger-and-a-broader-algebra.md; DR-739)
    How: a part of each blow goes back, by the rules' own harm; then spikes that fly off, and a step back.
      Acceptance: the record shows the blow and its answer; it can be had by arms and by magic
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14387 @P1
  Scenario: Foes are deceived by mirror images, and go for one of them by chance
    Spec: test/hall-images.test.ts
    In: whom a foe takes for whoever plays
    Test: with three images, of a hundred foes about one in four comes for whoever plays
    Sources: OR-14387: "it should actually mess with their pathing (ie only one in n chance to pick the right target)" (the owner, 1 January;
      asks/2027-01-01-images-that-deceive-and-a-nova-that-hits.md; DR-743)
    Calls: each can be taken back. A blow at whoever plays is stopped by no image, as the draw has been made already. What comes down, or is
      shot, bursts whichever of them it meets, and not the one alone that it was meant for. Wolves are deceived too

  @OR-14388 @P1
  Scenario: Whatever goes out as the nova is let go comes to somebody
    Spec: test/hall-nova.test.ts
    Test: one sphere goes out through everybody, harms and throws each as it comes to them, and no missile follows
    Sources: OR-14388 (the owner, 1 January; DR-743): "they don't seem to hit anyone or do anything"
    Status: closed (1 Jan, nova-0101; again by sphere-nova-0101): its missiles were first given each somebody to go to, and then, as the nova
      is one thing (OR-14414, DR-750), taken away
    When: M22-beta, Game

  @OR-14389 @P1 @requirement
  Scenario: What a player has in their five slots is read where their things are
    Wanted: "I don't see those in inventory" | the owner, 1 January (asks/2027-01-01-images-that-deceive-and-a-nova-that-hits.md; DR-743)
    How: each slot, its spell, how many go off at once, and the charms on it, by the same words as the card.
      Acceptance: whatever was chosen at a level is there at once, with its number; a number on the page is the number in the rules, by a spec
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14392 @P1
  Scenario: What a hand asks is seen in the next frame, in the castle as in the basement
    Spec: test/small/hand-to-eye.test.ts
    In: what a hand asks
    Test: whoever walks the castle is at their pace with the first tick, turns with no less, and stands at once
    Spec: test/small/hand-to-eye.test.ts
    Test: what is kept of the measure only goes down, and whatever is slower is told
    Spec: test/small/hall-making.test.ts
    Test: nobody at a door waits for a spell, and none is made as a hall is walked; what a slow card has not made before a fight it makes while a level is chosen
    Sources: OR-14392: "feels very soupy to me/perceptually unresponsive"; "just compared to the basement" (the owner, 1 January;
      asks/2027-01-01-the-whole-turn-under-a-budget.md; DR-744)
    Calls: scripts/arenas/hand-to-eye.ts times each act from the key to the picture, and keeps the numbers (hand-to-eye.json). At 1622 by 1138,
      in the middle of its tries: walking, turning and a blow 18 to 32 ms; a card 33; a door and a stair a sign in 24 to 48, and there in 0.2 to
      0.3 s, from 0.5 to 0.8; the title's sword 21, and the first step 117, from two seconds. Opened by its own address the hall had 54 pictures
      over 25 ms in its first six seconds, the longest 483: now one picture is laid until its painter is ready, they walk from 3.4 s, and 2 are
      over 25 from then on. Down to the run is 2.8 s of dark the first time, where the title had no time to make the spells

  @OR-14393 @P1 @requirement
  Scenario: The hall at its fullest takes half a frame
    Wanted: "put the whole turn under a budget so we have headroom to do the expressive things we care about" | the owner, 1 January (asks/2027-01-01-the-whole-turn-under-a-budget.md; DR-744)
    How: the painter first, which has ten of the fourteen milliseconds: what is seen is drawn by the card in few draws, and nothing is made anew that has not changed.
      Acceptance: with the machine to itself, at level 16 and at 30, 8 ms on the page's thread in the middle and 12 at nine in ten, 8 on the card, the rules' tick under half of the time between two; held by a ratchet
    Status: open (1 Jan)
    When: M22-beta, Instruments

  @OR-14394 @P1 @requirement
  Scenario: A captain with a spear leaps into the hall, and fights by what one does
    Wanted: "a really fast/aggressive adversary, who jumps into combat, deals area damage to you and starts doing spear attacks (he backs into defensive posture and throws if you aggress.)" | the owner, 1 January (asks/2027-01-01-the-spear-and-the-breath-between-waves.md; DR-745)
    How: leap, three thrusts, ground given with the point forward, a throw, and a run for the spear, each told beforehand.
      Acceptance: four hands (who circles, who closes, who stands, who aims) each see it do another thing most; each thing it does has an opening that a hand can use; filmed near; the frames hold
    Status: open (2 Jan); it is in, by the rules and by the page (test/hall-duel, test/hall-captain): who stands is leapt at the most, who keeps off
      is thrown at the most, and who closes and strikes meets the shield; each is told half a second beforehand or longer; a leap ends where one
      can stand in the hall, on the quay, the terraces and the green; and each of the spells does something to it. While one is there half as many of the others come.
      Over 30 runs each: in the hall 63 came at the plain hand and 54 fell, 6 of 30 deaths are theirs, and the middle level is 11 with them and 11
      without; on the quay 96, 91 and 1 of 30, and 13 and 13. At the careful hand in the hall, over 29 runs, 33, 27 and 1 of 29, and 10 and 10;
      on the quay 116, 110 and 1 of 27, and 12 and 15, where the runs of either end anywhere from the fourth level to the thirtieth.
      At 1622 by 1138 and level 12 a picture is 16.7 ms at the middle and 16.8 at ninety-nine in a hundred, in the hall, on the quay and on the green.
      Who aims from afar has not been counted as a hand of its own yet, and its spear cannot be taken up
    When: M22-beta, Game

  @OR-14396 @P1 @requirement
  Scenario: Foes come in waves that differ, with a breath between them
    Wanted: "more variety in the enemy waves and to get some proper prep time between them" | the owner, 1 January (asks/2027-01-01-the-spear-and-the-breath-between-waves.md; DR-745)
    How: eight kinds of wave, drawn by the run's key; twenty seconds of quiet, later eight, with the next one told by the hall, and called sooner by a knock.
      Acceptance: no two alike follow; all eight are met by the seventh minute; who falls to what differs between them; as many foes in the same time as before, and the slope as it was; the next wave is rightly named by whoever listens
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14410 @P1
  Scenario: Whoever a fire of the hall touches and does not fell is left burning, by every fire spell there is
    Spec: test/hall-fires.test.ts
    Test: whoever outlives a fire of the hall burns, a third of them at the least, and some pass it on
    Sources: OR-14410 (the owner, 1 January): "it doesn't seem to catch enemies on fire" (DR-749)
    Spec: test/hall-fires.test.ts
    Test: what burns nobody by the rules sets nobody alight
    Status: closed (1 Jan, fires-0101): src/survival/hall-fight asks it of every fire that comes to somebody, by a save of theirs; the mark in the
      catalogue that says otherwise is for a fight by turns. Of the touches that somebody lived through, over six seeds, so many newly burnt:
      87 of 179 by the Sphere, 50 of 112 by Burning Hands, 22 of 39 by Fireball, 25 of 62 by Scorching Ray; before, none by any
    When: M22-beta, Game

  @OR-14411 @P1
  Scenario: A flaming sphere stays, goes for the thickest of them, lights whom it rolls over, and bursts at its end
    Spec: test/hall-sphere.test.ts
    Test: goes for where they are thickest, rolls among them some seconds, and bursts at its end on all who are near
    Spec: test/hall-sphere.test.ts
    Test: leaves a line of fire where it has been, and whoever steps in that may burn
    Spec: test/hall-sphere.test.ts
    Test: rolls over the small, who are down by it, and shoves the large, who hold it up
    Spec: test/hall-sphere.test.ts
    Test: does half to whoever saves, and never nothing
    Spec: test/hall-sphere.test.ts
    Test: is turned by as much as it has rolled, whichever way that is
    Sources: OR-14411 (the owner, 1 January; DR-749): "it doesn't seem to catch enemies on fire or explore or even deal damage, it just
      kind of disappears? And it's not drawn very well"
    Calls: each can be taken back. It is let go each nine seconds and stays four, and a little longer for each level up to three more. It
      bends its way and never turns at once. Its line burns 2.6 seconds
    Status: closed (1 Jan, sphere-0101): src/survival/hall-sphere, web/effects/spells/rolling and web/arenas/hall/hall-rollings. Over six
      seeds 24 of them did 7570 points of harm, where Burning Hands did 3627 and Fireball 3184: the strongest of the fires, by its stay
    When: M22-beta, Game

  @OR-14412 @P1
  Scenario: What each spell of the hall does in play is told in one table, with a floor for each
    Spec: test/hall-worth.test.ts
    In: what a spell does in play
    Test: every spell that can stand in a slot has a floor
    Sources: DR-749
    State: closed, 1 January 2027: `bun scripts/survival/hall-worth.ts` plays every spell in turn in its slot, early and late, and tells of a hundred castings how many met anybody, and of those whom they met how many were harmed, fell, or were left burning, held, cold or thrown. The floors are two thirds of what each did that day. Counted so, no fire left anybody burning, early or late (OR-14411); a late sphere harmed 51 in a hundred of those whom it met, and did nothing that could be seen to 46. What is wanted of a spell and is not so yet is named beside the floors, and the spec says when it has come. The warrior's arms and the great spells are not in the table.

  @OR-14413 @P1 @requirement
  Scenario: One fire is drawn well, and is every fire: brazier, torch, hearth, body, floor and sphere
    Given the fires of the hall and the castle, at play's size and close to
    When they are seen one beside another
    Then each has a hot heart, tongues that part from it, smoke and a light that moves on what is near
    And all are the one fire, and cost no more than they did

  @OR-14414 @P1
  Scenario: The great sphere is one that grows out of the caster, and what is stacked on it is seen in its skin
    Spec: test/hall-nova.test.ts
    Test: one sphere goes out through everybody, harms and throws each as it comes to them, and no missile follows
    Spec: test/hall-nova.test.ts
    Test: what is on a ball does its work there too: a second follows, it stands, or it goes further
    Spec: test/hall-nova.test.ts
    Test: fire in its skin lights them, cold slows and then freezes them, and lightning leaps on from its edge
    Spec: test/hall-nova.test.ts
    Test: by the charm in its slot a second follows, they are drawn in before it, or it stands and lets nobody in
    Spec: test/hall-nova.test.ts
    Test: it goes through pillar and wall to all who are in it, and a level makes it larger and heavier
    Spec: test/hall-nova.test.ts
    Test: a level offers how it goes off, in words that hold whatever stands there
    Sources: OR-14414 (the owner, 1 January; DR-750): "Nova really needs to be _one thing_ (radical expanding sphere of energy "spheres" or
      similar) with different effects you can stack on it"
    Calls: each can be taken back. Its skin is of the schools of the spells that stand in the slots, two at the most: whoever has Fireball and
      Ice Storm has a nova of fire and cold. At the fifth level the choice is of how it goes, where its slot has no charm. An echo there no
      longer has every other spell go off again
    Status: closed (1 Jan, sphere-nova-0101): src/survival/hall-nova and hall-skins, web/effects/spells/nova and web/arenas/hall/hall-novas. Of
      thirty about a mage of the sixteenth level it fells 26 where the ring and its missiles felled 29
    When: M22-beta, Game

  @OR-14419 @P2
  Scenario: Grease is a thin slick on the stones, and who slips in it is seen to slide
    Spec: test/hall-spells-many.test.ts
    Test: whoever slips in grease is down, and slides along the floor and strikes nobody
    Sources: OR-14419 (the lead, 1 January, at the owner's window): "reads as a pit of brown mud with pale stones in it"
    Status: closed (1 Jan, grease-0101): web/effects/spells/many-body.ts: the paving is seen through it, its sheen goes about with the light,
      and its rim is thin and broken; whoever slips goes along the floor and leaves a smear, with drops before them
    When: M22-beta, Game

  @OR-14432 @P1 @requirement
  Scenario: One figure shows the whole build, and every choice of a level is made on it
    Wanted: "clear development of your build is the whole thing here" | the owner, 1 January
      (asks/2027-01-01-the-build-is-the-whole-thing.md; DR-758)
    How: on the page of what one has (DR-759): five places, each with its spot, its shape and its words for when; one thing in each, and its charms drawn upon it; the same at a level
      and on the page of the build. Acceptance: in stills with the names covered, the five are told apart; after any choice the page shows
      where it went; a charm follows its spell to another place; four rows at the most; read at 1622x1138 and at 390
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14433 @P1 @requirement
  Scenario: A spell is another thing in each place it can go, and says so before it is put there
    Wanted: "Spells should tell you the effect of putting them in different slots" | the owner, 1 January
      (asks/2027-01-01-the-build-is-the-whole-thing.md; DR-758)
    How: one table by the kind of spell and the place, with cells by hand over it; fireball first, in the area, the aura and the reaction; then
      burning hands, the ray of frost and the missile. Acceptance: each of the three fireballs fells and sets alight in ten seeded runs, and
      its words are true of what it did; no place is the best of them for every other build
    Status: open (2 Jan): as one goes, none is a trap now, but most are not as good there as the missile. Of six runs begun at the fifth level
      with that one spell and no other, and stopped five minutes on, the mean of when they ended was 291 seconds for the missile,
      254 for Ray of Frost (130 before), 252 for Scorching Ray (104), 209 for Burning Hands, 195 for Fireball and 153 for
      Lightning Bolt. Frost did not hold on other seeds, and now freezes whoever it strikes twice: on eighteen that it was not
      made by, the middle one of them lasted 150 seconds and more, and the missile's about 100. In ten whole
      runs of seven minutes, put there at the fifth level with two or three others learned before it, the missile, Frost, Scorching Ray (three before) and Lightning lasted ten, Burning Hands nine and Fireball eight. Cone of Cold
      and Gust of Wind are not mended there yet
    When: M22-beta, Game

  @OR-14434 @P1 @requirement
  Scenario: The missile begins as a plain glowing ball, and each step of its growth is small and is seen in it
    Wanted: "Maybe the projectile needs to start simpler and itself can express upgrades" | the owner, 1 January
      (asks/2027-01-01-the-build-is-the-whole-thing.md; DR-758)
    How: its body is drawn from its parts alone: through, speed, weight, parting, burst, seeking, staying. Fork, chain, linger and widen are offered
      beside one another, and no longer fork alone. Acceptance: of two stills with one step between them, the step is named from the picture;
      the first minute is no harder than it was (DR-729); each step is counted in ten runs to do something
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14435 @P1 @requirement
  Scenario: A rope is put into a place as a spell is, and does another thing in each
    Wanted: "You should be able to put certain items into slots (rope could go in primary to grab and throw an opponent; in area to lasso
      a big group and hurl them etc)" | the owner, 1 January (asks/2027-01-01-the-build-is-the-whole-thing.md; DR-759)
    How: one table by the kind of a thing and the place; the rope first, as you go, every few seconds and when you are struck; then the flask
      of oil and the lantern. Acceptance: counted in ten seeded runs, each of the three does what its words say; somebody is seen caught,
      swung and thrown, and those they meet go down; the rope in the area is worth keeping at the sixteenth level; the same table takes
      the flask with no code of its own in the page
    Status: open (1 Jan); the rope and the flask of oil are in (test/hall-line, test/hall-vessel), the oil strong beside a fire and
      weak alone in ten runs at levels 8 and 16; the lantern is not begun
    When: M22-beta, Game

  @OR-14437 @P1 @requirement
  Scenario: A run is fought on the quay, on the terraces and on the green, as it is in the hall
    Wanted: "make sure we're building one engine, that combat is possible anywhere ... design another few arenas" | the owner, 1 January
      (asks/2027-01-01-fights-anywhere-and-a-scene-designer.md; DR-772)
    How: the same run on the record of any place; each place says from where foes come and what its ground does. Acceptance: each of the three is
      begun from that place and from the sword; on the quay somebody is thrown into the water in most runs; the careful hand comes as far in
      each as in the hall within two levels; no frame over 25 ms at the sixteenth level at 1622x1138
    Status: open (1 Jan); the green is fought on, at levels 1 and 16, middle frame 16.7 ms; the quay too, by day, where whoever is thrown over its edge is gone; the gardens' terraces and the court under them, as one floor of two heights, whose three stairs are all the way there is between them, and where whoever is thrown over an edge comes down a terrace (test/hall-terraces.test.ts); in each the view stops at the edge of what there is to see (test/hall-edges.test.ts); on the quay twice as many come of those who harm from afar, and the careful hand comes to level 11 at the middle of 30 runs, where it comes to 10 in the hall; who looks and turns (HallWeaver) ends under level 7 in none of 24 runs on the quay, and at 13.5 at the middle, where it is 16 in the hall: six had ended so while that hand stood in the recess of a door, which was the hand's fault and not the club's (test/hall-weaver.test.ts); owed: a frame of 50 ms or more now and then in each at the sixteenth level
    When: M22-beta, Game

  @OR-14438 @P1 @requirement
  Scenario: Six more foes each ask another thing of whoever plays
    Wanted: "we really need to increase the variety and interest of enemies" | the owner, 1 January
      (asks/2027-01-01-fights-anywhere-and-a-scene-designer.md; DR-772)
    How: the captain with the spear first, from the branches it is on; then a charge in a line, a flight over what is laid, one who raises the fallen,
      one who hides and seizes, and one whom others keep alive. Acceptance: in stills at the size of play each is told from the others;
      in ten runs, each fells one who plays as if it were a rat, and not one who answers it; no wave is of one kind alone after the third
    Status: open (2 Jan); the captain with the spear is in (OR-14394), and so is the charge in a line, a great boar
      (test/hall-charge, test/hall-boar): in ten fights each, who stands or only goes round ends under three tenths of
      their health, and who goes out of its line ends whole. The other four are not begun
    When: M22-beta, Game

  @OR-14439 @P1 @requirement
  Scenario: Every spell of the wizard's that is for a fight can be had in the hall, and does something
    Wanted: "make sure basically all wizard combat spells do something here" | the owner, 1 January
      (asks/2027-01-01-fights-anywhere-and-a-scene-designer.md; DR-772)
    How: by family and place from one table, with the great ones by hand. Acceptance: a list of them all, each with its place, its words and what it
      did in ten seeded runs; none does nothing; one that holds, sleeps or frightens is worth as much as one that burns
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14441 @P1 @requirement
  Scenario: The signature begins as small spheres of Magic Missile, and a great sphere is had by putting Fireball there
    Wanted: "that nova _looks_ way too powerful now for a starting spell ... tiny energy spheres or something ... some mage spell in the signature slot" | the owner, 1 January
      (asks/2027-01-01-a-signature-begins-small.md; DR-773)
    How: by the one table of kind and place. Acceptance: at the first level, in stills, it is smaller than a fireball and is told for Magic Missile; no
      sphere goes out from whoever plays before a ball stands in that place; the slope holds with its bounds as they are; the page names the
      spell that stands there
    Spec: test/hall-nova.test.ts
    Test: with the missile there, a few small ones go at once, one to each who is near, and a level makes them more
    Spec: test/hall-signature.test.ts
    Test: a great sphere needs as much as three of the small ones, and one that was held for those is not enough
    Spec: test/build-told.test.ts
    Test: the missile is let go by the hand until another spell is, which goes from where it was
    Status: closed (2 Jan): src/survival/hall-volley, hall-places; the page names Magic Missile in that place. Of 72 careful runs, 66 to the end and
      4 under the sixteenth level; the slope's own spec holds
    When: M22-beta, Game

  @OR-14442 @P1
  Scenario: Every choice of a level shows what it changes, and the picture moves
    Spec: test/hall-films.test.ts
    In: the films of what a level offers
    Test: differ for every spell, in every place it can go to
    Sources: OR-14442 (the owner, 1 January; asks/2027-01-01-a-signature-begins-small.md; DR-773): "on many upgrade screens we've lost the
      preview, ie only 1 in 5 showed the effective change animation and even that wasn't animated"
    Calls: each can be taken back. A film is drawn once, and played from its pictures (HallStrip), twelve to fifteen in a second and
      forty million bytes for a level's; it begins at the moment that tells the most, and the one that is pointed at is drawn first. What
      it is measured against is the same film without the choice, and only what is seen within the picture counts. Where a picture takes
      over five milliseconds, each film is a second and a half about that moment
    Status: closed (1 Jan, reels-0101): the films starved on a slow page, as up to six frames went by between two pictures for five
      cards: with the processor throttled eight times each had five pictures in four seconds, and the last came at 1.7 s. Now all five
      go by 2.7 s, at twelve a second, and the first at 0.4; unthrottled, all are whole within a second. At the fifth level,
      which is the signature's own choice, the page failed as it was laid: the cards of the level before stood there, most with no
      picture and the rest still. Some choices showed
      nothing of themselves, and their scenes are mended; those that are nothing by the rules are for HallOffers not to offer. On the
      page: test/hall-films-browser

  @OR-14444 @P1
  Scenario: One blow never fells whoever plays from full health
    Spec: test/hall-harms.test.ts
    Test: whoever plays is not felled by one blow with nothing lost before it, and is by the next
    Sources: OR-14444 (the lead, 2 January, from a run played; DR-775)
    Status: closed (2 Jan): of 40 runs by a plain hand, 4 had ended by one ogre's blow at fifteen points of fifteen, and now none does

  @OR-14445 @P1
  Scenario: Once every place is taken a level offers two charms and one spell, which goes where least is built
    Spec: test/hall-self.test.ts
    Test: once every place is taken a level offers two charms on what there is and one spell, which goes where least is built
    Sources: OR-14445 (the lead, 2 January, from a run played to level 14; DR-776)
    Status: closed (2 Jan): from the eleventh level on, each of 178 spells offered in twelve runs would have gone to the one place

  @OR-14446 @P1
  Scenario: A web is spun where the most of them are, and never past a wall
    Spec: test/hall-places.test.ts
    In: a spell by the place that it stands in (DR-758)
    Test: a web goes where the most of them are on this side of a wall, and is never spun past one
    Sources: OR-14446 (the lead, 2 January; the floor of OR-14412 showed it)
    Status: closed (2 Jan): it lay seven squares behind whoever spun it, be there a wall between or not. From the kept crowd of the sixteenth
      level 23 webs of 23 met somebody, where with the crowd no longer jammed in walls 7 of 24 had

  @OR-14447 @P1
  Scenario: From the fifteenth level every spell has room for a third charm, which is seen on the page and in its film
    Spec: test/hall-growth.test.ts
    Test: with two charms on each spell, a level offers spells alone at the fourteenth, and two charms from the fifteenth
    Sources: OR-14447 (the lead, 2 January; DR-777): "It helps from level 9 to 14, and from about level 15 most charms have no room left"
    Status: closed (2 Jan): over 24 careful runs 36 of 54 things offered at the fifteenth level are charms, where it was 19 of 54; 27 of 51 at the sixteenth, where it was 24 of 45; and after that it is as it was, as no charm left would do anything there

  @OR-14451 @P1 @requirement
  Scenario: Whoever plays outruns the rats, in the hall, for as long as a run is young
    Wanted: "The rats tail you so closely? I think we need more speed" | the owner, 2 January (asks/2027-01-02-single-file.md; DR-779)
    How: eight squares in a second for whoever is walked. Acceptance: a rat that is after them is left behind in the first minute; runs are
      counted before and after, on seeds that nothing was tuned on.

  @OR-14452 @P1 @requirement
  Scenario: Chests are picked up in the hall, and opened when the round is over, for one thing of three
    Wanted: "mystery boxes/chests you pick up and then do a pick-three for which items you want to grab" | the owner, 2 January
      (asks/2027-01-02-chests-and-what-gear-does.md; DR-780)
    How: a chest is a solid. Acceptance: no thing lies on the floor as its picture; a round ends with its captain; each chest offers three
      different things, each with a line of what it does.

  @OR-14453 @P1 @requirement
  Scenario: Most gear does something in a fight, where it is placed or by being carried
    Wanted: "There should be a bonus effect of _most_ gear ... or just _having_ it in inventory gives some passive combat bonus" | the owner, 2 January
      (asks/2027-01-02-chests-and-what-gear-does.md; DR-780)
    How: by the rules' own effects, as a backpack by which more is dropped. Acceptance: everything a chest offers does one or the other, and
      runs with it and without it are counted.

  @OR-14454 @P0 @requirement
  Scenario: The page of the build is an inventory, and spells, tools and gear are carried into its places by hand
    Wanted: "drag and drop known spells/items/gear onto things etc. It should feel like an inventory and build config page" | the owner, 2 January
      (asks/2027-01-02-the-page-of-the-build-again.md; DR-781)
    How: tiles over the moves that the engine has. Acceptance: everything is moved by the mouse alone, by the keys alone and by a finger; every
      place that takes what is held is lit; what would change is seen in figures before it is let go.

  @OR-14455 @P0 @requirement
  Scenario: A charmed thing wears its charms wherever it is seen
    Wanted: "every instance of that thing should be marked with the charm, you should _see_ it clearly" | the owner, 2 January
      (asks/2027-01-02-the-page-of-the-build-again.md; DR-781)
    How: one token for each charm, drawn once. Acceptance: a spec finds a token for every charm on the page, on the strip of a fight and on a
      level's cards, and no dots; a charm says that it is for good before it is put on.

  @OR-14456 @P1 @requirement
  Scenario: What a spell does is told in figures, and which charm each of them comes of
    Wanted: "I'd much rather crunch here rather than some vague diagram" | the owner, 2 January (asks/2027-01-02-the-page-of-the-build-again.md; DR-781)
    How: read from what the fight goes by, never written beside it. Acceptance: how often, how many, harm, reach and time of every spell in every
      place that it goes to, and a spec that holds each figure to what a fight counts.

  @OR-14461 @P1 @requirement
  Scenario: Any spell goes off in any place, in a way of that place's own
    Wanted: "assigning spells to any slot (eg _magic missile_ aura as a simple set of orbiting spheres that fly to closest enemy once you have three
      _or_ absorbs a single attack etc)" | the owner, 2 January (asks/2027-01-02-any-spell-in-any-place.md)
    How: the missile has all five (test/hall-orbs): about one, its spheres gather, and three fly at the nearest, or one is spent on a blow. Then
      whatever else the table has no cell for. Acceptance: no spell is refused by any of the five
      places, each way is seen in its film, and is counted in real runs.

  @OR-14463 @P2 @requirement
  Scenario: The trials that are not on the site are in the lookbook too, or are gone
    Wanted: "there can still be MWEs ofc but ideally they are all registered in a single lookbook" | the owner, 2 January (asks/2027-01-02-one-app-one-lookbook.md)
    How: the page of one figure, which nothing builds, goes or becomes a part of the page of beasts; the compositions are made by the site's own
      build. Acceptance: Workshop.apart is empty.

  @OR-14280 @P1
  Scenario: Two foes of a run ask for other feet than a rat does: one keeps off, and one is slow and goes to the sparks
    Spec: test/hall-foes.test.ts
    In: a kobold with a sling
    Test: comes as near as it throws from and no nearer, and goes back from whoever comes at it
    Sources: OR-14280 (the lead, 1 January; DR-683): "one slow that cannot be walked round, one that keeps off and has to be gone to"; "I
      would like the second to change how one moves: something slow that holds ground, say, so that keeps away is not always the best
      hand"; "a stone in the air must be seen in time to step aside, over the pale floor and beneath the tree alike, and the ogre must not
      be frightening by gore (DR-589)"
    Calls: each can be taken back. Kobolds come from 25 s on, one in 12 s and six at the most; dead ogres from 50 s on, one in 40 s and three
      at the most; both have the books' hit points and blows. A kobold keeps five to eight squares off, whirls its sling for nine tenths of a
      second, and the stone goes straight to where the mage was then. An ogre walks slower than the books have it, and for the mage only
      within five squares: else it goes to the thickest heap of sparks, has them come to it, and leaves them all again where it falls. Its
      club is up for nine tenths of a second over a round that is marked on the floor. Fewer rats come to make room for them. There are
      two ogres at once at the most, whoever calls for them, and three goblins come for each that would have come besides (the lead, 1
      January: "two ogres at most at once, and the club up for 0.9 s")
    Spec: test/hall-foes.test.ts
    In: a dead ogre
    Test: has its club up for nine tenths of a second at the least
    Spec: test/hall-levels.test.ts
    Test: of ogres there are two at once at the most, however late it is, and goblins come for those that do not
    Spec: test/hall-foes.test.ts
    In: a kobold with a sling
    Test: misses whoever steps aside once the stone is in the air
    Spec: test/hall-foes.test.ts
    In: a dead ogre
    Test: goes to where the most sparks lie, and not to whoever keeps away
    Spec: test/hall-foes.test.ts
    In: a dead ogre
    Test: gathers the sparks that lie about it, and leaves them all again where it falls
    Status: closed (1 Jan, hall-foes-0101): src/survival/hall-slingers and hall-ogres, drawn by web/arenas/hall/hall-foes and hall-stones. Of a
      thousand runs each in the hall of the tree the middle one lasts 200 s for whoever keeps a distance, 264 s for the same hand if it also
      goes to the kobolds and near the ogres, 144 s for one who runs in a circle and 70 s for one who stands; none is down before 20 s. With a
      hundred rats, six kobolds and three ogres the target for a key is met: nine in ten are on the screen in 28 ms, with the effects off and
      on, where 33 is asked (the middle 25 and 19), at a load under 6. At a load of 13 it was not met, with 42 ms. What the two cost is
      their pictures, sent to the card anew in each frame: the page's work in a frame is 7.4 ms in the middle with the effects on, and 3.0 off

  @OR-14292 @P1
  Scenario: The hall is quick: something is at the mage's heels at once, and they fall faster than can be counted
    Spec: test/hall-run.test.ts
    In: a run in the hall
    Test: the first rats are left behind for a minute and more, and those who come later are quicker (OR-14451)
    Sources: OR-14292 (the owner, 1 January; DR-709): "The enemies should be much faster; this all needs to be way more exciting?"; "you
      should absorb gold from a larger radius". The 10% card: "an insane bump, that should be gradual"
    Calls: each can be taken back. Rats run at 5.6 squares a second where the mage has 6.75, crouch for a moment and dart at twice that;
      whoever comes in later is quicker, by up to two fifths. Five are there at first and the many come from then on, 110 at once at the
      most until a frame costs less. Missiles go off three in a second, at what is within seven squares, and grow in number by the books.
      From a minute and a half on the books' dire rats are among them: without them one who had lived so long never fell. Gold comes from five
      squares, and all in view at a level. No card makes anybody quicker
    Spec: test/hall-run.test.ts
    In: a run in the hall
    Test: whoever stands has a rat at their heels in five seconds, and is down in a minute
    Spec: test/hall-run.test.ts
    In: a run in the hall
    Test: dire rats come only after a while, each with five hit points, and are more of them by and by
    Spec: test/hall-darts.test.ts
    Test: a rat crouches still for a moment before it darts, and then goes quicker than whoever plays
    Spec: test/hall-darts.test.ts
    Test: all the gold in view comes in when it is called, and none beyond
    Status: closed (1 Jan, hall-25-0101): src/survival/hall-darts, hall-tide, hall-sparks. In the hall of the tree, 24 runs each, the middle one
      who runs in a circle fells 351 in the first minute, where it was 52, and lasts 223 s; one who stands is down at 30 s, and none in the
      first ten, in either hall. Not met: one who stands there has a rat within four squares at 10 s in the middle, where five were asked;
      one who moves has it at 2. The two hands that only keep away last half a minute, where they had three minutes and more

  @OR-14293 @P1
  Scenario: The signature in the hall is waited for, seen to fill, and then lets everything go at once
    Spec: test/hall-signature.test.ts
    Test: it fills by what falls and what is gathered, is held when it is full, and no second one is
    Sources: OR-14293 (the owner, 1 January; DR-709): "You will need some meter for your special; the actual effects are kind of
      disappointing". The lead, of the first cut: one ring, twice as thick, plainly dim where it is empty, and full seen from the corner
      of the eye
    Calls: each can be taken back. It fills by felling and by gold, never by waiting, needs more at each level, and is not filled by what
      it fells itself. Full, the floor about the mage is lit violet. Let go, 36 missiles go out all round, eleven squares far, through
      whoever is in their way and whoever is near it, and throw them back three squares (since OR-14388: a ring, and then a missile for each)
    Spec: test/hall-signature.test.ts
    Test: nothing fills it while nobody falls, and it does not go off before it is full
    Spec: test/hall-signature.test.ts
    Test: let go, it empties, fells what is about, and is not filled by that
    Spec: test/hall-fight.test.ts
    In: a fight in a hall with no page
    Test: the sphere of the signature comes to each in their turn, the nearest first, and throws them back
    Spec: test/hall-hand.test.ts
    In: the hand in the plain hall
    Test: asks for the signature once its ring is full, and not before
    Status: closed (1 Jan, hall-25-0101): src/survival/hall-signature, and the ring in web/arenas/hall/hall-marks. In one run played by a hand
      in the browser it was full at 23 s and each 13 to 15 s from then on, and the four let go had felled 15, 14, 23 and 2 two tenths of a
      second later

  @OR-14294 @P1
  Scenario: What whoever plays wears and carries is one page, opened over the hall while it stands still
    Spec: test/hall-pack.test.ts
    In: the pack of the hall's mage
    Test: tells beforehand what the numbers would be, and so they are
    Sources: OR-14294 (the owner, 1 January; DR-710): "we probably need to start sketching at least a minimal inventory manager and
      slots we can drag items between". The lead: opened by I over the stopped hall; over a card too, which waits; Escape never leaves a run
    Calls: each can be taken back. I, Tab or Escape opens it, and each shuts it, Escape only once nothing is in the hand. The hall is left by
      a press there, or by the arrow as before. The spells stay where the run has put them. The line that says the key comes with the first
      thing that is found
    Spec: test/hall-self.test.ts
    Test: what is found and not put on is counted for the page, and nothing that they came with
    Spec: test/hall-self.test.ts
    Test: a spell that is learned stands in the slot its family is for, goes off there, and is over once it is put out
    Status: closed (1 Jan, hall-pack-25-0101): src/survival/hall-pack, web/arenas/pack, web/arenas/hall/hall-carried; played by hand in
      test/hall-browser and test/pack-browser. Nothing lies in the hall to be found yet, so that the line is not seen there

  @OR-14297 @P1
  Scenario: What changes a shot changes it wherever it is loosed from, in the hall as in a fight by turns
    Spec: test/hall-things.test.ts
    Test: the long needle sends a missile on through one more who stands behind, whole
    Sources: OR-14297 (the owner, 1 January; DR-709, DR-710): "some of the advancements don't seem to compose well with the abilities"
    Calls: each can be taken back. Three charms are in the catalogue, and a spell with one in its socket does as it says, by turns and in the
      hall, where the missile that goes by itself and the signature are one spell and have the same charm
    Spec: test/hall-things.test.ts
    Test: the looking-glass has it leap to the nearest other, wherever they stand, with half the harm
    Spec: test/hall-things.test.ts
    Test: the ram's horn throws back whoever it strikes
    Status: closed (1 Jan, hall-27-0101): src/rules/shots and src/campaign/sockets by turns (test/shots.test.ts); in the hall
      src/survival/hall-shots, which reads them from the creature

  @OR-14318 @P1
  Scenario: What the hall gives is a thing that lies on its floor, or what the books give at a level
    Spec: test/hall-things.test.ts
    Test: each but the potion is left once, and all are in the catalogue
    Sources: OR-14318 (the owner, 1 January; DR-710): "we really shouldn't be choosing abstract 'upgrades' but specific things"
    Calls: each can be taken back. The eight cards are gone. The boots come first and then a charm, the first at the twelfth who falls, and
      each other twenty-seven seconds after the last; an ogre always leaves something. A thing is picked up by walking to it, put on
      where it is the better and nothing is the worse, and else kept in the pack. At the second, third and fourth level a spell is
      chosen of those the books have a mage learn then. Boots of Striding are left out, since they do nothing for a pace
    Spec: test/hall-things.test.ts
    Test: what is found is worn where it is the better, and else is kept
    Spec: test/hall-things.test.ts
    Test: a charm goes into the first socket that has room, and the next is kept
    Spec: test/hall-things.test.ts
    Test: a potion lies there for one who is whole, and is drunk by one who has been hurt
    Spec: test/hall-run.test.ts
    In: a run in the hall
    Test: at a level a charm is to be had, and then a spell of the books, and all stands still until one is chosen
    Status: closed (1 Jan, hall-27-0101, hall-runs-0101): src/survival/hall-things, hall-self and hall-lessons, drawn by web/arenas/hall/hall-found

  @OR-14330 @P1
  Scenario: A run in the hall always has something that it has not shown yet, and nothing hurts in it that was not seen coming
    Spec: test/hall-news.test.ts
    In: what a run has to show
    Test: who runs about for a minute is never half a minute without a foe, a thing or a choice that is new
    Sources: OR-14330 (the lead, 1 January): every half minute should bring a foe, a thing or a choice not yet seen in that run, for the first
      five minutes, and a run should end because of something that the player can see they did
    Calls: each can be taken back. Goblins come from a minute and a quarter on, wolves from two and a quarter, the dead from three and a
      quarter, twenty-two at once from all sides, and gnolls from four and a quarter, each as the books have them. What is new is left on the
      floor by the clock, and potions by how many have fallen. The second spell comes later than it did. A rat gathers itself before it
      bites; those who are about somebody begin one after another and not together; and whoever strikes with their hands lifts them first. At
      the end it is said how many were about them
    Spec: test/hall-news.test.ts
    In: what a run has to show
    Test: a kind of foe that is new comes at least once in each minute, and a band is not made up past its most
    Spec: test/hall-news.test.ts
    In: what hurts
    Test: a rat is seen to gather itself before it bites, and whoever has gone by then is not bitten
    Spec: test/hall-news.test.ts
    In: what hurts
    Test: of many who are about somebody, no two begin at once
    Spec: test/hall-news.test.ts
    In: what hurts
    Test: whoever strikes with their hands lifts them first, and they come down where whoever plays was
    Status: closed (1 Jan, hall-runs-0101): src/survival/hall-bands, hall-bites, hall-blows, hall-turns and hall-things; counted without a page
      by scripts/survival/hall-news. Twenty keys by each of four plain players

  @OR-14332 @P1
  Scenario: A foe is seen in the dark before it bites, and what whoever plays does and takes is felt
    Spec: test/small/hall-feel.test.ts
    Test: a foe is lighter the nearer it is, and lightest as it gathers itself to bite
    Sources: OR-14332 (the lead, 1 January): rats "hard to see in the dark until hit"; gold, a level, being hurt and the ring let go "felt as
      well as seen; the ring most"
    Spec: test/small/hall-feel.test.ts
    Test: the signature let go pushes the view back from where it went, and holds the foes three frames
    Spec: test/small/hall-feel.test.ts
    Test: a blow pushes the view the way that it went, the further the harder it was, and a wound does not
    Status: closed (1 Jan, hall-runs-0101): web/arenas/hall/hall-feel and hall-pale

  @OR-14333 @P2
  Scenario: Every blow in the hall is told in one record, by which it can be drawn
    Spec: test/hall-harms.test.ts
    Test: each blow that does harm is told once: on whom, with what, how much of what they had, and whether it killed
    Sources: OR-14333 (the lead, 1 January): "for every blow its direction, its harm against what the foe had, and whether it killed"
    Spec: test/hall-harms.test.ts
    Test: a blow has the way that it went, a length of one, and a wound has none
    Spec: test/hall-harms.test.ts
    Test: the blow of a bolt is seen as the bolt comes there, and of a volley one is the last
    Status: closed (1 Jan, hall-runs-0101): src/survival/hall-harms, and web/arenas/hall/hall-blows-seen for the page

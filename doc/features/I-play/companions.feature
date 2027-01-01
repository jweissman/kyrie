# I. Play › The company.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Companions and hirelings

  Scenario: A town's merchant got to know, and asked along for the counter's cover, the counter going too
    Spec: test/features/character/merchant-along.pin.test.ts
    In: Character › A town's merchant got to know, and asked along
    Test: tells where home was, where next and the trade, then comes along for twenty coin, the counter shut

  Scenario: walks the shrine-keeper of s0 from first meeting to companion, and the trader to a coin off
    Spec: test/features/character/a-bond-with-the-keeper.pin.test.ts
    In: Character › A bond with the keeper
    Test: walks the shrine-keeper of s0 from first meeting to companion, and the trader to a coin off

  Scenario: offers no companionship before trust, and at six she comes for nothing, who keeps the fire said
    Spec: test/town-standing.test.ts
    In: the path to companionship with the first town
    Test: offers no companionship before trust, and at six she comes for nothing, who keeps the fire said

  Scenario: lets the company work for its keep, and then sleep on the house
    Spec: test/inn-work.test.ts
    In: at the inn
    Test: lets the company work for its keep, and then sleep on the house

  Scenario: lets a bard sing for the supper, for coin, once an evening
    Spec: test/inn-work.test.ts
    In: at the inn
    Test: lets a bard sing for the supper, for coin, once an evening

  Scenario: draws one who joins by the face they were met in, on the scene, on their page and in a fight, every frame
    Spec: test/features/character/company-faces.pin.test.ts
    In: Character › The company drawn by one face
    Test: draws one who joins by the face they were met in, on the scene, on their page and in a fight, every frame

  Scenario: A fight the company ran from tells the fate of each who was in it
    Spec: test/small/fight-fates.test.ts
    In: a fight the company ran from
    Test: is told with the fate of each who was in it: on their feet, or down and carried
    Sources: OR-11200 (24 December: the cold play impatient-presser-v3-5, P142-P150: the wood golem felled Laucian and Tam
      fled, and no page after it spoke of him); one who follows and does not come is told left behind (OR-10870)

  Scenario: Whoever a fight left down is named on the first page after it
    Spec: test/small/fight-fates.test.ts
    In: a fight the company ran from
    Test: says so as its page ends, and names whoever is down on the first page after
    Sources: OR-11200

  Scenario: a companion fights with the weapon she carries, never her fists
    Spec: test/features/conflict/recruit-arms.pin.test.ts
    In: Conflict › A recruit's own arms
    Test: a companion fights with the weapon she carries, never her fists

  Scenario: her weapon's sale is asked about first, in the runner as on the page
    Spec: test/features/conflict/recruit-arms.pin.test.ts
    In: Conflict › A recruit's own arms
    Test: her weapon's sale is asked about first, in the runner as on the page

  Scenario: tells three stories, and its mother's face, found by the mark it told of, teaches the Searcher perk
    Spec: test/ledge-companion.test.ts
    In: the companion on the ledge above the first deep
    Test: tells three stories, and its mother's face, found by the mark it told of, teaches the Searcher perk

  Scenario: once the company has seen the bottom, goes on into the dark, or is talked out of it
    Spec: test/ledge-companion.test.ts
    In: the companion on the ledge above the first deep
    Test: once the company has seen the bottom, goes on into the dark, or is talked out of it

  Scenario: tells of the boar, and laying its tusk where a friend lies teaches the Tactician perk
    Spec: test/woods-traveller.test.ts
    In: the reference town's traveller
    Test: tells of the boar, and laying its tusk where a friend lies teaches the Tactician perk

  Scenario: not having been below, takes the road from the green, unless asked to stay
    Spec: test/woods-traveller.test.ts
    In: the reference town's traveller
    Test: not having been below, takes the road from the green, unless asked to stay

  Scenario: Juliana tells three stories, reads the old tally for a perk, and goes in after her brother's party
    Spec: test/pendles.test.ts
    In: the Pendles, the Company's people
    Test: Juliana tells three stories, reads the old tally for a perk, and goes in after her brother's party

  Scenario: Old Pendle tells three stories, lights the lamp for a perk, and goes in after her daughter
    Spec: test/pendles.test.ts
    In: the Pendles, the Company's people
    Test: Old Pendle tells three stories, lights the lamp for a perk, and goes in after her daughter

  Scenario: Swein tells three stories, finds his mother's camp for a perk, and keeps the Company's fire
    Spec: test/pendles.test.ts
    In: the Pendles, the Company's people
    Test: Swein tells three stories, finds his mother's camp for a perk, and keeps the Company's fire

  @OR-1200 @P1 @requirement
  Scenario: Fatigue as the engine's pacing
    Wanted: Fatigue as the engine's pacing: a few points refreshed daily (by a night's rest), in the kernel for every
      setting; enervating acts (economic, magical or otherwise transforming) declared so by the engine, held
      (Choice.hold) and spending a point, their rows saying so; everything else open when the points are spent | the
      owner, 26 November (doc/design/direction-2026-11-26-tethys.md (archived: docs-prune-2026-12-28))
    Status: open (26 Nov)
    How: a requirement; acceptance: the budget a kernel concept (no fantasy word in it), declared enervating acts held
      and charged under a spec, the page and the terminal alike showing the cost on the row, a spent budget refusing
      only those acts; the reference game's first enervating acts named
    When: M22-beta, Game

  @OR-281 @P1 @requirement
  Scenario: People who anchor an undertaking still only what they are
    Wanted: People who anchor an undertaking still only what they are: the surveyor's son of a town's tie, the woman
      in black who puts a price on the raiders, the Guldríce agent; each wants a stable identity resolved from the
      facts or drawn by their identity (a name or a chosen mystery, who they are to whom, why there), found by a
      census of the consequential people of seeded countries (split from OR-304) | OR-304
    Status: open (24 Nov)
    When: M22-beta, World

  @OR-1126 @P2 @requirement
  Scenario: Pack animals and a carrying limit felt
    Wanted: Pack animals and a carrying limit felt: a mule or pony bought or hired (rung 1) carries more home, and
      what the company cannot carry stays below, to be come back for | the owner, 26 November ("an economy that can
      only support 200 gold in purchases is not a serious adventuring economy")
    Status: open (26 Nov)
    How: acceptance: a pin where a deep run's take is left in part without the mule and brought up whole with it; the
      carrying model (src/presentation/carriers.ts) the engine's, every client alike; 27 Nov: carrying is not what holds the
      take back: the five expeditions carried up all they took (OR-1520)
    When: M22-beta, World

  @PV-02 @P2 @requirement
  Scenario: The Befriender
    Wanted: **The Befriender:** bond with a recruitable animal, travel together, a consequential event, separate,
      reunite with the bond intact. Exists: `pet` (tame animals tolerate and greet), a ranger's companion.
      **Unknown:** an animal as a member that travels and stays where it is left; a `bonded` fact that outlasts
      separation. A tiny-world probe first
      Archaeology (21 Dec, A01): the proof is a life, not a feature: the ranger and her animal companion played from
      creation to a fifth expedition; beside the Befriender, the impoverished scholar and the wandering smith wanted
      as vignettes of their own (the knight with a free company is the Commander, PV-04) | the owner's archaeology, 21
      December (asks/2026-12-16-archaeology.md, A01).
    Status: open · progress (15 Nov)
    How: pinned, test/small/befriender (an animal as an escort, led, left and found again; the bond outlasts
      separation); open: an animal as a member of the company
    When: M21, rules (probe)

  @PV-04 @P2 @requirement
  Scenario: The Commander
    Wanted: **The Commander:** recruit a small group, issue an order, resolve a conflict by the rules, preserve its
      consequences. **Missing:** a verb for ordering a hired member or group and the rule that makes the order what
      they then do: a design question for the owner
    Status: open · progress (16 Nov ruling 4)
    How: pinned engine side, test/small/commander (hold_here, call_on; orders grouped to the retainer); open: a
      group's order resolved in a conflict
    When: owner (design)

  @OR-386 @P3 @requirement
  Scenario: The owner's "calculations on demand" (OR-307)
    Wanted: The owner's "calculations on demand" (OR-307): the folio writes no modifier beside a value, and nothing
      yet says what a value adds when asked (the page keeps no hover text, OR-79). Wanted: one way to ask what a value
      adds that a pointer, a touch, the keys and a reader reach alike (the reckoning of a quality, a skill's check, a
      save), without putting a modifier back beside every value | split from OR-307, 24 Nov
    Status: open (24 Nov)
    When: M22-beta, Game

  @OR-2521 @P2 @requirement
  Scenario: A path to companionship with Trader 2 (Orym)
    Wanted: A path to companionship with the dealer in what the woods give (Orym on s1938, Finnan on s0), as the
      keeper's is: her standing raised by what she values (woundwort brought, her father's story heard, the burners'
      bench), at six asked along by the recruit, someone else at the fire meanwhile | the owner's play, 29 November ("I
      wanted to ally/partner with Orym"); OR-2520 built the keeper's and Trader 1's
    Status: open (29 Nov)
    How: acceptance: a pin on s1938 walking Orym from meeting to companion on bonds.kyr's standingWith, no new rules
    When: M22-beta, Game

  @OR-2522 @P2 @requirement
  Scenario: A keeper whose people may not be clerics joins as a commoner
    Wanted: A shrine-keeper whose people the setting lets be no cleric (a halfling, as Samwise on s0) joins the
      company as a level-1 commoner: the end of a long path is a weak companion. The keeper's calling should be the
      nearest their people allow to a cleric's, or the peoples' callings widened | OR-2520's walk on s0
    Status: open (29 Nov)
    When: M22-beta, World

  @OR-4572 @P2 @direction
  Scenario: The reference town's store-keeper got to know, and whether asked along
    Wanted: The reference town's store-keeper got to know, and whether asked along: a drawn town's merchant can now be
      asked where home was, where next and the trade, and asked along for twenty coin, the counter going too
      (test/features/character/merchant-along); the reference game's (Levan at Oakhythe) is not, since the loop is
      fitted out at that counter. The call to make: getting to know without the hire there, or a second trader who
      can go | play-1130, 30 November
    Status: open (30 Nov)
    When: M22-beta, Game

  Scenario: tells where home was, where next and the trade, then comes along for twenty coin, the counter shut
    Spec: test/features/character/merchant-along.pin.test.ts
    In: Character › A town's merchant got to know, and asked along
    Test: tells where home was, where next and the trade, then comes along for twenty coin, the counter shut

  @OR-1977 @P2 @requirement
  Scenario: The character page needs to be made again
    Wanted: The character page needs to be made again: it reads as a form, not as the life's own page; by the owner's
      notes of 27 November it should unfold with the life (a scrap of paper of skills, a journal page, a bound book of
      columns: skills, abilities, perks, then marks of distinction; charms in any slot) and live beneath the diamond |
      the owner's play, 28 November morning (the deployed page at 37fec5ea4)
    Status: open (28 Nov): a requirement; acceptance by the owner's eye on a contact sheet, built on
      doc/design/notes-2026-11-27-book-and-charms.md (archived: docs-prune-2026-12-28); 28 Dec: the display page apart
      from the form (HeroPage, DR-377), the form a row on from it, awaiting the owner's eye; the same evening, by the
      owner's word that it "overemphasizes the histogram", its six bars small at the right of the name (DR-389)
    When: M22-beta, Game

  Scenario: The character's six attributes stand small in the head of their page, beside the name
    Spec: test/small/hero-page.test.ts
    In: the hero page
    Test: has the six bars in its head beside the name (DR-389)

  @OR-7341 @P1 @requirement
  Scenario: A companion lost on the way, alive: left injured, captured, held
    Wanted: People lost on the way without dying: a companion left wounded where they fell, taken, or held hostage
      by those who took them, each a world fact with a place and a holder, and a way back to them (a ransom, a
      rescue, an exchange) the world offers on grounds the company has | the owner, 3 December
    Status: open (3 Dec)
    How: acceptance: a companion left behind in a flight is found where the world put them, held or wounded, and
      brought back by rescue or ransom; a save and a replay keep where they are
    When: M22-beta, Game

  @OR-7342 @P2 @requirement
  Scenario: Captives found and freed as a matter of course in hostile places
    Wanted: Hostages found as an adventurer on duty finds them: hostile dungeon areas hold captives (merchants,
      pilgrims, a rival's scout) placed as the deep places its bands, each with a name, a home and a reward or a
      debt of gratitude the world remembers; freeing one is ordinary, not a quest | the owner, 3 December
    Status: open (3 Dec)
    How: acceptance: the first dungeon's second level holds a captive drawn by the band that holds them; freed,
      they walk home and the town knows it
    When: M22-beta, Game

  @OR-7452 @P2 @requirement
  Scenario: Every companion has stories, a paragon quest, an arc's turn and an exit
    Wanted: Each companion has three or four stories of their own, a paragon quest that grants a perk, a turn in a
      personal arc, and a dramatic death or exit from the stage; or, where the company intervenes, a quiet life in
      its safehouse. A companion audit counts what each has; the author's lint and suggest say what one lacks | the
      owner, 4 December ("companions should be more interesting too, and always have at least a few stories")
    Status: open (4 Dec)
    How: acceptance: a census of every hireable companion's stories, paragon quest, turn and exit, held only to fall;
      the .persona form (OR-7445) carries the four as its sections, and the lint names what is missing
    When: M22-beta, World

  @OR-7600 @P2 @requirement
  Scenario: Adventures bind to the protagonist and one sidekick, and declare no company
    Wanted: An adventure binds to whoever plays and one sidekick; its helpers are people met and recruited within the
      cap of three companions, never a declared company. Ten campaigns still start a stock company of three
      (let-one-remember, low-water, quittance, romance, skerrow, tallow, the-dorothea, the-long-man, thrume,
      wrongboat); Sallowfield and the Long Muster's Road are refitted | the owner, 5 December
      (doc/design/adventures-bind.md (archived: docs-prune-2026-12-28))
    Status: open (5 Dec)
    How: acceptance: no campaign's party exceeds two, and each refitted adventure's specs play to their endings with
      the company never over four
    When: M22-beta, World

  @OR-7601 @P2 @requirement
  Scenario: The sidekick and the protagonist's members bound by the engine
    Wanted: `{{Sidekick.name}}` and the protagonist's members beyond the name (nickname, lastName, calling, people,
      pronouns, the persona words, the formation facts) told by the engine from the life that plays; the lint binds
      them already (PartyNames), the lowering keeps each a seam | the owner, 5 December
    Status: open (5 Dec)
    How: acceptance: a script's `{{Sidekick.name}}` reads as the sidekick's name on the page
    When: M22-beta, Instruments

  @OR-7752 @P2 @requirement
  Scenario: A companion introduced, and won by a contest, not bought
    Wanted: A companion is introduced before being met in play, and recruiting is contested (a long press overcoming
      their resistance or will), not a purchase; their abilities shown by the sheet, not dumped as prose | the owner's
      terminal play and the contested addendum, 6 December (Carric Liadon's 6-coin hire)
    Status: open (7 Dec, register-1207)
    How: the oubliette's Wenna first
    When: M22-beta, Game

  @OR-7760 @P3 @requirement
  Scenario: A companion sworn to is won in one resolution
    Wanted: Wenna sworn to is still won first and asked after, since a check and an enlistment are two resolutions | the
      oubliette's gap analysis (pit-1206)
    Status: open (7 Dec, register-1207)
    How: with OR-7752
    When: M22-beta, Game

  @OR-7953 @P2 @direction
  Scenario: A noble's retinue apart from the party
    Wanted: Aristocrats keep a high party limit (8 to 12, raised by perks), princes a retinue of 24; party members
      (close friends who travel and work with you) distinct from a security entourage or retinue (lieutenants of a
      larger organisation), who over time may become generals | the owner, 7 December
    Status: open (7 Dec)
    When: M22-beta, Game

  Scenario: offers none of the four ways to a company begun full, and draws each as refused, with a word
    Spec: test/small/company-limit-held.test.ts
    In: the company's limit, held whichever way someone joins
    Test: offers none of the four ways to a company begun full, and draws each as refused, with a word
    Sources: OR-8095 (the owner, 9 December: "I don't feel like the party limit is strictly enforced"); the limit the
      owner's of 5 December (the one who plays and three companions); held over the continuity census's walks at every
      step (scripts/continuity-census.ts, its company invariant)

  Scenario: offers none that would join more than there is room for, and each that fits
    Spec: test/small/company-limit-held.test.ts
    In: the company's limit, held whichever way someone joins
    Test: offers none that would join more than there is room for, and each that fits
    Sources: OR-8095 (a band of two asked to join a company of three had made it five)

  @OR-8143 @P3 @requirement
  Scenario: Companions react to what the act changed
    Wanted: One authored line per companion for a few consequence kinds (Wenna on coin, Aled on the mill), keyed by the typed
      consequence, data not code; at most one a turn, never repeated | the lead's proposal, taken by the owner, 9 December (asks/2026-12-09-low-hanging.md (archived: docs-decisions-2026-12-28))
    Status: open (9 Dec)

  @OR-8189 @P1 @requirement
  Scenario: The character page as the character's home: sections, and slots that make things do
    Wanted: The character page is galling and likely one of the app's central problems: anything meaningful about a character shows there, and almost nothing there helps. Designed before built (a design document first), from the engine's sheet alone (OR-6304), with the hidden census at zero (OR-6300): the body (a body plan for what is worn and carried), the qualities and what they make (shown, not abstracted), the build (level, path, what the next levels could give), how the character fits the world (standing, distinctions, factions, diplomacy), and sections of slots, more as the character grows, configurable: a spellbook set in one gives its spells, a calling's totem its abilities and specials, a tarot card its gifts, or a card set into a slot becomes an ability or a spell; perks and feats; legends (super-perks of achievements); distinctions (a faction's or a relation's paragon status). Folds in OR-1977. Acceptance: the design document, then a page whose every section is read by play, by a pin per section | the owner, 10 December (asks/2026-12-10-character-page.md (archived: docs-decisions-2026-12-28))
    Status: open (10 Dec); 12 Dec, slice 1 of nine landed (sheet1-1219, batch5: the frame and the body, test/features/interface/character-body.pin; OR-7999 closed); slice 2 building (sheet2-1220)
    When: M22-beta, Game

  @OR-8727 @P2 @direction
  Scenario: The company as the build: its combinations, and each companion's sense
    Wanted: "Recruiting companions should maybe change the game more fundamentally: it's part of the build." Party
      combinations verified and built out (three clerics a Synod, with stacking bonuses: Orsino has many), and each
      companion bringing a sense, a widget on the resting screen: "you see the combination of all widgets enabled by the
      senses of your party members", companions exemplifying by training what instruments train magically | the owner's playtest, 18 December, night (asks/2026-12-18-playtest-night.md (archived: docs-decisions-2026-12-28))
    Status: open (18 Dec)
    When: M22-beta, Game

  @OR-9863 @P2 @requirement
  Scenario: The pack mule is a living member of the retinue
    Wanted: The pack mule is a living member of the extended retinue, not gear: a creature of the world that ages,
      sickens, is fed and can die, and does something crunchy for the company (carries thirty more, a pace on the road
      it sets or slows, a care it asks); bought from a drover, never from a shelf. The owner: "why is 'pack mule'
      listed as gear, perhaps it's something a bit more abstract like a member of your extended retinue. Certainly it
      should be modelled as a living thing in the simulation" | the owner, 24 December (asks/2026-12-17-gear.md)
    Status: open (24 Dec)
    When: M22-beta, World

  @OR-11135
  Scenario: One who goes with the company asks a favour of it where it stops, an hour along, and no second within six hours (OR-11135)
    Spec: test/favours.test.ts
    In: a companion asks a favour of the company
    Test: is asked where the company stops, once it has been an hour along, and no second within six hours
    Status: closed (25 Dec, favours-1224). What it costs, read on fifteen lives of five trips each without the hire (s0
      to s16, but s8 and s12, on which no expedition is made): 5,184 coin brought home with favours asked against 5,352 with
      them withheld, three in a hundred less; four lives brought home more, six less and five the same, the middle life
      differs by nothing, and the three large gaps are one rich trip each, met or missed. Nobody fell with them, and the
      company once without. Fifteen lives, on which one trip moves a life by 200 coin and more, cannot rule out a cost of
      some tens of coin a life

  Scenario: A favour asked is a row for each answer: one before the aim's own way on, which is gold and next (OR-11135)
    Spec: test/favours.test.ts
    In: a companion asks a favour of the company
    Test: stands before the aim's own way on, which is gold and next, and under a danger here

  Scenario: An answer to a favour that could come to a fight lost is led first, and never in gold (OR-11620)
    Spec: test/favours.test.ts
    In: a companion asks a favour of the company
    Test: is led before a step that would run past its hour, and before no other

  Scenario: No favour leads while the aim followed has a step to take (OR-11135)
    Spec: test/favours.test.ts
    In: a companion asks a favour of the company
    Test: is ranked after every step an aim has to take, help to be asked among them, and before another aim

  Scenario: A debt taken on is settled on the road, and one left has a man with an adze behind it (OR-11135)
    Spec: test/favours.test.ts
    In: a companion asks a favour of the company
    Test: a debt paid is settled on the road; one left has a man with an adze behind it

  Scenario: Away from where it was asked, a favour is answered in talk with whoever asked it (OR-12933)
    Spec: test/favours.test.ts
    In: where and by whom a favour is answered
    Test: is answered, once they have gone on from there, in talk with whoever asked, whose row says so
    Sources: DR-501
    Status: closed (28 Dec, gate-1228). Its two answers had been rows of every page for the five hours it waits, 66 pages
      and 68 of the 164 of four first hours. They are among the first four where it is asked; after, the talk's row says
      that whoever asked "waits for your answer", their talk opens on both, and a step that would run past the hour is
      still led after them

  Scenario: A favour left undone by its hour costs the company whoever asked it (OR-11135)
    Spec: test/favours.test.ts
    In: a companion asks a favour of the company
    Test: a lamp lit brings an old man in; one left dark costs the company whoever asked

  Scenario: One who goes with the company dies of a bite nobody cut out (OR-11135, OR-11160)
    Spec: test/favours.test.ts
    In: a companion asks a favour of the company
    Test: a bite cut out heals, and one left in kills

  Scenario: Whoever asked a favour thinks the better of a company that did it (OR-11135)
    Spec: test/favours.test.ts
    In: a companion asks a favour of the company
    Test: is remembered by whoever asked it

  @OR-11161 @P1 @requirement
  Scenario: A life with no aim is asked a favour first
    Wanted: A company that holds no aim is asked by whoever goes with it before the next aim comes from anywhere else, and
      what it takes on so is an aim it can follow. Today a favour is asked where the company stops, aim or none: what aim
      is followed is the session's, and no rule of the world can read it | split from OR-11135 (the owner's play, 24
      December: "I don't have an aim but really feel like I should have been offered one")
    Status: open (24 Dec)
    How: the followed aim known to the world as a fact (Pursuit), and read by mayAsk (data/rules/bonds.kyr)
    When: M22-beta, World

  @OR-11162 @P2 @requirement
  Scenario: What a companion asks follows from who they are
    Wanted: Which favour somebody asks is drawn by their trade, their people and their persona's strongest word, and there
      are enough that two companions of one life seldom ask the same thing. Today there are three (a debt behind on the
      road, a lamp to be lit for an uncle, a bite to be cut out), drawn by the ground they are asked on, whoever asks | split
      from OR-11135
    Status: open (24 Dec)
    How: a row of data/situations/bricks.json for each new one, and a socket of a brick that says whom it may be of
    When: M22-beta, World

  @OR-11606 @P3 @direction
  Scenario: The company's own sheet: who is out, their roles, their things, a fight rehearsed and their training
    Wanted: One page of the ensemble: the company that is out looked over, roles and policies changed, gear compared and passed between them, what they share kept in order, a fight rehearsed, and training given to one or to all | the owner, 25 December (asks/2026-12-25-rehearsal-and-ensemble.md, §4)
    How: an engine page as every page is (DR-026), made last: each of its rows is OR-12540 (a fight rehearsed, there since 27 December), 11602, 11604, 11605 or 11607 asked from one place
    Status: open (25 Dec)
    When: M22-gamma, Game

  @OR-12618
  Scenario: Somebody of each calling can be hired in the town a life begins in (OR-12618)
    Spec: test/town-hires.test.ts
    In: the hires of a first town
    Test: are, with those already there, one of each calling that goes adventuring
    Status: closed (27 Dec, hires-1227). Before, over ten worlds (a1, thorn, kite, mere, cov11, wren, s0, s1, s4, s22), no
      first town had a monk or a mystic who would come, and none of the four of the reference game's kind a mage, a thief
      or a ranger. Now each of the ten has one at the least of each of the eight. Those already there are counted first:
      the inn's traveller, the hand on the green, Isaure, Wystan and Anselm where a town has them, and, in the reference
      game's kind, the priest, a cleric in every one of them now, with Oswy Hart (a ranger, for eight coin) or Ada Tench
      (a thief, for six, once her master's clock is hung), who had been there and could not be asked. Four to six are
      written for what is left, each with a reason of their own (data/generation/scenes/travellers.kyrt): at the shrine,
      the store, the drill-yard, the old stones or the edge of the wild, never at the inn nor in the room the life begins
      in, whichever of a country's towns that is; they ask six or seven coin, where a first errand pays six to eight.
      Whoever a drawn country has for hire is human, as every sitter is. The town's first page tells of nobody new, and
      no way is marked for them until the company has been where they stand; but one who comes alone, of the inn's
      traveller's own calling, is told of one of another calling in place of the traveller, by name, and the way there is
      marked

  Scenario: Each who can be hired in a first town is in the country's own Kyr, human, for what a first errand pays (OR-12618)
    Spec: test/town-hires.test.ts
    In: the hires of a first town
    Test: are each somebody the town's own Kyr has, of the people the sitters are of, for what a first errand pays

  Scenario: Each who can be hired in a first town has a sitter painted for them (OR-12618)
    Spec: test/town-hires.test.ts
    In: the hires of a first town
    Test: are each somebody a sitter is painted for, as is the traveller of any trade

  Scenario: One of a first town's hires is told of, met where they are, asked why, and joins for what they ask (OR-12618)
    Spec: test/alone-told.test.ts
    In: one who comes alone
    Test: of the calling of the one at the inn is told of another in the town, who says why they would come, and joins

  @OR-13386 @P2 @defect
  Scenario: Nobody who has come along is asked whether they would
    Wanted: Under "Emeny Godsell joins you" no row asks whether she would come along. Joining takes back that somebody
      would come, and four of a village's twelve, and a town's hand below a blessed company, were asked it still | the
      impatient presser's cold play of the live village, 28 December (v3-11, P47)
    Spec: test/small/village-hours.test.ts
    In: the hours those for hire keep
    Test: are asked whether they would come along till they have said they would, and never once they have come
    Status: closed (29 Dec, played-pages-1229): one rule says who is asked (people.kyr's mightCome): nobody who has said
      they would, has come, waits where the company left them, or shuns it
    When: M22-beta, World

  @OR-13388 @P2 @defect
  Scenario: A row that asks somebody to join says whom, and what they ask for it
    Wanted: "Ask Averne to join the company", 3 coin, on the narrowest page as on the widest. It had read "To join the
      company", of nobody, and her name and her price came after the press | the impatient presser's cold play of the
      live village, 28 December (v3-11, P122 and P127)
    Spec: test/small/join-beside-a-warning.test.ts
    In: a row titled for asking someone to join
    Test: says whom, and what they ask for it, before it is pressed
    Status: closed (29 Dec, played-pages-1229): a title that bids somebody do something keeps whom in its short words
      (RowDepth.bidden), and a row titled by a word stakes what the word costs (RowStakes)
    When: M22-beta, Game

  @OR-12099 @P3 @defect
  Scenario: A row says its price once
    Wanted: the row that asks Theobald Reeve along, on a new life's first green, read "Theobald Reeve: to join the
      company · 5 coin · would join you, 5 coin": its price twice, and that he would come on the row that asks him |
      the green photographed at 1280, 29 December
    Spec: test/small/row-depths.test.ts
    In: a row's second look (OR-2270)
    Test: says a price once, and on a row that asks someone along, not that they would come
    Status: closed (29 Dec, price-once-1229): a row's note is given less the price that stands on the row, at the end of
      a phrase as alone, and a row asking someone along no longer says they would join (RowDepth.unstaked)
    When: M22-beta, Game

  @OR-12470 @P3 @defect
  Scenario: A name under a likeness is said in whole words
    Wanted: on a new life's first hand at 390, a companion's name stood under the likeness as "Theobal", "d Reeve", and
      the badger was named by the place it stood in, "The badger of the bone-house", in five lines | the first eight
      pages photographed at 390 and 1280, 29 December
    Spec: test/small/foregone-fight.test.ts
    In: a foregone fight
    Test: has its own page where whoever holds the way of the aim followed is called as nobody else is
    Status: closed (29 Dec, phone-names-1229): a name under a likeness breaks between words alone, and whoever is named
      by the place they stand in is called there without it, "The badger" (Words.there, SceneSubject.called)
    When: M22-beta, Game

  @OR-12471 @P3 @defect
  Scenario: A fight foretold is not called a risk as well
    Wanted: the page that asks how to attack said "Attack the badger", "easily won" and "A RISK" on one row | the first
      eight pages photographed at 390, 29 December
    Spec: test/action-system.test.ts
    In: the act atom
    Test: says a risk beside a fight only where the row has not said how it would go
    Status: closed (29 Dec, phone-names-1229): a row that asks for a fight and says how it would go no longer says a
      risk as well; one that has not said it still does (Act.View, the class foretold)
    When: M22-beta, Game

  @OR-12472 @P3 @defect
  Scenario: What a danger is doing is told once on the page that asks how to meet it
    Wanted: "The badger's bed is against the founder's slab." stood in the danger's own box and again over "Attack the
      badger", on the page that asks for a life's first blow | the first eight pages photographed at 390, 29 December
    Spec: test/small/foregone-fight.test.ts
    In: a foregone fight
    Test: is asked for without telling again what the danger's own box says it is doing
    Status: closed (29 Dec, first-lines-1229): the page that asks how to meet a danger leaves out what the danger's own
      box has told of it, as it left out what the place had told (PlaceQuestion.unsaid, SceneTold.dangers); it says what
      the badger is and that it is no match for you
    When: M22-beta, Game

  @OR-12473 @P3 @defect
  Scenario: A hat is whole on whoever stands in the company's line
    Wanted: In a fight and by the fire the tallest hats are cut by the head of the company's ground (the sentry's, the
      gentleman's, the earl's, the swordswoman's, the homilist's): each figure is drawn with the first 42 of its 520
      lines over the ground's edge, which is where a hat stands. The title's company, drawn from the ground's head, has
      them whole | the company photographed at 1280 and 390, 28 December
    How: web/reader/together.css (.together .fighter .face img); a figure whose hat is over that line lowered by as
      much, by scripts/sitters-figures.py or its own top, looked at at both sizes in both places
    Status: open (29 Dec)
    When: M22-beta, Game

  @OR-12475 @P3 @defect
  Scenario: What was asked after stands over the aims already met
    Wanted: On the page of what the company means to do, "What you asked after" stood under every "Met:" line, two pages
      down in the Spectrum and out of sight on the painted page for a life with several aims behind it | the pages
      photographed for returner-b-1229, 29 December
    Spec: test/small/both-dresses.test.ts
    In: what the engine tells, in both dresses
    Test: tells what the company asked after on both sheets, under a heading of its own, before the aims met
    Status: closed (29 Dec, asked-first-1229): the engine gives the aims met or past doing apart from the page's words
      (SheetPage.ended), and each page draws them last, under what was asked after
    When: M22-beta, Game

  @OR-12476 @P2 @defect
  Scenario: On a phone the card that names the place stays where it stands
    Wanted: Over a new life's first fifteen pages at 390 the card naming the place stood at three heights and in two
      sizes, from one press to the next, and the faces of whoever is here moved with it | the pages photographed at 390,
      29 December
    Spec: test/mono-hour-browser.test.ts
    In: the painted page's first minutes, in mono's dress
    Test: holds the four, moves nothing at a hover, numbers no row and keeps the words on solid ground, at ${size.width} by ${size.height}
    Status: closed (29 Dec, still-head-1229): once the card is lifted out of the telling's way on a screen it stays
      lifted there, in one size, the aim told in it (HeadYield.lifted); the first page of a life keeps it whole. The
      faces under it stand at one height
    When: M22-beta, Game

  @HP-04 @P2 @requirement
  Scenario: One companion is written the whole way
    Wanted: Companion mechanics before companionship: Edda answered two misses with the same "Damn it". The repeat fixed (15 Nov): the terminal and the runner told each turn's events as a fight of their own, so the barks began afresh and the never-twice-in-a-fight rule was lost. A turn is now the whole fight told, from where the last turn ended (CombatTelling.since). test/small/fight-barked-once: six fights told turn by turn equal the fight told whole, no line twice; fails against the sliced telling. Open: author one companion longitudinally (an observation, a practice, a want, a disagreement that changes conduct, a response on return), and silence where no authored line fits
    Status: open · progress (19 Nov, re-checked): the repeated bark fixed (CombatTelling.since, test/small/fight-barked-once). Remains: one companion authored longitudinally (an observation, a practice, a want, a disagreement that changes conduct, a response on return), and silence where no line fits
    When: M21 (repeat), authoring (companion)

  @OR-13996 @P1 @requirement
  Scenario: A hire is for a week, and then they ask for a share or go
    Wanted: "hire someone for a week for 6 gold, but not indefinitely. After a few days they should ask for a share or
      say they're going to walk" | the owner, 30 December (asks/2026-12-30-hands-and-helpers.md; DR-673)
    Spec: test/small/stay-here-told.test.ts
    In: somebody hired for a week
    Test: is paid six coin, asks for a share once from the fourth day, and goes when the week is out
    Test: may be offered a share at the first talk, which is said as the coin comes in, and is owed a week at parting
    Test: is taken on by the first rows of their talk, and what they can do is a page of its own
    Status: closed (31 Dec, hire-flow-1231): a traveller met at an inn goes for six coin a week, the hands on the green for
      the one or two of their own lines. From the fourth day they raise it once, at a rest: agreed to, they have an equal
      part of all the coin that comes, said in one line as it comes; refused, they go in the first town once the week is
      out, back to where they were hired, and can be hired there again. One question is put at a time,
      and its two answers are on their own page as in their talk. The rows that take them on are the first of the talk,
      under two lines of who they are, their terms and what they are good at; the rest is a page of the talk's own. What a
      hand is worth on each bargain, over drawn trips, is OR-14027
    When: M22-beta, Game

  @OR-13997 @P2 @requirement
  Scenario: A share can be offered at once, and to let go of whoever has one costs what they are owed
    Wanted: "You could offer a share straight away too but maybe it's slightly harder to dismiss them (ie they will
      have to be paid out their wages)" | the owner, 30 December (asks/2026-12-30-hands-and-helpers.md; DR-673)
    Spec: test/small/stay-here-told.test.ts
    In: somebody hired for a week
    Test: may be offered a share at the first talk, which is said as the coin comes in, and is owed a week at parting
    Test: is not parted with on a share by a company that has not the coin, and is told why
    Test: leaves the company what was lent, and keeps their own
    Status: closed (31 Dec, hire-flow-1231): the first talk has a row for each bargain, and each says what it costs; six
      coin at parting, and with less in the purse the row says so and cannot be pressed
    When: M22-beta, Game

  @OR-13998 @P1 @requirement
  Scenario: A life may begin with a companion
    Wanted: "to enable starting a game with a sidekick/helper" | the owner, 30 December
      (asks/2026-12-30-hands-and-helpers.md; DR-674)
    How: a perk beside the loadout, a warrior, a thief, a mage or a cleric; one of the painted sitters, with a reason
      for being there. Acceptance: they are named on the first page and in the first fight; the opening keeps to its
      presses (10, 20, 30, 50, 70) for each of the four; and they ask no wage
      Settled 31 December: the companion joins as the life begins, as a hire does, and is no second in the party, so that
      the standing, the old ties and the first foes stay as they are for one. What is left to do: the first page names
      them; the gold's help, which is for one alone (Recourses.alone), counts them; and the inn's word of a hire is
      not said to somebody who has one. A second member given at creation beside an origin is refused in words, where
      it had been dropped (WorldAssembler; test/world-assembly)
    Status: open (30 Dec)
    When: M22-beta, Game

  @OR-13999 @P1 @requirement
  Scenario: Somebody is found, agreed with, dressed, fought beside, and kept or let go, as common sense would have it
    Wanted: "go through this whole flow with an eye for common sense and how to make it all hang together more
      cleanly" | the owner, 30 December (asks/2026-12-30-hands-and-helpers.md; DR-674)
    How: walked first, on three lives, at 1280 and 390, every page kept and each thing that puzzles written down; then
      the least change that makes it one flow, before OR-13996, OR-13998 and OR-8141 are built. Acceptance: a cold
      player hires, arms and parts with somebody, and says afterwards what it cost and what changed
    Status: open (30 Dec). Mended so far (31 Dec, hire-flow-1231): the page of whoever has joined holds all there is to do
      with them; whoever has been asked along is taken on without scrolling at 390; and the companion's icon is for one
      alone, quiet on every way and likeness once somebody has joined (test/small/companion-sensed). To do: what is
      handed to empty hands is taken up, a counter asks whom a thing is for, and a cold player's word
    When: M22-beta, Game

  @OR-14041 @P1 @requirement
  Scenario: Whoever was hired wants something the company's aim would cost them
    Wanted: "Find somebody, negotiate, equip them, survive something together, encounter a conflict of interest, and decide
      whether to continue together" | a review the owner passed on, 31 December (DR-656)
    Spec: test/borrowed-coat.test.ts
    In: somebody hired who will not have the dead robbed
    Test: asks it in the vault, on the page itself, with the leaving and the gathering up both there to do
    Test: left what he wears, he stays for nothing and for good, and the priest has a bed for whoever left it
    Test: robbed with the rest, he gives his wage back at the top of the steps, and is won back by what is given back
    Test: taken, may be put back while the company is still down there
    Test: promised that it will not be sold, he lets it be worn, and goes if it is
    Status: closed (31 Dec): one such, under the village's church. A second, of another want and on other ground, is
      OR-14042
    When: M22-beta, Game

  @OR-14042 @P2 @requirement
  Scenario: A hire's want against the aim is met in other places than one vault
    Wanted: found walking OR-13999, 31 December: every life's hire has the one quarrel with it, over what the founder wears
    How: two or three more, of other wants (a prisoner they know, a debt to whoever the company is set against, a way
      they will not go), drawn for the life and by the ground. Acceptance: of a dozen drawn lives that hire, no two in a
      row meet the same one first
    Status: open (31 Dec)
    When: M22-beta, Game

  @OR-14044 @P1 @defect
  Scenario: What one of the company asks is said on the page, and what it may be answered with stands there
    Wanted: Found walking the page of talirawe, 31 December: in the founder's vault "Leave the founder what he wears" stood
      first of the rows with no word of who asked it; her words were held for a look, and the other answer and the
      silver itself had given their places to a stair
    Spec: test/borrowed-coat.test.ts
    In: somebody hired who will not have the dead robbed
    Test: asks it in the vault, on the page itself, with the leaving and the gathering up both there to do
    Status: closed (31 Dec): an asker's words are told whatever else the place has to say (AskedAbout), for every favour as
      for this; their answers, and what lies there to take, give their rows to no way on (RestingPage.stays)
    When: M22-beta, Game

  @OR-14043 @P1 @requirement
  Scenario: The first coin brought home is a hand's share or something from the smithy
    Wanted: "decide whether to continue together" | a review the owner passed on, 31 December (DR-657): the question of a
      share came on the fourth day, which no life read had come to, and a yes to it cost nothing that could be seen
    Spec: test/small/stay-here-told.test.ts
    In: somebody hired for a week
    Test: asks for a share of what has come in, once they have had a night with the company
    How: after a first night with the company, once it has 24 coin more than when it hired them, and nobody else is
      being talked with; and from the fourth day whatever it has
    Status: closed (31 Dec). What it is worth beside plate, over drawn trips, is OR-14027's to say
    When: M22-beta, Game

  @OR-14020 @P1 @defect
  Scenario: Somebody the company is told of by name is found where they were said to be, or said to be gone
    Wanted: The keeper on kite sent a warrior to the herb-shop for "Emeny Rook"; the shop's page named Joyce Hayward and
      had no row for Emeny | the walk of OR-13999, 31 December (its second puzzle)
    Spec: test/small/one-recourse.test.ts
    In: who is to be asked along for an aim
    Test: is the one it was told of by name, of several in one place, from there and from a way off
    Status: closed (31 Dec, named-found-1231): she stood there all the while, beside another who would come along, and the
      page led with the first of the two: whoever the company was told of by name is led to first (Recourses.nearest). A
      second way to the same fault was found on s0: a village's hands go home when their part of the day is over, and the
      company was still led to where one had been. Coming there it is told that she is not there any more, and is led
      there no more (test/alone-told)

  @OR-14021 @P2 @defect
  Scenario: A row that would have somebody asked says whom
    Wanted: The page's row was "Ask why she was left behind", with nobody named on it, where the terminal said
      "Ermengarde Holt: why she was left behind" | the walk of OR-13999, 31 December (its third puzzle)
    Status: open (31 Dec)
    When: M22-beta, Game

  @OR-14022 @P3 @defect
  Scenario: Somebody hired does not go on asking to be hired
    Wanted: Hired and paid, Caradoc still answered a question about the scholar upstairs with "Take me as well, and pay us
      both" | the walk of OR-13999, 31 December (its ninth puzzle)
    How: a line that asks to be taken on is said only while they are not of the company; the others like it looked for
    Status: open (31 Dec)
    When: M22-beta, Game

  @OR-14023 @P3 @defect
  Scenario: What a companion carries is said to be theirs
    Wanted: On a hired woman's sheet her axe read "Yours when you set out" and her torch "Packed when you set out: a
      warrior's kit": both are hers, and she set out with nobody | the walk of OR-13999, 31 December (its thirteenth puzzle)
    How: ItemStow.packed is asked of whoever joined as of the one who plays
    Status: open (31 Dec)
    When: M22-beta, Game

  @OR-14024 @P3 @defect
  Scenario: A character's page does not praise what it calls the least
    Wanted: "Least in charisma (charismatic)", and under hit points "a blow takes some", which says nothing | the walk of
      OR-13999, 31 December (its fourteenth puzzle)
    How: Heroes.rests, over a score whose word is one of praise; Heroes.figures
    Status: open (31 Dec)
    When: M22-beta, Game

  @OR-14025 @P1 @defect
  Scenario: A fight said to be easily won is not one that brings a companion down
    Wanted: "Easily won: It is no match for you" on the row, and in the fight's first round "That could bring Caradoc
      down" | the walk of OR-13999, 31 December (its sixteenth puzzle)
    Spec: test/forecast-honest.test.ts
    Test: never calls easily won a fight that warns of one of the company
    How: the forecast had asked only who fell in the fights it plays, and a company breaks nearly every blow gathered
      against it: where one in ten of those fights would itself warn of somebody (Warned), it is a fight they should win,
      and says who could go down
    Status: closed (31 Dec, easily-won-1231). Of 42 fights told as easily won to companies of the first level, 14 warned of
      somebody and are told so now; no other warns in more than two of 24. And a fight that takes a
      caster's spells says so, "It will take your spells", where the order that spares them (OR-14105) would do clearly
      worse, and the order's own row says how it would go ("Fight on, your spells kept", "could be lost"), at a
      phone's width too. A wound or a warning seen once or twice in thirty fights is played on until it counts or does
      not: of 150 pairings against 480 fresh fights of each, five are told a step easier, where five of 90 had been,
      and none by two
    When: M22-beta, Game

  @OR-14026 @P2 @defect
  Scenario: On a foe's card in a fight no word is printed over another
    Wanted: At 1280 the foe's kind ("Ghoul") stood over "falling blow" | the walk of OR-13999, 31 December (its
      eighteenth puzzle)
    Status: open (31 Dec)
    When: M22-beta, Game

  @OR-14027 @P2 @requirement
  Scenario: What a hand is worth, by the week and on a share, is known
    Wanted: A dozen drawn trips, each taken alone, with a hand for the week and with one on a share: what comes home, who
      comes home, and what the hand has cost | split from OR-13996, 31 December (DR-673)
    How: drawn on paper and by the seeded player; the price moved only if one bargain is never worth taking
    Status: open (31 Dec)
    When: M22-beta, Game

  @OR-14029 @P3 @defect
  Scenario: One in a room says the name of a place, and one of the company beside them does not say it after
    Wanted: At the inn's table Sable said "‘Tree Keep.’ That is the name of the walled keep on its rise you heard of.",
      and Caradoc, hired and standing there, said the same words after her | a week walked with one hired, 31 December
    How: ScenarioWord.names has the first of them there say it, and each later one asks only that they are not together
      with an earlier one: two rumours of the one place each have their own teller
    Status: open (31 Dec)
    When: M22-beta, Game

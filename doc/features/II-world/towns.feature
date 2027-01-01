# II. World › Settlements.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Towns and their frames

  Scenario: under the churchyard, the sexton's selling and the bone-pickers, laid by putting back what was taken
    Spec: test/features/world/the-town-frame.pin.test.ts
    In: the first town's frame
    Test: under the churchyard, the sexton's selling and the bone-pickers, laid by putting back what was taken

  Scenario: talks at the inn of the sexton found out, once the bone-pickers are laid by what he gave back
    Spec: test/features/world/the-town-frame.pin.test.ts
    In: the first town's frame
    Test: talks at the inn of the sexton found out, once the bone-pickers are laid by what he gave back

  Scenario: in the quarry, the she-bear's den and her wolves, a real fight, and the house pays
    Spec: test/features/world/the-town-frame.pin.test.ts
    In: the first town's frame
    Test: in the quarry, the she-bear's den and her wolves, a real fight, and the house pays

  Scenario: lays the bone-pickers by the rite of rest, said again where it fails
    Spec: test/features/world/the-town-frame.pin.test.ts
    In: the first town's frame
    Test: lays the bone-pickers by the rite of rest, said again where it fails

  Scenario: smokes the she-bear out with oil, a thief warned that she is beyond them
    Spec: test/features/world/the-town-frame.pin.test.ts
    In: the first town's frame
    Test: smokes the she-bear out with oil, a thief warned that she is beyond them

  Scenario: lets the she-bear by, her cub read by a ranger at the den's mouth
    Spec: test/features/world/the-town-frame.pin.test.ts
    In: the first town's frame
    Test: lets the she-bear by, her cub read by a ranger at the den's mouth

  Scenario: keeps Iscoed's first town as it was, and draws both causes of each among other towns
    Spec: test/features/world/the-town-frame.pin.test.ts
    In: the first town's frame
    Test: keeps Iscoed's first town as it was, and draws both causes of each among other towns

  @OR-370 @P1 @requirement
  Scenario: The first town's jobs handed out, not uncovered
    Wanted: The first town's jobs handed out, not uncovered: the owner, 24 November, "initial quests folded behind
      investigation checks rather than just given out constantly". Wanted: the first town's handed-out jobs (the
      undertown's jobs asked of the innkeeper and the salter by a question offered to anyone, errands.kyrt's "Ask X
      what the matter is", the troubles) moved behind investigation in generation (data/generation/town: a check, a
      search, or a question that only something learned first opens), so that they are uncovered by looking and
      asking; at least one plainly visible lead to the first dungeon kept (the notice on the well-post, OR-311).
      Acceptance: the quantity gate's ratchet "first-town aims handed out, not uncovered" falls from its first reading
      | the owner, 24 Nov; the quantity gate (scripts/quantity/walks.ts, measure 8)
    Status: open (24 Nov). Read again (24 Nov, after OR-412 to OR-414)
    How: the measure counts the town itself, not the ground under it, where an aim taken up by coming on what it is
      about (the rats come up into the working face) is uncovered by going there, and the town's rooms had held it as
      handed out. Thorn's bear job is asked after only by one who has read the notice or seen the clawed gate
      (data/generation/town/undertown.kyrt). Handed out: 60% (3 of 5: iscoed's sought, a1's bring, thorn's way on from
      the paid job), the ratchet written at 60. Gating every undertown job the same way (the rats, the dead, the
      spiders, the bone-pickers, the store's two causes) was built and taken back: fifteen specs ask those jobs
      straight off, without the notice (test/notice-leads, test/outmatched's quarry, test/undertown-callings,
      test/first-quarter, test/porthalen-hall, test/nest-aim, test/weir-route and others), and they are to be
      re-recorded with it before it lands. Still handed: errands.kyrt's "Ask X what the matter is" (a1's bring) and
      the job's way on said by its payer. First reading: 5 of 8 first-town aims on the gold-followers' walks handed
      out (63%: iscoed's sought, a1's bring, thorn's bear job and the way on from it). On 26 Nov, three thorn
      first-town aims now require discovery: career__dragon after a resolved search; keep__keep_rumoured after
      noticing the crier and asking the keeper; walk__find_walk after seeing the Walk and asking the Mile-Keeper.
      Pinned by test/features/world/first-town-aims-uncovered.pin.test.ts and production scenario specs. The remaining
      count and 8b acceptance await quantity comparison
    When: M22-beta, World

  @OR-9000 @P2 @requirement
  Scenario: A first-town job's way on, said as it is paid, read as that job's next part
    Spec: test/small/quantity.test.ts
    In: the quantity gate
    Test: reads an aim that comes as one of its story is seen through as that one's next part (OR-9000)
    Status: closed (20 Dec, vary9-1219): the world gate's "first-town aims handed out" read an aim by the acts of the
      turn it came in, so the undertown's way on (u_onward_sought_pit), which a job's payer says as the job is paid,
      was read as handed out by the paying: a question no stranger is offered, opened by the den cleared below. Its
      reading was unsound, not the world: an aim that comes as another of its own story is seen through, in the same
      act, is now read as come by as that one was (QuantityWalks.come), and the life's own as before. Thorn's way on
      is read with the bear job it follows, asked after on grounds; a1's with the dead job. Another story's aim ended
      in the same act says nothing of it. The first find: OR-370's remainder, "the job's way on said by its payer"
    When: M22-beta, Instruments

  @OR-9001 @P2 @requirement
  Scenario: A price on the raiders told to one who sits with its patron, never to a stranger's question
    Spec: test/features/world/first-town-aims-uncovered.pin.test.ts
    In: World › First-town aims uncovered by investigation
    Test: tells the widow's price to one who has sat with her, not to a stranger in passing
    Status: closed (20 Dec, vary9-1219): the bounty kit's two patrons gave their price to anyone who walked up ("Ask
      the woman in black what she is waiting for", "Ask the elders what they are whispering about", each `when
      true`), a job handed out by its row (the owner, 24 November: a first town's jobs uncovered by investigation, a
      check among them). Now the widow, asked, says only who she waits for; her price is told to one who, turned to
      her, sits a while with her on her step and reads her right (insight, fair). The elders are overheard from the
      well's far side (stealth, fair) before they can be asked. Read wrong, either keeps its counsel and may be tried
      again. The sitting is offered within her talk, so the green's rows are as many as they were (the one-menu
      census's pages per place held) and her talk is never empty (offer parity held)
    When: M22-beta, World

  @OR-9002 @P2 @requirement
  Scenario: The reeve asked of the sea-gate only on grounds read or seen
    Spec: test/features/world/first-town-aims-uncovered.pin.test.ts
    In: World › First-town aims uncovered by investigation
    Test: asks the reeve of the sea-gate only on grounds read or seen
    Status: closed (20 Dec, vary9-1219): "Ask the reeve about the sea-gate at Gatesend" was offered to anyone who
      spoke to her, a specific question about the world on no grounds the character had. Now it is asked by one who
      has read her notice on the well-post (the lead, HP-01) or seen the sea run under the gatehouse from the
      sea-bank, as the undertown's quarry job is asked after by one who has read the notice or seen the clawed gate
      (OR-370). On the green her notice is seen, so play there is as it was (the golden walk asks her as before); met
      elsewhere by one who has neither read nor seen, she is not asked of it. With OR-9000 and OR-9001 the world
      gate's first-town aims handed out read 1 of 12 on the gold-followers' walks (8%), Iscoed's keeper's count of
      the country the one still handed out (the nightly's reading said in OR-9000)
    When: M22-beta, World

  @OR-645 @P2 @requirement
  Scenario: The forest worlds the repository's specs walk by name keep the generated first town (declared…
    Wanted: The forest worlds the repository's specs walk by name keep the generated first town (declared in data, the
      strategic atlas's kept worlds, data/imbar/atlas.json, read as StrategicAtlas.keepsFirstTown, and never set for a
      new life's world: kite, kahitude, porthalen, bench-1, bench-2, and the gate's iscoed, a1, b2, thorn, wren):
      thirteen walks of kite's and kahitude's first towns went red on main when the reference town came in (CI run
      45703157365: the she-bear's den in the quarry, the notice's jobs, the merchant with the corn-store's key, going
      about a town, a walk about the town, the way back in the quarry's workings, an aim's target and the place it
      names, a chosen aim's next part, weariness, the frame at 820 by 1180), and each proves what it proves of the
      generated town; until each is brought across to the reference town or given a world of its own, the reference
      game is proved on s0 (Oakhythe) and kite's quantity bands stay where they are | the lead, 25 Nov
    Status: open (25 Nov)
    When: M22-beta, world

  @MT-22 @P3 @direction
  Scenario: An office nobody holds, and institutions beyond one office (split from MT-10)
    Wanted: An office nobody holds, and institutions beyond one office (split from MT-10): a town with no reeve, no
      headman or no priest said by the lint; a guild or a council as an institution with members and seats, not a
      title on one person
      Archaeology (21 Dec, F03): an institution as a distributed entity: branches, offices, a headquarters, members, a
      treasury, aims and a history; the author declares its structure and world assembly supplies its places and
      people | the owner's archaeology, 21 December (asks/2026-12-16-archaeology.md, F03).
    Status: open (20 Nov)
    When: M23

  @OR-7523 @P3 @requirement
  Scenario: Five books that madden their readers, hidden by an evil librarian in the city
    Wanted: The owner's fifth encounter (4 December): an evil librarian has hidden five books that drive their
      readers mad (depictions of the forbidden tarot images or goddesses) about the region's city; find and secure
      them. The settled-encounter table draws it (madbooks) and writes nothing until it is built
    Status: open (5 Dec)
    How: waits on the region's city having a library and a librarian, and on a search across several places of a
      town for hidden things counted toward a whole (five of five); a book that changes its reader exists (guide
      "A book that changes its reader"), madness as an affliction (III afflictions); the arcana's images
      (data/rules/arcana.kyr) for what they depict; then an afoot.kyrt group `madbooks`, with a fragment spec
    When: M22-beta, World

  @OR-7706 @P2 @direction
  Scenario: A very small first settlement
    Wanted: The first settlement after the opening is very small: a hamlet, a fishing village or a nomad encampment,
      perhaps mobile by territory; the design tables revisited for it | the owner, 6 December
    Status: open (7 Dec, register-1207)
    How: one archetype first, beside the first-town archetypes (OR-7590)
    When: M23, World

  Scenario: is found by asking, and the secret kept once the wolf is down pays and shows on the green
    Spec: test/features/pleasure/fog-in-the-first-town.pin.test.ts
    In: World › The fading folk hero
    Test: is found by asking, and the secret kept once the wolf is down pays and shows on the green

  Scenario: is found by the wax under his door, and cleaning his waxworks gives the Wick, which lends augury
    Spec: test/features/pleasure/fog-in-the-first-town.pin.test.ts
    In: World › The Wizard of the Wicks
    Test: is found by the wax under his door, and cleaning his waxworks gives the Wick, which lends augury

  Scenario: A failed scrape sets the wax and the company can reheat it at the stove
    Spec: test/features/pleasure/fog-in-the-first-town.pin.test.ts
    In: World › The Wizard of the Wicks
    Test: keeps the waxwork in the shop and lets the company reheat set wax after a failed scrape

  Scenario: The first town's unusual sites drawn from a repertoire, one of each kind by the world's seed (OR-8754)
    Spec: test/town-encounters-drawn.test.ts
    In: the first town's encounters, drawn
    Test: writes one of each kind for a town, by its world, from a repertoire of more than one each

  Scenario: A drawn room of the house: the lodger's trunk, asked after, forced and left open
    Spec: test/town-encounters-drawn.test.ts
    In: the first town's encounters, drawn
    Test: the lodger's trunk: the boots at the stair, asked after, the room upstairs, the trunk forced and left open

  Scenario: A drawn trouble in the wild: the stray goat, found at the old fold and coaxed home
    Spec: test/town-encounters-drawn.test.ts
    In: the first town's encounters, drawn
    Test: the stray goat: asked after on the green, found at the fold, coaxed home, and paid for in cheese

  Scenario: A drawn door off the green: the stopped clock, finished and hung over the shrine's door
    Spec: test/town-encounters-drawn.test.ts
    In: the first town's encounters, drawn
    Test: the stopped clock: heard across the green, its wheel worked out, and hung over the shrine's door

  Scenario: A hundred starts draw every encounter of the repertoire, no kind the same in every start
    Spec: test/small/start-census.test.ts
    In: a hundred starts, drawn
    Test: draws the town's encounters from the repertoire, never fewer kinds met

  @OR-7888 @P3 @requirement
  Scenario: The microscope cure: a party shrunk to fight a sickness inside a body
    Wanted: "A villager's terrible sickness. An elder remembers (true or imagined?) the town wizard shrinking a party
      to fight a disease inside a body. A ruined arcology holds a Mathematical microscope: grants microvision; teaches
      sublime shrinking (shrink item with permanency, plus a contingency: on near-lethal damage within 2 rounds,
      teleport to free space at normal size); grants mass shrink person at will." | the owner, 6 December (batch 2)
      Archaeology (21 Dec, G09): the microscope then a lasting instrument, a scale of the world opened, with practical
      uses in scholarship, alchemy, medicine and the reading of old technology | the owner's archaeology, 21 December
      (asks/2026-12-16-archaeology.md, G09).
    Status: open (6 Dec)
    How: a true Mathematical wonder in the arcology, the shrink rules built properly; a teleplay first
      (doc/design/teleplays (archived: docs-prune-2026-12-28)), scene-scripted, found by asking the elder
    When: M22-beta, World

  @OR-7889 @P3 @requirement
  Scenario: The vile leader: a town ruled in fear, its resistance broken
    Wanted: "A vile leader rules; citizens live in fear; the resistance has been broken by years of brutality." |
      the owner, 6 December (batch 2)
    Status: open (6 Dec)
    How: the strategic adversary at town scale, its fear and a resistance the company can rebuild, every
      consequence written to the world; a teleplay first
    When: M22-beta, World

  @OR-7890 @P3 @requirement
  Scenario: The necromancers' black market of exhumed bodies
    Wanted: "A black market for necromancers selling illegally exhumed bodies for rituals." | the owner, 6 December
      (batch 2)
      Archaeology (21 Dec, F04): the market rolled up: its peripheral dealings found first, its local members known,
      the links between them uncovered and its leadership reached at last, partial knowledge of the network making
      premature action risky | the owner's archaeology, 21 December (asks/2026-12-16-archaeology.md, F04).
    Status: open (6 Dec)
    How: an undertown market found by investigation, its goods and its buyers real; a teleplay first
    When: M22-beta, World

  Scenario: told, shakes the children's legend by what they heard, and pays nothing
    Spec: test/features/pleasure/fog-in-the-first-town.pin.test.ts
    In: World › The fading folk hero
    Test: told, shakes the children's legend by what they heard, and pays nothing

  @OR-8172 @P2 @requirement
  Scenario: Elara's house a first planning page: a few distinct ways on, each with its cost and likely consequence
    Wanted: At Elara's house the fork is strong but not explicit (the open-ended playthrough, 8 December): woundwort,
      the map, the boar, Morrow's riders and hiring on are each there, but not how they change one another. Its few
      distinct ways on (prepare for woundwort, buy the map, look into Morrow's riders, take the tally-board's work)
      said with what each costs and what it is likely to change, within the four rows (OR-8098), from what the
      character knows. Acceptance: the house's page at the golden walk's arrival offers those ways, each said with a
      cost or consequence the world then honours | the open-ended playthrough, 8 December
    Status: open (11 Dec)
    When: M22-beta, Game

  Scenario: keeps the waxwork in the shop and lets the company reheat set wax after a failed scrape
    Spec: test/features/pleasure/fog-in-the-first-town.pin.test.ts
    In: World › The Wizard of the Wicks
    Test: keeps the waxwork in the shop and lets the company reheat set wax after a failed scrape

  @OR-13151 @P1 @defect
  Scenario: What names an inn asks whether there is one, and names the house it means
    Wanted: Brookland "has no inn", and on the next pages "At the inn at Brookland, Naivara …" and one who "puts people out
      of the inn on feast days"; "Arannis's house" was "the inn at Grovewatch" on the same page | impatient-presser-v3-10,
      P4, P20 and P122, and careful-reader-v3-15, P76, 28 December
    Spec: test/small/no-inn-named.test.ts
    In: the house where a town's travellers sleep
    Test: is never called an inn in a town that has none, by anything its country says
    Status: closed (28 Dec, cold15-1229): every text is given the house a town keeps and who keeps it (Foundings.house),
      where it had been given the word "inn"
    When: M22-beta, World

  @OR-13916 @P2 @direction
  Scenario: A quarter of Dún Ríerdan is peopled by a household, a court and an office whose affairs go on without the player
    Wanted: The second of two exemplary places, beside the countryside: a bounded part of the City of Seven Towers
      with a company of people met again and again, who have histories, loyalties, rivalries and debts to one another,
      tell one event differently, and pursue undertakings between one meeting and the next. "The objective is not
      merely architectural completeness" | the owner, 30 December (asks/2026-12-30-territory-and-drama.md, DR-638)
    How: first the people and what each wants of the others, eight at the most, on paper; then the rooms they need.
      Acceptance: ten days are let pass with no player among them, and three of their undertakings have moved, each by
      a cause that can be told; two people asked of one event answer from what each knows. After the countryside's
      first proof; the capital stays outside the first hex (DR-590)
    Status: open (30 Dec)
    When: M22-gamma, World

  @OR-13929 @P2 @requirement
  Scenario: A first name is spoken for once in a country, whoever is made first
    Wanted: The people an origin names, those drawn for a town, those an adventure brings, hirelings, and those of a
      place not yet come to: one keeping of names, held by the plan of the country (StoryPeople,
      StoryCasts.drawApart), so that somebody under the hill has a name before the hill is made | the owner, 30
      December (asks/2026-12-30-defects-by-cause.md, DR-639)
    How: acceptance: one world made in two orders has the same people by the same names, and no two in a country share
      a first name unless it is meant. Then OR-11231, OR-12020 and OR-12919 by their own
    Status: open (30 Dec). The pins counted, 1 January: every drawn name was changed, and the whole suite run (53137261351);
      the same specs were run with the names as they are (53144563283). Of 31 reds, 16 are red either way, and a name in
      those is not counted; 15 are the names'. Ten, in ten files, only repeat a drawn name: first-hour-speakers,
      cord-not-given-away, golden-road-home, company-faces, atlas-epistemology, mage-play, set-out-ready, serve,
      entity-card, origin-successor. Five, in two files, change what happens: first-scene-aims (four seeds, each given
      another reason to set out) and village-folk (the search for the cat's bell is heard by the boar). What the
      lanes of led lives keep (loop, held, long) is not in the count. Names dealt by place are begun on a branch of
      this machine, names-plan-0101
    When: M22-beta, World

  @OR-14118 @P3 @direction
  Scenario: A metropolis is drawn, ward by ward, with its great buildings entered and gone through
    Wanted: "a long-horizon task to design a metropolis with lots of different kinds of buildings (museums, cathedrals,
      palaces etc) as a stretch of our mapmaking" | the owner, 31 December (asks/2026-12-31-a-metropolis-and-arenas.md; DR-685)
    How: in stages, each with a picture to look at: the ground, its river, walls and streets; the wards, each of its own grain;
      ten kinds of great building or more, each with its plan inside; the small houses between them; then the whole at three
      heights, the city, a ward and a floor. From a key, so that another key is another city. Acceptance: of thirty buildings
      shown from above with no names, somebody who has not seen them says the kind of most; every door is reached from the
      gate; no two of a kind have one plan. Beside WD-01 and WM-06, which want people in it
    Status: open (31 Dec)
    When: M23, World

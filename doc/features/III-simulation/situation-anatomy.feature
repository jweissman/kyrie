# III. Simulation › Situations, occasions and stories.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Situations of participants, circumstances, interests, tensions and ways on

  @OR-3980 @P3 @direction
  Scenario: A situation bounded, its engagement ending while it goes on
    Wanted: A situation with a bounded area and its exits, and an engagement inside it that ends while the situation
      goes on (the first proving experiment of the dramaturgy program)
    Status: open (29 Nov)
    Sources: the owner, 20 Nov (doc/design/directions-2026-11-20.md), §3, a proving experiment of the seven programs
      (kept whole, not commissioned; filed by the asks audit of 29 Nov)
    When: a direction kept whole

  @OR-9689 @P2 @direction
  Scenario: Situations from a universal table of stakes, realised by terrain and culture, composed by their dimensions
    Wanted: "Establish a universal table of stakes: subsistence, safety, liberty, belonging, livelihood, possession,
      passage, legitimacy, truth, preservation, transformation and discovery. Develop terrain-specific and culturally
      specific realizations of those stakes, grounded in the region's actual resources, ecology, places, professions and
      institutions. Decompose situations into composable dimensions: stakes, participants, incidents, pressures,
      opposition, clocks, evidence, opportunities, complications, consequences and rewards. Prefer constrained Deem
      draws and reusable situation grammars to independent scenario implementations. Draws establish persistent world
      facts, not transient page content. Preserve the authorially necessary elements of distinctive stories. Variation
      must change the actual circumstances, available strategies and consequences of play, not merely names and
      descriptive prose." And: "Prefer a small set of intelligible scenario grammars realized through these material and
      cultural differences to dozens of cosmetically renamed fetchquests." Acceptance: the stakes table and two
      terrains' realizations as Deem tables; a situation drawn across seeds differing in its strategies and
      consequences, measured, not in its names | the owner, 23 December (asks/2026-12-17-design-threads.md)
    Status: open (23 Dec)
    How: Deem's compositional generation (OR-9515); the varied repertoire of OR-310 and OR-311; the corpus decomposed
      into situations and kits (OR-9211)
    When: M22-gamma, World

  @OR-9741 @P1 @direction
  Scenario: An authored obstacle asks for what is needed, never one thing that gives it
    Wanted: An authored obstacle asks for what is needed (heat, light, a cut, a climb, a crossing, a key's work), as a
      capability the simulation grants by any means (a torch, a spell, a potion, a device, a companion's gift), never
      for one item or flag that gives it; the fiction moved into the simulation so that every situation is open to
      several solutions. Acceptance: a census of authored conditions that name an item or a private flag where a
      capability would serve, falling, beginning with the openings | The owner, 24 December
      (asks/2026-12-17-encyclopedia-notes.md)
    Status: open (24 Dec); 25 Dec, content-1225: a kind of thing does the work of what is asked (the catalog's
      `serves`, read by passages.kyr's meets: test/small/gear-serves), so a need written as one thing is met by
      another with no author's edit: flint and steel for a flame, a climber's harness for a rope, a piton for iron
      spikes. The census of authored conditions that name one item or flag is not begun
    When: M22-beta, World

  @OR-11104 @P1 @requirement
  Scenario: A brick of a story written as a scene, its sockets filled by lesser bricks drawn from a table
    Wanted: The adventures distilled into bricks: a library situation written as a `.scene` whose front matter says its
      order (complication, situation, frame), what is at stake and its sockets; a socket filled by a brick of a lower
      order that Deem draws by its stakes and its ground, keyed by what it stands on; staged in a Kyr scenario by name,
      or by asking for any that fits. Acceptance: six bricks distilled from three adventures, one held in another's
      socket; each read through as a scene by someone who does not know the engine; met and ended by led lives in three
      countries, its ends told differently by what was done; the adventures' words fewer by what was distilled | the
      owner, 28 December (asks/2026-12-24-content-push.md)
    Status: open (28 Dec)
    How: DR-396; Stage and its roles (OR-2152), the land's stories (OR-10375); a table of stakes as its index
      (OR-9689)
    When: M22-beta, World

  @OR-11303 @P3 @requirement
  Scenario: Three shapes from A Hill Left Off written as bricks: the go-between, the name given back, the reading
    Wanted: Three situations of A Hill Left Off (data/adventures/leftoff) are whole without its hill, and are named here
      to be written as bricks. The go-between (a situation of belonging; stile.scene): two people who cannot see or
      hear one another, and a company who can, and carries what each says; its sockets the two, the place between them,
      and why neither hears (a quarrel, a curse, a law, a wall). The name given back (a complication of belonging;
      folk.scene, the cup and the spoon): a thing kept by somebody who does not know why, its owner near by, and the
      two brought together by what is written on it; its sockets the keeper, the owner and the thing. The reading (a
      frame of legitimacy; bounds.scene): a record read aloud at a set hour, sealed after it, and an ending by who
      answers; its sockets the reader, the place, the hour, and complications that each win or lose a voice. Acceptance:
      each a `.scene` of the library, met in a generated country by a led life, the adventure's words fewer by what was
      distilled | A Hill Left Off, integrated 25 December
    Status: open (25 Dec)
    How: DR-396; bricks as OR-11104's, the reading's voices drawn as its complications (own-kin's socket)
    When: M22-beta, World

  @OR-11364 @P3 @requirement
  Scenario: Two shapes from The Long Line written as bricks: letters on a clock, and the last request
    Wanted: Two situations of The Long Line (data/adventures/longline) are whole without its kite, and are named here
      to be written as bricks. Letters on a clock (a situation of belonging; site.scene, the Launch): two people who
      have never met but by what is carried between them, on a thing that goes out at one hour and comes back at
      another; one of them is dead, and the company has the next letter to write: the truth, a kindness, or none. Its
      sockets are the two, what carries the letters (a kite, a river, a carrier's dog), the clock it keeps (the wind,
      the tide, a market day), and what the one at the far end does on each answer, which is seen from the near end.
      The go-between of OR-11303 differs in that the company itself carries each word, at any hour. The last request
      (a situation of legitimacy; endings.scene): something the dead asked for, by a set hour, that several people
      could carry out and one of them forbids; its sockets the request, its hour, those who might, each with what has
      to be true first, and what goes wrong if nobody has seen to it. Acceptance: each a `.scene` of the library, met
      in a generated country by a led life, the adventure's words fewer by what was distilled | The Long Line,
      integrated 25 December
    Status: open (25 Dec)
    How: DR-396; bricks as OR-11104's; who carries it out drawn as complications (own-kin's socket)
    When: M22-beta, World

  @OR-11757 @P3 @requirement
  Scenario: Two shapes from The Orchard on the Water written as bricks: a secret kept for a livelihood, and a thing due
    Wanted: Two situations of The Orchard on the Water (data/adventures/gaddow) are whole without its canal, and are
      named here to be written as bricks. A secret kept for a livelihood (a situation of livelihood; people.scene, Edda
      Poll's kitchen): somebody hides a failing that would lose them their place, and others who do not know of it have
      made a grievance out of what it caused; the company, once told, may keep it, bring them to tell it at their own
      table, or tell it behind their back. Its sockets are the one who hides it, the failing and the place it would
      cost, those with the grievance, and what each believes happened. A thing to be got up by an hour (a frame of
      passage; site.scene and people.scene, the water): something heavy or breakable has to be somewhere by a set hour,
      what would carry it is short by two parts of three, and several people each hold a part, with a price, a refusal
      or a quarrel of their own; there is a worse way that wants none of them, and a way to do it where it lies. Its
      sockets are the thing, the hour, the parts and who holds each. Acceptance: each a `.scene` of the library, met in a
      generated country by a led life, the adventure's words fewer by what was distilled | The Orchard on the Water,
      integrated 26 December
    Status: open (26 Dec)
    How: DR-396; bricks as OR-11104's; those who hold a part drawn as complications (own-kin's socket)
    When: M22-beta, World

  @OR-11868 @P3 @requirement
  Scenario: Two shapes from A Move at Drumble and The Egg at Crowle written as bricks: a thing kept sacred by mistake, and a test that makes the thing it looks for
    Wanted: Two situations are whole without the adventures they came in, and are named here to be written as bricks. A
      thing kept sacred by mistake (a situation of belief; data/adventures/drumble, the Caller's Last): people will not
      touch something because of whose hand they think set it, and it is costing them; two witnesses who have not
      compared their stories each hold half of the proof that it was another's, and that other may give leave. Its
      sockets are the thing, the hand it is thought to be, the hand it was, the two witnesses, and who may say it is
      moved. A test that makes the thing it looks for (a situation of office; data/adventures/crowle, the trial):
      somebody bound by a rule is to try a harmless creature by a set hour, and the rule's own way of trying is what
      does the harm; somebody nobody asks knows it, and the officer has a wound that says so. Its sockets are the
      officer, the creature, who keeps it, who knows, the wound, and what else might mind it. Acceptance: each a
      `.scene` of the library, met in a generated country by a led life, the adventure's words fewer by what was
      distilled | both integrated 26 December
    Status: open (26 Dec)
    When: M22-beta, World

  @OR-12456
  Scenario: A companion's trouble is not the same one in every life (OR-12456)
    Spec: test/favours.test.ts
    In: a companion asks a favour of the company
    Test: is one of three for each ground, and which is the country's to draw
    Wanted: Somebody who goes with the company asks a favour of it once on each kind of ground, and there is one favour
      for the road (the tin bird), one under a roof or the ground (the black hand) and one in a town (the dark lamp).
      Three first hours of four read on 27 December told the black hand at the same press, on the same ledge, in the
      same words. Two more for the road and two more for under the ground, each with an hour, a cost and something
      that comes of it, drawn by the country and the one who asks. A blind player called the tin bird the best thing
      in the game. Acceptance: over twelve led lives no favour is met in more than a third of them | the first hours
      of pufopude, fowigono and nuvabefu, 27 December
    Status: closed (27 Dec, batch-1227): three for each ground now, a town's as well, which had one: on the road the white
      horse (a fortune told at a fair) and the bells over the hill (a wedding walked out of); under a roof or the ground
      the egg in the blanket (what laid it follows) and the hares in the wall (a father's lie about two days); in a town
      the tooth and the letter nobody has read. Each has its hour, a cost and something that comes of it whichever way it
      is answered. The country draws one of three evenly for each ground, so that each is met in a third of lives in the
      long run and not in every twelve: over the seventeen worlds we play, which had one set of three among them, there
      are thirteen sets, and the commonest favour is in eight. The draw is the country's alone and takes no account of who
      asks. The words were paid for by cutting twenty-eight speeches of the circus, the factors and the walk

  @OR-11788 @P3 @requirement
  Scenario: Who did a favour finds it kept in the Notes until what comes of it has come
    Wanted: A favour done (coin added to a stranger's, a ladder held, a bite cut out) has something come of it hours or
      days later, and until then no page has a word of it: the led lives of 26 December went 12 to 57 pages from the
      favour to its answer, and nothing told them it was still owed. The Notes keep a line of it, in what was done and
      for whom ("You added six coins to Amice Godsell's four"), which goes when what comes of it has come. No aim, and
      nothing gold: it asks nothing of the company. Acceptance: held by a spec of the favours, and the census of
      undertakings counts such a page as one that waits | the census of undertakings held to, 26 December
    Status: open (26 Dec)
    How: the rules of the story that wait on its hour (favourDue) are what the line is read from, and nothing is
      declared by an author
    When: M22-beta, Game

  @OR-11110
  Scenario: A brick is staged by name or by asking for any that fits, and its socket filled by a lesser one (OR-11110)
    Spec: test/small/bricks.test.ts
    In: a brick
    Test: has its socket filled by a complication, which ends it another way and leaves its own mark

  @OR-11111
  Scenario: A brick's sockets are called what its author likes, and a second story comes in at the same place (OR-11164)
    Spec: test/favours.test.ts
    In: a companion asks a favour of the company
    Test: leaves the shared rules their words, whatever its sockets are called

  Scenario: What a companion asks is answered wherever they go, and leads before a rest that would outlast it (OR-11494)
    Spec: test/favours.test.ts
    In: a companion asks a favour of the company
    Test: is led before a step that would run past its hour, and before no other

  Scenario: What a companion asks is answered wherever they go, and is a row of the page's where it was asked alone
    Spec: test/favours.test.ts
    In: a companion asks a favour of the company
    Test: is answered wherever whoever asked it is, and stands among the four where it was asked alone

  Scenario: A brick distilled from an adventure is heard of in a generated country, come to, and ended (OR-11111)
    Spec: test/wild-meetings.test.ts
    In: somebody living by a lake
    Test: is come to, asked, and helped: the false tokens

  @OR-11119
  Scenario: A story is staged wherever its condition finds the company, about one who goes with it (OR-11119)
    Spec: test/small/found-roles.test.ts
    In: a story whose role is found as it comes in
    Test: is about one who has joined, where its condition asks for one who goes with the company

  Scenario: A story's place is found as it comes in, and it is seen there (OR-11119)
    Spec: test/small/found-roles.test.ts
    In: a story whose role is found as it comes in
    Test: is at whichever place its condition finds, and that is where it is seen

  @OR-11112
  Scenario: Where a story may end one way or another, every end stands as a row and none is gold (OR-11112)
    Spec: test/story-ends.test.ts
    In: a story that may end one way or another
    Test: has every end led to, and none in gold nor what a talk is led to for: false-tokens

  Scenario: An aim that comes to a choice of ends says that how it ends is the player's to choose (OR-11112)
    Spec: test/story-ends.test.ts
    In: a story that may end one way or another
    Test: says so where its aim is followed and nothing here is its one step

  Scenario: Come back to for the aim it left, a story's ends are led before any way on (OR-11112)
    Spec: test/story-ends.test.ts
    In: a story that may end one way or another
    Test: leads its ends before any way on, come back to for the aim it left

  Scenario: Two who keep to the page and take different rows of it bring one story to different ends (OR-11112)
    Spec: test/story-ends.test.ts
    In: a story that may end one way or another
    Test: comes to different ends for two who keep to the page and take a different row of those it leads with: peat-man

  Scenario: An aim that may be settled with either of two people leads to both, and gilds neither (OR-13863)
    Spec: test/story-ends.test.ts
    In: a story that may end one way or another
    Test: is led to whoever each end is to be had with, from beside either and from between them

  Scenario: Of several answers that would each meet the aim, none is gold (OR-13863)
    Spec: test/story-ends.test.ts
    In: a story that may end one way or another
    Test: has its question led to in gold, and none of several answers that would each meet the aim

  @OR-11113
  Scenario: A trouble somebody of a town knows of is brought up to a company that has not asked, with the row that takes it up (OR-11113)
    Spec: test/small/trouble-brought-up.test.ts
    In: a trouble somebody knows of
    Test: is called across the green to a company that comes in, unasked, with the row that takes it up

  Scenario: Troubles are brought up one at a time, a second no sooner than the next day (OR-11113, OR-14070)
    Spec: test/small/trouble-brought-up.test.ts
    In: a trouble somebody knows of
    Test: is called across the green to a company that comes in, unasked, with the row that takes it up

  @OR-14075
  Scenario: A trouble told of and put aside is brought up once more, on the first visit home after the errand it was put off for has ended (DR-541, OR-14075)
    Spec: test/trouble-again.test.ts
    In: a trouble told of and put aside
    Test: is brought up once more to a company that put it off, home from the errand it was put off for, and never a third time

  Scenario: A trouble told of is not brought up again to a company that chose it (OR-14075)
    Spec: test/trouble-again.test.ts
    In: a trouble told of and put aside
    Test: is not brought up again to a company that chose it

  Scenario: Every trouble that is brought up has words of its own for the second time (OR-14075)
    Spec: test/trouble-again.test.ts
    In: a trouble told of and put aside
    Test: has its words for the second time wherever it has words for the first

  Scenario: A trouble just told of is offered before the company's own errand, in the town that told it (OR-11113)
    Spec: test/small/trouble-brought-up.test.ts
    In: a trouble somebody knows of
    Test: is offered before the company's own errand in the town that told it, and after it once gone from there

  Scenario: A trouble called out as the company goes by is told on the way, and stops no journey (OR-11113)
    Spec: test/small/trouble-brought-up.test.ts
    In: a trouble somebody knows of
    Test: is told on the way, and stops no journey

  Scenario: Whoever keeps to the page brings a small story to its end, there and back (OR-11113)
    Spec: test/picayunes.test.ts
    In: a picayune kept to by the page alone
    Test: is brought to its end, there and back

  @OR-13789 @P1
  Scenario: A scenario drawn from a table comes with what it would put in the world
    Spec: test/table-draws.test.ts
    In: a situation drawn from a table
    Test: is all there once it is drawn, and nothing of the others; undone with its command, it waits again
    Sources: OR-13789 (the owner, 30 December: "it would be interesting for story-fragments/kits/scenario-shapes to be
      able to "come along" with actual generated objects that "would" be injected into the world if chosen", DR-628,
      asks/2026-12-30-deeper-and-more-kinds.md)
    Status: closed (30 Dec): `bin/kyrie inspect --why draw` reads each as a value, with nothing of it in the world

  Scenario: What waits under the village's church is drawn once the company has been below and come home (OR-13789)
    Spec: test/village-under.test.ts
    In: what waits under the church
    Test: is nothing on the first going-down, and one story of the table's after a homecoming

  Scenario: A rescue may come too late, and then the choice is who he dies with and what is told of him (OR-13789)
    Spec: test/came-after.test.ts
    In: somebody who came after the company
    Test: is past mending, and said to be so at the first sight of him; nothing the page offers is a rescue

  @OR-13790 @P1
  Scenario: A scenario is drawn among those that fit the place, or carry on a thread the world holds
    Spec: test/year-uncut.test.ts
    In: a story that carries on a thread
    Test: is drawn where the company knows of it and it is still owed, and left out, with why, where not
    Sources: OR-13790 (the owner, 30 December: "this way the assembler can maybe even narrow down the table to
      thematically relevant things or things that advance an existing plotline", DR-628, DR-650,
      asks/2026-12-30-deeper-and-more-kinds.md)
    Status: closed (30 Dec): the smith's promise, known to the company and still owed, draws the year not cut before any
      other; one of another ground is never drawn; `bin/kyrie inspect --why draw` says why each was kept or left out

  Scenario: A word the company takes on itself is kept, or is said to its face (OR-13790)
    Spec: test/year-uncut.test.ts
    In: the year not cut
    Test: taken on and not kept, is said to the company's face, and three stubs of candle stand by the name

  @OR-13791 @P1 @requirement
  Scenario: Lives meet many shapes of story, and not many names of one
    Wanted: "there needs to be much more variety at the level of situation/scenario/story-shapes" | the owner, 30 December (asks/2026-12-30-deeper-and-more-kinds.md, DR-628)
    How: acceptance: the library's situations are each read for their shape (what is at stake, who opposes, what can be
      done, how it ends); the shapes a led life meets in its first three outings are counted each night, and rise from what
      the first reading gives
    Status: open (30 Dec)
    When: M22-beta, World

  @OR-13850 @P1 @requirement
  Scenario: A led life takes part in more of the library than its companions' favours
    Wanted: Of the 70 situations of data/situations, sixteen led lives of a hundred moves acted in nine, seven of them
      favours, and one to a life at the median; nobody acted in den, brood-hollow, unquiet-tower, silent-lord, walk or
      fellowship | the reading of 30 December (doc/design/2026-12-30-shapes-of-story.md; Nightly 52708380356, met)
    How: acceptance: the met census counts the situations each life acted in and how many of them were not favours; the
      median of the second, none on that night, is one or more, and rises. The census counts by the act done since the
      evening of 30 December. Four lives read a page at a time that evening: of 57 stories in their worlds 16 were never
      near, 25 near and not said, 5 said with no row, 6 with a row and never led to, 2 led to and not gone through with,
      and 3 acted in, 0.5 at the median. Read again on 31 December, with why each was never said
      (doc/design/2026-12-31-stories-near-and-never-said.md): of 68 stories 31 were near by distance and not said, 21 of them past
      the edge of the first hex; with three mends (OR-14070 to OR-14072) and the census put right (OR-14073), 22 are
      said, 5 are near and not said, and a life acts in 2 at the median. Left: a kept value, from the first night read so
    Status: open (30 Dec)
    When: M22-beta, World

  Scenario: What a life has to do with a story is counted by what it did, not by the row the page led with (OR-13850)
    Spec: test/situations-met.test.ts
    In: what a life has to do with the library's situations
    Test: counts one acted in by a row the page did not lead with, and not one gone by

  @OR-14070 @P2 @defect
  Scenario: A second trouble is brought up the next day, and not two days after
    Wanted: in three led lives of three the innkeeper had the porter's house to tell of, and the company in the room, and
      did not say it, since somebody had brought up another trouble within two days | the reading of 31 December
      (doc/design/2026-12-31-stories-near-and-never-said.md, OR-13850)
    Spec: test/small/trouble-brought-up.test.ts
    In: a trouble somebody knows of
    Test: is called across the green to a company that comes in, unasked, with the row that takes it up
    Status: closed (31 Dec, unsaid-1231): broughtUpNext is the day after (data/rules/bonds.kyr). Led again, all three are
      told of it
    When: M22-beta, World

  @OR-14071 @P2 @defect
  Scenario: The room of glass is spoken of in the village by whoever has the field
    Wanted: s0's warrior went down by the woods and came up under the church, and nobody ever said that a room of glass
      stood in the field: only a company that passed the field's edge could learn of it | the reading of 31 December (OR-13850)
    Spec: test/features/world/the-room-in-the-barley.pin.test.ts
    In: the room in the barley
    Test: on s0, is spoken of in the village to a company that never went by the field
    Status: closed (31 Dec, unsaid-1231): once it has fallen, the one whose field it is and the one who buys the drawings
      each have it to bring up (bringsUp), and the field is an aim
    When: M22-beta, World

  @OR-14072 @P2 @defect
  Scenario: Whoever has come to cut the year comes again the next day, for as long as it is owed
    Wanted: s4's mage was below for the six hours that she stood at the wall, and she never came again | the reading of 31
      December (OR-13850)
    Spec: test/year-uncut.test.ts
    In: the year not cut
    Test: is asked for as long as it is owed: she goes home of an evening, and comes down again the next day
    Status: closed (31 Dec, unsaid-1231): data/situations/year-uncut (comes_again)
    When: M22-beta, World

  @OR-14073 @P2 @defect
  Scenario: The census calls no story near that the company cannot come to, and misses none that it was told of
    Wanted: of 31 stories read as near and never said, 21 lay past the edge of the first hex, which nothing crosses before the
      map is had (DR-409), and two had been told by the country's own word for them | the reading of 31 December (OR-13850)
    Spec: test/features/world/the-room-in-the-barley.pin.test.ts
    In: the room in the barley
    Test: is near by the census, where a story past the edge of the first hex is not until the map is had
    Status: closed (31 Dec, unsaid-1231): scripts/census/situations-met.ts. The counts of near fall from this night on, and
      are not to be set beside those of the nights before
    When: M22-beta, Instruments

  @OR-13851 @P1 @defect
  Scenario: Whoever is here with a story the company holds is turned to before the page leads it on
    Wanted: s0's warrior and s4's mage were led by the gold of another aim past a boy dying in the vault, whom the same page
      told of, to the stair behind him; his row was the second | led lives read by page, 30 December (OR-13850)
    Spec: test/heard-first.test.ts
    In: whoever is here with a story the company holds
    Test: is turned to before the way on, which is gold all the same and next
    Test: is led once: gone on from, stands second to the way on from then
    Status: closed (30 Dec): HeardFirst puts a held or a favour's row done here before a gold way out, as FindsFirst puts a
      find (DR-651); the towns and sites it had cost were lost at home, and are had again by OR-13903's mend
    When: M22-beta, World

  @OR-13852 @P2 @defect
  Scenario: A journey stops where a story begins to the company's face
    Wanted: talirawe's thief, led from the shop to the mine mouth, was hailed on the green by the smith about her word, and
      in the vault found somebody dying, and the journey went on by both; he was dead of being left before a page was shown
      | a led life read by page, 30 December (OR-13850)
    How: acceptance: a leg on which somebody of a story speaks to the company, or a story begins where it stands, is the
      journey's last, and the page there has the row for it
    Spec: test/story-on-the-way.test.ts
    In: a journey past where a story begins
    Test: stops where somebody of it is dying, and he may be sat down by
    Test: stops where somebody of it calls to the company, once, and goes on by them after
    Test: and there offers to take up what he wants, but not in turn with what she had to tell him
    Status: closed (30 Dec, promises-1230): a leg on which somebody of a story speaks to the company, and teaches it what an
      aim of the story stands on, is the journey's last (StoryBegun); so it is where the story begins with somebody dying at its
      feet, and the page there has the row to talk to him. A country's own errand told on the way stops nothing, as before.
      And an aim put by for one that somebody there has spoken of is not offered back in its turn with nothing done between
      (LedUnchosen.putBy): the first led life stopped so was offered the two of them by turns
    When: M22-beta, World

  @OR-13857 @P1 @defect
  Scenario: Whoever has been turned to and waits on an answer is not walked away from by the page
    Wanted: s7's warrior sat down by Colin, dying in the founder's vault, and as he waited on her answer the page put first
      "To the forecourt", the gold of her errand, with "Talk to Colin" second; the led life went, and he died alone of it
      | a led life read by page, 31 December (OR-13856)
    Spec: test/heard-first.test.ts
    In: whoever is here with a story the company holds
    Test: is heard out: while they wait on an answer, that stands before the way on, and not once they are gone
    Test: but never before a danger that has come on them
    Status: closed (31 Dec, dying-1231): where the page would lead first by a way out of the place, an answer owed there
      stands before it, for as long as it is owed, and the way is gold still and next (HeardFirst). Not beside a danger or
      its warning, in the dark, or with somebody down; and once he is dead or has nothing more to ask, there is no such row
    When: M22-beta, Game

  @OR-13859 @P1 @defect
  Scenario: Somebody dying is said to be, and every answer to them has a row
    Wanted: "Simkin, who came down after you, is here" was all that the page said of him once a candle was lit, and while he
      waited on an answer two ways out had places among the four, with "Carry Simkin to the foot of the steps" a page off
      | the scene as a player reads it, on s1's ranger, 31 December (OR-13857); both asked for by the lead the same day
    Spec: test/came-after.test.ts
    In: somebody who came after the company
    Test: is past mending, and said to be so at the first sight of him; nothing the page offers is a rescue
    Test: gone by, dies alone; and where nobody is told, whoever kept his supper goes down and finds him
    Status: closed (31 Dec, dark-1231): a story says of anybody past mending how they lie (dying, data/rules/bonds.kyr), and
      the page tells it of them wherever they are seen, first of whoever is there. While they wait on an answer the four are
      the answers, three at the most, and the ways, the aim's with them, behind the fourth (FourSeats.dying, Offers.last);
      not where a danger is, which is met first. Whoever goes out by a way without an answer has left him, and is told
      that he said something as they went. And again (31 Dec, docking-ring-1231): how he lies had stood only in the roll of
      who is here, which the painted page leaves out, and on no page once he had been sat down by; it is now told first, once,
      on every page there, in every dress (DyingTold; test/small/scene-told), and he looks at the company where he had turned to it
    When: M22-beta, Game

  @OR-13899 @P2 @defect
  Scenario: One of two promises between the same two people is let go, and the other stands
    Wanted: `letsOff` is said of two people and not of a promise (data/rules/bonds.kyr), so that whoever is let off once is let off
      everything they owe that person, and all they come to owe after | a review the owner passed on, 30 December
      (asks/2026-12-30-two-reviews.md; DR-637)
    How: the debt let go by name, and a quarrel made up as it is now. Acceptance: two promises between the smith and one other,
      one let go: the other is still owed
    Spec: test/small/one-promise-let-go.test.ts
    In: promises between the same two people
    Test: are let go one at a time, or all together when the quarrel is made up, and what is owed after it is owed
    Status: closed (30 Dec, promises-1230): one of two promises is let go by its own name (letGo, of the fact) and the other
      stands; a quarrel made up (letsOff) lets go what is owed that day, and is over, so that what they come to owe after is owed
    When: M22-gamma, World

  @OR-14076 @P2 @requirement
  Scenario: A story of the first hex lies on the way that everybody takes, and can be begun by a company told nothing
    Wanted: of 68 stories near four led lives, 41 stood where a life of a hundred presses does not go, and a life acted in two
      (doc/design/2026-12-31-stories-near-and-never-said.md). The lamp that the water took is told again of the healer's
      house, with the lamp below it | the lead, 31 December
    How: data/situations/lamp-lent, staged as the company first goes below; the empty ring is the village's own line, there
      from the first visit (village.kyrt's ring); the lamp's room is on the first floor's way down (DeepPlans.niche)
    Spec: test/village-folk.test.ts
    In: the lamp that was lent from the healer's door
    Test: is missed from its ring before anybody speaks of it, stands below, and burns over the door once it is hung
    Status: closed (31 Dec, lent-lamp-1231): seen empty from the first visit, asked about once the company has been below, or
      begun by taking the lamp up; hung, it burns over the door, seen from the green after dark
    When: M22-beta, World

  @OR-14079 @P2 @requirement
  Scenario: The people outside the first town tell of the stories past its hex, a story at a time, and somebody wants the map
    Wanted: nine stories whose places are the point of them (the numbered house, the howe, the keep, the tower, the brood, the
      abbey, the wood of the dead, the fellowship, the walk) stand past the first hex, and a life of a hundred presses never
      heard of one; one line of each told near home, outside the town (OR-1074) | the lead, 31 December
    How: a scenario's `afar` line, told by the chain beside the town (src/world/afar-word.ts), in the hearsay's module; no aim
      and no place on the map
    Spec: test/village-folk.test.ts
    In: the country past the town, as the people outside it tell of it
    Test: is told a story at a time by whoever keeps a gate or a mill, with no aim and no place on the map
    Status: closed (31 Dec, near-home2-1231): the keeper of the park gates tells of one as they are talked with, and of the
      next when the company has been away and come again
    When: M22-beta, World

  @OR-14077 @P2 @requirement
  Scenario: Whoever keeps the village church has a story for a company home from below, and it ends as the company says
    Wanted: of 68 stories near four led lives, 41 stood where a life of a hundred presses does not go, the man in the peat among
      them (doc/design/2026-12-31-stories-near-and-never-said.md); told again of the village's church and the workings beside
      it, sorrowful and plain | the lead, 31 December
    How: data/situations/man-under-sack, staged at the first homecoming; the keeper is the priest, since the smith came to the
      village from elsewhere
    Spec: test/village-folk.test.ts
    In: the man under the sack at the workings beside the village
    Test: is looked at for whoever has not dared to, and is their father, or a stranger, as the company says
    Status: closed (31 Dec, sack-man-1231): a candle in the window is asked about, the sack is lifted, and he is called
      father or stranger, or laid back and not spoken of; the candle and the stone keep the answer
    When: M22-beta, World

  @OR-14078 @P2 @requirement
  Scenario: The village trader's old cat came home without its bell, and it can be looked for where a beast lies
    Wanted: the cat's bell told again in the first hex, at the trader's shop and the lair in the wild beside the village; the
      danger there is said on the row before it is taken (doc/design/2026-12-31-stories-near-and-never-said.md; OR-14109) |
      the lead, 31 December
    How: written on cat-bell-1231. Acceptance: nobody is led to the lair while what lies there is beyond them, and of the eight
      led lives none ends sooner for the story
    Status: open (31 Dec): taken out again the hour it landed. Led there on the first morning, talirawe's thief died at the
      wallow in 21 moves, where the same life without the story goes the whole hundred

    How: data/situations/bell-and-cat, staged at the first homecoming; the search is a try against the beast's hearing, or
      done at leisure once it is gone
    Spec: test/village-folk.test.ts
    In: the bell that the trader's old cat came home without
    Test: is searched for with the beast near, which the row says, and is worn by the cat again
    Status: closed (31 Dec, cat-bell-1231): the cat's bare neck is asked about, the bell is found at the wallow and given
      back, the cat wears it, and the food is given
    When: M22-beta, World

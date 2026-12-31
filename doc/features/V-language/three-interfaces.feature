# V. Language › Generation and coherent worlds.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Player, author and procedural agent meeting one authoritative fiction

  Scenario: A model that connects reads how to narrate, at the handshake and in capabilities
    Spec: test/play-service-mcp.test.ts
    In: remote play authentication
    Test: rejects anonymous play and supports MCP discovery and invocation over Streamable HTTP
    Sources: the owner, 26 December (asks/2026-12-26-narrator-guide.md); DR-468

  Scenario: A narrator pursues its own plan only to the next moment that is the player's
    Spec: test/the-long-man-company.test.ts
    In: authenticated DM tools
    Test: pursues a plan past mere moving to the first conversation; a lab walker stops at the same moments
    Sources: the owner, 26 December (asks/2026-12-26-dm-fidelity-and-ground-rules.md); DR-469

  @OR-14003 @P1 @requirement
  Scenario: A sheet, its portrait in it, or a picture goes by a link that opens from anywhere for a week
    Wanted: "It just seems important for the DM to be able to send/request files like that" | the owner, 30 December
      (asks/2026-12-30-a-narrator-made-ready.md; DR-675)
    Spec: test/small/files-handed-over.test.ts
    In: files handed over by a link (OR-14003)
    Test: gives the same page the same link, and takes a room's back with the room
    Status: closed (30 Dec, files-1230): a private bucket of Backblaze's, tried with the owner's own; opened by its link
      alone, refused without its pass, and gone when the room closes
    When: M22-beta, Instruments

  @OR-14006 @P2 @requirement
  Scenario: The character sheet has their portrait in it, and is laid out as a sheet
    Wanted: "Could we fold the portrait into the character sheet pdf? Maybe good to also just go through and try to
      improve the aesthetics of that doc a bit too" | the owner, 30 December
      (asks/2026-12-30-a-narrator-made-ready.md)
    Spec: test/play-service.test.ts
    In: the common play service
    Test: prints a live sheet with one rule per action, extra field spells and the actual resources
    Status: closed (30 Dec, files-1230): the portrait, the figures and the six qualities first, the spells by their level
      with their slots, then gifts and gear; three sheets looked at, at 1280, at 390 and on paper, two pages each
    When: M22-beta, Instruments

  Scenario: The store of files is emptied of what is past its week, and never fills
    Spec: test/small/files-handed-over.test.ts
    In: files handed over by a link (OR-14003)
    Test: removes what is past its week, then the oldest while the store is too full, and only its own
    Sources: the owner, 30 December (asks/2026-12-30-a-narrator-made-ready.md); DR-675, OR-14003

  @OR-14004 @P1 @requirement
  Scenario: A map of a floor under the ground is handed over, with the narrator's own notes, and nothing unseen on it
    Wanted: "Here is an annotated map of the area after you search it" | the owner, 30 December
      (asks/2026-12-30-a-narrator-made-ready.md; DR-675)
    Spec: test/maps-handed-over.test.ts
    In: a map handed over
    Test: has the places come to and nothing of the rest, and stands alone
    Status: closed (30 Dec, maps-1230): painted as the page paints it; a note of a place not on it is refused. The
      country's map is OR-14007
    When: M22-beta, Instruments

  Scenario: Nothing is adjudicated while anyone in the company has fallen
    Spec: test/play-pursuit.test.ts
    In: adjudication beside a fall
    Test: refuses to adjudicate while anyone in the company has fallen: a fall, a death and a system shock are the dice's
    Sources: the owner, 26 December (asks/2026-12-26-dm-fidelity-and-ground-rules.md); DR-469

  Scenario: Somebody is made over the play service by the page's own questions, and what it does not offer is refused
    Spec: test/play-service.test.ts
    In: what the play service gives out and asks
    Test: replays offered creation choices on the same engine and refuses closed choices
    Sources: the owner, 27 December (asks/2026-12-27-play-qol.md); DR-490

  Scenario: A calling's specialization is asked for by its name, and one that is closed or could be two is refused
    Spec: test/play-service.test.ts
    In: the common play service
    Test: resolves specialization names and rejects invalid or forbidden choices in a draft
    Sources: the owner, 27 December (asks/2026-12-27-play-qol.md); DR-490

  Scenario: A sheet or a painting given out is a snapshot that ends within the hour, and with its room
    Spec: test/play-service.test.ts
    In: what the play service gives out and asks
    Test: limits share snapshots, expires them and revokes a room's links
    Sources: the owner, 27 December (asks/2026-12-27-play-qol.md); DR-490

  Scenario: Nothing of a room is read without a credential but what its DM has given out
    Spec: test/play-service-mcp.test.ts
    In: remote play authentication
    Test: serves only explicitly shared snapshots without a credential
    Sources: the owner, 27 December (asks/2026-12-27-play-qol.md); DR-490

  @OR-8136 @P2 @requirement
  Scenario: Minimal Studio: from a scene on the page to its source line, edited, linted and replayed
    Wanted: On the page in a dev mode each line and row carries its source (bound identity's file and line, OR-7968); open
      source opens that line in the editor; on save the module is lowered again (OR-8072's cache), linted, and the
      session replays its commands to the same point; the ordinary languages and corpus, no separate model. The
      demonstration: add a question to a person, save, replay, ask it, in under a minute | the owner, 9 December
      (asks/2026-12-09-campaign-structure-2.md (archived: docs-decisions-2026-12-28);
      doc/design/assessment-2026-12-09-campaign-structure.md (archived: docs-prune-2026-12-28), addendum)
      Archaeology (21 Dec, P18): and later, generated variation editable: an author chooses among several
      realisations, inspects their origins, alters particular features and keeps the result without making it
      incompatible with later generation | the owner's archaeology, 21 December (asks/2026-12-16-archaeology.md, P18).
      Measured at the terminal, 28 December (why-aims-1229), the machine's seconds alone, no engine source opened: from a
      row live on the page to its new question asked, 11 s in The Borrowed Bell, 13 in Skeel, 11 in Lowlight, and 49 in
      s0's drawn country (70 from a cold start). The slowest step was the lint, 4 s of a campaign and 22 of a country;
      it is 15 to 18 now, with the same findings. The step that failed was finding the source: OR-12942, OR-12943
    Note: its first minute, as the owner put it on 30 December (DR-638): a few lines between two people, Play, and they are
      heard and seen at once, with a cast and a setting that stand in until others are named
    Status: open (9 Dec)

  @OR-8697 @P3 @direction
  Scenario: kyr-cli, kyr-stdio and kyr-api derived from one map of Kyr's powers, the warm session first
    Wanted: bin/kyrie lifted into a kyr-cli package downstream of the player package; one map of Kyr's powers (inspect,
      why, lint, stats, replay, a command played, a page read), each a name, its arguments and its result, from which the
      CLI, the stdio/MCP server and the API are derived; a warm session holding the author's scenario answers first, the
      CLI its thin client where one runs. After OR-8696's coordinator; packages from proved protocols, not by moving
      directories | the owner, 17 December (doc/architecture/mission-22/beta/asks/2026-12-17-reduction-and-kyr-cli.md (archived: docs-decisions-2026-12-28))
    Status: open (17 Dec)
    When: M22-beta, Instruments

  @OR-9278 @P3 @requirement
  Scenario: Ask the author what Morrow would say
    Wanted: In Studio, at the moment the company accuses Morrow of the miller's imprisonment, the engine has nothing
      for him to say. Studio asks the person watching: what would he say here? Their answer is kept as a line with its
      provenance, its conditions (Morrow, accused, his sister present) and its author, editable and reused whenever
      the same situation arises, and never confused with what the engine generated | the owner's archaeology, 21
      December (asks/2026-12-16-archaeology.md, K08, P17)
    How: human contributions as authored responses with conditions and provenance, beyond OR-8136's minimal
      edit-and-replay (V editable-generation)
    Status: open (21 Dec): recorded, not activated; in no slice or queue

  @OR-9279 @P3 @direction
  Scenario: One decision-policy interface for every chooser
    Wanted: Human selection, a companion's automation, an enemy's tactics, an adversary's strategy, a cold-play agent
      and the balance simulation all choose over one model of legitimate decisions: the same offered acts, each
      chooser constrained by its authority (what it may order) and its knowledge (what it can see), none reading the
      simulation's private truth. A companion is never a puppet because it sees what Wenna sees; a king's advisor
      chooses among the same kinds of act as the player, at another order of intervention | the owner's archaeology,
      21 December (asks/2026-12-16-archaeology.md, P05)
    How: recorded, not activated
      (doc/architecture/mission-22/beta/archaeology-reconciliation.md (archived: docs-prune-2026-12-28), P05): the
      existing
      parts are the engine-owned question (TB-09), the autoplay and cold-play runners, OR-8489's automations,
      OR-2159's author and actor, the yard's sparring and OR-8473's headless advance; their unifying purpose stated
      here for the first time. No slice or queue row; the next mission decides when
    Status: open (21 Dec): recorded, not activated; in no slice or queue

  @OR-12010 @P2 @direction
  Scenario: Every useful act of building, testing or playing Kyrie is reachable over MCP
    Wanted: A connected agent can do over MCP whatever a contributor does at the command line to build, test or
      play Kyrie: draw and play a world, set a lab walker going, run a capability's met scenarios, read the
      encyclopedia, lint Kyr, each within its role's permission | the owner, 26 December
      (asks/2026-12-26-dm-fidelity-and-ground-rules.md)
    How: a census of bin/kyrie's verbs and scripts/support's tools against the play service's registry, each gap
      a row; the lab walker on a live session is the first (autoplay, DR-469)
    Status: open (26 Dec): recorded, not activated; in no slice or queue

  Scenario: A narrator rules a player's own attempt, compiled to one action and vetted change by change
    Spec: test/the-long-man-company.test.ts
    In: a ruling at the table
    Test: rolls, writes its change to the world, keeps it through a reload, and is not ruled twice
    Sources: the owner, 26 December (asks/2026-12-26-dm-fidelity-and-ground-rules.md,
      asks/2026-12-26-deeper-adjudication.md); DR-472

  Scenario: A narrator designs a generated country before it is drawn, previews it and begins in it as previewed
    Spec: test/two-rooms-country.test.ts
    In: a country designed for a room
    Test: is drawn as said, begun as previewed and kept
    Sources: the owner, 26 December (asks/2026-12-26-campaign-design.md); DR-473

  @OR-12017 @P2 @requirement
  Scenario: A narrator chooses the hour a life begins
    Wanted: start_session names the hour of the first day a generated life begins at, and the world begins then: its
      light, its people's hours and the origin's first lines as at that hour | the owner, 26 December
      (asks/2026-12-26-campaign-design.md)
    How: a start minute kept in Drawn; the clock begun at its watch; every module of the start shifted to its own
      watch 0 by an exact ClockShift (doc/design/text-table-design.md)
    Status: open (26 Dec): recorded, not activated; in no slice or queue

  @OR-12018 @P3 @requirement
  Scenario: A country kept by gnomes, halflings or another people the world knows
    Wanted: capabilities.design.country offers every people with a group in each table drawn by people, and a gnome
      or halfling country starts whole | the owner, 26 December (asks/2026-12-26-campaign-design.md)
    How: the tables grouped by ancestry (necromancerCalling, the towers' and others) given a group or a fallback for
      each; the world gate holds their numbers
    Status: open (26 Dec): recorded, not activated; in no slice or queue

  @OR-12019 @P3 @requirement
  Scenario: A narrator chooses which adventures a generated country holds
    Wanted: draw_country and start_session name scenarios from the library by id, and the country holds those
      | the owner, 26 December (asks/2026-12-26-campaign-design.md)
    Spec: test/two-rooms-country.test.ts
    In: a country designed for a room
    Test: is drawn as said, begun as previewed and kept
    How: the drawing's existing library and standing asks (WorldDrawings.Ask), validated against the library
    Status: closed (26 Dec, dm-depth-1226): country.adventures, placed first by settle, refused with the library's
      reason where the country cannot hold one (DR-477)

  @OR-12028 @P3 @requirement
  Scenario: The text table links each place's and person's painting
    Wanted: an observation names the painting of the place and of each person in it as a link a chat client can show
      | the owner, 26 December (asks/2026-12-26-campaign-design.md)
    How: Likeness, Scenery and Portraits' ids as /paintings/<id>.webp on the site; later an Apps SDK widget
    Status: open (26 Dec): recorded, not activated; in no slice or queue

  Scenario: Each account at a hosted table keeps its own rooms, and an idle room makes way for a new one
    Spec: test/hosted-table.test.ts
    In: a hosted table
    Test: keeps each tenant to its own rooms and puts down an idle room before refusing one
    Sources: the owner, 26 December (asks/2026-12-26-hosted-table.md); DR-474

  Scenario: An admitted account signs in as a tenant of its own rooms, the owner over all
    Spec: test/play-service-mcp.test.ts
    In: remote play authentication
    Test: makes each admitted player account a tenant of its own rooms and leaves the owner over all
    Sources: the owner, 26 December (asks/2026-12-26-hosted-table.md); DR-474

  @OR-12029 @P1 @requirement
  Scenario: A hosted table is smoked on every deploy
    Wanted: a workflow, after each deploy, checks readyz, the 401 challenge and its metadata, then starts, observes
      and commands a room over MCP against the deployed URL, keeping its timings beside doc/design/hosted-table.md
      | the owner, 26 December (asks/2026-12-26-hosted-table.md)
    How: a spec run with the host's URL and a smoke account's token; the deploy fails if it does
    Status: open (26 Dec): recorded, not activated; in no slice or queue

  @OR-12022 @P2 @requirement
  Scenario: A DM puts a room away
    Wanted: delete_session and archive_session for the room's DM; an archived room is listed apart and resumed on
      request
      | the owner, 26 December (asks/2026-12-26-hosted-table.md)
    Spec: test/hosted-table.test.ts
    In: a hosted table
    Test: keeps a narrator's notes and puts a room away to make way for another
    How: FileSessionRepository moves the file under closed/; the index forgets it
    Status: closed (26 Dec, dm-depth-1226): close_session puts a room aside, no longer listed, resumed or counted;
      listing, reopening and deleting for good split to OR-12030 (DR-477)

  @OR-12030 @P2 @requirement
  Scenario: A DM lists the rooms put away, reopens one, or deletes one for good
    Wanted: closed rooms listed apart for their DM, reopened on request, or deleted with their country when no room
      uses it | the owner, 26 December (asks/2026-12-26-hosted-table.md, asks/2026-12-26-dm-reach.md)
    How: the files under closed/<id>.<when>.json; a list and a reopen verb on PlayDesk; a delete confirmed as
      close_session is
    Status: open (26 Dec): recorded, not activated; in no slice or queue

  Scenario: A narrator keeps private notes with a room across conversations
    Spec: test/hosted-table.test.ts
    In: a hosted table
    Test: keeps a narrator's notes and puts a room away to make way for another
    Sources: the owner, 26 December (asks/2026-12-26-dm-reach.md); DR-477

  Scenario: A ruling's consequence comes due later, once, as the world keeps it
    Spec: test/the-long-man-company.test.ts
    In: a ruling at the table
    Test: comes due later, once, as the world keeps it
    Sources: the owner, 26 December (asks/2026-12-26-dm-reach.md); DR-477

  @OR-12031 @P2 @requirement
  Scenario: A narrator rules a contested check
    Wanted: a ruling sets the company's skill against a person's, the person's own skill setting the difficulty
      | the owner, 26 December (asks/2026-12-26-dm-reach.md)
    Spec: test/the-long-man-company.test.ts
    In: a ruling at the table
    Test: is made by one of the company, helped, by degrees, or against someone
    How: a ruling's against and resists: 10 and the opposing group's best bonus, one keyed throw
    Status: closed (26 Dec, dm-depth-1226): a passive defence, not a second roll (DR-479)

  @OR-12032 @P2 @requirement
  Scenario: A companion makes a ruling's check
    Wanted: a ruling names the member who attempts it, and the receipt says who rolled with whose skill
      | the owner, 26 December (asks/2026-12-26-dm-reach.md)
    Spec: test/the-long-man-company.test.ts
    In: a ruling at the table
    Test: is made by one of the company, helped, by degrees, or against someone
    How: check's first argument may be a member (FieldResolver); a ruling's by and help
    Status: closed (26 Dec, dm-depth-1226): the receipt's check names who rolled (DR-479)

  @OR-12033 @P3 @requirement
  Scenario: A ruling has a near miss as well as a success and a failure
    Wanted: a ruling's partial side, kept by a margin of the roll, vetted as a failure's
      | the owner, 26 December (asks/2026-12-26-dm-reach.md)
    Spec: test/the-long-man-company.test.ts
    In: a ruling at the table
    Test: is made by one of the company, helped, by degrees, or against someone
    How: a difficulty's kept margin (core.kyr) read by guards and conditional results; strong and badly
    Status: closed (26 Dec, dm-depth-1226): degrees at five, no third side (DR-479)

  @OR-12034 @P2 @requirement
  Scenario: A narrator's premise of told things
    Wanted: start_session takes rumours and grudges the company has heard, written as told things the world can
      confirm or not | the owner, 26 December (asks/2026-12-26-dm-reach.md)
    How: heardOf and noised installed at the start through the ruling vet (doc/design/dm-reach.md)
    Status: open (26 Dec): recorded, not activated; in no slice or queue

  @OR-12035 @P3 @direction
  Scenario: A narrator plays the opposition by bringing its clocks forward
    Wanted: a narrator hastens an ambition's or a power's next stage, the engine choosing its move and the receipt
      saying who hastened it | the owner, 26 December (asks/2026-12-26-dm-reach.md)
    How: ambitions.kyr's stage clocks brought forward by a vetted ruling-like change
    Status: open (26 Dec): recorded, not activated; in no slice or queue

  @OR-12036 @P3 @requirement
  Scenario: A DM forks a room at a revision
    Wanted: a new room replayed from another's record up to a revision, the original untouched
      | the owner, 26 December (asks/2026-12-26-dm-reach.md)
    How: a prefix of the transcript replayed into a new room (PlaySession.resume)
    Status: open (26 Dec): recorded, not activated; in no slice or queue

  @OR-12037 @P3 @requirement
  Scenario: A ruling's check is made by the whole company together
    Wanted: a group check, the company passing where half of those who try do (sneaking past, climbing as one)
      | the owner, 26 December (asks/2026-12-26-deeper-adjudication.md)
    How: a group resolution in the dice port beside check, each member's throw keyed by their id (dm-reach.md)
    Status: open (26 Dec): recorded, not activated; in no slice or queue

  @OR-12023 @P2 @requirement
  Scenario: A player takes a campaign home, and brings one back
    Wanted: export_session returns the room as one file (its country with it); import_session opens it as a new room
      | the owner, 26 December (asks/2026-12-26-hosted-table.md)
    How: the version 1 whole-room form already read; a build pin and a check on import; the save promise (DR-013)
      priced
    Status: open (26 Dec): recorded, not activated; in no slice or queue

  @OR-12024 @P2 @requirement
  Scenario: An account asks who it is, what it keeps and what is left
    Wanted: whoami returns the access, the rooms owned and the limits (rooms kept, live rooms, memory)
      | the owner, 26 December (asks/2026-12-26-hosted-table.md)
    How: a read-only operation over ServiceAccess and the repository's list
    Status: open (26 Dec): recorded, not activated; in no slice or queue

  @OR-12025 @P3 @requirement
  Scenario: A player tells the makers something went wrong, with the moment
    Wanted: report records a short note with the room, its revision and last receipt, for the operator to read
      | the owner, 26 December (asks/2026-12-26-hosted-table.md)
    How: a reports/ file beside the rooms, capped per account; never in the room's history
    Status: open (26 Dec): recorded, not activated; in no slice or queue

  @OR-12026 @P2 @requirement
  Scenario: Admission follows an entitlement the issuer signs
    Wanted: an account is admitted while its token carries an entitlement claim (a paid plan), not by a list in the
      host's environment
      | the owner, 26 December (asks/2026-12-26-hosted-table.md)
    How: a claim named by KYRIE_OAUTH_ENTITLEMENT, set by the issuer from Stripe; KYRIE_OAUTH_PLAYERS kept for the
      owner's friends
    Status: open (26 Dec): recorded, not activated; in no slice or queue

  @OR-12027 @P3 @requirement
  Scenario: Rooms in memory are limited apart from rooms kept
    Wanted: the most live rooms and each account's most kept rooms are two settings, not one KYRIE_MAX_SESSIONS
      | the owner, 26 December (asks/2026-12-26-hosted-table.md)
    How: KYRIE_MAX_LIVE beside KYRIE_MAX_SESSIONS; the RSS ceiling unchanged
    Status: open (26 Dec): recorded, not activated; in no slice or queue

  @OR-12942 @P2 @defect
  Scenario: The inspector says where an act of a scene is written
    Wanted: `inspect --why command` gave a Topic's file and line (Skeel's skeel.kyr:69), and of an act of a scene
      (The Borrowed Bell's ask_loan, Lowlight's t_prompter) its id alone, so that two of three rows were found by a
      search of the folder; `kyrie inspect "<row>"` says where none is written | OR-8136's exercise, 28 December
    How: LintSource.at says the script's own line and column already; WhySources.declared looks for a keyword before the
      id, which a scene does not write
    Spec: test/inspect-tool.test.ts
    In: kyrie inspect
    Test: says where an act of a scene is written
    Status: closed (30 Dec, instruments-1230): ask_loan is said to be at story.scene:38 by
      `inspect "<row>"` and by `inspect --why command` alike (InstalledPlaces)
    When: M22-beta, Instruments

  @OR-12943 @P2 @defect
  Scenario: The inspector names the author's file for a row of a drawn country
    Wanted: s0's "Ask the wagoner what he is carrying, and where" is said to be written at
      world-s0/origin/origin.kyr:79, which is on no disk; its author's line is data/origins/prologue.kyrt:92 | OR-8136's
      exercise, 28 December
    How: a template's lines keep the file and line they were filled from, as a scene's do (SceneMap)
    Spec: test/installed-places.test.ts
    In: where an installed declaration is written
    Test: is said of a row on the page, in the module that is meant where three have its name
    Status: closed (30 Dec, instruments-1230): s0's wagoner is said to be asked at
      data/origins/prologue.kyrt:94, by a map of the template's lines (TemplatePlaces); what a generator writes in
      src has no such line yet: OR-13741
    When: M22-beta, Instruments

  @OR-13740 @P2 @requirement
  Scenario: An installed declaration is known by the file and line its author edits, by a map and not a likeness
    Wanted: The story graph and the inspector are told where an installed declaration was written, by its identity (its
      installation and its name), from a map carried through a script's lowering, a template's filling and the naming of
      installations: the scene's line, the template's, in the module that is meant where two have one local name; a play
      with no map asked for writes the same declarations, byte for byte
    How: a value filled from a template carries its line where a tool asks (TemplatePlaces); a file's declaration sites
      and SceneMap's lines are read by SymbolTable, keyed as an act's identity is; SourceFinder and WhyWriter guess only
      where it is silent, and say so. A question of a scene and one of a template first
    Spec: test/installed-places.test.ts
    In: where an installed declaration is written
    Test: is said of a row on the page, in the module that is meant where three have its name
    Status: closed (30 Dec, instruments-1230): a script's question and a template's, of three modules that all name
      theirs ask_wagoner, are each given their own file and line, from a row on the page and from a finding of the
      graph; what is written for a play is what is written with the map, less the lines, byte for byte (the same spec),
      and s0 as drawn before and after is one world, file for file. The map is made as a tool draws a world
      (TemplatePlaces.during) and read by InstalledPlaces; a guess is said to be likely. Of s0's acts that have a
      module, nineteen in twenty are known so; the rest: OR-13741
    When: M22-beta, Instruments

  @OR-13741 @P3 @requirement
  Scenario: What a generator writes itself, or of lines it joins itself, is known by its source too
    Wanted: Of s0, 3570 of 3751 acts with a module have an exact line and 181 have none (the mint's 41, the debt
      origin's thirteen), nor have 1357 of the country's 3183 observations, the most by far of scenes and skies: a
      finding of one is given a likeness, or no source | OR-13740, 30 December
    How: what is written in src names its generator, which Provenance.generator says already, in place of a likeness; a
      generator that joins a template's sections itself takes KyrTemplates.lines, as the prologue does
    Status: open (30 Dec)
    When: M22-beta, Instruments

  @OR-12944 @P3 @defect
  Scenario: One script of a module's several is linted by itself without its neighbours' names called unknown
    Wanted: `kyrie scene lint data/adventures/borrowedbell/story.scene` finds ten errors ("bell_shard binds to
      nothing"), and the folder none | OR-8136's exercise, 28 December
    How: a file named alone is linted with its module's other scripts read, and only its own faults said
    Status: open (28 Dec)
    When: M22-beta, Instruments

  @OR-13301 @P2 @requirement
  Scenario: A ruling's power is tried by a set of telling attempts, and what it is asked for often becomes the engine's
    Wanted: A set of attempts a table would really make, each with what should come of it: the innkeeper asked to leave the inn and come along, a guard bribed to look away, a wall brought down, a rumour started, a dead man's name taken, a wish. Acceptance: each is ruled in a room and has the consequence it should, or is refused in words that say why; the nightly holds how many of them are ruled; and every ruling's kind is counted, so that whatever is asked for most is made an act of the engine's next | the owner, 28 December (asks/2026-12-28-six-things-to-investigate.md, DR-511)
    Status: open (28 Dec)
    When: M22-gamma, Game

  @OR-13784 @P1 @direction
  Scenario: A line seen in play is edited at its source and seen again in the same circumstances
    Wanted: A rendered line
      says where it is written; the source is edited; the same circumstances are played again; and the change is shown.
      The diagnostics there are for prose stand at the spans they speak of, an error told apart from a matter of taste.
      A scene can be read through as its talk alone | the owner, 30 December (asks/2026-12-30-beta-to-gamma.md, DR-627)
    How: acceptance: one command from a line on a page to its file and line, and one that plays the kept moment again after
      an edit and shows the two tellings side by side; no editing from the page back to the source
    Note: what stood, 30 December, arrow by arrow. The line's source: `inspect` gives an act's file and line
      (OR-13740), `review` the declaration that made each sentence, as the engine recorded it, and no line; nothing
      joined them. The edit: the author's own editor. The same circumstances: `read replay` and `review replay` play
      a kept journey again, but the second refuses it whole where one step differs, and neither says why a choice is
      gone. What changed: `read` sets two tellings side by side in a page, and says nothing of outcomes or choices.
      The diagnostics: a script's fault is said at its own line; a template's is said in a drawn world's Kyr, on no
      disk, and a name it has wrong at no line at all. `scene play --watch` is the loop for one script, from its
      head
    Spec: test/revise.test.ts
    In: a line of a scene, revised
    Test: is named, edited on disk, and told anew; what else changed on the way is told after it
    Status: closed (30 Dec, source-loop-1230): `bin/kyrie revise keep <name> <what play is asked> "<step>" …` keeps a
      moment, every step of the way to it; `revise where <name> ["words"]` names the file and line of each row of a
      line told, a template's or a scene's; after an edit, `revise again <name>` asks the same commands of the world as
      it is written now, and tells the last step as it was and as it is, then whatever else is otherwise on the way:
      words, choices, outcomes, changes, the place and the hour. Where a step is refused, or one before the last leaves
      the world otherwise, it says PARTED, at which step and why, and plays no more (that ends the way is told by the
      step and why, the same spec). What does not compile is said at its line, and its column where a name is wrong, in
      the template or the scene (that no longer compiles is said at its place in the template). A template's edit in s0
      is seen in six to eight seconds, a scene's in one adventure in two: OR-13746. The talk alone: OR-13743;
      the diagnostics there are for prose: OR-13744; a moment met on the page: OR-13745
    When: M22-beta, Instruments

  @OR-13743 @P2 @requirement
  Scenario: A scene is read through as its talk alone
    Wanted: The dialogue of a scene, or of a kept moment, rehearsed by itself: who says what in turn, down each way its
      choices lead, with none of the page about it | OR-13784's remainder, 30 December (DR-627)
    How: `revise` keeps the steps, and ReviewProvenance the declaration of each line; a mode of `scene play` first
    Status: open (30 Dec)
    When: M22-beta, Instruments

  @OR-13744 @P3 @requirement
  Scenario: What an edit does to the prose is said at its span, an error told apart from a matter of taste
    Wanted: `revise again` says what does not compile, and nothing of what the lints would say of the words just
      changed (their length, a name told twice, a voice), which are asked file by file, by other commands
      | OR-13784's remainder, 30 December (DR-627)
    How: the lints asked of the rows changed alone (EditFaults knows the files), errors first, taste after and said to be
    Status: open (30 Dec)
    When: M22-beta, Instruments

  @OR-13745 @P2 @requirement
  Scenario: A moment met on the page is kept as it stands, and revised
    Wanted: `revise keep` is asked a play as `kyrie play` is, by its steps. A life played in the browser or through the
      play service, one with a fight fought by hand among them, cannot be kept by it, though its transcript replays
      | OR-13784's remainder, 30 December
    How: `keep` given a transcript, its commands played by KeptMoment as `perform` plays them
    Status: open (30 Dec)
    When: M22-beta, Instruments

  @OR-13746 @P2 @requirement
  Scenario: An edit to a drawn world's line is seen in under five seconds
    Wanted: `revise again` of one question in s0 takes 6.3 to 8 seconds from the edit, on the lead's machine with five
      others at work on it. Of 6.4 within the process: the process and its code 0.6, the country drawn 1.2, its module
      made 0.5, the installs 1.5, the company 1.2, the first rows 0.5, the step and its page 0.6 | OR-13784, 30 December
    How: the heads made again after every edit, two seconds and a half, are gone (HeadsFile: a template is no part of
      them). Next the company and the installs that an edited line does not touch, kept from the moment before it
    Status: open (30 Dec)
    When: M22-beta, Instruments

  @OR-13920 @P2 @direction
  Scenario: A character said in a sentence is begun and in a scene at once, by voice, and gone on with for weeks
    Wanted: "A sufficient spoken character specification should permit immediate character creation and entry into
      play. Avoid extraneous character-development interviews." The one who tells it speaks for the world and never
      for the player, and makes up no person, event or consequence that the engine lacks | the owner, 30 December
      (asks/2026-12-30-territory-and-drama.md, DR-638)
    How: acceptance: over MCP, one sentence ("a dwarf priest who has lost her faith") begins a life with sensible
      answers for the rest, and the first reply is a scene with somebody wanting something; the same life is opened a
      week later and says where it stood. What the player tried and could not do is kept (OR-13785)
    Status: open (30 Dec)
    When: M22-gamma, Game

  @OR-14000 @P1 @requirement
  Scenario: A narrator is given books to study before play
    Wanted: "background notes it can study: The World, The Kingdom, How to Narrate, General DM Guidelines, Mercy
      Reference" | the owner, 30 December (asks/2026-12-30-a-narrator-made-ready.md; DR-675)
    How: five books, listed by capabilities and read one at a time, each a few pages, made from the bible, the drawn
      country, the narrator's guide and the rulings' own vocabulary. Acceptance: each is read whole in one call; a
      phrase the Mercy book gives is one propose_ruling takes; and a narrator new to it names, unasked, the country's
      people and faith
    Spec: test/narrator-books.test.ts
    In: the narrator's five books
    Test: are listed for the narrator alone, and each is read whole in one call
    Spec: test/narrator-books.test.ts
    In: the narrator's five books
    Test: give no phrase of Mercy that a ruling will not take, and one whole ruling that is rolled as it stands
    Status: closed (30 Dec, narrator-1231): `study` reads one at a time. The World, The Kingdom, How to Narrate and Mercy
      are made when asked for, from what the game reads; The Table alone is written, and only there
    When: M22-beta, Instruments

  @OR-14001 @P1 @requirement
  Scenario: A narrator plans a story, and the world is shaped to hold it before it is drawn
    Wanted: "tell it to get ready, to try to plan a story, and see how amenable we can be to _preflight_ customization
      of the world" | the owner, 30 December (asks/2026-12-30-a-narrator-made-ready.md; DR-675)
    How: one call says all that can be asked of a country, a life and an opening, and what a plan came to: what is
      given, what is not, and the nearest to it; the plan is kept as a private note. Acceptance: ten story plans by a
      cold narrator, each begun in a country that holds at least its place, its people and its first turn, and what was
      refused is counted for the next choices to be opened
    Spec: test/narrator-books.test.ts
    In: a story planned before play
    Test: is drawn the country nearest to it, told what is not there and the nearest, and kept as the room's first note
    Status: open (30 Dec, narrator-1231): plan_story is built, and its acceptance is not met. A cold narrator wrote ten
      stories before seeing what could be asked, and began each. Of its place, its people and its first turn the
      country held 3, 0 and 0, and something near 2, 4 and 4. Eight wanted a second plan. Refused: 11 adventures
      described in their own words, 6 lands (the sea coast, islands, desert, canals, a river plain, high snow), 5
      faiths (the sea, the sun, trickery, forge), 3 peoples (nomads, the fey, pirates), an origin and an opening. Mended
      since: every adventure and opening is told by its author's description, wants are looked for there and no more in
      what people say, none is taken without being asked for, and the World says what a first country can be. 31
      December, a second narrator's twenty, the ten and ten more: the place held 3, near 6, not there 11. What is left
      is OR-13848 (a place up the road is offered, and cannot be begun at or led to), OR-14012 and more lands, the coast
      and the desert first
    When: M22-beta, Instruments

  @OR-14002 @P1 @requirement
  Scenario: A table begins one life in a drawn country, and no one-shot
    Wanted: "they shouldn't be able to run one-shot campaigns really; we should try to get rid of whatever mechanisms
      still refer to the one-shot flow and the default adventuring party" | the owner, 30 December
      (asks/2026-12-30-a-narrator-made-ready.md; DR-675)
    How: campaigns out of catalog and start_session, a character asked for always, draw_situation and the Merrow
      surety gone, for a narrator; the specs that open rooms on a campaign open them on a small drawn country.
      Acceptance: no operation offered names a campaign, and a room already begun on one can still be resumed
    Spec: test/play-service.test.ts
    In: the common play service
    Test: begins one life in a drawn country, asks who is played, and knows no campaign, company or old tool
    Status: closed (30 Dec, narrator-1231): the authored campaigns, a company given whole, the Merrow situation and its
      surety are out of every operation; rooms begun on one are still resumed, and the specs that play what is authored
      open such rooms themselves (test/support/authored-room). The Long Man's own files of the relief are left where
      they are, reached by no one now, and the scenario of the relief drawn and pledged for is taken from saves.feature
    When: M22-beta, Instruments

  @OR-13846 @P1 @requirement
  Scenario: A narrator's ruling is taken wherever the company stands in a drawn country
    Wanted: no ruling could be made in a drawn country's own places, on its road or in most of its adventures: "The ruling
      does not compile: Unknown spatial parent imbar for region". It was compiled against everything its host declares,
      which leans on Imbar, on the country and on shelves of rules it was not given | found on narrator-1231 trying the
      book of Mercy where a room now begins
    How: a part may be lean: compiled against only what it names, and what that names in turn, whosever it is
      (src/campaign/lent-names.ts). Whoever is present may be named, of whatever module, by the short of their name; one to
      be hired is found as the person, not as the company's member they would be; and a ruling is made before somebody,
      as an act with them is put away under the talk with them, where it was not found (a cold narrator's two refusals,
      30 December). A phrase that cannot be read says why its first reading failed, where it said the last's
    Spec: test/narrator-books.test.ts
    In: the narrator's five books
    Test: give no phrase of Mercy that a ruling will not take, and one whole ruling that is rolled as it stands
    Status: closed (30 Dec, narrator-1231)
    When: M22-beta, Instruments

  @OR-14012 @P2 @requirement
  Scenario: A plan names a cast, and each has a post, a trade and a people the world knows
    Wanted: of twenty people a narrator named, thirteen were met and were not what they were said to be: the captain
      left his fort for the inn, the physician could heal nobody, the boy king and the other student were nowhere, and
      the fey court could not be asked for | a cold narrator, 31 December, first-turn-1231, after OR-13847
    How: a plan's cast of up to three, each by name, by what they are (a calling or a profession the rules know, whose
      acts they then have), by where they are found (the place the turn leads to, the inn, the shrine, the road) and by
      what they are to the first; each drawn as the town's own people are, and kept where they are posted; and a people
      that keeps no country lent to one of them. Acceptance: of the same twenty, fifteen people held
    Status: open (31 Dec)
    When: M22-beta, Instruments

  @OR-13847 @P2 @requirement
  Scenario: A narrator sets the first turn of a life, one person who wants one thing as it opens
    Wanted: of ten stories a cold narrator planned, none had its first turn as written; eight rooms opened without the
      story's trouble in them, on one of three scenes of the road | measured 30 December, narrator-1231, after OR-14001
    How: a few first turns written once and bound to whoever and wherever the plan names: someone found dead, a child
      gone, a stranger hiring, a town shut, a wreck. Those five would have begun six of the ten. Acceptance: the ten
      stories again, six at the least begun on their own first turn
    Spec: test/narrator-books.test.ts
    In: a narrator's first turn
    Test: is offered with all that can be asked, refused with the nearest, and is what the room opens on
    Status: closed (31 Dec, first-turn-1231): the five are written (data/origins/prologue.kyrt, DR-643) and drawn for the game too, which
      begins sixty lives on s0 in 24 first scenes, not 10. A second cold narrator, on ten stories of its own and
      the first ten, had none begin as written and nine near it; fourteen first turns said in its own words were each
      refused, the person with them. Since then one is told in a plan's own words. The twenty again, by the same narrator:
      every one opened on its own event, and by its strict marks 2 turns were held and 18 near, 7 people held, 12 near and
      1 not there (30 December's ten: 0 and 4; 0 and 4). A turn is near where its place is not in the country: a hold, a
      court, a library are told of and not stood in. That is OR-13848 and OR-14001. What a plan cannot say yet is a
      second person, a people of its own or a post that is kept (OR-14012)
    When: M22-beta, Instruments

  @OR-14011 @P1 @defect
  Scenario: Whoever is met on the road is told once, though they have a story to tell besides
    Wanted: "G printed its opening twice": the meeting whole, and whole again two lines below it | a cold narrator, 31
      December, first-turn-1231
    How: what an opening has told was dropped from the first place's lines only where the line was the same to the letter,
      and "Brunna has a story to tell." had been joined to it; only what is not told yet is said
    Spec: test/narrator-books.test.ts
    In: a first turn in a plan's own words
    Test: is told once as the room opens, whoever else has a story to tell
    Status: closed (31 Dec, first-turn-1231)
    When: M22-beta, Instruments

  @OR-14010 @P1 @defect
  Scenario: A step into the inn takes no longer where the first aim is to meet its keeper
    Wanted: in kite, sent to the inn to ask after work, the step into it took 21.7 s, and each act there twenty more
      | measured 31 December, first-turn-1231
    How: the aim ends in meeting the keeper, and each of six things not to be asked yet was looked for through a
      fortnight by 1,069 rules; nothing is looked ahead for that can be done now
    Spec: test/narrator-books.test.ts
    In: a first turn named by a plan
    Test: looks through no fortnight for what can be done now, stepping into the inn
    Status: closed (31 Dec, first-turn-1231): 21.7 s is 0.33 s
    When: M22-beta, Instruments

  @OR-13848 @P2 @requirement
  Scenario: A place up the road that a story is about is laid beside the town the life begins at
    Wanted: the best of what the ten stories were near to (a lighthouse, a wreck, a dragon's wake) lay five to twenty
      hours from the first town, and could not be asked for | measured 30 December, narrator-1231, after OR-14001
    How: country names one of the authored places as it names adventures, and it is laid within the first town's reach,
      and told of in the Kingdom first. Acceptance: a plan that names the lighthouse begins within an hour of it
    Status: open (30 Dec)
    When: M22-beta, World

  @OR-14007 @P1 @requirement
  Scenario: The country's map, as the company knows it, is handed over with the narrator's own marks
    Wanted: "Would be nice to see character sheets/maps get transmitted" | the owner, 30 December
      (asks/2026-12-30-a-narrator-made-ready.md; DR-675)
    Spec: test/country-handed-over.test.ts
    In: the country handed over
    Test: has nothing unseen on it, over a hundred countries half walked, and is under a megabyte
    Spec: test/small/country-map-notes.test.ts
    In: a note on the country handed over
    Test: is refused of a place not made out, and of one not on the map, with the places that are
    Status: closed (30 Dec, country-map-1230): drawn from the region's rows as the page's map is, named once for a desk
      and once for a phone; in a town the town's plan stands before it
    When: M22-beta, Instruments

  @OR-14005 @P3 @direction
  Scenario: What places the adventures is named for it, and countries are written as countries
    Wanted: "eventually we _do_ want well-defined countries so maybe it's actually a good placeholder?" | the owner,
      30 December (asks/2026-12-30-a-narrator-made-ready.md; DR-675)
    How: countries.json is the adventures' places in a drawn country. When a country is authored it has its own file,
      and this one is renamed
    Status: open (30 Dec)
    When: gamma, World

# IV. Experience › Words.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Voices and dialogue

  Scenario: The prose rules hold on what is said
    Spec: test/small/speech-prose.test.ts
    In: the prose rules on dialogue
    Test: finds each fault in the words said, and passes what is plain and the narration around it

  Scenario: two people of different callings and peoples answer the same question in distinct registers
    Wanted: two people of different callings and peoples answer the same question in distinct registers
    Toward: test/features/prose/voice-and-lore.pin.test.ts (Prose › Character voice and dialogue: it.todo)

  @OR-362 @P2 @requirement
  Scenario: Voices and dialogue
    Wanted: Voices and dialogue: the capability as its pins hold it (two people of different callings and peoples
      answer the same question in distinct registers) | the feature map, 24 Nov (doc/architecture/feature-map.md: a
      capability pinned that no request asked for)
    Status: open (24 Nov)
    How: 0 of 1 pins met; open: two people of different callings and peoples answer the same question in distinct
      registers
    When: M22-beta, feature map

  @OR-2504 @P3 @requirement
  Scenario: The corpus's dialogue beyond the first hour's speakers still carries what the prose rules find
    Wanted: The corpus's dialogue beyond the first hour's speakers still carries what the prose rules find: 1,462
      cluster words, 9,660 overused words, 3,426 run-ons, 1,358 lists and 942 clutter words said (the first hour's
      tables 129, 717, 114, 50 and 34). Each should fall as the lines are edited, the ratchets lowered with them |
      OR-2502's remainder, 29 November (scripts/speech-census.ts)
    Status: open
    When: M22-beta, World

  @OR-4023 @P3 @direction
  Scenario: The reference corpus
    Wanted: The reference corpus: the 30 passages a first hour meets most, read aloud by the owner and approved, then
      not polished again without the owner's word
    Status: open (29 Nov)
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was PP-05
      (doc/architecture/record.md)
    When: re-heard, 29 Nov

  @OR-7724
  Scenario: Westernesse Radio: a cold run read as a script, then heard
    Spec: test/radio-script.test.ts
    In: Westernesse Radio
    Test: parses speakers, keeps the first sentence of narration and lifts its quoted speech

  @OR-7815 @P3 @direction
  Scenario: Westernesse on television: the radio script with portraits, fades and musical stabs
    Wanted: a /tv route playing the radio's track and cue sheet with the speakers' portraits, fades and musical
      stabs (Cosmopolite) | the owner, OR-7724's remainder
      Archaeology (21 Dec, J11, K07, K09): staged without lying (portraits, backgrounds, voice direction, music and
      cuts improve the telling, never fabricate a consequential act or hide a contradiction); voice, optional
      subtitles and a durable transcript together; and episodes of extraordinary play (a great institution, another
      plane, high magic, a historic event), not only the first expedition | the owner's archaeology, 21 December
      (asks/2026-12-16-archaeology.md, J11, K07, K09).
    Status: open (5 Dec)
    When: M23, World

  @OR-8359 @P2 @direction
  Scenario: Jokes and puzzles as generated forms, by register, culture and rival
    Wanted: The voicing made general: a joke as a form with holes (a structure, a register, a butt), filled by Deem by the teller's culture and its regional rivals, its tone by the moment (and mood whiplash where the scene is grave); a library of puzzle forms beyond riddles (ciphers, weights, ferrying, locks of words, codes in a place's own things), each generated with its answer checked; both drawn in talk and in places. Acceptance: a census of distinct jokes and puzzles over the reference seeds, a floor that only rises, and none repeated in a first hour | the owner, 12 December (asks/2026-12-12-voice-and-generativity.md (archived: docs-decisions-2026-12-28))
    Status: open (12 Dec)
    When: M23, World

  @OR-10793 @P3 @direction
  Scenario: Every die a player throws goes by one door
    Wanted: A roll of the player's is asked for in one place, which a client may listen at, for its sound, its
      movement and its touch, and a rare gift may add to. The gift is filed with the spells; the one door is not
      | the owner, 3 December: "any time a player rolled the die, it could go through a custom function"; found
      in the transcripts and never filed (asks/2026-12-23-found-in-transcripts.md)
    Status: open (28 Dec)
    When: M23, Game

  @OR-11373 @P2 @requirement
  Scenario: Who is speaking is told beside the talk, not in it
    Spec: test/small/talk-settles.test.ts
    In: whoever is spoken with
    Test: is named on a line of their own, by their name and what they are
    Wanted: "we could explore different layouts so that the header/title isn't in the reading area (maybe literally on the
      gutter line/margin we could have a tiny station ID/quick persona card...?)" Two or three are drawn, photographed at
      1280 and 390, and one is chosen | the owner's play, 25 December (asks/2026-12-25-friday-playtest.md; DR-422)
    Status: closed (25 Dec, toast-1225): of three drawn, a small card on the line between the likeness and what is said,
      over the painting's foot, with their name and what they are in few words; on a phone and an upright screen a line
      under the likeness, which stays with it. Not chosen: their name written down the margin, which is read with the
      head on one side and has no room for what they are; and a caption across the painting's foot, far from what is
      said and over the likeness's hands. Where and when are no longer said in a talk: the aside has them
    Note: 28 December, the owner (asks/2026-12-28-narratology.md): "I don't think we should emphasize that borderline";
      the card on the line is withdrawn, and their name stands where the place's name does (DR-527, OR-13313). The
      spec holds what they are named by, as before
    When: M22-beta, Game

  @OR-13313 @P2 @requirement
  Scenario: A talk is drawn in the place, whoever is spoken with set in it, and no card on the line
    Wanted: "the interlocutors' name now shows up in a box on the border between the portrait and the conversation
      area. I don't think we should emphasize that borderline; ideally conversation reads as 'just' the scene page
      with the individual interlocutor sitting presented against the normal scene background" | the owner, 28
      December (asks/2026-12-28-narratology.md); DR-527
    Spec: test/small/talk-settles.test.ts
    In: a talk drawn beside the place
    Test: draws no card or rule on the line between the likeness and what is said
    Status: closed (28 Dec, narratology-1228): the place's painting over the whole page, whoever is spoken with in it
      (a sitter cut out, or an old painting with its sides let go into the place), their name where the place's stands
      on its own page, and what is said in the column of the place's telling; looked at in photographs at 1280, 1366
      by 650, 820 and 390, and measured there by test/talk-composed-browser. At a desk the words stand on black beside
      the place since DR-548 (OR-13523), still with no rule between. Upright, the place is behind the likeness in its band and no rule is drawn under their
      name; the name at the place's corner there is OR-13315
    When: M22-beta, Game

  @OR-13315 @P3 @requirement
  Scenario: On an upright screen whoever is spoken with is named at the place's corner, as at a desk
    Wanted: At 390 a talk names whoever is spoken with on the first line of the page's ground under their likeness.
      At a desk their name stands at the place's own corner (DR-527). Upright it would stand over their face in the
      band, and the sign that more was said hangs from the name's line (TalkScroll.head, Scrolled.stays): the band
      made tall enough for the name beside the face, the sign hung from the band, and the two looked at in photographs
      at 390 and 820 | the cloud builder's review, 28 December (asks/2026-12-28-narratology.md); DR-527's remainder
    Status: open (28 Dec)
    When: M22-gamma, Game

  @DN-05 @P2 @requirement
  Scenario: An authored greeting is a sentence or two, its prices, history and rumours in questions
    Wanted: Greetings in a sentence or two, with their prices, history and rumours moved into named questions (the audit's §5)
    Status: open (19 Nov, audit): the voice table's greetings are each a sentence or two (data/voice/greet.json, none over two); open: the authored greetings of the town templates and modules (`Greets` in Kyr) carrying prices, history and rumours, not yet censused or moved into named questions (BL-10's template half)
    When: M22

  @OR-9502 @P2 @direction
  Scenario: The language has sonority: no longer flat, heavy and harsh
    Wanted: The language's mouthfeel: harsh and flat, heavy, without sonority or radiance (the owner: "interminably, insufferably dull"); the owner's running sample begins "Then stand where the ladder lands." | the owner, 21 December (asks/2026-12-16-dialogue-and-review2.md)
    Status: open (21 Dec): direction (editorial): a rewrite of the dialogue waits on dialogue modelled as conversation (OR-9500); the sample kept on this row
    Note: 28 December (DR-525): the sample is scanned (test/small/sound: three beats in seven syllables, all on one
      short vowel, each shut, and a rhyme by accident), and the first hour's telling is counted against twelve books:
      its vowels and consonants are theirs, its rhythm is not (doc/reviews/2026-12-28-narratology.md §5). OR-9500,
      which this waited on, is closed; the rewrite is OR-13312's, a table at a time
    When: M22-beta, World

  @OR-12683 @P2 @requirement
  Scenario: A first town's keepers have not the same manners in every world
    Wanted: A person nobody has given a manner has one by their id alone (src/manners.ts), and a first town's three keepers
      have the same three ids everywhere: its innkeeper is stoic, its merchant compassionate and its priest cheerful in
      every world, greeted and answered in it. Acceptance: over ten countries the first innkeeper has four manners or
      more, drawn by the country, and the page's voice and the rules (roles.kyr's forcedTell) read the same one | the
      builder's reading of who answers for a thing forced, 27 December
    Spec: test/small/things-kept-shut.test.ts
    In: what a town's keepers keep shut
    Test: is by keepers of three manners in each town, and not the same three in every country
    Status: closed (28 Dec, disposition-1229): RegionShut draws the three manners by the country's key and the town's, none
      alike in one town, and says them as facts, which the page's voice and the rules both read
    When: M22-gamma, World

  @OR-12762 @P3 @defect
  Scenario: A line that supposes work is said only of somebody with work in hand
    Wanted: "Edwy finishes his work before looking round", of a man sitting on a stair in the dark, looking for his brother |
      careful-reader-v3-13, P107, 27 December
    Spec: test/small/greeted-by-sight.test.ts
    In: a line that supposes work
    Test: is said of nobody below ground or looking for work, but of whoever keeps a house there, or works above
    Status: closed (27 Dec, cold13-1227): the voice tables read whether they are idle (below ground, or for hire, and
      keeping no house or counter), and the six lines that suppose work are not said of the idle
    When: M22-beta, World

  @OR-13183 @P2 @defect
  Scenario: Nobody whose family stands beside them says that nothing keeps them there
    Wanted: "'It's not as if anything is keeping me here'", said by a woodcutter with her wounded brother in the house |
      careful-reader-v3-15, P79, 28 December
    Spec: test/small/greeted-by-sight.test.ts
    In: a greeting
    Test: is never of nothing to keep them, with one of their family there
    Status: closed (28 Dec, untils-1229): the tie is written (kin), and read where they join (VoiceContext.kinHere)
    When: M22-beta, Game

  @OR-13185 @P3 @defect
  Scenario: A lantern given without oil is said to have none
    Wanted: a lantern was put in the reader's hands on the road, and was "a lamp, and no oil for it" underground |
      careful-reader-v3-15, P40 and P127, 28 December
    Spec: test/small/given-things-said.test.ts
    In: a thing given
    Test: that burns oil, and comes with none, is said to have none
    Status: closed (28 Dec, untils-1229): the pedlar's, the woodcutter's, the merchant's and the lodger's
    When: M22-beta, Game

  @OR-13317 @P2 @requirement
  Scenario: A person's voice is three habits, and an answer is framed by whoever gives it
    Wanted: "Specializing voicings for different people." A speaker's lines are told from a neighbour's 23 times in a
      hundred, 8 by chance (`bun scripts/census/voices.ts`); a manner picks lines of address and farewell and no
      answer; 23 answers in data/rules are worded once for everybody; half of all speakers never ask a question, and
      98 in a hundred have no word of dialect. Wanted: a voice of three habits from a small closed list (how long they
      go on, whether they contract, whether they ask back, how they address the company, a byword, a hedge), inferred
      from calling, people, age and manner by a keyed draw and declared only where an author cares; the byword drawn
      from the world (the fen swears by the eel, a reeve cites the roll); and an answer split into what is known, the
      world's, and how it is framed, the speaker's. Acceptance: the blind attribution among neighbours rises from
      22.6, and the share of speakers who never ask falls from 48 | the cloud builder's review, 28 December
      (asks/2026-12-28-narratology.md; doc/reviews/2026-12-28-narratology.md §2)
    Status: open (28 Dec)
    How: src/manners.ts and data/voice/ are where a manner picks a line today; discovery.kyr:100 and :115,
      roles.kyr:365 and bonds.kyr:139 are the answers heard most
    When: M22-gamma, World

  @OR-13318 @P2 @requirement
  Scenario: A quip is made of parts, and no cell heard often holds one line
    Wanted: "Richer variation of quips and responses." Of 345 cells of things said in data/voice, 224 hold one line;
      "asked again" has four lines in all; the 87 lists of talk that feed townsfolk are none longer than three; 43
      occupations have two lines each (`bun scripts/census/voices.ts`, e). Wanted: a quip joined of an opening, a body
      and a close from short tables, by the speaker's habits (OR-13317); no cell of address, farewell, asking again,
      parting or joining with fewer than three lines; nobody saying the same quip twice running, the last thing each
      said kept in the world (DR-045); and a count for the experience gate, the share of spoken lines heard twice in
      a seeded walk of two hundred turns | the cloud builder's review, 28 December (asks/2026-12-28-narratology.md;
      doc/reviews/2026-12-28-narratology.md §3)
    Status: open (28 Dec)
    When: M22-gamma, World

  @OR-13700 @P3 @defect
  Scenario: A line of a fight said of you agrees with you in every verb
    Wanted: "You take it, and grunts, and keeps coming": the first verb was made to agree and the others were not; five lines
      of data/voice/combat.json had two or more | the laboratory's dancer's page, 30 December
    Spec: test/voice.test.ts
    In: the turning points of a fight
    Test: make every verb of theirs agree, and not the first alone
    Status: closed (30 Dec, dancer-1230): each of the five is written for one and for many, and no other has a second verb
    When: M22-beta, Game

# IV. Experience › Words.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Narration

  Scenario: Whoever goes off while the company waits is said to go, and where, if it knows the place
    Spec: test/small/gone-off.test.ts
    In: whoever goes off while the company stays
    Test: is told in one sentence, however many go, and once
    Sources: OR-11382

  Scenario: A thing gone while the company waits is said to be gone, whatever kind of thing it is, and where, if it knows the place
    Spec: test/small/gone-off.test.ts
    In: whoever goes off while the company stays
    Test: is told of whatever kind of thing it is
    Sources: OR-11382, OR-11617

  Scenario: What lay in a thing gone is said to be gone with it
    Spec: test/small/gone-off.test.ts
    In: whoever goes off while the company stays
    Test: is a thing gone with what lay in it
    Sources: OR-11617

  Scenario: Narration that names nothing is found
    Spec: test/small/empty-words.test.ts
    In: empty words
    Test: finds narration that names nothing, and passes over what is spoken

  Scenario: An observation says the sense it reaches by, and is told only where the company has it
    Spec: test/small/senses-told.test.ts
    In: a line told by its sense
    Test: tells the reek and not the mud in the dark, and both by a light

  Scenario: What a rule says is news as its condition comes to hold, and is not said again while it holds and changes nothing
    Spec: test/small/rule-stands.test.ts
    In: a rule whose condition goes on holding
    Test: is told as it comes to hold, and not again while it holds
    Sources: OR-11504 (25 Dec: the observer found a forged word found "in the morning" 389 times in one afternoon, and a
      feast's doors opened at every blow of a fight in its hall)

  Scenario: the narration of an hour in a1 holds to "you", in the present, by a census of its sentences
    Wanted: the narration of an hour in a1 holds to "you", in the present, by a census of its sentences
    Toward: test/features/prose/voice-and-lore.pin.test.ts (Prose › Second-person, present-tense narration: it.todo)

  Scenario: a place's first telling gives more than sight (sound, smell, touch or weather), within budget
    Wanted: a place's first telling gives more than sight (sound, smell, touch or weather), within budget
    Toward: test/features/prose/voice-and-lore.pin.test.ts (Prose › Sensory and atmospheric description: it.todo)

  Scenario: the words never contradict the state (a door told shut is shut, the weather told is so)
    Wanted: the words never contradict the state (a door told shut is shut, the weather told is so)
    Toward: test/features/prose/voice-and-lore.pin.test.ts (Prose › Consistent world logic: it.todo)

  @DN-03 @P1 @requirement
  Scenario: The first hour's prose made lighter, starting with the laboratory's undertown (62 of 263…
    Wanted: The first hour's prose made lighter, starting with the laboratory's undertown (62 of 263 heavy), then the
      road prologues and origins, the roadstation and the town's neighbours. The ratchet is lowered as each lands
    Status: open (20 Nov, tribunal), re-measured 19 Nov (`bun scripts/clause-census.ts --first-hour`): 1026 heavy of
      8258 (12.4 %); the laboratory's undertown, the road prologues and every origin at 0 by the census. Held only as
      a total: test/small/clause-load.test.ts:16-19 fails above 1026, so the undertown going heavy again while another
      file lightens would pass. Open, in the row's order: the roadstation (67 of 357), the town's neighbours (62 of
      429), then wilds.json (56), outskirts-deep (54), foundings.json (42); the ratchet lowered as each lands, and
      kept per file for the files at 0
    When: M21, playability (the laboratory)

  @DN-08 @P1 @requirement
  Scenario: A fight's resolution in three beats (the decisive turn, the cost, the consequential…
    Wanted: A fight's resolution in three beats (the decisive turn, the cost, the consequential discovery), composed
      and pinned; and a spec that a fight's turn tells one beat (split from DN-01, 20 November)
    Status: open (20 Nov)
    When: M22, lead (engine), aesthetic (page)

  @NP-20 @P1 @requirement
  Scenario: Each lint-advised rule in the other worlds read in play and anchored
    Wanted: Each lint-advised rule in the other worlds read in play and anchored; the lint taught a vessel the company
      is aboard (split from NP-02, 20 November)
    Status: open (20 Nov)
    When: M22, lead

  @OR-743 @P1 @requirement
  Scenario: Told from facts, said vs held
    Wanted: Told from facts, said vs held: told text and paintings assert what the world's facts deny (lanterns lit in
      a sealed room, "hundreds" of two bats, a door locked after its key, the dead Gaffer speaking, a windmill for the
      drove pens), the largest cause of true defects no planned step names. Wanted, with a short design note first:
      (a) authored text refers to entities and their states rather than restating them, the compiler checking a state
      word against the fact it names; (b) a said-vs-held census in the continuity census (a told count against the
      group's size; a concrete noun said with no entity to take or look at), its baseline written and held to fall;
      (c) paintings chosen by asset metadata (OR-442) |
      doc/architecture/defects-by-cause-2026-11-25.md (archived: docs-prune-2026-12-28) §2 (cause D),
      §3 recommendation 3, §5
    Status: open (25 Nov)
    When: M22-beta, prose, trust

  @OR-75 @P1 @requirement
  Scenario: The wagoner's prose to be redone (the owner, 18 November)
    Wanted: The wagoner's prose to be redone (the owner, 18 November)
    Spec: test/small/road-meeting-words.test.ts
    In: the meetings on the road in, before the choice
    Test: are each told whole, naming whom the company meets
    Status: closed (16 Dec, the lead's drill-down): the wagoner rewritten plain and literal (a04d98a0), his meeting held whole by the road's words pin; open only on the owner's reading, which no longer gates (the owner, 7 December: humans are never the gate; a person's reading, when it comes, is evidence to file, never the close)
    How: held: the wagoner rewritten plain and literal (a04d98a0); the replay of iscoed's drove still offered every
      step (40ca65e0). Nothing for the code: what would close it is the owner's reading of it again (Gate 2) Awaiting
      the owner's judgment (closeout.md): technically complete; closes on the owner's reading · **25 Nov, the owner's
      reading: not yet** ("I'm still being bounced off the ui/experience/content with multiple issues every time I
      play"); held open, read again when play stops bouncing
    When: M22

  @OR-2354 @P2 @direction
  Scenario: No narration architecture over history
    Wanted: No narration architecture over history: the narrator paraphrases state. Wanted: four projections over one
      event history (scene, tale, chronicle, myth or history, never four stores); events selected by their
      consequences (persistence, causal degree, threads, unique identities, changed possibilities), never by their
      adjectives; a checked rhetorical plan before sentences; a source's knowledge horizon, so that no account
      narrates what its source could not know; returning threads re-anchored by their last consequential state | a
      review shared by the owner, 29 November
      (doc/reviews/high-fantasy-chronicle-2026-11-28.md (archived: docs-prune-2026-12-28))
    Status: open (29 Nov)
    How: a direction, after the causal event ledger (OR-2330); its proof the brothers' writing told six ways from one
      settled event graph (OR-2334: the scene, an artifact history, a town annal, the shrine's account, the opposing
      group's, a retrospective)
    When: M22-gamma, World

  @OR-293 @P2 @requirement
  Scenario: OR-301's remainder
    Wanted: OR-301's remainder: 57 engine-offered labels over forty characters on the warrior's walk
      (test/label-length-walk.test.ts prints them), by family: a question about an aim ("Ask Kynes about the sea-gate
      at Gatesend that will not shut"), a way named twice ("Into Porthalen Hall by the avenue up to Porthalen Hall"),
      a talk and its question ("Talk to the drover's lad — ask where his drove went"), and authored acts ("Sit down
      across from Morwen Ashlock and let her deal you in, a penny a hand"); each family made concise and literal at
      its source, its literary words beside the row, and the ratchet lowered | OR-301, 24 Nov
    Status: open (24 Nov)
    When: M22-beta, Game

  @OR-2367 @P3 @requirement
  Scenario: The first hour's prose record is ten days old (test/fixtures/prose/first-hour.json, 18…
    Wanted: The first hour's prose record is ten days old (test/fixtures/prose/first-hour.json, 18 November), and its
      worst page told forty sentences at once: the arrival on Misthythe's green (thorn, the courier, investigating),
      the weather, the board, the crier's paper, each person present and each notice in one page | the stats-1128
      builder, 29 November (`bin/kyrie stats`, the game's first hour)
    Status: open (29 Nov)
    How: acceptance: the record made again (scripts/prose-census.ts --fixture) and its worst page read against
      composition by contrast (sparse, terse); an arrival page that still tells everything present at once filed as
      the defect it is
    When: M22-beta, Game

  @OR-2537 @P3 @direction
  Scenario: People are said without a graded model
    Wanted: People are said without a graded model: Cartesia's chancery features (physical, social, mental and
      spiritual families, each a scale of four to six words: weak, robust, mighty, indomitable) would let narration
      say a person by one word read from the engine's quantity, rising as it does, and give the world's people
      generated traits that talk and bonds read
      (doc/design/direction-2026-11-29-concept-algebra.md (archived: docs-prune-2026-12-28), "Chancery's
      features") | the owner, 29 November, later ("helpful for narrating things, and I do just like it as a character
      model too")
    Status: open (29 Nov)
    How: a direction kept whole; its first proof, when commissioned, the scales as a Deem table, the reference town's
      three people drawn with three features each, one word in narration and one in talk read from a quantity and
      changing with it
    When: M22-beta, World

  @OR-3192 @P2 @requirement
  Scenario: A town's life lines naming the people actually placed in it
    Wanted: A town's life lines name the people actually placed there (its keepers, sellers and townsfolk by name or
      calling) rather than a founding's fixed atmosphere (split from CO-19, 29 November: CO-17's remainder after the
      trades' lexicon)
    Status: open (29 Nov)
    How: the founding's life lines drawn from the town's own people, as its trades already are
      (test/small/foundings-own-trades), held by test/named-held
    Sources: CO-19's remainder, 29 November (map-1129)
    When: M22-beta, Game

  Scenario: A talk's answer is no longer than it was, over what every first hour meets
    Spec: test/small/answer-length.test.ts
    In: the length of a talk's answer
    Test: is no longer, over what every first hour meets, than it was

  Scenario: Nothing seen is told in the dark, and a line written for the dark is heard or felt
    Spec: test/small/sight-in-the-dark.test.ts
    In: sight in the dark
    Test: writes every line told only in the dark as heard or felt, never seen

  Scenario: The barrow's first level is told by touch in the dark and by sight with a light
    Spec: test/features/world/the-barrow-in-the-dark.pin.test.ts
    In: World › The barrow in the dark
    Test: tells the first level by sight with a light, and by touch without one

  @OR-3130 @P2 @requirement
  Scenario: A narrative element declares the sense it reaches by, in Kyr where its words are
    Wanted: A narrative element declares the sense it reaches by (sight, sound, smell, touch, taste, beyond), in Kyr
      where its words are: `by <sense>` on an observation, a rule's words and a state, and `or by <sense>` variants,
      the first the company perceives told; `as sound` and `as felt` rewritten by a codemod as ambience by sound and by
      touch (doc/design/direction-2026-11-29-senses.md (archived: docs-prune-2026-12-28) §2-3) | the owner, 29 November
      ("sensory tagging of narrative
      elements")
    Status: open (29 Nov)
    How: the language lane's (Kyr.ohm, module.ts's Observation gains sense and variants); the barrow's tables then carry
      their variants room by room in place of today's `dark` words. Landed (lang-ir-1201): `Observe … by <sense>` on an
      observation (Senses, test/small/senses-told); remaining: a rule's words, a state, `or by` variants, the codemod
    When: M22-beta, Instruments

  @OR-3131 @P2 @requirement
  Scenario: The engine reads which senses the company has where it stands
    Wanted: The engine reads which senses the company has where it stands (sight lost to the dark and to blindness,
      sound to magical silence and deafness, beyond only with a capability), one reading beside PlayerView from the
      rules' own predicates, and tells only an element of a sense it has
      (doc/design/direction-2026-11-29-senses.md (archived: docs-prune-2026-12-28) §4)
    Status: open (29 Nov)
    How: a Senses reading; a fragment pin each for silence (a sound not told inside the Silence spell's area) and
      deafness, beside test/small/sight-in-the-dark
    When: M22-beta, Game

  @OR-3132 @P3 @direction
  Scenario: Not every place opens on what is seen
    Wanted: Not every place opens on what is seen: where a place's lead line has variants in several senses the company
      has, the one it leads with is chosen by the place's identity and the visit, weighted toward sight but not always
      it (doc/design/direction-2026-11-29-senses.md (archived: docs-prune-2026-12-28) §5)
    Status: open (29 Nov)
    How: after OR-3130 and OR-3131; a pin that a walk of ten places does not open on sight at every one
    When: M22-beta, Game

  @OR-3133 @P1 @requirement
  Scenario: The axe carried on through the corpus, by how often a line is read
    Wanted: The axe carried on through the corpus, by how often a line is read (the owner, 29 November: "we are way too
      wordy … take an axe to most existing prose and ruthlessly streamline it. Just the facts"): one fact a sentence,
      a talk's answer one or two sentences with the rest a further ask; the first hour's words read
      (scripts/quality: words), a talk's answer (answer, test/small/answer-length) and the first-hour ratchets lowered
      as each batch lands
    Status: open (29 Nov): the reference first hour, its origins, the voice tables and the town templates' longest
      answers cut (axe-1129); the wild, the works, the adventures and the goings-on are next
    How: batches by place or file, each proved to change no world state (the golden walk's and the first hour's
      digests; every assembled world's files, their prose masked)
    When: M22-beta, World

  Scenario: tells the first level by sight with a light, and by touch without one
    Spec: test/features/world/the-barrow-in-the-dark.pin.test.ts
    In: World › The barrow in the dark
    Test: tells the first level by sight with a light, and by touch without one

  Scenario: beholds the hall below the ledge only by a light
    Spec: test/features/world/the-barrow-in-the-dark.pin.test.ts
    In: World › The barrow in the dark
    Test: beholds the hall below the ledge only by a light

  @OR-4001 @P3 @direction
  Scenario: Show dice rolls, a setting
    Wanted: Show dice rolls, a setting (the owner, 20 November: "I'd prefer 'how it fell' to be a global settings option
      ('show dice rolls?' flag)… in general we should show the dice by default, but it can get very noisy/distracting
      from the prose"): on by default, a check's roll said as one plain line after what came of it in every client (the
      engine's roll as it is, never a click-to-reveal); off, the telling's prose alone. In place of ruling 1's "How it
      fell" disclosure (OR-20), under the owner's rule that nothing unfolds outside a fight
    Status: open (29 Nov)
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was OR-138
      (doc/architecture/record.md)
    When: re-heard, 29 Nov

  @OR-4570 @P1 @requirement
  Scenario: Every answer a talk shows held to three sentences, not only the first hour's tables
    Wanted: Every answer a talk shows held to three sentences, not only the first hour's tables: test/small/answer-length
      is now a hard limit (none past three, the mean 2.62), but it reads only the Says of data/origins, generation and
      voice; answers written by the engine (TownMatters, the region's writers), the adventures' talk and a Topic's
      later Says are not counted, and the trader whose answer scrolled the owner's page (Dayereth, a drawn town's) was
      not found among them | the owner's play, 30 November; play-1130
    Status: open (30 Nov)
    How: acceptance: the census widened to every answer a talk page can show (the engine's own lines and the
      adventures'), or a walk-based pin that no talk turn of the first minutes over the kept seeds shows past three
    When: M22-beta, Game

  @OR-4912 @P2 @requirement
  Scenario: A perception is told only where the character's perception reaches it
    Spec: test/small/perception-scanned.test.ts
    In: a perception scanned by the character's perception
    Test: tells a keen character more than a dull one, in the same place, and the same each time
    Status: closed (1 Dec, lang2-1201): `Observe … against <difficulty>` in Kyr; the company's watch projected as
      keenness(party) (ten and the Perception of its keenest one who can act, Checks.watch); LocalObservations.noticing
      tells a line only where the watch meets its difficulty, swung from -2 to 2 by the line's own identity (never a
      stream, nor the visit: the same character in the same place is told the same, a keener one more). The old woods'
      wallow: a dull warrior (watch 8) is told its mud and reek; a keen ranger (17) its bristles and its bed besides
    When: M22-beta, Instruments

  @OR-4913 @P2 @requirement
  Scenario: A sure perception is marked as sure
    Spec: test/small/perception-scanned.test.ts
    In: a perception scanned by the character's perception
    Test: names what the keen character is sure of, for every client to mark beside its words
    Status: closed (1 Dec, lang2-1201): a line the watch beats by five or more is sure (derived, never declared);
      the screen's observed row says so, the leaf names it (Leaf.sure), and Sure (src/presentation/sure.ts) is the one
      reading the page (Told.Sure, beside the setting's, place's and life's lines) and the terminal mark it by: a small
      still sign in the neutral ink. Its deep blue is OR-4916 (the colour grammar's three marks); the Spectrum's mark
      OR-4915
    When: M22-beta, Instruments

  @OR-4915 @P2 @requirement
  Scenario: The Spectrum marks a sure perception as the page and the terminal do
    Spec: test/small/perception-scanned.test.ts
    In: a perception scanned by the character's perception
    Test: names the sure lines in the engine's telling, which the Spectrum marks, and the terminal in deep blue
    Status: closed (1 Dec, lang3-1201): the engine's telling names each part's sure lines (ToldPart's sure, read once
      by Sure in SceneTold, from Leaf.sure), and the Spectrum draws its mark before exactly those lines (ZxLine.sure:
      a still half-cell of the machine's bright blue, its cyan being knowledge's), as the painted page now does from the
      same field; neither client reads the words for it. Seen at 1366×650 and 390×844 (scripts/contact-sheet-sure.ts:
      the keen ranger at s0's wallow)
    When: M22-beta, Game

  @OR-4916 @P2 @direction
  Scenario: A sure perception's mark takes the owner's deep blue
    Spec: test/small/colour-grammar.test.ts
    In: the colour grammar
    Test: draws a shade only as the sure mark, beside the line and never on its words
    Status: closed (1 Dec, lang3-1201), on the owner's sanction (1 December: "some things will be 'deep' blue — a
      sure thing … we should consider getting specific about color shades as well as hues"): the Atlas's fourth mark.
      A shade, not a sixth tone: data/rules/atlas.mercy's `Shade deep_blue tone blue marks "sure"` (51, 102, 230), the
      page's --shade-deep-blue, the terminal's true colour (TerminalColour.shaded; test/small/terminal-colour holds the
      three equal). The page draws it as a small still square in the margin (.sure-mark), the Spectrum as a half-cell;
      the words keep every line's ink. The colour grammar admits exactly that mark: a shade drawn by no other rule, the
      mark's rules a box and a ground and nothing of words. On a phone the painted page tells a place at rest by its
      first line, so the wallow's sure lines are not told there at all (OR-2820, seen again)
    When: M22-beta, Game

  @OR-4914 @P2 @requirement
  Scenario: Speech is rendered verbatim by every client
    Spec: test/small/speech-verbatim.test.ts
    In: speech, verbatim in every client
    Test: is told whole where the life of the place is someone's words, by the page, the terminal and the Spectrum
    Status: closed (1 Dec, lang2-1201): the page and the Spectrum draw the engine's told parts (SceneTold), whose
      life was cut to its first sentence: where that line was someone's doing and then their words, the words were
      dropped ("Hale looks up from his nets." of "… ‘Mind the ford. It took my brother.’"), while the terminal, drawing
      the glance, told it whole. A life that holds quoted words is told whole (SpeechTurns.spans). A talk's answer was
      already one text in all three (ToldLines keeps speech whole; the Spectrum straightens the curled marks for its
      8×8 face, the words the same). Kept, and named: a speaker's turn is still cut between sentences past three things
      and owed (SpeechTurns, OR-2500: nothing said is lost), and an answer asked again is "The same answer as before."
      (TalkLines.again, BL-09), in every client alike
    When: M22-beta, Instruments

  Scenario: A row's subtitle never repeats its words, over every row of the census walks
    Spec: test/thread-census.test.ts
    In: the words under a row across the walks
    Test: say its words again no more often than the ratchet keeps

  Scenario: A row's intent is never cut past meaning, and what is cut is said beyond it, never its words again
    Spec: test/small/row-depths.test.ts
    In: a row's intent
    Test: is never cut past meaning: a saying keeps every word, and what is left ends on what the act is done to (the owner, 30 November, night: "'Say you have come' — well, okay?")

  Scenario: No question-word outside a literal question in the first hour's labels
    Spec: test/small/label-lint.test.ts
    In: a row's words
    Test: hold no question-word outside a question in what every first hour meets

  @OR-4790 @P2 @requirement
  Scenario: The rest of the corpus's labels said plainly, without a question-word outside a literal question
    Wanted: The rest of the corpus's labels said plainly: 652 labels under data/ (the adventures, the goings-on, the
      situations) still carry a question-word outside a literal question ("Tell Mardle how …", "Show him what you
      carry"), held by test/small/label-lint's ratchet; the first hour's are none | the owner's play, 30 November,
      night: "We should avoid this quasi-mysterious circumlocutory style"; prose-1130
    Status: open (30 Nov)
    How: acceptance: the ratchet lowered by each adventure's batch, each label rewritten to the specific thing (the
      plant's name, the place's name), its specs' labels moved with it
    When: M22-beta, World

  @OR-4791 @P2 @requirement
  Scenario: A gold or blue row's why says why in a few words, not the whole aim again
    Wanted: A gold or blue row's why says why in a few words, not the whole aim again: a row toward the followed aim
      says under it "Your aim: <the aim's whole text>", and a lead "To learn: an aim you hold: <its whole text>"
      (GroundRules.aim, heldFor, learnt), the aim's words already shown on the page; seen in the subtitle census
      (45 of its first 116 readings, before RowDepth.repeats weighed meaning) | the owner's play, 30 November,
      night: "we should never repeat ourselves onscreen"; prose-1130
    Status: open (30 Nov)
    How: acceptance: the why names the aim's next step or its place in a few words ("Your aim: the barrow"), held by
      a census that no why holds more than a line, nor most of the aim's words shown on the same page
    When: M22-beta, Game

  @OR-4919 @P3 @requirement
  Scenario: A transition names the senses it is perceived by, and what is told of an act is filtered by them
    Spec: packages/kyr-lang/test/transition-perceived.test.ts
    In: a transition perceived by its senses
    Test: is told by the senses the company has: in the dark the counterweight heard, the silent door not
    Status: closed (1 Dec, lang3-1201): the transition IR carries perception, its smallest form: a Transition may say
      the senses its happening reaches whoever is by (perceived; none said, seen, as a line with no sense is), its
      event names them (TransitionEvent.senses), and Transitions.told keeps the events the company's senses where it
      stands reach, by the one reading a place's lines are told by (Senses.had: in the dark, all but sight)
    When: M22-beta, Instruments

  @OR-4920 @P3 @requirement
  Scenario: What is told after an act is filtered by the senses its transition is perceived by, on the host's path
    Spec: test/small/act-perceived.test.ts
    In: an act perceived by its senses
    Test: in the dark tells the bell heard and not the shutter seen; by a light, both
    Status: closed (1 Dec, lang4-1201): an Action says the senses what comes of it reaches the company by (`Perceived
      by sound and touch.`; Operator.perceived), its transition carries them (Transitions.ofOperator, operator), and
      the host tells its Result only where the company has one of them as it stands after the act (ActionParts.told
      by Senses.reach, the dark Interruption.dark's benighted), for the page, the terminal and the Spectrum alike. An
      act that says none is told as it always was (the doer knows what it did), in the IR as on the host. The dark's
      own act, Listen at, is written heard and felt, and told in the dark in every client
    When: M22-beta, Instruments

  Scenario: whoever is met on the opening's road is told as prose, no likeness set in the narration
    Spec: test/small/opening-meeting-prose.test.ts
    In: the opening's meeting
    Test: is drawn on the painted page as prose and its answers, no portrait or name set over it

  @OR-11152 @P2 @defect
  Scenario: What came of the answer on the road leaves the way on in view
    Spec: test/small/opening-meeting-prose.test.ts
    In: the opening's meeting
    Test: told out: of a fight it came to, what the world says of it alone; of anything else, its own telling
    Status: closed (28 Dec): after the fight with the robbers on the road the page told every blow again, a paragraph each,
      and its one row stood 739 px down in a window of 650 (the browser lane's painted hour, on whichever new life drew
      the robbers); the engine now says which lines tell it, for both clients (OpeningQuestion.came)

  @OR-6082 @P3 @direction
  Scenario: The story's prism, the one exception to the Atlas's colours
    Wanted: The story's prism, the one exception to the Atlas's colours: a still, low-chroma hue circle on a legend's
      glyph, a story-made thing's and a story point held, never on a row's indicator or a word; the colour-grammar
      spec taught its one token | the perk design, 1 December
      (doc/design/direction-2026-12-01-perks.md (archived: docs-prune-2026-12-28))
    Status: open (1 Dec)
    How: a direction, with OR-6079
    When: gamma, Game


  Scenario: is never told empty: the first scene after the opening tells the rest of a line whose first sentence the opening told (OR-6602)
    Spec: test/small/scene-never-empty.test.ts
    In: the first scene after the opening
    Test: tells the rest of a line whose first sentence the opening told, never that sentence again

  Scenario: is never told empty: its own line where the opening told all of its telling (OR-6602)
    Spec: test/small/scene-never-empty.test.ts
    In: the first scene after the opening
    Test: is never told empty: its own line where the opening told all of its telling

  @OR-7950 @P1 @requirement
  Scenario: Each teleplay's spoken share held by a rising ratchet
    Wanted: The spoken share of each opening's and loop's teleplay (spoken lines over all lines) kept as a ratchet
      that only rises, from the oubliette's 17% and the home loop's 13% | the owner, 6 December (the radio test)
      Archaeology (21 Dec, K06): the ratchet one measure among several: runs compared by listening, for melodrama,
      specificity, pacing, stakes, exposition, personality and emotional variety, so that a run mechanically sound and
      artistically lifeless is recognised | the owner's archaeology, 21 December (asks/2026-12-16-archaeology.md,
      K06).
    Status: open (7 Dec)
    When: M22-beta, Game

  @OR-13492 @P2 @requirement
  Scenario: A play is retold by somebody who was not there, and the tale is read for its beats
    Wanted: A life played by itself, by the gold or looking about, is told in some 300 words by a teller who has its record
      alone and invents nothing, and a second reader says which of eight beats stand in the tale; from a life begun to
      its reading in under ten minutes, so that a change to a story can be read the same hour | the owner, 29 December
      (asks/2026-12-29-the-tale-told-after.md, DR-545)
    How: scripts/teleplay.ts plays and writes the life; the teller's brief and the reader's stand beside the blind plays'
      (cold/briefs/teller.md, tale-reader.md), and how it is run and kept is cold/tales/README.md
    Status: open (29 Dec): the briefs are written; no life has yet been told and read by two who do not know the game
    When: M22-beta, Game

  @OR-14124 @P2 @defect
  Scenario: The great wheel under a village is told by what it does to the well
    Wanted: The pump of the cisterns was told by its rods and its noise only, and its meaning for the village was first
      said by Hadrian, fifteen turns on | the blind play wanderer-c, turns 57, 58 and 73, 31 December
    Spec: test/village-wronged.test.ts
    In: the wrong under the village
    Test: is known in the great wheel, whether it pumps or stands
    Status: closed (31 Dec, telling-1231): the waterworks' `wrong` has its own words for the wheel, pumping and idle
    When: M22-beta, World

  @OR-13493 @P2 @requirement
  Scenario: The tales told of the village's first evening have the beats of a tale
    Wanted: The tales of four lives read for the eight beats, what each lacks counted, and the beat most often lacking given
      by an event of the world, its proof the next four tales; and no two of the four the same tale | the owner,
      29 December (asks/2026-12-29-the-tale-told-after.md, DR-545)
    How: the first tale has two beats of the eight (cold/tales/2026-12-29-cleric.md). The waterworks first: its springs,
      its sluice and the Wardens' warning are simulated already, and nobody above ground is told to care. The valley's
      water seen to be wrong in the first minutes, asked for by somebody once the crypt is quiet, named by the aim, its
      price said at the last gate, and known at the well; then the other kinds of deep place, each by lines of its own
      file. The waterworks is done (OR-13507), the barrow (OR-13509) and the mine (OR-13546). A wrong for
      each of the others, seen on the green as plainly as a dry well: the Stone-Singers' halls, the church bell is rung and makes no sound, and no dog barks; the mint, every
      coin in the village has gone smooth on both sides, and the trader weighs them. Each errand is to go
      by the greatest sight of its place, as the key's goes by the ledge over the hall
    Status: open (29 Dec): the waterworks' tales are told again (cold/tales/2026-12-29-dry-well.md), and the
      barrow's (cold/tales/2026-12-29-headstones-s0.md): four beats of eight, and six once two speeches were reworded; the
      mine's (cold/tales/2026-12-29-dead-mans-tag-s6.md) have six and five
    When: M22-beta, Game

  @OR-13507 @P2 @requirement
  Scenario: The cisterns under a village have dried its well, and what is done below is known at home
    Wanted: The first tale's five steps for the waterworks: the wrong seen above ground, asked for by one person once the
      crypt is quiet, named by the aim, its price said before it is paid, and home changed by it | the owner, 29 December
      (asks/2026-12-29-the-tale-told-after.md, DR-545)
    Spec: test/village-wronged.test.ts
    In: the wrong under the village
    Test: is seen on the green, and somebody there says since when
    Test: is asked for once, by whoever keeps the church, when the crypt is quiet, and no sooner
    Test: is the aim of whoever is asked: the thing, the works, and the well
    Test: is met from below by whoever goes straight on through the vault, and leads to the same thing
    Test: is turned back by the key and nothing else, which also opens the way up
    Test: is warned of at the last gate in plain letters, before the plate can be pulled, and once
    Test: comes home to the well as the two gates were left
    Test: says at the sluice what turning it down the race again would cost
    Status: closed (29 Dec, deep-wrong-1229): under a village the master sluice stands locked open, by a party that went
      down at harvest and did not come up. The well is what the sluice and the last gate make it: dry, full, full of
      something that looks up, or good water. The words are the `wrong` of the waterworks' own file, and the events
      data/generation/deep/mechanisms.kyrt's (DeepWrong), which another deep place's file can fill
    When: M22-beta, Game

  @OR-13508 @P2 @requirement
  Scenario: Somebody in the first hour greets a life by its calling
    Wanted: A life's calling is said to its face by somebody in the first village, unasked, before its first descent, so
      that a record of the life says who it is of | three tellers of three (cold/tales/2026-12-29-dry-well.md), each given
      a cleric's record, called him "a traveller": the record never says that he is a cleric
    How: whoever keeps the village's house looks a stranger over by their calling (town/woods.kyrt, firstLook), and only
      once addressed; whoever keeps the church of a cleric's own god says nothing of it. What a life is like otherwise is
      the pages' and creation's (OR-13513)
    Spec: test/calling-hailed.test.ts
    In: a life greeted by its calling
    Test: is called over by whoever keeps the church as what it is, each calling in words of its own
    Test: is called over once, of two who set out together
    Test: is called over without it, of a calling nobody here has a word for
    Status: closed (29 Dec, greeted-1229): the priest's first call, which every life hears on the green, begins with what
      they are ("A cleric! You will know the words."). A cleric's life at Streamvillage,
      played and told blind again, begins "A cleric came over the hills". A house's heir is called over without a word
      for it, and who a life is besides its calling is still OR-13513's
    When: M22-beta, Game

  @OR-13509 @P2 @requirement
  Scenario: The barrow under a village has turned its headstones, and what the deep did to a traveller is seen at home
    Wanted: The five steps for the barrow by the door the waterworks has (OR-13507); two things met on the way down that
      matter at the last gate; and somebody at home who sees what the deep did to one of the company, once, by how it is
      with them | the owner, 29 December (asks/2026-12-29-the-tale-told-after.md, DR-545)
    Spec: test/barrow-wronged.test.ts
    In: the wrong under the village, by the barrow
    Test: is seen on the green, and is in the world by an empty hand
    Test: comes home to the headstones right, and is told so once
    Test: comes home to the headstones ill, and is told so once
    Test: comes home to the headstones healed, and is told so once
    Test: comes home without the horn to headstones still turned, and is told so once
    Test: is mended by the horn, which stays in the hand it is laid in
    Test: says beforehand what taking the horn out again would cost, and it costs that
    Test: has the one left behind say what was done, and what to carry to the last gate
    Test: keeps the king's men behind the last gate for whoever brings the jar to it, and for nobody else
    Test: lets the horn break the last gate, for a company with nothing else to
    Test: has somebody at home see what the deep did to one of the company, once, and tells nobody of it below
    Test: leaves the hair of whoever has the jar beside them as it was, and that is seen at home too
    Test: has them see one sorely hurt, or one who did not come back, before the hair of whoever is whole
    Status: closed (29 Dec, barrow-wrong-1229): the king's horn is gone from the stone hand that held it, and the dead of
      the village lie awake until it is back. What a wrong's fields had lacked for it, the rest will want: works of its own
      where the deep place has none (works.made), signs named for no one village's trouble, a thing that is laid down and
      leaves the company, what the one left behind tells (told), what brought to the seal keeps those behind it in (held),
      and what the thing does to whoever has it (changed)
    When: M22-beta, Game

  @OR-13546 @P2 @requirement
  Scenario: The dead of the mine under a village are a man short, and the crack over them is wider each morning
    Wanted: The five steps for the Delvers' mine by the door the waterworks and the barrow have (OR-13507, OR-13509), all
      in its own file, with a sign of the dead's own that is told of on the way down, opens the last gate, and is heard at
      home | the owner, 29 December (asks/2026-12-29-the-tale-told-after.md, DR-545)
    Spec: test/mine-wronged.test.ts
    In: the wrong under the village, by the mine
    Test: is seen on the green, and is in the world by an empty hook
    Test: comes home to the crack right, and is told so once
    Test: comes home to the crack ill, and is told so once
    Test: comes home to the crack healed, and is told so once
    Test: comes home without the tag to the digging still going on, and is told so once
    Test: says beforehand what taking a tag off again would cost, and it costs that
    Test: has the one left behind say how the dead rap, and what to look for under the wall
    Test: has a hand rap back as the tag is taken, and says so there, once
    Test: has the wall taken down from below by that rapping, for whoever has the tag and for nobody else
    Test: has somebody at home hear it from whoever had the tag, once
    Status: closed (29 Dec, mine-wrong-1229): a party took one dead miner's tag off its hook, and the rest are a man
      short, digging up under the green for another. It wanted one field that the barrow's
      had not: what is seen as the thing is taken (changed.begun)
    When: M22-beta, Game

  @OR-13548 @P1 @requirement
  Scenario: A company that sends the crypt's beast off, or steals past it, is still told of the village's wrong
    Wanted: whoever keeps the church asked it only of a company that had killed the beast; one that drove it off was thanked
      by nobody, and one that stole past it had no aim left. Led by the page, a thief bought and sold at the gate for a
      hundred presses | a life played for its tale, 29 December
    Spec: test/village-wronged.test.ts
    In: the wrong under the village
    Test: is asked for as well of a company that sent the beast off and did not kill it
    Test: is the aim of a company that stole past the beast to the vault, who has nobody to thank it
    Status: closed (29 Dec, mine-wrong-1229): in every village with a wrong, the barrow's and the cisterns' among them
    When: M22-beta, Game

  @OR-13549 @P2 @requirement
  Scenario: The knock at the wall is answered by choice
    Wanted: as the dead miner's tag is taken, a hand raps back, and nobody chose it. A reader of the tale missed "somebody
      at that wall with a choice: to answer or keep still, knowing what answering meant" | cold/tales/2026-12-29-dead-mans-tag-s6.md
    Status: open (29 Dec)
    How: the knock is heard as the tag is taken, and two acts stand there: answer it, by which the wall is taken down from
      below and the hand goes on tapping at home; or keep still, by which neither is so. The delver's warning is met before
      the wall by whoever goes by the shaft bottom, and by whoever goes by the winze only after
    When: M22-beta, Game

  @OR-13494 @P3 @requirement
  Scenario: Tethys told afterwards is a raygun radio play of the forties
    Wanted: Each setting has a model of its own for its last artifacts; Tethys's teleplay is heard as a gothic of rayguns
      from the wireless of the 1940s, and its tale is another than Westernesse's | the owner, 29 December
      (asks/2026-12-29-the-tale-told-after.md, DR-545)
    Status: open (29 Dec): after Westernesse's own
    When: M22-gamma, World

  @OR-8137
  Scenario: Kyrie TV, slice 1: an autoplay life watched as an illustrated serial
    Spec: test/small/tv-heard.test.ts
    In: a Kyrie TV line as it is heard
    Test: stages the place, the player's part and each speaker's own words
    Wanted: An autoplay life through the oubliette and the first town played from its typed trace as an illustrated serial:
      paintings, portraits, speakers' lines, the consequences told (OR-8131), the browser's speech synthesis to begin;
      its raw trace and dialogue-only script kept beside it; meant to show the deficiencies, not to wait for them | the
      owner, 9 December (asks/2026-12-09-campaign-structure-2.md (archived: docs-decisions-2026-12-28);
      doc/design/assessment-2026-12-09-campaign-structure.md (archived: docs-prune-2026-12-28), addendum)
      Archaeology (21 Dec, K01): a trace is not a drama: the authoritative event trace kept apart from choosing
      scenes, finding transitions, staging participants and writing the dialogue that expresses their intentions | the
      owner's archaeology, 21 December (asks/2026-12-16-archaeology.md, K01).
    Status: closed (28 Dec): `bun scripts/teleplay.ts --curious 14 --world kite --as human/warrior/Oswin --out <dir/name>`
      plays a life through its first town and writes its three scripts and its episode, which the game's own player shows (DR-393): paintings,
      portraits, each speaker's lines, the browser's voice (scripts/tv/stage.html; DR-392).

  @OR-11092
  Scenario: An episode of the serial put on from the title's corner, staged by the engine for both clients
    Spec: test/small/serial-stage.test.ts
    In: the serial on the set
    Test: stands whoever speaks in the place, the other across from them, a third in place of who spoke longer ago

  Scenario: The serial's marks while it plays, and its two rows at its end
    Spec: test/small/serial-stage.test.ts
    In: the serial on the set
    Test: is the title's own mark, and a page of marks while it plays and two rows at its end

  @OR-11093
  Scenario: Westernesse on the set over the bar in Tethys, put on by the act that watches it
    Spec: test/small/serial-stage.test.ts
    In: the serial on the set
    Test: is put on by the act that watches it in Tethys, and by no other

  Scenario: Nobody is spoken of before it has been said who they are
    Spec: test/small/heard-lint.test.ts
    In: what the ear cannot follow
    Test: is in no opening, whichever way a life begins

  @OR-11197
  Scenario: An episode of the TV is one story, and can be followed by listening
    Spec: test/small/tv-heard.test.ts
    In: a Kyrie TV line as it is heard
    Test: keeps one story's acts and tellings, the way in, the way of its aim and the places it passes
    Wanted: An episode opens on its trouble and ends when that is settled. What the player asks and does is said, so that
      an answer has its question ("The lock clicks open" had come from nowhere); a scene that belongs to another story is
      left out; a telling longer than two sentences is heard two at a time. Nothing is made up. Acceptance: somebody who
      only hears the episode can say afterwards who was in it, what was wrong and what was done | the owner, 24 December
      (asks/2026-12-24-tv-shows-the-prose.md): "the big thing is just incoherence"
    Status: closed (24 Dec, heard-1224): `bun scripts/teleplay.ts --story fever 60 --world kite --as human/warrior/Oswin
      --out <dir/name>` plays one story of a life from its trouble to its end, and keeps of it what the engine's own ids
      say is that story's (TvStory); what the player does is said before what comes of it (TvEpisode.did). The first
      episode is recorded again. A listener who had heard nothing else of the game said who was in it, what was wrong,
      what was done and how it ended; what puzzled them was mended in the fever's own lines

  Scenario: A telling of the TV is heard two sentences at a time, the same on both clients
    Spec: test/small/serial-stage.test.ts
    In: the serial on the set
    Test: is heard two sentences at a time, whoever speaks standing for all of them, and no speech left open

  @OR-8138 @P2 @requirement
  Scenario: A day's reckoning told at rest
    Wanted: When the company sleeps, one short paragraph in the game's voice sums up the day from its typed consequences (OR-8131):
      what was gained and spent, what was beaten, who joined or parted, and what waits on the morrow (a deadline met or
      not); the session's end-of-chapter beat, durable in history, the same on every client | the lead's proposal, taken by the owner, 9 December (asks/2026-12-09-low-hanging.md (archived: docs-decisions-2026-12-28))
    Status: open (9 Dec)

  @OR-11252 @P1 @requirement
  Scenario: What an act came to is one quiet line that fades, a level gained among it
    Spec: test/small/toasts.test.ts
    In: what an act came to
    Test: moves nothing and fades: plain words in the painting's corner, no band behind them, and gone of itself
    Wanted: "Some slight, very simple, fading toast somewhere just to say things like 'You've gained a level' and drain
      off some pressure from the main narratological element" | the owner, 24 December
      (asks/2026-12-24-resting-scene.md; DR-409)
    Status: closed (24 Dec): the engine's toasts at the top of the window in a place and a talk (ToastLine), gone after
      six seconds, a level said as "You've gained level 2"; the Spectrum's and the terminal's line as they were. Moved on
      25 December to the painting's empty corner, with no band behind it (OR-11370)
    How: the engine's toasts (Leaf.toasts) drawn in one place clear of every other word at 1280 and 390, neutral, there
      some seconds and faded, nothing moved by its coming or going; a level gained and a note taken told there and not
      in the telling nor the head; read by a screen reader once; the Spectrum's and the terminal's the same line
    When: M22-beta, Game

  @OR-9681 @P2 @requirement
  Scenario: Toasts derived from typed command results, never moving the rows or asking acknowledgment
    Spec: test/small/toasts.test.ts
    In: what an act came to
    Test: is said once an act over one walk: coin spent, a check rolled, a fact learnt, a thing taken
    Wanted: "Separate fictional speech and narration from mechanical reporting. A resource transaction should produce an
      authoritative typed result that can be presented as a restrained, ephemeral indication. Authors should not have to
      narrate routine mechanical consequences manually." A minimal vocabulary of toasts derived from what a command
      actually did (its receipt): resources, acquisitions, checks, knowledge, relationships, conditions and growth. A
      toast never moves the action rows and never asks to be acknowledged; durable knowledge and consequential state
      stay reachable apart from it (the journal, the sheet). Narration is left to the fiction: an author writes no "you
      pay 3 coin". Acceptance: a coin spent, a thing taken, a check rolled and a fact learnt in one walk each produce
      one toast from the receipt alone, the same on every client, no author line naming the mechanic; the rows'
      positions unmoved (OR-9680) | the owner, 23 December (asks/2026-12-17-design-threads.md)
    Status: closed (28 Dec, toasts-1228): one derivation and one wording for every client from the closed result (Toasts,
      Leaf.toasts), merged by kind, a journey's legs together; a bracketed line in the terminal and the runner, a line
      kept in the page's head (in a talk, over the replies) and one over the Spectrum's rows, no row moved by it
      (test/toasts-still-browser). Decided (the lead, 28 December): a thing taken has no toast where the telling's own
      line says it ("You take a bone comb."), since nothing shown is said twice; the line stays. Relationships last
      (test/small/regard-toasts): a person's standing with the company, or their gratitude, moved in the world is a
      consequence of the act's (RegardConsequences), of whoever the company could see think it, and one toast says who
      and which way ("Samwise thinks better of you"). An adventure's own measures of regard are OR-10580
    How: the session's receipt (Receipt, OR-7634) typed by kind, one derivation for every client; OR-5140's lesson kept
      (a notice is not narration): nothing fades in as if it were the story; no Atlas colour on a toast (text is just
      text)
    When: M22-beta, Game

  @OR-12269 @P2 @defect
  Scenario: What calls for the player is told before what the Book noted by the way
    Wanted: At 1280 by 800 the first job's call stopped at "calls you over from the", above PGDN, while three lines of
      "In the Book: Grovewatch grew up where the land was good" stood whole under it | returner-v3-3, P25 and photograph
      005, 29 December
    Spec: test/small/toasts.test.ts
    In: every client
    Test: tells what the Book noted by the way after all else, where a client has one column for both
    Status: closed (29 Dec, doubles-1229): in the Spectrum the Book's note is the telling's last line, in the dim ink, and
      over the rows stands only what the act came to (Toasts.parted); on the painted page it is in the painting's corner,
      over nothing, as it was
    When: M22-beta, Game

  @OR-10066 @P1 @requirement
  Scenario: What an act's telling says is held to what the act did, at every turn of the cheap walkers
    Spec: test/small/told-contract.test.ts
    In: a change of note
    Test: is told by the line made from what covers it, never by words alike
    Wanted: The telling's contract (test/support/told-contract.ts), checked at every turn of the golden walks, the
      gold's HonestPlayer walk and GoldRounds' lives: untold, each change of note in the act's delta (coin, what is
      carried, a person's place or life, what the company can know) told by a line made from what covers it (each line
      carries its source: the act's words, a rule's, an observation's: ExchangeLine.source), or silent by a declared
      rule (heard lately, a naming, a note in the journal); false, no one drawn here whom the world has elsewhere, or
      standing whom it has dead; lie, a row's promise against its act by value (a thing taken not carried, given and
      still carried, a cost the purse did not pay, a bout with a death or fought past its first fall, a fight forecast
      won and lost). Each breach names the act, the change and the telling; the experience gate holds their count
      (told), only to fall | the lead, 25 December (cold runs careful-reader v3-1 and v3-2: telling that disagreed with
      the act)
    Status: closed (25 Dec, told-1225): the contract and its ratchet (told, held at 0); its first readings OR-10067
      and OR-10068, both mended
    When: M22-beta, Instruments

  @OR-10069 @P2 @requirement
  Scenario: The telling's contract reaches what the cold runs found that it does not yet read
    Wanted: The contract (OR-10066) extended to what careful-reader v3 found beyond its reach: the opening's own
      changes before the first act (the gear the captors took, told only at P47: #4); a line of speech's claim against
      the world (Wenna's "I'm coming", and she did not: #15); an aim's words against what the company holds ("three
      matches" with two: #9); a debt in the purse's aim told when it is incurred, by whom and why (#8); and a forecast's
      odds read over the fights the walks fight, not one fight's end (a "likely" lost once is chance; a forecast that
      loses more often than it says is the lie: #17) | the lead, 25 December
    Status: open (25 Dec) · #17, the forecast's odds over the walks' fights, met by OR-10230 (forecast-1226): no band
      lost more often than its words say over 153 fights; the rest open
    When: M22-beta, Instruments

  @OR-10210 @P1 @requirement
  Scenario: A fight's lines and its summary are told from what the fight changed
    Wanted: Each blow's line, a round's log and a fight's summary rendered from the command's structured delta
      (OR-9505, OR-9912, OR-9913), never composed apart and compared after: a blow told is a change of hit points or
      a miss; a summary's "without a wound" is false while a wound is in the delta; a heal, a level, a ration eaten
      in the delta told by construction; a shown log is append-only | the owner, 26 December
      (asks/2026-12-18-structure.md, family 1; impatient-presser v3-1 P17, P42, P125, P134, P141)
    Spec: test/small/blow-record.test.ts
    In: each blow told from its record
    Test: finds each fighter as the blow before left them, and says only what its record holds
    Status: closed (26 Dec, blows-1226): its first step, the body's changes told from the delta, is OR-10240's; the
      fight's own: one record per blow, harm and mending (BlowRecords: who, whom, landed, rolled, applied, hit points
      before and after, mended, fell, and the number its line says by BP-02), built once from the battle's events;
      each blow's line, its fall, a mending's "recovers N" (a second wind told where it happens, with its amount),
      what the exchange marks struck and the fight's sum (FightChange) all rendered from it (CombatTelling), so that a
      line cannot say a number no record holds. A fight that falls on the company as another ends in the same command
      (Engagement.next) goes on from that one's telling (Battle.after): its rounds counted on, the earlier fight's last
      blows among its exchanges, for the page (CombatModel), the terminal and the runner (impatient-presser-v3-2,
      P143-P153: the round went back from two to one, reproduced headless in test/small/fight-told-across, 7 to 1);
      a phone's fresh lines say a round's head between two lines a round apart (RoundsTold.fresh, P30-P31). The
      contract holds each blow per blow (test/support/blow-contract.ts, read by ToldContract.event): 24 seeded fights
      of every calling, 300 and more blows, none found otherwise than the blow before left it; a long fight's 149
      frames never rewritten (FightRecord.rewritten held at none). Split: OR-10250 (the second fight's own onset on
      the fight page), OR-10251 (the dice log read from the record)
    When: M22-beta, Instruments

  @OR-10250 @P2 @requirement
  Scenario: A fight met after another in the same command opens on its own onset
    Wanted: The fight page's opening for a fight that falls on the company as another ends (Engagement.next) is its
      own onset ("The blasting charge goes off", "The barrow-thane comes at you"), told between the two fights'
      exchanges as the flow tells it after (prelude.onsets), not the first fight's opening kept for the command ("You
      fall on the slump." over the blasting charge's fight) | split from OR-10210 (blows-1226; impatient-presser-v3-2,
      P147), 26 December
    Spec: test/small/fight-told-across.test.ts
    In: a fight that falls on the company as another ends
    Test: goes on from its telling: grown at its end, its round never going back
    Status: closed (r5). The thane's arrival is spoken once between the king's last exchanges and the
      thane's first. The live fight carries the same arrival words as the completed command. The rendered
      walk at 1280 and 390 shows both opponents in sequence (contact sheets, run 50875713754).
    When: M22-beta, Instruments

  @OR-10251 @P3 @requirement
  Scenario: A fight's dice log is read from its blows' record
    Wanted: The dice behind each blow (CombatScreen.log by CombatModel.said, the chronicle's CombatPresenter.damage and
      healed) rendered from the fight's BlowRecords, as its lines are, never composed apart from the events: one
      reading of what each blow rolled, did and left | split from OR-10210 (blows-1226), 26 December
    Status: open (26 Dec)
    When: M22-beta, Instruments

  @OR-10240 @P1 @requirement
  Scenario: What a command did to the company's bodies is told from its delta
    Wanted: OR-10210's first step: experience gained or spent, mana, a level earned and waiting, a ration eaten and
      coin spent, each read from the command's delta (CreatureDelta, OR-10221; the world's counts, OR-9912) and told
      by construction, never by a comparison of its own; and the telling's contract reads each from the delta in
      general, so that an experience, mana or coin change with no line is untold | split from OR-10210 (delta2-1226),
      26 December
    Spec: test/small/body-told-from-delta.test.ts
    In: the body told from the command's delta
    Test: tells a level earned in a fight where it is earned, its experience covered by its gain
    Status: closed (26 Dec, delta2-1226): a command's part reads its company's experience and mana from its delta
      of the creatures (BodyConsequences, among the act's consequences: experience and mana, by creature and
      amount, covered where the part's own gains tell them whole or, mana spent, a fight they cast in; else told by
      the engine as an update, "You gain 40 experience.", "Wenna spends 3 mana (4 left)."), and a level earned by the
      experience gained, its threshold crossed (level-ready), told in the flow where it is earned (ToldBodies: "You
      are ready for level 4, taken at the next sheltered rest."), in place of the grant's own comparison of before
      and after (FieldUse.grant, OR-10183, no longer says it). A ration eaten and coin spent were read from the
      world's delta already (ActConsequences, OR-9912, OR-10184). The telling's contract reads each from the delta
      (test/support/body-contract.ts, called from ToldContract.turn in place of ToldFight's snapshots): each of the
      company's experience or mana moved has its consequence and a line that carries it or the part's events that
      cover it; a level earned is said in the flow; the coin the purses moved (creatureGold) is the coin its count
      was told to move. The spec's second case breaks each and the contract names it. The census's three gold lives,
      eighty moves each, read no breach under it
    When: M22-beta, Instruments

  @OR-13195 @P3 @defect
  Scenario: Why a forecast changed names one who has left by their name
    Wanted: "Now that region__s1_ud_waiting_person is gone and you are armed otherwise, …" was said to s4's thief at her
      forty-fourth press, of Carric Amakiir, who had left her | s4's led life, 28 December
    Spec: test/small/forecast-cause.test.ts
    In: why a forecast changed
    Test: names one who has left the company since
    Status: closed (28 Dec, crypt-2): the names of whoever stood in the last reckoning are kept with it, and arms are
      said to be other only where the company is the same
    When: M22-beta, Instruments

  @OR-10211 @P1 @requirement
  Scenario: One fact, one reckoning, read by every surface
    Spec: test/features/conflict/fights-foretold.pin.test.ts
    In: Conflict › One fact, one reckoning
    Test: says why a band's forecast changed, on every surface that names them, from one reckoning
    Sources: the owner, 26 December (asks/2026-12-18-structure.md, family 2); impatient-presser v3-1 P34-P84, P54-P62,
      P72; impatient-presser v3-2 P33/P45-P46, P46/P78/P121, P76-P77, P85/P116; careful-reader v3-6 P30, P50-P76
    Status: closed (26 Dec, reckon-1226). One reckoning per band, keyed by what it depends on (DangerSense: the row,
      the glance's "A fight:", the banner's reading (there) and the gold's (beyond) read one forecast; a failed word
      that comes to a fight now reads the band falling on the company, assault, the fight it begins). A forecast that
      changes says why, from the change in what it stands on (ForecastCause: the light, who stands, hurt or mended,
      under what, seasoned or armed otherwise, the band's own): "Now that Wenna Hale is down and you are hurt, they
      are more than you can take." "Nothing more … is open" is never said beside a way open into a room unvisited
      (AimAside.spent). The told walk holds both (test/support/reckoned-contract.ts, from ToldContract.turn): a
      forecast changed with no cause (untold), the banner beside a way on (false), counted in the gate's told measure.
      Morrow's yard bout, won 79 in 100 by the game's tactics and 74 by plain blows, was told "likely": a word that
      turns on a line the fights played to the most still sit across is said by its doubt's worse side
      (ReckonSample.doubt; test/forecast-yard.test.ts, the calibration's plain blows). The armour class is one
      reckoning (Fighting.armorParts) for the sheet, the character page and the fight, and the sheet says what it is
      made of (test/small/armour-class-one.test.ts: ring mail is 5 on Tam and 3 on Laucian, Dexterity 2 and 3 and an
      elf's agility); "a common foe needs 14" beside armour class 6 is the die the fight rolls. A fight's cost that
      felled one and lifted them says so ("felled, and came round": careful-reader v3-6, P76). The healer a shrine's
      banner did not know is BannerClaims' (OR-10190)
    When: M22-beta, Instruments

  @OR-10260 @P2 @requirement
  Scenario: A forecast's trials are seeded by what its fight reads, and no more
    Wanted: The forecast's random identity (DangerSense.setup's seed) names each fighter's conditions whole, so a
      torch put out and a candle lit (torchlit, candlelit) reseeds every trial: the spring's goblin chief beyond the
      crossing went from "you could fall" to "should beat" on that alone (fights-foretold.pin), now told "Now that you go
      by candlelight", true of the key but a change the fight may not read. Seed by what the fight reads of a light
      (lit or dark), so a forecast moves only where its fight does | reckon-1226 (impatient-presser v3-2, P76-P77)
    Status: open (26 Dec)
    When: M22-beta, Instruments

  @OR-10261 @P3 @requirement
  Scenario: The fight a scene names says its question in the engine's words
    Wanted: The page writes the scene's danger as "A fight: <chance>." itself (web/reader/stage/glance.tsx, Glance
      .fight), the question (the company attacking) unsaid beside a failed word's row, which answers the other (the band
      falling on it). The engine says each question's words, and the page draws them | reckon-1226 (impatient-presser
      v3-2, P46)
    Status: open (26 Dec)
    When: M22-beta, Game

  @OR-10262 @P2 @requirement
  Scenario: A band whose danger the scene says can be answered from the four
    Wanted: The adit's goblins stood "(not now)", "A fight: a hard fight" said, and no attack among the four rows, the
      parley the only answer and only after the coins were taken (impatient-presser v3-2, P46-P49). Where the scene says
      a fight's chance, the menu offers a way to meet it (attack, parley or a way back) or does not say it | reckon-1226
    Status: open (26 Dec)
    When: M22-beta, Game

  @OR-10263 @P3 @direction
  Scenario: The walks' forecasts held to plain play as well as the game's tactics
    Wanted: The calibration (scripts/forecast-calibration.ts) fights each caught fight by the game's tactics alone; a
      player pressing Attack wins fewer (Morrow's yard: 79 against 74 in 100). Read every band both ways
      (ForecastCalibration.read's play: whole, plain) and hold the words to the worse where they differ across a line
      | reckon-1226 (careful-reader v3-6, P50-P76)
    Status: open (26 Dec)
    When: M22-beta, Instruments

  @OR-10230 @P1 @requirement
  Scenario: A fight's forecast is held to the fights it forecasts
    Spec: test/small/forecast-calibrated.test.ts
    In: a fight's forecast, held to the fights it forecasts
    Test: claims the odds the fights bear out, and says who could fall where one of the company is downed
    Sources: OR-10211, OR-10069 (#17), OR-10182; impatient-presser v3-1 P54-P62, careful-reader v3-4/5 P89-P91
    Status: closed (26 Dec, forecast-1226): the instrument (scripts/forecast-calibration.ts over
      src/autoplay/forecast-calibration.ts) catches every fight an act begins on the walks (HonestPlayer, four worlds by
      four callings, 153 fights) as Campaign.encounterOf makes it, and fights that very encounter on 200 seeds by the
      game's own fight, each band's claimed odds (Reckoning.odds) and who it says could fall (Reckoning.falls) held to
      what came of them. Every band's odds held at every fight before and after (fair 99.8% won of a claimed 90-100%,
      hard 96.5% of 75-100%, grave 56.8% of 25-60%, deadly 12.8% of 0-25%): the trials are the engine's own fight, a
      foe's Second Wind and the company's present hit points in them. What lied were the words: "should be won, though
      not unhurt" of fair fights that downed one of the company in 10-23% of wins (five of 130, the talirawe barn rats
      at 12% among them); now a fair fight whose trials down someone one win in ten says who could go down
      (DangerSense.downed). And a fight joined was reckoned without its terms (a bout played to the death, and not
      said to be one): read on them now. Held at no untrue fight by the spec over two kept positions of the walk
      (test/fixtures/forecast), red before on the rats' words and the bout joined
    When: M22-beta, Instruments

  @OR-10231 @P3 @requirement
  Scenario: Who could go down is said on a line the reckoning is played clear of
    Wanted: The fair band's "though X could go down" turns at one won fight in ten with one of the company down
      (DangerSense.downed), which is no line ReckonSample plays its trials clear of, so a fight near it is said by the
      dice of its few trials: the calibration of 26 December found two fair fights downing someone in 10.5% and 11% of
      200 wins still told "not unhurt" (within the instrument's doubt, but on the line) | forecast-1226
    Status: open (26 Dec)
    When: M22-beta, Instruments

  @OR-13040 @P1 @defect
  Scenario: "Likely" is said of a fight only once the fights played are clear of its line
    Wanted: "Emeny Crane reckons you would likely beat it, but you could fall", of a water elemental met at 9 of 15 health
      and 2 of 4; both were dead in three rounds | impatient-presser-v3-9, P84-P91, 28 December
    Spec: test/small/forecast-says-doubt.test.ts
    In: a hard fight's forecast
    Test: plays "likely" clear of its line where the one who plays could fall, as where nobody would
    Status: closed (28 Dec, forecast-1229): where the one who plays was sure to fall one time in ten, the reckoning
      stopped playing for the line "likely" turns on along with the one it need not play for (ReckonSample.settled), and
      said it on ten fights won of twelve. Of 462 fights drawn from s0, pufopude, nuvabefu and talirawe, by a warrior
      alone, with a mage and by three, whole and hurt, 26 were told as better than they were by five points or more and
      23 as worse; now 7 and 3 (with OR-13041 and OR-13042). A company hurt was told wrongly no oftener than a whole one:
      the word was wrong, for both
    When: M22-beta, Game

  @OR-13041 @P1 @defect
  Scenario: A forecast before a fight is of the fight that Engage begins
    Wanted: every forecast, and the calibration that holds its words to the fights, played a fight by rounds, which the
      page keeps for whoever asks; its first row engages in active time | forecast-1229, 28 December
    Spec: test/small/forecast-calibrated.test.ts
    In: a fight's forecast, held to the fights it forecasts
    Test: plays the fight the page would begin: engaged in active time, but by rounds where that was chosen
    Status: closed (28 Dec, forecast-1229): a fight nobody has acted in is reckoned engaged (Place.offered,
      Battle.offerTime), the one who plays fighting as "Fight on" fights their turns and by plain blows, in turns, the
      rest by the company's order (PlainBlows.fight); the calibration fights it so too
    When: M22-beta, Game

  @OR-13042 @P1 @defect
  Scenario: A fight the one who plays falls in one time in four says that they may well fall
    Wanted: "you could fall" stood after "you would likely beat it" for one chance of falling in ten and for one in two
      alike | impatient-presser-v3-9, P84, 28 December
    Spec: test/small/forecast-says-doubt.test.ts
    In: a hard fight's forecast
    Test: says you may well fall where you do in one fight in four or more, and no hope before it
    Status: closed (28 Dec, forecast-1229): "you could beat it, but you may well fall" (ReckonedWords), a line the
      reckoning is played clear of (ReckonSample.apt); and "you may well lose to it" for a fight lost one time in four or
      more, which "could be lost" had been said of. The same is said of a fight heard from the next room (ChoiceFight)
    When: M22-beta, Game

  Scenario: The drowned cistern's water elemental is said as the fights with it go
    Spec: test/small/forecast-calibrated.test.ts
    In: a fight's forecast, held to the fights it forecasts
    Test: says the one who plays may well fall in the drowned cistern, and not that they would likely win

  @OR-13046 @P2 @direction
  Scenario: A forecast says what a turn's guard is worth against a foe who gathers heavy blows
    Wanted: Engaged in active time, a warrior alone who guards when a heavy blow is gathered ("Fight on" does) wins 19
      more fights in a hundred than one who strikes every turn, on the mean of 154 bands met; with a mage 10 more, with
      three 6. The most: 78 against 8 (the keeper of a chorus), 87 against 17 (two hollow-stalkers). The words are the
      mean of the two and say nothing of it, so one who only strikes wins less often than "likely" says at 7 bands of the
      83 it is said of. Where the two part by a word, the forecast says so before Engage: "if you guard when it gathers
      itself" | forecast-1229, 28 December
    Status: open (28 Dec)
    When: M22-beta, Game

  @OR-13047 @P3 @direction
  Scenario: The gold leads into no fight the one who plays may well fall in
    Wanted: Which way is led by is read from the odds of winning alone (DangerSense.shuns, three in four), so a company of
      two is led "at a risk" to nine rats that the one who plays may well fall to (one time in four, though they win).
      Read the line the words are said at (ReckonSample.apt) too, once the walks are held to it | forecast-1229,
      28 December
    Spec: test/small/led-fight.test.ts
    In: the fights the page leads into
    Test: give way to more hands, or to a room not yet seen, where the leader may well fall
    Status: closed (28 Dec, danger-1229): one rule (LedFight, DR-503), read of the reckoning the row's words are said
      from. A fight a company may well lose, or one alone could fall in, is never led to while there is anything else to
      do: the page says what keeps the aim, and what would change it is gold. One the company would likely win and the one who plays may well fall in
      (ReckonSample.apt) is led to last: hands, a bed for a level earned, a room not yet seen or other work are gold
      first, and with none of these the way is led plain, "at a risk"; and to one under half their hit points, never.
      Refused wholly, it kept a mage and her friend from two goblins at every door of a first level. The walks held to
      it are twelve led lives (scripts/census/held.ts, s0, s1, s2 and s12)
    When: M22-beta, Game

  @OR-13048 @P3 @direction
  Scenario: A fight that is no match for the company is played through as it was reckoned
    Wanted: A fight easily won is one act (Foregone), played through by rounds, where its forecast is of the fight that
      Engage begins (OR-13041). By rounds the 20 bands told as no match are still won 99 times in a hundred, 91 at the
      least; played through engaged, the word and the fight are one | forecast-1229, 28 December
    Spec: test/small/foregone-fight.test.ts
    In: a foregone fight
    Test: is fought by a company of two blow for blow as its reckoning fights it
    Status: closed (28 Dec, aimsled-1231): the page, the terminal, the runner and the walks that follow the page engage
      it at its first turn (Pressing.turn), and it stays one act till it is handed back. Each fight a command brings is
      reckoned for itself (Foregone.through): one that fell on the company after a foregone one had been fought out with
      it unasked. Whoever plays fights their own turns in it as the reckoning does, not by the word "strike" to the
      company, by which no heavy blow was turned: two warriors of pufopude fell so to eels that were no match for them
    When: M22-beta, Game

  @OR-10212 @P1 @requirement
  Scenario: An act offered does something or says why not; a told event is never told again as new
    Spec: test/small/told-identity.test.ts
    In: an act taken
    Test: that did nothing and said nothing is marked inert on its receipt, and breaks the contract
    Wanted: At the one lifecycle (PlaySession.command): an offered act yields a nonempty world delta or a told
      refusal with its reason, held as a diagnostic the walks fail on; an event told carries an identity (the
      beginning of OR-9742's lineage) and is never told again as new | the owner, 26 December
      (asks/2026-12-18-structure.md, family 3; careful-reader v3-5 P102, P106)
    Status: closed (26 Dec, close2-1226): at the one lifecycle an act that wrote, said and perceived nothing is
      marked on its receipt (InertAct, run5pit-1226) and the told walk counts it (inert); an event told again in its
      first words while it is the same occurrence breaks it (retold, by the rule's identity kept in the history).
      Words alone counting as something happened is split to OR-10216, which begins as a census
    When: M22-beta, Instruments

  @OR-10213 @P1 @requirement
  Scenario: A lead, a place or a time told in the present is a fact the world keeps
    Spec: test/small/told-places.test.ts
    In: a place told of
    Test: that no known way reaches breaks the telling's contract
    Wanted: What the world keeps (29 November) as a contract: a place or a lead named in a told line is reachable by
      a row or the aim, a time told ("in a few minutes") is a scheduled event that happens, a clue's means (a bar
      under the axle) is a capability the world reads (OR-9741); otherwise the line is not said | the owner, 26
      December (asks/2026-12-18-structure.md, family 4; careful-reader v3-5 P114-P119, impatient-presser v3-1
      P68-P85, P145)
    Status: closed (26 Dec, close2-1226): a place named in a told line is kept with the history as a lead the rows
      lead on to (ToldNames, LeadsOn, run5pit-1226), one no known way reaches a breach of the told walk; a told time
      kept or let go and said so (ToldTimes, run5world-1226; test/small/a-device-goes-off); what the page draws is
      what the walk reads (ToldDrawn, drawn-1226). A clue's means as a capability the world reads stays with OR-9741
    When: M22-beta, Instruments

  @OR-10380 @P1 @requirement
  Scenario: A line that says something is so reads what can change it
    Spec: test/small/standing-words.test.ts
    In: the census of words that do not know the world
    Test: finds a grate told bolted beside the grate open, and a rope told hanging once cut
    Sources: DR-045; careful-reader v3-1 P48, v3-4 P33, P51-P61, v3-2 P93; impatient-presser v3-1 P68-P85
    Status: closed (28 Dec, words-1228): scripts/census/standing-words.ts reads a module's Kyr, never play, for a line
      told as so now (a place's, a talk's, an act's, an aim's, a person's own name) of someone or something an act, a
      rule, a thing's change, a fight or a hand can change, where its condition reads neither them nor what that change
      writes; and for a killing with no trace, someone who speaks of the dead with no word that knows it, and a
      countdown told by no clock. The openings and every template of data/generation, read as written with no world
      drawn, are held at none (ratchets.json's standing-words.*, test/standing-words-census); 22 before the mends. It
      does not see a line that names nobody, a name said by another word, or the words of deep/*.json, which only a
      drawn world joins to their templates (--world)
    When: M22-beta r5, Instruments

  @OR-10381 @P2 @requirement
  Scenario: A place or a fixture told in plain words is something the world has
    Spec: test/small/standing-words.test.ts
    In: the census of words that do not know the world
    Test: finds a place and a fixture told in plain words that nothing is called, and leaves a reference to its contract
    Sources: OR-10213; careful-reader v3-5 P114-P119
    Status: closed (28 Dec, words-1228): the same census reads each line that sends the company somewhere in plain words
      ("ask at the inn", "a notice by the well", "or by the chain") against the names the module declares; a reference
      ({house}) stays with the told walk's contract (ToldNames, ToldIdentity.unreached), which reads references alone.
      None in the openings and templates. That a thing so named has a row where it is told is the walk's, not this
    When: M22-beta r5, Instruments

  @OR-10388 @P2 @requirement
  Scenario: A script says which of several things is so, in one answer, one shut way, one state
    Wanted: The scene dialect has no way to say part of a talk's answer only while it holds (a guarded line there is
      refused, "told whatever holds": the whole choice must wait, so what Wenna knows of Morrow goes unasked once he is
      gone), nor a way's shut words by what shuts it (one `shut:` a way, though Kyr's Passage takes words for each of
      several openings), nor a thing's state by anything but the state (the cards on the window table say Morwen lays
      them out while she is out on the green at night) | words-1228
    Status: open (28 Dec)
    When: M22-beta r5, Instruments

  @OR-10216 @P1 @requirement
  Scenario: Words alone are not something happened
    Wanted: At the one lifecycle (PlaySession.command), an offered act commits a meaningful delta, advances a named
      authored process (its lineage), or returns a typed refusal with its reason; a narration string by itself does
      not count. Begun as a census of the offered acts whose only effect is words, held by a ratchet that only
      falls, before the lifecycle refuses them; each found made to do what it says, or kept as declared flavour
      where the doctrine wants it | the owner's architecture review of 26 December (asks/2026-12-18-arch-review.md,
      §2.2)
    Status: open. In r5, committed receipts distinguish words alone from words with only clock bookkeeping.
      The continuity walks report occurrences by walk and installed act in the quality log. The Honoria fragment
      finds three in six commands, two larder reports and a repeated answer (test/small/answers-again.test.ts).
      test/small/told-identity.test.ts distinguishes silent acts, creature changes and authored progress.
      Quality job 156403872830 (run 50682984811 at eab79254d) reported none on the warrior, mage and gold
      walks. The CI ceiling is zero across these three. Each walk must report identified acts. These are
      commands taken, not an exhaustive sweep of every offer. Still needed are review of incidental writes,
      coverage beyond the three walks and a policy for legitimate reports before refusing acts.
    When: M22-beta, Instruments

  @OR-10308 @P2 @requirement
  Scenario: What the company says is drawn where it says it
    Wanted: An act whose words declare that the company says something (a "Tell …" topic: what it means to do, what
      troubles it, where it came from) draws what was said before the answer, so that the answer answers something the
      player heard; held by a census over the talk topics, a ratchet that only falls. The shrine keeper's asks are
      done (OR-10306) | the careful reader's seventh cold run, 26 December, P120
    Status: open (26 Dec)
    When: M22-beta, cold play

  @OR-10373 @P1 @requirement
  Scenario: A command's result is final before it is kept, and kept once
    Spec: test/small/record-frozen.test.ts
    In: the record, frozen as it is appended
    Test: gives its command's step the digest its result closed with, which nothing after it moves
    Wanted: Each command's result made whole and appended to the record once, never written after: its ordinal and
      its draws' occurrences counted from the commands and parts done, not the record's length or shape (OR-8743;
      the receipt is `command:${log.length}`, campaign.ts:372); its fights' parts held by the result, no partial entry
      written between them (engagement.ts:97); what its watch heard, what the company was told and held back, and the
      places its telling named derived before it is kept, not written onto the kept entry by CommandResult.heard, tell
      and named (command-result.ts:62–74) nor onto the returned event by the coordinator (command-coordinator.ts:111,
      112, 137, 143, 151); its receipt, digest, projection and telling read from that one value; every appended entry
      frozen, a later write failing | the architecture review the owner adopted, 28 December
      (asks/2026-12-21-arch-review-streams.md, "The most important architectural seam"); OR-10210's remainder beyond
      the fight
    How: in order, each landable alone: a ledger of commands and parts beside the record, rebuilt on restore and kept
      in the checkpoint (moves no byte); receipts by ordinal and part; parts held until the command closes; the telling
      derived before the append; the freeze at append; one value downstream. Re-keying draws by part is OR-8743's own
      ruling and moves assault fights. Measured on a scratch freeze pin (second-assault's world, 3.5 s): the first
      write after append is CommandResult.tell, from the coordinator, on the second command
    Toward: test/small/record-frozen.test.ts, test/small/command-ledger.test.ts
    Status: closed (28 Dec, digest-1228) · measured: the ledger's seeds equal the old formula's for every act done and
      offered, over a command of two fights, undone, copied and restored; receipts by command and part; no part in the
      record while a fight of its command is played; heard, voiced, unsaid and places derived before the one append;
      every entry frozen, a later write throwing; the receipt, its inert mark, the projection and the telling read from
      the record's own entry, and the step's digest from the closed result, taken before the aims settle
    When: M22-beta r5, Instruments

  @OR-10395 @P1 @requirement
  Scenario: A consequence said to be covered names what tells it, and is told by the engine where that was not said
    Spec: test/small/covers-witnessed.test.ts
    In: a cover the result does not hold
    Test: is the engine's to tell: the words never perceived, or held back as told lately
    Wanted: Each covered consequence carries its witness, by identity and never by words (ToldWitness: the act's own
      words, a rule's or an observation's perception, an event of the fight's record, the journal, the arrival), checked
      as the command's result closes (CommandResult.close): one the result does not hold is told by the engine's line.
      What the company is owed a word of and nothing typed is typed: weariness and hunger gone and come, a creature's
      conditions (a light burnt out or put out, a fever), a level taken, hit points in a fight as out of one, and what
      the rules did in answer to what was learned. A line that is the only word of a change is held behind no arrival
      and cut for no room, and a journey told by its last leg tells what the legs before it did. The telling's contract
      reads the witness, and an unwitnessed cover or an unclassified change is a breach | the lead, 28 December (ten
      blind cold plays: a change nobody tells, about a quarter of what they found, the contract reading none)
    Status: closed (28 Dec, witness-1228)
    When: M22-beta r5, Instruments

  @OR-10396 @P2 @requirement
  Scenario: A count got or paid is said where the player reads it, not in the log alone
    Spec: test/small/toasts.test.ts
    In: what an act came to
    Test: is what the contract holds an update to: coin in the log alone is untold
    Wanted: Coin gained or paid, rations got and experience gained are typed and told by a line that carries them, but
      the line is an update, the log's (the owner, 29 November: engine updates leave the flow), and no client draws it:
      over the gate's walks and lives 43 changes of coin, two of rations and 80 of experience, which the cold players
      report as gained with no sum. DR-320's toasts (OR-9681) are where they would be said | the lead's census, 28
      December
    Status: closed (28 Dec, toasts-1228): each a toast of the act's (OR-9681), read by the telling's contract as its
      witness; an update with neither a line drawn nor a toast is a breach
    When: M22-beta r5, Game

  @OR-10936 @P1 @requirement
  Scenario: The one who plays is "you" in everything told outside speech, in company as alone
    Spec: test/small/told-to-you.test.ts
    In: the one who plays, told in company
    Test: takes her own sister's cloak pin as "you", and a companion takes it by name
    Wanted: No telling outside speech names the one who plays or says whose their things are as though they were another
      ("Sibyl takes your sister's cloak-pin", of Sibyl's own sister): each is made of who acts, what they do, to whom and
      whose, and worded in one place, with a count of the tellings still turned after they are written, which only falls |
      the owner's play, 28 December (asks/2026-12-23-playtest-you-and-aside.md, DR-383)
    Status: closed (28 Dec, you-1228) · measured: over the continuity census's six walks and lives, 3,124 lines told,
      202 named the one who plays before and none after; 12 were turned after they were written, and none is
      (SecondPerson.turn is gone). Whoever words a telling puts a mark where the one who plays stands, by their id, and
      SecondPerson.worded says it once; the telling's contract and the fight's hold it at none (kind "named", ToldYou).
      The rows and the fight's tallies followed (OR-10997, OR-10998)
    When: M22-beta, Game

  @OR-10997 @P1 @requirement
  Scenario: A row that is about the one who plays leaves them out or says "you", and one of a companion names them
    Spec: test/small/rows-to-you.test.ts
    In: the rows of a page
    Test: say a companion by name and the one who plays by none, their ids and commands as they were
    Wanted: "Collect your sister's cloak pin for Sibyl", "Gather up what lies here, for Sibyl", "Light on Sibyl" and "Give
      to Sibyl" were rows of a page whose telling answers "You take your sister's cloak pin". The player's own act leaves
      them out, alone or in company ("Collect the dirge bell", "Light a candle"); a companion's names them ("Collect the
      dirge bell for Gareth"); a thing had back is "Take it from Gareth" | you-1228, after OR-10936 (DR-383)
    Status: closed (28 Dec, rows-you-1228) · measured: over the continuity census's six walks and lives, 55,276 rows, their
      ids and commands the same to the byte; 8,202 named the one who plays before and 415 after, each a card of the
      company's own page headed by whose it is. Worded by who stands in each of the act's places (RowPerson), never by a
      name looked for in finished words; a row's id keeps the words it had. The page's contract and the fight's hold it
      (ToldYou.rows)
    When: M22-beta, Game

  @OR-10998 @P2 @requirement
  Scenario: The fight's tallies and cards say whether the one who plays is "you" or is named, in one way
    Spec: test/small/rows-to-you.test.ts
    In: the rows of a page
    Test: and the tallies of a fight say "you" of the one who plays, a card alone called by its name (OR-10998)
    Wanted: The told blows, what a foe means to do and what each gained say "you"; the order of the fight, the head of a
      turn ("Ulf's turn"), the arrow from a foe to whom it means to strike and what a fight cost ("Ulf 11 of 25") kept
      the name | you-1228, after OR-10936
    Status: closed (28 Dec, rows-you-1228): the order, the turn's head ("Your turn"), the arrow ("→ you") and the cost
      ("You 11 of 25") say "you"; a card, which is called by its name, keeps it
    When: M22-beta, Game

  Scenario: The warning that stops the company on arriving is told, whatever else was told first
    Spec: test/small/arrival-keeps-consequences.test.ts
    In: a warning on arriving
    Test: tells the warning that stops the company on arriving, whatever else was told first

  @OR-11514 @P2 @requirement
  Scenario: A scene whose row is among a page's four is introduced there
    Wanted: A place's glance is three sentences (SceneBudget), and a scene staged there is a feature of the place, told
      by its first sentence if room is left and not at all if none is. On Riverkeep's green on s0 "Throw your barley at
      the bride and groom" is one of the four, and no word of the wedding is on the page: it is held for a look, behind
      a new boat's keel. The words of a scene whose row is drawn should be told before a feature that offers nothing |
      pleasure-1225, 25 December (OR-11379), seen in the drawn page
    Status: open (25 Dec): the small pleasures' own openings are written so that the first sentence is enough; the
      other scenes of the library have still to be read for it
    How: SceneBudget.compose takes the features in the place's order; the ones a drawn row belongs to would go first
    When: M22-beta, Game

  @OR-11515 @P3 @requirement
  Scenario: What the company did a thing for is told, though something else is newly seen
    Wanted: Lying back to watch the sky is told by the stars that are out (NightSkies). Where the rain stops in that half
      hour and an old woman comes out on the green with a spyglass, she is told and the stars are not: the act's own line
      is what the turn's three sentences leave out. The act's line should be kept, and what is newly seen follow it |
      pleasure-1225, 25 December (OR-11379), from test/night-sky on iscoed
    Status: open (25 Dec): the line is in the event (voiced sky.clear.sign.2) and in no telling
    How: the act's own voiced line counted with its result, before a feature of the place newly seen
    When: M22-beta, Game

  @OR-11666 @P2 @requirement
  Scenario: What became of a thing the company no longer has is one reading, and its telling never guesses
    Wanted: A ration eaten, one given and one thrown to the dogs take the same one from the pack, and each is told as
      what it was: the act or its consequence gives the reason, and the count gives only the number. The same reading
      serves coin spent, lost or taken, and a thing dropped, handed over or put away | a review the owner passed on, 25 December
      (asks/2026-12-25-twenty-problems.md; DR-433, 1)
    How: the operation typed on the consequence (src/record/act-consequence.ts), where today the teller reads a fall in
      the count beside the act's kind; the spec runs the acts from one same state and holds the words and what is left
    Status: open (25 Dec): the ration given or thrown is mended (OR-11661); the reading is not yet one
    When: M22-beta, Game

  @OR-11232 @P2 @requirement
  Scenario: A cold listener can say who, what and what is asked after each telling of every calling's first hour
    Wanted: The first hour has been read as a listener by its writer alone, and for six callings. The rest of the callings' first lives, the jobs below the first level, and the news the innkeepers bring of the country ("They say …") have not been read aloud in order; and whoever wrote the lines knows what they mean. A cold listener given three lives (s0 mage in debt, s5 ranger, s3 bard) could say from the opening what each was there to do, and lost forty-seven lines after it. The worst were mended the same day; those left are of a few kinds: a fight whose foes nothing has said ("You hit Zombie 2 with the longsword, for 4"); whoever waits at a deep's stair, met as if known (Hob, Adrie Meliamne); a throw that does not say what is resisted ("You fail to resist (dexterity)"); an aim met where the trouble is not (the lost sister's pin found, and nothing said of her); a word of the town's that asks nothing (the penned heifer); a thing named and never described (the humming stone, the dark vessel); a place come back to, recalled by a sentence that leans on one not said again ("Cold air comes up them", mended; GlanceLines.leaning reads only how a sentence begins) | split from OR-11198, 24 December; the cold listener, the same day
    Status: open (24 Dec): acceptance: a cold reader, given only what is told in the first hour of each calling not yet read, says after each telling who, what and what is asked; each line they cannot follow is written again at its source, and heard-lint learns the kinds that can be counted
    When: M22-beta, World

  @OR-12759 @P2 @defect
  Scenario: Who is here is told once, though the scene has no room for all of them
    Wanted: "Elspie, a girl of ten with a crook taller than she is, is here." twice running: the scene's budget had kept the
      first of the roll among what is about, and the roll beside it named her again | careful-reader-v3-13, P94, 27 December
    Spec: test/small/scene-told.test.ts
    In: what the scene tells
    Test: leaves the roll out of what is about, whole or cut short (OR-12759)
    Status: closed (27 Dec, cold13-1227): the roll is told apart from what is about (SceneTold), whole or as much of it as the
      budget left
    When: M22-beta, Game

  @OR-12760 @P3 @defect
  Scenario: A place's own line does not tell of a thing that says for itself how it stands
    Wanted: The great clock open on the clockmaker's bench was told in the shop's words and again in its own, and the shop
      would have told of it on the bench once it hung over the shrine's door | careful-reader-v3-13, P95, 27 December
    Spec: test/small/scene-says-once.test.ts
    In: a place and what stands in it
    Test: are told apart, each thing by its own line alone
    Status: closed (27 Dec, cold13-1227): read in every file of the content: the clock, the sluice-gate of the beast in the
      race (said to hold back the pond after it was raised), and the lamps, the bed and the seams of The House That Grows
      are each told by their own line alone, and a spec holds the rest
    When: M22-beta, World

  @OR-12914 @P2 @defect
  Scenario: How the company stands is told once, and again when it changes
    Wanted: "Wenna: filth fever coming on, numbed." stood on page after page, 51 of 565 saying again what the page before
      had; one who was down was said to be so twice in one line, and told as newly down after each of three fights she lay
      through | eight led lives read page by page, 565 pages, reader-1228, 27 December
    Spec: test/small/need-told-once.test.ts
    In: how the company stands
    Test: is told once, and again when it changes or the company comes in to a site
    Status: closed (27 Dec, reader-1228): the need's three parts (the company's state, what bars the way, why the gold
      stops) are each told once and again when they change or on coming in to a site (NeedStood); 51 on 565 pages to 1
    When: M22-beta, Game

  Scenario: One who is down is said to be so once in a page's need (OR-12914)
    Spec: test/small/need-told-once.test.ts
    In: how the company stands
    Test: says once of one who is down that they are

  Scenario: A fight names as down only those who fell in it (OR-12914)
    Spec: test/small/fight-fates.test.ts
    In: a fight the company ran from
    Test: leaves whoever a fight won left down named on the page after, and none where all fell

  @OR-12915 @P3 @defect
  Scenario: What a life's first page showed is not told again after the talk it began with
    Wanted: Kite's "two columns of smoke stand on the ridge" and Iscoed's four lines of the landing were each told whole on
      the first page and whole again after the first talk was left | eight led lives read page by page, 565 pages,
      reader-1228, 27 December
    Spec: test/small/scene-traps.test.ts
    In: the scene dialect's traps, at the author's line
    Test: tells no line of a life's first page again once the talk it began with is left
    Status: closed (27 Dec, reader-1228; 28 Dec, cold14-1228: but not what that page kept back for its charge, the salter
      looking up the river on the drove's landing, which was then never told; test/iscoed-cold-four): TaughtSigns counts
      the first page among those already read. Of 8 lines told again
      on a later page, the 6 left are an act done over (a padlock listened at three times, an inscription read twice) or
      a danger still so
    When: M22-beta, Game

  @OR-12918 @P3 @defect
  Scenario: Names are said inside a sentence as a sentence says them
    Wanted: "So are Hesper Lowe, the surveyor's son, Ffion Wyn …" read as three people or two; "To The moot-house" and "By
      the market street and The Walkers' camp"; "The rat-runs is a few minutes from here" | eight led lives read page by
      page, 565 pages, reader-1228, 27 December
    Spec: test/small/roll-plain.test.ts
    In: the roll of who is here
    Test: says one more alone, and one alone as before
    Status: closed (27 Dec, reader-1228): whoever is called by what they are has a sentence of their own after the names; a
      place's name has a small article in every file of data's situations, goings-on and generation; a plural place "are"
    When: M22-beta, Game

  Scenario: A place's name is written with a small article (OR-12918)
    Spec: test/small/rows-say-whom.test.ts
    In: a place
    Test: is written with a small article, for a sentence to say it in

  @OR-12951 @P1 @defect
  Scenario: Whoever an act sends off is told of once, and never by what they have just sold
    Wanted: "The boy pockets the coins and is gone into the bracken", and then "The boy, a boy of ten with a hare in a
      snare goes off." | careful-reader-v3-14, P42, 27 December
    Spec: test/small/gone-off.test.ts
    In: whoever goes off while the company stays
    Test: is told once, by the act whose own words tell it, where a rule sends them on what it wrote
    Spec: test/small/gone-off.test.ts
    In: whoever goes off while the company stays
    Test: is told by their name alone, without what they were as they went
    Status: closed (27 Dec, cold14-1228): whoever a silent rule moves for what the act itself wrote is told of by the
      act's words and no more, and a goer is told by their name alone, whichever of their describing lines holds; the
      adventures' and the towns' own goings were read, and each act that sends somebody off says so
    When: M22-beta, Game

  @OR-13054 @P2 @defect
  Scenario: An act's result is told, and not only the manner of it
    Wanted: "Unsay the glyph" with eels at hand was told as "Emeny Crane reads the worn letters slowly, a finger on
      each line. They hold together.", and not that the glyph was made safe | impatient-presser-v3-9, P28 and P70, 28
      December
    Spec: test/small/told-budget.test.ts
    In: what a turn tells
    Test: keeps a sentence for the act's own words after how it was done, whatever else is told
    Status: closed (28 Dec, goldstops-1229): of three sentences one is kept for the act's own words (ToldLines.said)
    When: M22-beta, Game

  @OR-13056 @P2 @defect
  Scenario: The call of somebody who gives the company an aim is told, whatever the way in was
    Wanted: "Get Wilkin Pike up, and bring him out" stood among the aims of a player who had read only "Wilkin Pike, a
      delver, is here": his call was held behind the snake slipped past on the way in | impatient-presser-v3-9, P32 and
      P70, 28 December
    Spec: test/small/arrival-keeps-consequences.test.ts
    Test: tells the call that offers an aim before the signs seen on the way in
    Status: closed (28 Dec, goldstops-1229): the words that offer an aim are never held for a look
      (SceneBudget.arriving)
    When: M22-beta, Game

  @OR-13059 @P3 @defect
  Scenario: A journey stopped by a warning says that it was warned off
    Wanted: "You stopped short of the doorway." stood by itself, and the eels' warning under it was not read as the
      reason | impatient-presser-v3-9, P117 to P119, 28 December
    Spec: test/small/warned-in-other-words.test.ts
    In: a band that warns the company
    Test: is not told twice where a journey is really stopped by it
    Status: closed (28 Dec, goldstops-1229): "You stopped short of the doorway, warned off.", and then the warning
    When: M22-beta, Game

  @OR-13302 @P1 @requirement
  Scenario: A toast says what came to the company as a sentence with a verb
    Wanted: "The toast line should never say '+1 gold' -- always 'You [find/earn/gain/etc] 10 gold'". The verb is read
      from the act (found, earned, sold for, given, paid, spent, lost, eaten), and what is left is said after it where it
      is said now. Acceptance: no toast of any act of the golden walk or the led lives begins with a sign, and each has a
      verb that is true of its act | the owner, 28 December (asks/2026-12-28-the-push-in-a-minute.md, DR-521)
    Spec: test/small/toasts.test.ts
    In: what an act came to
    Test: says how coin came: found, earned, given or gained, and never by a sign
    Status: closed (28 Dec, toast-1228): every toast that says what came to the company is a sentence with a verb:
      "You find 10 coin (21 now)", "You are given", "You earn" and "You gain" by the act, sold for and paid for,
      "You eat a ration (2 left)", "You each gain 22 experience", "Ama joins the company"; what is left is said after
      it, where it was. No toast of any act begins with a sign, the golden walk's and the led lives' being the same
      one wording, and the log's count reads as a sentence too
    When: M22-beta, Game

  @OR-13336 @P2 @defect
  Scenario: What is named as several already is counted without another ending
    Wanted: Four bandages in a pack are "four bandages", where the row had read "Four bandageses" (seen in a village's crypt, 28 December).
    Spec: test/pack-stacked.test.ts
    In: the pack
    Test: says how many in words
    Status: closed (28 December, village-4): the count keeps a name of several as it is: four bandages, two pairs of boots.
    When: Four bandages are carried in one pack.

  @OR-13337 @P2 @defect
  Scenario: A talk that waits on an answer keeps to four rows
    Wanted: A question asked with more still to be said, and other things to ask besides, is four rows at most: a healer who wanted the name of a plant had made five.
    Spec: test/small/talk-answers-turned.test.ts
    In: a question with more answers than a page has rows
    Test: leads the page, and the rest of what was said before it, with a row left for what else can be asked
    Status: closed (28 December, village-4): the page holds asking them to go on, the answers and the leave, and what else can be asked comes once the answer is given.
    When: A speaker asks a question before they have said all they had to.

  @OR-13465 @P3 @defect
  Scenario: A roll says whose it was, and whoever asked for the hour has a word at the end of it
    Wanted: "Go over the wall with Giles Hale: missed, perception 7 against 12" named no roller, and Giles, whose hour it was,
      said nothing | careful-reader-v3-16, P81, 29 December
    Spec: test/small/toasts.test.ts
    In: what an act came to
    Test: says whose a check was where the one who plays is not alone (OR-13465)
    Status: closed (29 Dec, first-fight-1229): "missed, your perception 7 against 12" in a company (Toasts.maker), and the
      hares in the wall, missed, end on a line of theirs
    When: M22-beta, Game

  @OR-13466 @P3 @defect
  Scenario: A load eased by a sale is said of the sale
    Wanted: "You go easier for what you have set down" had come on buying a lantern, and the sale that lightened her said
      nothing | careful-reader-v3-16, P93, P100, 29 December
    Spec: test/small/full-pack.test.ts
    In: a pack that will hold no more
    Test: is a reason to turn back, said with who buys, the errand kept and led to again once it is sold
    Status: closed (29 Dec, first-fight-1229): what changes hands in a sale of all that was found is answered by the world's
      rules in the same command (WatchLoop.hand)
    When: M22-beta, Game

  @OR-13439 @P2 @defect
  Scenario: What a row's page says under it is a whole phrase, and a village's page shows and tells what the place is
    Wanted: "To Grovewatch green · Of Arawn after the work in Grovewatch that others will not do"; a road that "runs under
      the tree roots" painted under an open sky; "This one has a roof" of a church whose thatch lets the rain in; and a
      farmer's son with the face of a white-bearded soldier | the returner's cold play, 29 December (v3-3, P22, P51, P79)
    Spec: test/small/row-depths.test.ts
    In: a row's intent
    Test: says under its intent what its title says beyond it, never its words again
    Status: closed (29 Dec, first-rooms-1229): a row's words are cut before "after" as before any word of place, and what
      is left over that says which thing is meant is told with the thing. The other three are held by the scenario after
      this one and two of paintings.feature: the keeper says the church has walls, the toll road is seen from within, as a
      way under roots, and whoever may come along and is called a son, a daughter, a student or an apprentice is drawn as
      somebody young. The healer's house and the church's inside, which the same play saw as a town's passage and a
      hillside, are OR-13432's; "In 9 minutes the owl …", OR-13464's
    When: M22-beta, Game

  Scenario: A shrine's keeper says nothing of its roof to a stranger, which the shrine's own page tells
    Spec: test/small/greeted-by-sight.test.ts
    In: what a shrine's keeper says to a stranger
    Test: says nothing of its roof

  @OR-13487 @P1 @defect
  Scenario: The crypt under a village's church is told in the dark by what is felt in each of its rooms
    Wanted: The repetition census tells a line again 24 times in a hundred turns, where 23 are kept: "It is pitch dark.
      Without a light you can see nothing." is ten of them in one life, for the crypt, its bone-house and its vault
      alike, where a barrow's rooms each have a word for their dark. And that word was told in no terminal as the room
      was come into: the glance, which it draws, led with nothing there | the repetition census, On demand 52529793912
    Spec: test/village-crypt.test.ts
    In: the crypt under the village's church
    Test: is told as dark once, with no light, and after that each of its rooms by what is felt there
    Status: closed (29 Dec, crypt-felt-1): a felt line for each room (village.kyrt), led with in the dark
      (GlanceLines.sight), and the bone-house put straight has a second sentence that stands alone. Lines
      told again in the census's 452 turns: 109, then 105 (23 in a hundred), the dark rooms now told among them;
      test/repetition-census holds the count
    When: M22-beta, Game

  @OR-13919 @P2 @direction
  Scenario: Five plays worth hearing for themselves are written first, and the world is made able to have them
    Wanted: One of adventure, one of plain human sorrow, one of the court, one of comedy and rivalry, one of dread and
      wonder. Of each it is asked which people, ties, past events and acts it needs, and those are built, never its
      ending. "Let us encounter the suffering child, the frightened parents and their immediate predicament" | the
      owner, 30 December (asks/2026-12-30-territory-and-drama.md, DR-638)
    Note: 30 December, the same night (asks/2026-12-30-scenes-dramatized.md, DR-661): the five are the sickroom, the royal
      banquet, the failed expedition, the reunion and the discovery; each begins in the middle of things, in speech and in
      what is done, and is judged by listening to it: are the circumstances and the stakes understood, are the people
      remembered, is there something to do, does it matter. No lint's number stands for that
    How: the sick child first, being the smallest: written as a play, its needs listed against the engine's, the
      circumstance staged, and three characters sent through it. Acceptance: the three plays that come of it differ in
      what is done and are each worth hearing; a play edited from the record adds no tie, turn or consequence that the
      world did not have. Beside OR-13785, OR-7950, OR-13492
    Status: open (30 Dec)
    When: M22-gamma, World

  Scenario: A band comes at the company in the words of as many as it is
    Spec: test/small/band-spoken-as-many.test.ts
    In: a band that comes at the company
    Test: is one or many by its own name, and not by what is said of it after

  Scenario: A band that others have joined is told as many
    Spec: test/small/band-spoken-as-many.test.ts
    In: a band that comes at the company
    Test: is told as many once others are with it, but in the words its place gave it

  @OR-14106 @P1
  Scenario: A try that failed is told so that nobody takes it for a success
    Spec: test/failure-told.test.ts
    In: an act that fails
    Test: is told in words of its own, and never in those of its success
    Sources: OR-14106 (a blind play of the painted page at 610724d3, 31 December, cold/r6-1231-careful, turn 25)
    Status: closed (31 Dec): the search over the bone-house wall says first that nothing hidden was found. All 737 failures
      written in data/situations and data/adventures were read for the same fault: 28 were mended, and one act that had
      no words for its failure was given them. The spec holds that each has words of its own; whether they are plain is
      for a reader, and no check guesses at it

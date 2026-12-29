# I. Play › Character development, charms and the Book.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: The Book that grows to hold skills, abilities, perks, knowledge, a company and distinctions

  Scenario: holds each bond in the book's bonds, the screen's rows every client draws on the character's page
    Spec: test/town-standing.test.ts
    In: the path to companionship with the first town
    Test: holds each bond in the book's bonds, the screen's rows every client draws on the character's page

  Scenario: say a person by one word, their wealth read from their purse, which changes when the coin does
    Spec: test/small/town-natures.test.ts
    In: the natures of the first town's people
    Test: say a person by one word, their wealth read from their purse, which changes when the coin does

  Scenario: gives the portrait and condition their own profile and opens the reference separately
    Spec: test/features/interface/backstage-owns-the-page.pin.test.ts
    In: Interface › The backstage owns the page
    Test: gives the portrait and condition their own profile and opens the reference separately

  Scenario: says each quality by its signed modifier and its graded word, both from one score
    Spec: test/features/interface/character-body.pin.test.ts
    In: Interface › The character and the body
    Test: says each quality by its signed modifier and its graded word, both from one score

  Scenario: says each save the SRD's way, by its quality short and its figure, in the SRD's order
    Spec: test/features/interface/character-body.pin.test.ts
    In: Interface › The character and the body
    Test: says each save the SRD's way, by its quality short and its figure, in the SRD's order

  Scenario: holds no persona word for a quality's faculty: one word per faculty
    Spec: test/features/interface/character-body.pin.test.ts
    In: Interface › The character and the body
    Test: holds no persona word for a quality's faculty: one word per faculty
    Sources: OR-7999 (the cold rounds of 7 and 8 December: "INTELLIGENCE dense" beside "Mental incisive")

  Scenario: says the armour class a fight reads, and the armour worn by its name
    Spec: test/features/interface/character-body.pin.test.ts
    In: Interface › The character and the body
    Test: says the armour class a fight reads, and the armour worn by its name

  Scenario: holds every act the fight's hand offers as a row with its kind, and none it would not offer
    Spec: test/features/interface/character-does.pin.test.ts
    In: Interface › What they do
    Test: holds every act the fight's hand offers as a row with its kind, and none it would not offer
    Sources: OR-8189 (slice 2 of doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28): what they
      do)

  Scenario: calls a cantrip a cantrip, a first-level spell a spell of level 1, and a third-level one not yet
    Spec: test/features/interface/character-does.pin.test.ts
    In: Interface › What they do
    Test: calls a cantrip a cantrip, a first-level spell a spell of level 1, and a third-level one not yet
    Sources: OR-8189 (slice 2 of doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28): what they
      do)

  Scenario: shows the difficulty a cast rolls against, for the spells and each act that is resisted
    Spec: test/features/interface/character-does.pin.test.ts
    In: Interface › What they do
    Test: shows the difficulty a cast rolls against, for the spells and each act that is resisted
    Sources: OR-8189 (slice 2 of doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28): what they
      do)

  Scenario: draws the slots as circles in ink, filled while ready, and says each skill with its check
    Spec: test/features/interface/character-does.pin.test.ts
    In: Interface › What they do
    Test: draws the slots as circles in ink, filled while ready, and says each skill with its check
    Sources: OR-8189 (slice 2 of doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28): what they
      do)

  Scenario: names the spell prepared in each slot beside its circle
    Spec: test/features/interface/character-does.pin.test.ts
    In: Interface › What they do
    Test: names the spell prepared in each slot beside its circle
    Sources: OR-6194

  Scenario: draws a cell for every slot the catalog wears a thing in, in the body's order, a ring to each hand
    Spec: test/features/interface/character-carries.pin.test.ts
    In: Interface › What they carry
    Test: draws a cell for every slot the catalog wears a thing in, in the body's order, a ring to each hand
    Sources: OR-8189 (slice 4 of doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28): what they
      carry)

  Scenario: fills one ring cell with a ring worn and both with two, and holds as worn just what the pack has in use
    Spec: test/features/interface/character-carries.pin.test.ts
    In: Interface › What they carry
    Test: fills one ring cell with a ring worn and both with two, and holds as worn just what the pack has in use
    Sources: OR-8189 (slice 4 of doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28): what they
      carry)

  Scenario: says what is carried against what can be, as the rules read it
    Spec: test/features/interface/character-carries.pin.test.ts
    In: Interface › What they carry
    Test: says what is carried against what can be, as the rules read it
    Sources: OR-8189 (slice 4 of doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28): what they
      carry)

  Scenario: says a torch put out in daylight as carried with what is left of it, never as lit; lit where it is dark
    Spec: test/features/interface/character-carries.pin.test.ts
    In: Interface › What they carry
    Test: says a torch put out in daylight as carried with what is left of it, never as lit; lit where it is dark
    Sources: OR-8189 (slice 4 of doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28): what they
      carry), OR-8008

  Scenario: draws the body plan by the body, an empty slot by its name alone, the pack under it and the load, in ink
    Spec: test/features/interface/character-carries.pin.test.ts
    In: Interface › What they carry
    Test: draws the body plan by the body, an empty slot by its name alone, the pack under it and the load, in ink
    Sources: OR-8189 (slice 4 of doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28): what they
      carry)

  Scenario: draws the modifier large and the word under it, never the score beside the word
    Spec: test/small/sheet-word-or-number.test.ts
    In: a quality said by its modifier, its word the caption
    Test: draws the modifier large and the word under it, never the score beside the word
    Sources: OR-8189 (slice 1 of doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28)), reversing
      OR-7410 for the sheet alone

  Scenario: holds a spell, each of them: the eight great staves, and neither of Orsino's plain ones
    Spec: test/small/staff-spells.test.ts
    In: a great staff
    Test: holds a spell, each of them: the eight great staves, and neither of Orsino's plain ones
    Sources: the owner, 25 December ("we already have a cycle of staves"); the SRD's staves hold spells of a school

  Scenario: lets its bearer cast the spell it holds from their own slots, and one without it cannot, each of the eight
    Spec: test/small/staff-spells.test.ts
    In: a great staff
    Test: lets its bearer cast the spell it holds from their own slots, and one without it cannot, each of the eight

  Scenario: gives its spell to no one without a slot to cast it from: a warrior bears it as a staff
    Spec: test/small/staff-spells.test.ts
    In: a great staff
    Test: gives its spell to no one without a slot to cast it from: a warrior bears it as a staff

  @OR-9723 @P2 @direction
  Scenario: The encyclopedia's entrance pages invite
    Wanted: The encyclopedia's entrance pages (the bestiary's, and every page that opens a part) are largely empty:
      each gathers what its part holds and invites a reader in, an opportunity for content | The owner, 24 December
      (asks/2026-12-17-encyclopedia-notes.md)
    Spec: test/features/world/bestiary-pages.pin.test.ts
    In: World › The bestiary read as a design instrument
    Test: gathers what an entrance holds and invites a reader in, from the book's own entries (OR-9723)
    Status: closed (24 Dec, books-1224): every subject's entrance gathers what it holds, counted from the book's own
      entries (BookGathering, one derivation for both clients): how many entries in how many groups, its largest groups
      by their counts, where its kinds are met most (their "Found in"), and a frieze of plates, one from each of its
      largest groups, each to its entry; a book's page (the bestiary's) a frieze from across its subjects under their
      cards; in the frame, a subject's page leads with the same gathering and a plate. Nothing written that the entries
      do not say
    When: M22-beta, World

  Scenario: leads every link to an entry to that entry's own page, and to every entry there is one
    Spec: test/small/encyclopedia-reading.test.ts
    In: the book apart's links
    Test: leads every link to an entry to that entry's own page, and to every entry there is one

  Scenario: gives a pressed link the entry alone, never its chapter
    Spec: test/small/encyclopedia-reading.test.ts
    In: the book apart's links
    Test: gives a pressed link the entry alone, never its chapter

  Scenario: sends each mark at the size it is drawn, in the paper's ink already, a name's as a ground its class gives
    Spec: test/small/encyclopedia-emblems.test.ts
    In: the encyclopedia organised by them (OR-7171)
    Test: sends each mark at the size it is drawn, in the paper's ink already, a name's as a ground its class gives

  Scenario: lays the paper on one layer behind the page, its slow mottle a picture, alike in every book
    Spec: test/small/books-material.test.ts
    In: the books' material
    Test: lays the paper on one layer behind the page, its slow mottle a picture, alike in every book

  Scenario: sets an entry among those it stands among, and a weapon beside its like
    Spec: test/small/encyclopedia-reading.test.ts
    In: the book apart's links
    Test: sets an entry among those it stands among, and a weapon beside its like

  Scenario: takes an old address of an entry, of its chapter, to its page
    Spec: test/small/encyclopedia-reading.test.ts
    In: the book apart's links
    Test: takes an old address of an entry, of its chapter, to its page

  @OR-11470 @P1 @requirement
  Scenario: Every entry of the books is set by one anatomy
    Wanted: "No common structure to an entry (sometimes the stat box is above the text, sometimes below …) maybe true
      'descriptive' text belongs in italics, ie something you'd actually hear at a tabletop, whereas sociology and
      mechanics are always plain, unless reference a spell eg _dimension door_" | the owner, 25 December
      (asks/2026-12-25-encyclopedia-anatomy.md)
    Spec: test/small/book-anatomy.test.ts
    In: the books set every entry by one anatomy
    Test: sets the parts of every entry in the one order, none out of its place
    Status: closed (25 Dec, encyclopedia-1225): every entry is set by EncyclopediaEntry in one order (name, kind, the
      seen line in italics, plate, figures in the one stat block, account, rules, cross-references), a creature, a
      spell, a ring and a god alike; italics for the seen line and a spell's name in running words alone; labels in
      the book face; each read part held to 66 characters. Looked at page by page at 1280 and 390 (DR-019)
    When: M22-beta, Game

  @OR-11471 @P1 @requirement
  Scenario: The books are a stage of the pipeline
    Wanted: "If it's present in the system it's present there; and if an attribute of an entity makes a difference in
      the engine, it makes a difference (is presented) in the encyclopedia"; and its other side, "being pulled forward
      in the game, encountered in a life and making a real difference to some outcome. It would be nice if we could
      say that for most gear and most spells". A census counts each attribute the engine reads that no entry shows,
      and each entry never met in a life, under a ratchet that only falls | the owner, 25 December
      (asks/2026-12-25-encyclopedia-anatomy.md)
    When: M22-beta, Instruments

  @OR-11472 @P2 @requirement
  Scenario: Thin figures and accounts are filled
    Wanted: "Identify impoverished stat blocks and descriptions, like those for the deities, and try to systematically
      improve them": a god's block says more than each domain's alignment; a seen line says a sight or a sound, never
      a mechanic ("A powerful ring that provides significant protection to the wearer") | the owner, 25 December
      (asks/2026-12-25-encyclopedia-anatomy.md)
    When: M22-beta, World

  @OR-11473 @P2 @defect
  Scenario: No entry says a non-fact, or a word with no referent
    Wanted: "Removing extraneous information or nonsense -- every profession says 'Coin: not decided by profession' or
      something similar; and there's similar strange prose throughout really but especially in classes ('They fear the
      large ones' for the mage description but completely unclear what the referent is!)" | the owner, 25 December
      (asks/2026-12-25-encyclopedia-anatomy.md)
    Status: open (25 Dec); 26 Dec (triage): both lines quoted are mended (test/small/encyclopedia-coin holds the coin's); the sweep of the rest of the books is what is left
    When: M22-beta, World

  @OR-11474 @P3 @requirement
  Scenario: The frame's book sets the seen line apart
    Wanted: The book in the frame sets an entry's seen line apart from its account, as the book apart does in italics:
      today the frame's leaf runs the two together as paragraphs (BookEntries.leafOf) | a cloud builder, 25 December
      (asks/2026-12-25-encyclopedia-anatomy.md)
    When: M22-beta, Game

  @OR-11475 @P2 @requirement
  Scenario: A cycle and a tradition are shown as tables of their own
    Wanted: "Showcasing some of your new content more effectively": a cycle (the staves, the rings, a spell for each
      school) is one table across its members, and a tradition is a ladder from its first spell to its capstone, each
      cell a link to its entry | the owner, 25 December (asks/2026-12-25-encyclopedia-anatomy.md)
    When: M22-beta, World

  @OR-9990 @P2 @requirement
  Scenario: A wikilink hovered shows its entry in a small modal
    Wanted: A wikilink hovered (or held, by touch) shows its entry's head in a small modal over the page, as the
      play's own words will: "an interaction design element we want in the main app flow"; never floating over the
      text it came from in a way that hides what is read | the owner, 24 December (asks/2026-12-24-encyclopedia-
      design.md)
    Spec: test/small/book-peeks.test.ts
    In: the books' peeks
    Test: gives every page of the book apart the heads its wikilinks name, and its card and script
    Status: closed (25 Dec, books3-1225): an entry's head (its name, what it is, its first sentence cut at thirty
      words) is the engine's (BookPeek, from BookData), one derivation for both books. The book apart: a wikilink or a
      see-also hovered (a quarter second), reached by the keyboard, or held by touch (a hold opens the peek, not the
      link) shows it in a card on the paper itself, opaque, under the line it came from (above only where there is no
      room), taking no pointer, gone on leaving, a scroll, a touch elsewhere or Escape. The frame: each row to an entry
      a page names carries that head (its say), drawn under the row in the menu's column while hovered or reached by
      the keyboard; the terminal prints it beside the row. Held by touch in the frame is OR-10103
    When: M22-beta, Game

  @OR-9992 @P2 @requirement
  Scenario: Everything that can be a wikilink is one
    Wanted: Almost anything that can be a wikilink is one (a tongue named under a people, Quenya under the Elves,
      links to Tongues), found by a census of the books' words that name an entry and are not linked, held by a
      ratchet that only falls | the owner, 24 December (asks/2026-12-17-encyclopedia-design.md)
    Spec: test/book-links.test.ts
    In: the books' links
    Test: links a people's tongue to its entry, its gifts to theirs and its callings to theirs
    Status: closed (25 Dec, books3-1225): EncyclopediaLinks reads every place of the books (a chapter's lede, a
      section's head, an entry's account, rules, parts and facts, a table's cells) for its entries' titles, and links
      the first naming of each in each place, in the model both books are drawn from. A name several entries share is
      settled by the entry's own refs, else by its fact's family (Born with: a gift); one neither settles is left. The
      census (scripts/book-links.ts) counted 1,779 places naming an entry unlinked before the weave and 6 after (each a
      name two entries share); book-links.* holds each chapter's count, only falling
    When: M22-beta, Game

  @OR-9993 @P2 @requirement
  Scenario: The two columns keep things together without gaping white space
    Wanted: The books' two-column layout keeps an entry's parts together without the little cells that leave huge
      gaping white space; looked at on the contact sheets at 1280 and 390 | the owner, 24 December
      (asks/2026-12-17-encyclopedia-design.md)
    Status: open (24 Dec)
    When: M22-beta, Game

  @OR-9995 @P2 @direction
  Scenario: The parchment a fourth theme, and each world its own encyclopedia
    Wanted: The parchment becomes a theme of the player of its own, a fourth experience beside Westernesse's Mono,
      Tethys's Spectrum and Cosmoplite's untheme; and the encyclopedia is projected from the present simulation's
      data, so that each world has its own (Tethys's drawn with its own components) | the owner, 24 December
      (asks/2026-12-17-encyclopedia-design.md)
    Status: open (24 Dec)
    When: M22-gamma, Game

  @OR-9996 @P2 @requirement
  Scenario: Paintings the game gives no role shown in the encyclopedia
    Wanted: A painting the game gives no role is shown in the encyclopedia, treated as the library's plates are (the
      monochrome ink), so that the corpus is used | the owner, 24 December (asks/2026-12-17-encyclopedia-design.md)
    Status: open (24 Dec)
    When: M22-beta, Game

  @OR-9997 @P2 @requirement
  Scenario: The tarot in the DMG, and the cartomancer's deck
    Wanted: The tarot is listed in the DMG; the cartomancer is built out and joined to the tarot and the Deck of
      Multiplicity, and the books show how a deck is made once twelve cards are held | the owner, 24 December
      (asks/2026-12-17-encyclopedia-design.md)
    Status: open (24 Dec)
    When: M22-beta, Game

  @OR-9998 @P2 @requirement
  Scenario: Every section says what it holds
    Wanted: Every section of the books says, at its head, what it describes and what it includes | the owner, 24
      December (asks/2026-12-17-encyclopedia-design.md)
    Spec: test/small/book-heads.test.ts
    In: the books' heads
    Test: says at every section's head what it holds, its entries by name and its groups
    Status: closed (25 Dec, books3-1225): EncyclopediaHeads gives every section a line of what it holds, counted
      from its own entries (the first three by name, each a link) and groups; and where no intro survives for the
      reader, a terse line of what it describes (fifteen sections and two kinds: a calling's levels, its slots). The
      humanoids' group the peoples had emptied is gone
    When: M22-beta, Game

  @OR-9870 @P2 @requirement
  Scenario: The books link a condition, never define it again
    Wanted: "we don't need to explain every condition every time in every spell; conditions can just be a wikilink" |
      the owner, 24 December (asks/2026-12-17-spells.md)
    Spec: test/small/book-repetition.test.ts
    In: the books' repetition
    Test: tells a condition by its link, never its definition again (OR-9870)
    Status: closed (24 Dec, spells-1224): a condition a spell, a technique or a creature names is a link to its entry
      (EncyclopediaProse, MechanicsText's Told), its definition said there alone, and what sets it off said on its
      entry; a spell's account says nothing its kind line and stat line say (its level and slot, the save's difficulty,
      how long). Magic 20,877 words to 10,753
    When: M22-beta, Game

  @OR-9871 @P2 @requirement
  Scenario: What every entry of a chapter shares is said once
    Wanted: "make a close pass over all encyclopedia pages looking for similar cases where we're bloating our prose for
      no reason (I'd prefer slim/honest than repetitious)" | the owner, 24 December (asks/2026-12-17-spells.md)
    Spec: test/handbook.test.ts
    In: the handbooks
    Test: say on a creature's page its kinds, their breath and its variants
    Status: closed (24 Dec, spells-1224): what every kind may be met changed by, said once at the head of the bestiary
      (a page says its type's own: a golem's materials); the trait every people is born with, once at the head of the
      ancestries; the generator's "It fights with …" let go. Creatures 17,256 words to 9,686
    When: M22-beta, Game

  @OR-9872 @P2 @requirement
  Scenario: The books' repetition held by a ratchet
    Wanted: the clauses three entries or more tell alike, counted chapter by chapter, may only fall | spells-1224
    Spec: test/small/book-repetition.test.ts
    In: the books' repetition
    Test: tells nothing again more often than it did, chapter by chapter
    Status: closed (24 Dec, spells-1224): bun scripts/book-repetition.ts reads every entry as its page reads and says
      the words per page kind; the clauses told again, 2,421 before this pass, 685 after, kept in ratchets.json
      (book-repetition.*)
    When: M22-beta, Game

  @OR-9886 @P3 @requirement
  Scenario: Each land carries the succession in its own words
    Wanted: 48 lands' pages end on the same sentence, "The Rì's succession is open as the Ash advances." The saga wants
      every land to carry the crisis (test/encyclopedia: "carries the succession crisis … through every adventure"),
      and the review of the Empty Seat ruled out a repeated footer in what is said far off. Wanted: each land's heard
      tells the crisis as it bears there (the eleven that do already: "the Ash wants the bronze"), the census's lands
      falling from 54 | spells-1224 (book-repetition)
    Status: open (24 Dec)
    When: M22-beta, World

  @OR-9888 @P3 @requirement
  Scenario: A perk form said by what it is for
    Wanted: every weapon focus says "Practised with one kind of weapon: +1 to hit with it" and every armour guard its
      like, nineteen pages alike (data/rules/perks.mercy's says, one for the form): the form's words by its variable
      ("Practised with the axe"), the perks' count falling | spells-1224 (book-repetition)
    Status: open (24 Dec)
    When: M22-beta, World

  Scenario: tells a condition by its link, never its definition again (OR-9870)
    Spec: test/small/book-repetition.test.ts
    In: the books' repetition
    Test: tells a condition by its link, never its definition again (OR-9870)

  Scenario: tells nothing again more often than it did, chapter by chapter
    Spec: test/small/book-repetition.test.ts
    In: the books' repetition
    Test: tells nothing again more often than it did, chapter by chapter

  @OR-10065 @P2 @requirement
  Scenario: A creature's page links its actual variants
    Wanted: A creature's page links its actual variants, never says what it could be met changed by: each variant a
      world can field (a frost wolf, a skeletal one) its own page or the kind's page read through it (the kind's
      article with a variation laid on, e.g. ?region=frost), its numbers and words as that variant has them; the per-
      page "Variants" paragraph is cut (the lead, 25 December: what every kind may be is said once at the bestiary's
      head). The owner: "it's _interesting_ if we can show actual variations (I imagine a `?region=frost` or similar
      query-string to modify the article) but the current text for 'Variations.' under seemingly each creature is
      excessive and unncessary … The idea was to show links to the actual variants; not just that they 'could' appear
      with a given variation" | the owner, 25 December
    Status: open (25 Dec)
    When: M22-beta, Game

  @OR-10103 @P3 @requirement
  Scenario: A row to an entry in the frame shows its peek when held by touch
    Wanted: In the book in the frame, a row to an entry shows its peek (BookPeek, the row's say) when held by touch,
      as the book apart's wikilinks do, without taking the row's act; today it shows on hover and keyboard focus
      alone | split from OR-9990 (books3-1225, 25 Dec)
    Status: open (25 Dec)
    When: M22-beta, Game

  @OR-10496 @P2 @defect
  Scenario: The book says what a thing does, story first and then its effects, and a relic is on its own shelf too
    Wanted: The books' small cards show the effect, and the narrative before it, everywhere; the Staff of Power is found
      under the things of power | the owner, 28 December (asks/2026-12-22-sheet-encyclopedia-loops.md)
    Spec: test/small/book-effects.test.ts
    In: what the encyclopedia says a thing does
    Test: says what every thing of power does as a fight is fought, and what bearing it gives
    Status: closed (28 Dec): eighteen things of power said nothing of what they do on a blow or as a fight begins (the
      Staff of Power's 3d6 of force, all of the Sword of Ages), and seven modifiers had no words; a spell's page told
      its figures before its account; a card stopped at the first sentence, and five were read from a table's bare row;
      the six relics stood under Wonders alone. Three things are still in neither shelf, since half of what they do is
      not played (the turning rings, the Dun Rì waystone)
    When: M22-beta, Game

  @OR-10498 @P2 @requirement
  Scenario: Great staves that rival the Staff of Power, each best at something
    Wanted: A bunch of new powerful staves that give the Staff of Power a run for its money, so that it is not plainly
      the best; drawn from what the tournament finds strongest among items, as inspiration for more of the kind. Accepted
      where, borne by casters of three callings at three levels, no staff is best in more than half the readings
      | the owner, 28 December (asks/2026-12-22-sheet-encyclopedia-loops.md)
    Spec: test/duel-loops.test.ts
    In: great staves
    Test: are each the best for somebody: the Long Hour for a mage, the Closed Circle for a cleric, Power for a mystic
    Status: closed (28 Dec): the duels found that the Staff of Power was worth no more to a mage than a quarterstaff,
      all it did being in its blow. It has the SRD's +2 to Armor Class and saves now, and strengthens the harm of
      spells; and three stand beside it, drawn from the strongest things worn: the Long Hour (haste, from the Aeon
      Stone), the Closed Circle (an answer to every blow, from the Aegis of Eternity) and the Green Flood (each spell
      mends its caster). Of nine readings (mage, cleric and mystic at levels 3, 6 and 10) each of three is best
      in three: the Long Hour for the mage, the Closed Circle for the cleric, Power for the mystic
    When: M22-beta, Game

  @OR-12939 @P2 @defect
  Scenario: The card of a cross-reference in the books hovers by its word, and moves nothing of the page
    Wanted: "we lost the hover info box-card in the encyclopedia (instead of being a hovering card it now puts details
      above the nav area, displacing all nav links which looks miserable)" | the owner, 28 December
      (asks/2026-12-28-encyclopedia-pass.md)
    Spec: test/small/book-peeks.test.ts
    In: the books' peeks
    Test: sets the card on the paper, opaque, taking no pointer, never over the line it came from
    Status: closed (28 Dec, join-1229): the card of a cross-reference hovers again, just under its word, or above where
      the page ends, and the contents' links keep their places; it had been put at the head of the contents since 25
      December, moving every link down as it came. On a phone it still opens in the text, under its paragraph
    When: M22-beta, Game

  @OR-12418 @P2 @defect
  Scenario: A long page of the books lays out what is near the screen, and one entry alone lays out no chapter
    Wanted: The encyclopedia "feels a bit heavier/sluggish/bloated"; "I suspect the encyclopedia perf is more just poor
      component-craft" | the owner, 28 December (asks/2026-12-28-encyclopedia-pass.md)
    Spec: test/small/book-pages-light.test.ts
    In: a long page of the books
    Test: lays out each spread and table as it nears the screen, its height told beforehand
    Status: closed (28 Dec, join-1229): every page laid out all its entries before anything was read, and an entry opened
      alone laid out its whole chapter unseen. Each spread, each table and each letter of the printed index is laid out
      as it nears the screen, and the chapter behind an entry is not laid out. At 1280, loaded in ms: the spells 1,849
      and now 320; one spell 1,692 and 221; the creatures 1,512 and 279; arms 1,395 and 505; lives 1,111 and 295. Links
      land as they did, and find reaches the last entry of a page
    When: M22-beta, Game

  @OR-12419 @P2 @requirement
  Scenario: The books carry no more than is read
    Wanted: A concerted pass over the encyclopedia, page by page, for what makes it heavy | the owner, 28 December
      (asks/2026-12-28-encyclopedia-pass.md, DR-507). The page of spells is 1,130 KB: 198 of it the cards' words, 152
      its marks, written out at every entry, and 66 its contents; a trial sends 7.2 MB, with a map of 6.1 MB beside
      it. Accepted where no page is over 500 KB, a trial sends under 2 MB, and every page has been looked at, 1280
      and 390 wide
    Note: Measured in a browser on this machine, 29 December, nothing mended yet. The site was served from the machine
      itself, which had other work, so a difference under a fifth says nothing; each time is the middle of five to seven
      readings, and a phone is 390 wide with its processor held to a quarter of its speed. Compressed bytes, then elements:
      spells 1,138 KB (155 sent), 18,732; lives 571 (59), 11,259; creatures 508 (72), 9,734; arms 488 (67), 9,820; the
      planes, the least of them, 66 (17), 245. First drawn in 170 to 240 ms at 1280 and in 150 to 190 at 390, on a phone in
      150 to 350: that is not where the weight is felt. Ready to be used: spells 286 ms (a phone 1,200), arms 299 (1,112),
      lives 279 (761), creatures 264 (834), the planes 93 (443). The filter's first letter: spells 74 ms for 734 rows (459),
      arms 45 for 443 (288), lives 34 for 277 (163), creatures 27 for 209 (114); "fire" 2 to 9 (10 to 47); cleared, 23 to 45
      (88 to 225). The three heaviest causes, each by the page measured again without it, turn about:
      (1) An entry read alone is read out of its whole chapter, at every press of a link: for one spell, 1,138 KB and 18,732
      elements to show 86. Sent by itself it is ready in 65 ms where it was 162, and on a phone in 228 where it was 674.
      (2) The marks' pictures. Each is 256 px square and some 30 KB, drawn at 22 px beside a name, and those near the head are
      sent with the page: 41 of the arms' 43 pictures, 1.15 of their 1.23 MB. Without its pictures the page of arms is ready
      in 176 ms where it was 295, and on a phone in 657 where it was 1,126, first drawn in 151 where it was 356; spells, with
      five marks, in 893 where it was 1,124.
      (3) The paper's grain, two patterns of noise (Folio, and books.css in the game) worked out again under every part of the
      page drawn: painting the spells as they come takes 306 ms with it and 83 without at 1280, 216 and 38 at 390; arms 220
      and 54, 167 and 36; and fifteen screens of the spells scrolled 793 and 280, 386 and 196.
      Next after them, the entries nobody has come to: with none sent, spells are ready on a phone in 792 ms and arms in 745;
      and the filter's first letter, which makes a row for every entry that has it. Without the words of the cards that open
      beside a link, or the drawn marks, little changed. Scrolled, no frame took over 32 ms and the middle one took 17, so
      the page has no need to have its rows made by script as they come into view.
      Mended since, each read again beside the page as it was, turn about, three times each way:
      (1) Every entry has a page of its own, written at the build (ability-fireball.html, 4 KB at the middle of them and 22 KB
      at the most), and the styles and script such pages share are a file kept by the browser. A spell pressed in its chapter
      sends 12 KB where it sent 155, sets out 88 elements where it read 18,732, and is ready in 32 ms where it was 142, on a
      phone in 115 where it was 544. A thing in the pack, asked of the front door, is read on a phone in 283 ms where it was
      807, and a name linked in a scene goes past the front door to its entry. The site is 3,144 files and 13 MB the larger
      (2) The build writes each mark at 64 pixels beside a name (2 KB) and 128 at a head (7), in the paper's ink, so that no
      filter lies over any, and a name's is a ground its class gives: an element of its own had asked for its picture anew
      at each of 589 names, which was more of the wait than the pictures' bytes. A phone's contents, laid out open and then
      shut at the page's end, are shut as they are met. The page of arms is ready on a phone in 636 ms where it was 928 (five
      times each way), at 1280 in 236 where it was 312, and sends 325 KB where it sent 1,462; spells on a phone in 747 where
      it was 874. In the frame the book's cards still draw the game's own pictures
      (3) The paper is laid once, on a layer of its own that nothing scrolls, and its slow mottle is a picture of 10 KB drawn
      by the same noise (scripts/book-vellum.ts); the look is the old one to three levels in 255. Painting the spells as they
      come takes 120 ms at 1280 where it took 268, and 62 at 390 where it took 303; arms 137 and 268, 111 and 210. Fifteen
      screens of the spells scrolled, 112 and 779, 154 and 536; of arms, 123 and 506, 175 and 477. The machine was busy: nine
      more readings of the spells at 1280 gave 158 where the old gave 333, the best of them 109 and 236. The game's own pages
      of the book, 125 and 498 at 1280, 39 and 342 at 390. With a flat paper the spells took 105: the rest is the words
      Left: seven more readings of the spells at 1280 gave 134 where the old gave 283, so 120 is not yet surely met, and what
      is over it is the words and the fine grain; two pages are over 500 KB, the spells 1,110 and lives 540, for the entries
      nobody has come to; and a trial still sends 7.2 MB
    Status: open (28 Dec)
    When: M22-beta, Game

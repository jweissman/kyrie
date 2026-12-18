# I. Play › Character development, charms and the Book.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: The Book that grows to hold skills, abilities, perks, knowledge, a company and distinctions

  Scenario: holds each bond in the book's bonds, the screen's rows every client draws on the character's page
    Spec: test/small/town-standing.test.ts
    In: the path to companionship with the first town
    Test: holds each bond in the book's bonds, the screen's rows every client draws on the character's page

  Scenario: say a person by one word, their wealth read from their purse, which changes when the coin does
    Spec: test/small/town-natures.test.ts
    In: the natures of the first town's people
    Test: say a person by one word, their wealth read from their purse, which changes when the coin does

  Scenario: sets the character in a frame of three columns: the body, what they do, what they carry
    Spec: test/features/interface/backstage-owns-the-page.pin.test.ts
    In: Interface › The backstage owns the page
    Test: sets the character in a frame of three columns: the body, what they do, what they carry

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
    Sources: OR-8189 (slice 2 of doc/design/character-page-2026-12-11.md: what they do)

  Scenario: calls a cantrip a cantrip, a first-level spell a spell of level 1, and a third-level one not yet
    Spec: test/features/interface/character-does.pin.test.ts
    In: Interface › What they do
    Test: calls a cantrip a cantrip, a first-level spell a spell of level 1, and a third-level one not yet
    Sources: OR-8189 (slice 2 of doc/design/character-page-2026-12-11.md: what they do)

  Scenario: shows the difficulty a cast rolls against, for the spells and each act that is resisted
    Spec: test/features/interface/character-does.pin.test.ts
    In: Interface › What they do
    Test: shows the difficulty a cast rolls against, for the spells and each act that is resisted
    Sources: OR-8189 (slice 2 of doc/design/character-page-2026-12-11.md: what they do)

  Scenario: draws the slots as circles in ink, filled while ready, and says each skill with its check
    Spec: test/features/interface/character-does.pin.test.ts
    In: Interface › What they do
    Test: draws the slots as circles in ink, filled while ready, and says each skill with its check
    Sources: OR-8189 (slice 2 of doc/design/character-page-2026-12-11.md: what they do)

  Scenario: draws a cell for every slot the catalog wears a thing in, in the body's order, a ring to each hand
    Spec: test/features/interface/character-carries.pin.test.ts
    In: Interface › What they carry
    Test: draws a cell for every slot the catalog wears a thing in, in the body's order, a ring to each hand
    Sources: OR-8189 (slice 4 of doc/design/character-page-2026-12-11.md: what they carry)

  Scenario: fills one ring cell with a ring worn and both with two, and holds as worn just what the pack has in use
    Spec: test/features/interface/character-carries.pin.test.ts
    In: Interface › What they carry
    Test: fills one ring cell with a ring worn and both with two, and holds as worn just what the pack has in use
    Sources: OR-8189 (slice 4 of doc/design/character-page-2026-12-11.md: what they carry)

  Scenario: says what is carried against what can be, as the rules read it
    Spec: test/features/interface/character-carries.pin.test.ts
    In: Interface › What they carry
    Test: says what is carried against what can be, as the rules read it
    Sources: OR-8189 (slice 4 of doc/design/character-page-2026-12-11.md: what they carry)

  Scenario: says a torch put out in daylight as carried with what is left of it, never as lit; lit where it is dark
    Spec: test/features/interface/character-carries.pin.test.ts
    In: Interface › What they carry
    Test: says a torch put out in daylight as carried with what is left of it, never as lit; lit where it is dark
    Sources: OR-8189 (slice 4 of doc/design/character-page-2026-12-11.md: what they carry), OR-8008

  Scenario: draws the body plan by the body, an empty slot by its name alone, the pack under it and the load, in ink
    Spec: test/features/interface/character-carries.pin.test.ts
    In: Interface › What they carry
    Test: draws the body plan by the body, an empty slot by its name alone, the pack under it and the load, in ink
    Sources: OR-8189 (slice 4 of doc/design/character-page-2026-12-11.md: what they carry)

  Scenario: draws the modifier large and the word under it, never the score beside the word
    Spec: test/small/sheet-word-or-number.test.ts
    In: a quality said by its modifier, its word the caption
    Test: draws the modifier large and the word under it, never the score beside the word
    Sources: OR-8189 (slice 1 of doc/design/character-page-2026-12-11.md), reversing OR-7410 for the sheet alone

  @OR-9723 @P2 @direction
  Scenario: The encyclopedia's entrance pages invite
    Wanted: The encyclopedia's entrance pages (the bestiary's, and every page that opens a part) are largely empty:
      each gathers what its part holds and invites a reader in, an opportunity for content | The owner, 24 December
      (asks/2026-12-24-encyclopedia-notes.md)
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

  @OR-9990 @P2 @requirement
  Scenario: A wikilink hovered shows its entry in a small modal
    Wanted: A wikilink hovered (or held, by touch) shows its entry's head in a small modal over the page, as the
      play's own words will: "an interaction design element we want in the main app flow"; never floating over the
      text it came from in a way that hides what is read | the owner, 24 December (asks/2026-12-24-encyclopedia-
      design.md)
    Status: open (24 Dec)
    When: M22-beta, Game

  @OR-9992 @P2 @requirement
  Scenario: Everything that can be a wikilink is one
    Wanted: Almost anything that can be a wikilink is one (a tongue named under a people, Quenya under the Elves,
      links to Tongues), found by a census of the books' words that name an entry and are not linked, held by a
      ratchet that only falls | the owner, 24 December (asks/2026-12-24-encyclopedia-design.md)
    Status: open (24 Dec)
    When: M22-beta, Game

  @OR-9993 @P2 @requirement
  Scenario: The two columns keep things together without gaping white space
    Wanted: The books' two-column layout keeps an entry's parts together without the little cells that leave huge
      gaping white space; looked at on the contact sheets at 1280 and 390 | the owner, 24 December
      (asks/2026-12-24-encyclopedia-design.md)
    Status: open (24 Dec)
    When: M22-beta, Game

  @OR-9995 @P2 @direction
  Scenario: The parchment a fourth theme, and each world its own encyclopedia
    Wanted: The parchment becomes a theme of the player of its own, a fourth experience beside Westernesse's Mono,
      Tethys's Spectrum and Cosmoplite's untheme; and the encyclopedia is projected from the present simulation's
      data, so that each world has its own (Tethys's drawn with its own components) | the owner, 24 December
      (asks/2026-12-24-encyclopedia-design.md)
    Status: open (24 Dec)
    When: M22-gamma, Game

  @OR-9996 @P2 @requirement
  Scenario: Paintings the game gives no role shown in the encyclopedia
    Wanted: A painting the game gives no role is shown in the encyclopedia, treated as the library's plates are (the
      monochrome ink), so that the corpus is used | the owner, 24 December (asks/2026-12-24-encyclopedia-design.md)
    Status: open (24 Dec)
    When: M22-beta, Game

  @OR-9997 @P2 @requirement
  Scenario: The tarot in the DMG, and the cartomancer's deck
    Wanted: The tarot is listed in the DMG; the cartomancer is built out and joined to the tarot and the Deck of
      Multiplicity, and the books show how a deck is made once twelve cards are held | the owner, 24 December
      (asks/2026-12-24-encyclopedia-design.md)
    Status: open (24 Dec)
    When: M22-beta, Game

  @OR-9998 @P2 @requirement
  Scenario: Every section says what it holds
    Wanted: Every section of the books says, at its head, what it describes and what it includes | the owner, 24
      December (asks/2026-12-24-encyclopedia-design.md)
    Status: open (24 Dec)
    When: M22-beta, Game

  @OR-9870 @P2 @requirement
  Scenario: The books link a condition, never define it again
    Wanted: "we don't need to explain every condition every time in every spell; conditions can just be a wikilink" |
      the owner, 24 December (asks/2026-12-24-spells.md)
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
      no reason (I'd prefer slim/honest than repetitious)" | the owner, 24 December (asks/2026-12-24-spells.md)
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

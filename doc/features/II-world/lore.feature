# II. World › Lore and history.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Lore, history and the codex

  Scenario: The encyclopedia tells of the old makers and the gods
    Spec: test/encyclopedia.test.ts
    In: the Encyclopedia of Imbar
    Test: tells of the old makers, those after them, and the gods

  Scenario: a proper noun met in play is found in the in-game reference with what the company knows of it
    Wanted: a proper noun met in play is found in the in-game reference with what the company knows of it
    Toward: test/features/prose/voice-and-lore.pin.test.ts (Prose › Codex of world lore: it.todo)

  @OR-354 @P2 @requirement
  Scenario: Lore, history and the codex
    Wanted: Lore, history and the codex: the capability as its pins hold it (a proper noun met in play is found in the
      in-game reference with what the company knows of it) | the feature map, 24 Nov (doc/architecture/feature-map.md:
      a capability pinned that no request asked for)
    Status: open (24 Nov)
    How: 0 of 1 pins met; open: a proper noun met in play is found in the in-game reference with what the company
      knows of it
    When: M22-beta, feature map

  @OR-4019 @P3 @direction
  Scenario: Whether the Account bible is withdrawn as a corpus-wide authoring mand
    Wanted: Whether the Account bible is withdrawn as a corpus-wide authoring mandate and kept as one period's and one
      region's tradition (the report's first immediate action)
    Status: open (29 Nov)
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was WB-07
      (doc/architecture/record.md)
    When: re-heard, 29 Nov

  @OR-7170 @P2 @requirement
  Scenario: cuts every cell of the nine sheets to ink on nothing, each where the registry says
    Spec: test/small/encyclopedia-emblems.test.ts
    In: the owner's emblems, cut and registered (OR-7170)
    Test: cuts every cell of the nine sheets to ink on nothing, each where the registry says
    Status: closed (2 Dec, encyc-1202): the owner's nine sheets at assets/emblems cut by scripts/emblem-cut.py (its
      rules found as the player characters' sheets' are, each cell keyed from its parchment to ink on nothing, 256 px
      WebP) under web/reader/paintings/emblems; one registry, data/paintings/emblems.json's `drawn`, each cell an
      emblem of a category `set:cell` (ontology, callings, orders, items, weapons, mundane: 72) and its word; the
      wonders' nine cut as plates (paintings/plates/wonders, their parchment kept: two are drawn in light), never
      emblems. Also proved by › lets no emblem stand for a single thing: every one a category, the wonders plates
      apart
    When: the encyclopedia's emblems, filed 2 Dec

  @OR-7171 @P2 @requirement
  Scenario: opens on a contents that holds every part, chapter, heading and group, each part by its emblem
    Spec: test/small/encyclopedia-emblems.test.ts
    In: the encyclopedia organised by them (OR-7171)
    Test: opens on a contents that holds every part, chapter, heading and group, each part by its emblem
    Status: closed (2 Dec, encyc-1202): doc/design/encyclopedia-architecture.md (archived: docs-prune-2026-12-28). The
      book read by nine parts, the
      ontology's emblems (EncyclopediaParts); its opening page a composed contents, the four each by its part's
      emblem (in the game's book too), then every part, chapter, heading and group, linked; a chapter's contents
      every group; the engine names each section's and entry's category (EmblemCategories: the creatures' orders,
      the wonders worn grouped by kind, the weapons and armour by theirs), drawn at text size in the paper's ink
      (emblem-ink) on section heads, kind lines (a link to the group) and table rows. Also proved by › heads the
      creatures' orders and the wonders' kinds by their emblems, and an entry's kind line by its own; › gives each
      of the four its part's emblem; test/features/interface/encyclopedia-four.pin.test.ts
    When: the encyclopedia's emblems, filed 2 Dec

  @OR-7172 @P2 @requirement
  Scenario: An emblem drawn wherever its category is named
    Wanted: An emblem drawn wherever its category is named: the pack, a store's wares, a thing's own page, a title line
      ("[animal] Dragon"), the Spectrum in its own cells and the typewriter as a word | the owner, 29 November: "Use
      them as a more general pattern and category language to simplify interfaces"
    Status: open (2 Dec)
    How: one registry every client draws; near-monochrome, never an Atlas colour (test/small/colour-grammar holds)
    When: after OR-7171

  @OR-7173 @P2 @requirement
  Scenario: Legendary items in every category, each with its emblem
    Wanted: Legendary items in every category, each with its emblem: several per category, at least one each, of the
      18 item kinds, the 9 weapons and the mundane kinds where a legend fits | the owner, 29 November
    Status: open (2 Dec)
    How: catalog entries with their own powers, each met in play by a proof slice, rolled on Deem's treasure tables
      (rare, deep or by story), never placed by hand
    When: the encyclopedia's emblems, filed 2 Dec

  @OR-7174 @P2 @requirement
  Scenario: Each world holds one of the nine singular wonders, never two alike
    Wanted: Each world holds one of the nine singular wonders, never two alike: bone armour, the dark crystal, the oil
      lamp, the dragon-helm, black armour, the light crystal, the wizarding ring, the jeweled torc, the inner-light
      crystal; its history told and its illustration its plate | the owner, 29 November
    Status: open (2 Dec)
    How: placed by the world's generation keyed by stable identity; a spec over twenty worlds
    When: the encyclopedia's emblems, filed 2 Dec

  @OR-7175 @P3 @direction
  Scenario: draws the owner's drawing where it has room, the line glyph only where none stands for the thing (OR-7175)
    Spec: test/small/encyclopedia-emblems.test.ts
    In: the encyclopedia organised by them (OR-7171)
    Test: draws the owner's drawing where it has room, the line glyph only where none stands for the thing (OR-7175)
    Status: closed (2 Dec, encyc-1202), decided on the contact sheets: the drawing wins wherever it has room (20 px and
      up: a section's head, a kind line, the contents, a card, a calling named in a "See also"); the line glyph stays
      where a mark must be tiny or is drawn in text (the rail's 16 px, the Spectrum's cells, the terminal's
      characters) and where no drawing stands for the thing (a people, a life, a school). A calling's page keeps its
      figure by its name (OR-2512), its drawn emblem on its kind line. Asked: whether the owner's drawn emblems
      replace the line glyphs or stand beside them (the lead, 2 December)
    When: the encyclopedia's emblems, filed 2 Dec

  @OR-7300 @P2 @requirement
  Scenario: A wikilink in any told words resolved when its text is compiled
    Wanted: A wikilink in any told words resolved when its text is compiled: a `[[label|Entry]]` in a .kyr's says, a
      rule's line or a template's is resolved against the encyclopedia's names as the module compiles and fails at its
      line where none is named, as a scene script's is (Wikilinks.lines, SceneModules.links); today only scene scripts
      and the encyclopedia's own text resolve, and a .kyr's passes through as written | the owner, 2 December
      (`SONYA. So you want to visit [[the big city|Dun Rierdan, City of Seven Gates]]`)
    Spec: test/small/wikilinks.test.ts
    In: wikilinks in told words
    Test: resolves a .kyr's wikilink as its module is read, and fails it at its line where none is named
    Status: closed (12 Dec): a .kyr's wikilinks resolved where every reader of a module's sources goes
      (SceneModules.lower), against the encyclopedia's names, the module failed at its file and line otherwise; a
      template's (.kyrt), read by another path, split to OR-8357
    How: the module compiler's string literals through Wikilinks.resolve with the names file; the page and the plain
      clients already draw them (Typography.spans, Told.Link)
    When: the encyclopedia's emblems, filed 2 Dec

  @OR-7301 @P3 @requirement
  Scenario: The stag's plate painted on the bestiary's ground
    Wanted: The stag's plate painted on the bestiary's ground: paintings/animals/stag is a full painting (sky, trees,
      no parchment), the one of 190 plates that no key takes to the paper; with the feathering gone (2 December) it
      would print as a hard dark square wherever an entry names it. No entry does today | encyc-1202's measure of the
      plates' grounds
    Status: open (2 Dec, encyc-1202)
    How: a reshoot on the menagerie's parchment, or a plate cut from a sheet of the owner's; test/small/
      encyclopedia-emblems holds the plates unfaded
    When: the encyclopedia's emblems, filed 2 Dec

  @OR-7202 @P1 @requirement
  Scenario: The encyclopedia note stays with the object of attention until attention moves
    Wanted: The encyclopedia note stays with the object of attention until attention moves: soft committing to
      something may show its note, which stays until the player directs attention elsewhere; it never flickers with
      the pointer, an animation or a recomposition, and retains the last meaningful object of attention | the owner, 2
      December (doc/design/direction-2026-12-02-grammar.md (archived: docs-prune-2026-12-28))
    Spec: test/class-page-browser.test.ts
    In: the class page as an instrument
    Test: holds the note through the pointer leaving, the turn ending and the window resized; follows attention
    Status: closed (13 Dec): creation's encyclopedia note keeps the last card attended (CallingNote.useKept), held
      through the pointer leaving, the wheel's turn ending and the window resized, and following attention to the row
      the hand rests on; the browser spec green at 1280, 1366 and 390, its stale claims (parchment, six callings)
      brought to the dark glass ruling and the country's five
    How: the note keyed to the engine's attended object, not to hover; a browser spec through pointer-leave,
      animation end and recomposition
    When: the grammar of the interface, filed 2 Dec

  @OR-7716 @P2 @requirement
  Scenario: The encyclopedia as three tomes over at most nine kinds
    Wanted: The encyclopedia is three tomes (the Game Manual; the Menagerie of creatures and ancestries; the Design
      Manual, the lore bible and the planes), its rail at most nine top kinds, each able to appear in each tome; the
      tomes differ by depth and kind of knowledge | the owner, 4 and 5 December
    Spec: test/small/encyclopedia-emblems.test.ts
    In: the encyclopedia organised by them (OR-7171)
    Test: reads as three books, every chapter in one, each by the parts that hold its chapters
    Status: closed (12 Dec): three books (EncyclopediaBooks: the Players' Book, the Bestiary, the Keeper's Book), every
      chapter in one; the contents read book by book, each by the nine parts' emblems holding its chapters, so a part
      appears in each book it has chapters in; a chapter's head names its book and part; the tabs in the books' order
    How: the contents' kinds counted by a spec, nine or fewer
    When: M23, Game

  @OR-7718 @P3 @direction
  Scenario: One query layer over the known
    Wanted: A query layer over the company's known facts, perhaps an existing layer (the command script with Mercy)
      rather than a new language, and around it the encyclopedia, every detail not in the narration, the cards and hover
      details | the owner, 6 December
    Status: open (7 Dec, register-1207)
    How: a design note first; held for the next sprint
    When: M23, Instruments

  @OR-7719 @P2 @requirement
  Scenario: A page for every entry, with its flavour, organised by kind
    Wanted: Every entity has a page of its own: "if worth a custom emblem, worth a few lines of description and flavor
      text"; the entries organised (plants within Life, their life cycle, agriculture, commerce and alchemy), not lists
      | the owner, 5 December
    Status: open (7 Dec, register-1207)
    How: a census of entries without a page or flavour, held to fall
    When: M23, World

  @OR-7782 @P2 @requirement
  Scenario: holds as wonders only instruments, engines, phenomena and marked relics (OR-7782)
    Spec: test/small/encyclopedia-kinds.test.ts
    In: the encyclopedia files each thing by its kind
    Test: holds as wonders only instruments, engines, phenomena and marked relics (OR-7782)
    Status: closed (8 Dec, cyclo-1208): the wonders are the countries' (data/generation/scenes/wonders.json), each
      filed by kind in data/rules/encyclopedia-kinds.json (9 instruments, 17 engines, 20 phenomena) and told as one
      who meets it sees it; six relics by explicit mark; every other thing of power is treasure, with the arms.
      Misfiled before 60 of 67 (every catalog magic item but the relics), after 0
    Sources: the owner's browse of the encyclopedia, 5 December (asks/2026-12-08-encyclopedia-browse.md (archived: docs-decisions-2026-12-28))
    When: M22-beta, cyclo-1208

  @OR-7812 @P2 @requirement
  Scenario: Every creature told with a description of its own
    Spec: test/small/encyclopedia-depth.test.ts
    In: the encyclopedia gives every part of Imbar a useful account
    Test: shows each kind through the information that makes it useful
    Status: closed (9 Dec, codex/2026-12-09-srd-encyclopedia): every creature page has its own description; the
      turret's existing description is no longer mistaken for engine metadata, and the seven lineage adaptations
      formerly without prose now say what their resistance means. Of the four under 120 characters two remain short
      (the cow's 114, the hen's 102), real descriptions left to OR-8508's deepening, never padded
    Sources: the owner's browse of the encyclopedia, 5 December (asks/2026-12-08-encyclopedia-browse.md (archived: docs-decisions-2026-12-28))
    When: M22-beta, cyclo-1208

  @OR-7788 @P2 @requirement
  Scenario: The encyclopedia ordered as three books
    Wanted: the encyclopedia ordered as three tomes (a players', a bestiary, a keeper's: PHB, MM, DMG), at most nine
      top kinds, a page for each entity with its flavour, not single entries in long chapters. A separate pass
    Spec: test/small/encyclopedia-emblems.test.ts
    In: the encyclopedia organised by them (OR-7171)
    Test: reads as three books, every chapter in one, each by the parts that hold its chapters
    Status: closed (12 Dec): ordered as the three books (OR-7716's closure); its remainder, a page for each entity
      with its flavour rather than entries in long chapters, is OR-7719's
    Sources: the owner's browse of the encyclopedia, 5 December (asks/2026-12-08-encyclopedia-browse.md (archived: docs-decisions-2026-12-28))
    When: M22-beta, cyclo-1208

  @OR-8152 @P2 @requirement
  Scenario: A Glossary of every named entity of the lore and the stories
    Wanted: Every named person, place, people, thing and event of the lore and the stories, each with what the world lets a
      reader know, redacted where the truth is unknown or kept uncertain even to the authors, linked to where it is met;
      generated from the corpus's named entities, never hand-kept | the owner, 10 December (asks/2026-12-10-glass-glossary-annals.md (archived: docs-decisions-2026-12-28))
    Status: open (10 Dec)

  @OR-8357 @P3 @requirement
  Scenario: A template's wikilink resolved when the template is read
    Wanted: A `[[label|Entry]]` in a Kyr template (.kyrt) resolved against the encyclopedia's names as the template is read, failing at its line, as a module's .kyr now is (split from OR-7300) | the owner, 2 December
    Status: open (12 Dec)
    When: M23, Instruments

  @OR-8503 @P1 @requirement
  Scenario: The encyclopedia asks which book first, then sets out the book's subjects as cards
    Wanted: Entered (from play, or the title's quiet book link), the encyclopedia asks which book is wanted: the player's handbook, the bestiary and the referee's guide, the referee's guide only once a life has played past a few scenes. Then that book's subjects are cards to choose, and a subject its entries. Wandering is kept (cross-links, a book's index), never the way in | the owner, 13 December, night (asks/2026-12-13-encyclopedia.md (archived: docs-decisions-2026-12-28))
    Spec: test/features/interface/encyclopedia-four.pin.test.ts
    In: Interface › The encyclopedia, brought back subtly
    Test: asks which book first, the referee's guide once a life has gone past its first few scenes, in both clients
    Status: closed (10 Dec, encyc-1210): the title's book mark opens the engine's question, which book (BookPages:
      the player's handbook, the bestiary; the referee's guide once this browser has kept a life past its first six
      chronicled moments, BooksSeasoned, said plainly where it is not yet open); a book its subjects as cards in the
      order of urgency (Books, the one source); the callings, ancestries and perks opened in the frame, the rest apart.
      The book apart opens the same way (EncyclopediaShelf: the question, a book's page of subject cards over its
      whole index, the search after the question). Also proved by › sets out a book's subjects as cards, most urgent
      first, each opened here, and back to the books. Contact sheets at 1280, 390 and 1920 (encyclopedia walk)
    When: M22-beta, Game

  @OR-8504 @P1 @defect
  Scenario: Every entity named in play opens its own entry
    Wanted: An individual entity's entry cannot be seen: a person, a place, a thing, a kind or a rule the player meets has no page of its own to open. Acceptance: every entity of a census of the golden walk's frames opens an entry, which says what the company knows of it (knowledge belongs to characters) | the owner, 13 December, night (asks/2026-12-13-encyclopedia.md (archived: docs-decisions-2026-12-28))
    Spec: test/book-entries.test.ts
    In: every entity its own entry
    Test: opens whatever play links to: every creature, every thing and every name in the told words
    Status: closed (10 Dec, encyc2-1210): every entry of the book a page of its own in the frame (BookEntries, read
      from encyclopedia/book.js: EncyclopediaData, 2,361 entries, 150 KB gzipped), by the anchor play links with; a
      subject its sections as cards, a section its entries, an entry its kind by its emblem, its plate in ink, its
      words, what it does in play, the entries it names and the way back. In play a link opens the entity's own page
      over the game (EncyclopediaOverlay draws BookPage; its way back to the place a row of the frame's), never a
      chapter in a frame apart. Every creature (135), every thing the game plays (506, a thing now linked to its kind
      of item; a variant opens its kind's page) and every wikilinked name (2,156) opens its entry; a link to nothing
      the book tells of says so. Also proved by › gives every entry of the book a page of its own, its name, its words
      and the way back to its section. The people and places named in play, with what the company knows of them, split
      to OR-8510
    Note: 14 December (books-1214), the owner: "it shouldn't have to use the menu action items to navigate; and we
      shouldn't completely lose the collective 'at once' view … We shouldn't lose the top Rail entirely … there needs to
      be a link somewhere back to the encyclopedia front door" (asks/2026-12-14-encyclopedia-navigation.md (archived: docs-decisions-2026-12-28)). The entries are reached in the one encyclopedia
      since: the title's mark opens it apart at its front door (OpeningPages.book: read), and a link in play opens it
      over the game at the entry (EncyclopediaOverlay, an iframe of its own pages: the front door's ?id= takes it to
      its chapter, the entry in view among the chapter's entries at once), its rail of books and chapters and its front
      door in its own head, its own way back putting it away (EncyclopediaHtml.within). The frame's book pages unused
      since, to be deleted (OR-8584)
    When: M22-beta, Game

  @OR-8510 @P1 @requirement
  Scenario: The people and places named in play each open an entry of what the company knows
    Wanted: A person or a place met in play opens an entry of its own, saying what the company knows of it and no more
      (knowledge belongs to characters, truth to the world): today only the book's kinds, things and named words do.
      Split from OR-8504 | the owner, 13 December, night (asks/2026-12-13-encyclopedia.md (archived: docs-decisions-2026-12-28))
    Status: open (10 Dec, encyc2-1210)
    How: read through the one query layer over the known (OR-7718); a census over the golden walk's frames, its count
      of the named without an entry held by a ratchet that only falls
    When: M22-beta, Game

  @OR-8505 @P1 @defect
  Scenario: Everything in the encyclopedia has its emblem
    Wanted: Many entries draw no emblem. Acceptance: a census of every entry's emblem, its ratchet falling to none missing; an emblem chosen from the emblem language by what the thing is, never a blank | the owner, 13 December, night (asks/2026-12-13-encyclopedia.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/encyclopedia-emblem-census.test.ts
    In: the emblem census
    Test: gives every entry of the book its emblem from the one language, never a blank
    Status: closed (10 Dec, encyc2-1210): every entry its emblem by what it is (EncyclopediaEmblems): the owner's drawn
      emblem of its category, a part's generic one giving way to a nearer sign; else its line glyph (a people's, a
      calling's, a gift's, a kind of life's by its group, a spell's by its school or domain, a god's and a domain's by
      the cleric's way that answers in it, a condition's and a creature's power by what it does); else the drawn emblem
      of what it is a kind of; last its part's. None without (1,384 had none); 584 stand on their part's alone, held by
      a ratchet that only falls (the rope, the lands, the subtler conditions), their own signs OR-8511's. Drawn in the
      frame (a line glyph in the paper's ink beside the drawings) and apart. Also proved by › stands no more entries on
      their part's emblem alone than it did (it only falls)
    When: M22-beta, Game

  @OR-8511 @P2 @requirement
  Scenario: The emblem language holds a sign for the things that stand on their part's alone
    Wanted: 584 entries of the book are marked only by the emblem of the part they stand in: the gear an expedition
      lives by (237: rope, crowbar, bedroll, ladder), the lands of rumour (58, by their country), the subtler
      conditions (109), the creatures' traits (36), the techniques, the skills. Each wants a sign of what it is: a sheet
      of tools and gear from the owner as the nine sheets were drawn, the places' glyphs for a land by its terrain, and
      the spells' for the rest. Split from OR-8505; beside OR-2534 (items' icon language) | the encyclopedia's builder,
      10 December
    Status: open (10 Dec, encyc2-1210)
    How: the census (test/small/encyclopedia-emblem-census) and its ratchet falling as each sign lands; the sheet is the
      owner's to draw
    When: M22-beta, Game

  @OR-8506 @P1 @requirement
  Scenario: The encyclopedia is ordered by urgency
    Wanted: Entries are ordered by how intolerable it is that the player does not know them: what decides a life (danger, a rule that kills, the economy at the start) first and fullest, the curious after. Acceptance: each book's order given by a stated urgency for each subject, held by a spec | the owner, 13 December, night (asks/2026-12-13-encyclopedia.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/book-urgency.test.ts
    In: the books ordered by urgency
    Test: states every subject's urgency and why, and sets each book's subjects most urgent first
    Status: closed (10 Dec, encyc2-1210): every subject states its urgency and why (Books.subjects: the callings
      first, "everything a life does is its calling's", then conditions, arms, magic, perks, peoples, lives; the
      creatures before the plants; the wonders before the lands, gods, history, planes and tongues), each book's
      order read from it in the frame and apart. The order of the entries within a subject split to OR-8512
    When: M22-beta, Game

  @OR-8512 @P2 @requirement
  Scenario: Within a subject, the entries most urgent to know come first
    Wanted: A subject's entries ordered by urgency too, not by the catalog's order: the creatures by how deadly they are
      to a company of its level, the conditions by what they do to a body, the arms by what an expedition needs first.
      Split from OR-8506 | the encyclopedia's builder, 10 December
    Status: open (10 Dec, encyc2-1210)
    How: an urgency read from each entry's mechanics (a creature's worth, a condition's harm), the subject's order from
      it, held by a spec
    When: M22-beta, Game

  @OR-8507 @P1 @requirement
  Scenario: The encyclopedia is parchment, organic, its rubrics red
    Wanted: The darklight treatment (the plates in photo negative on the dark glass) does not work, and the muddy mid-dark ground tried before made its plates stand out. The encyclopedia becomes the books' own light application: organic parchment, carefully designed, its plates in 1-2 bit ink, its words in ink, red rubrics the one eased colour (headings, initials, a rule's number), monochrome the fallback. Acceptance: the contact sheets at 1280, 390 and 1920, looked at; their contrast ratchet held | the owner, 13 December, night (asks/2026-12-13-encyclopedia.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/books-material.test.ts
    In: the books' material
    Test: lays the book in the frame on the same paper and inks as the book apart
    Status: closed (10 Dec, encyc-1210): one vellum for the book apart and the book in the frame (Folio.ink at
      luminance .66, books.css held equal), a slow mottle and grain, never a glow; the theme `books` the engine's hint
      for every page of them (BookPages.hints), drawn as the folio's form with data-books; red rubrics on a page's
      name, a section's head, its kicker, a rule's label and an initial alone (test/small/encyclopedia-register); the
      449 plates the books show printed in one-bit ink by Atkinson diffusion (scripts/ink-plates.py, 3.5 MB since its cut-outs' lights were kept), no filter
      or negative; the dark glass gone from the book apart. AGENTS.md's two rulings updated to the owner's. Also proved
      by › prints every plate the books show in the book's ink, one bit, its paper clear; › sets the books' theme
      once, for every page of them, and the Spectrum's dress over it. Contact sheets at 1280, 390 and 1920 looked at;
      red read as rubrication, so the monochrome fallback was not taken
    When: M22-beta, Game

  @OR-8508 @P1 @requirement
  Scenario: The encyclopedia says what matters to play, worth reading
    Wanted: Its content is beneath basic standards of interest and importance for the game: entries thin, generic or beside the point. Acceptance: each book's urgent subjects written fully and in the setting's voice, read against the prose ratchets; thin entries cut or deepened, never padded | the owner, 13 December, night (asks/2026-12-13-encyclopedia.md (archived: docs-decisions-2026-12-28))
    Status: open (13 Dec)
    How: after OR-8506's order: the urgent subjects first; the prose ratchets of test/small
    When: M22-beta, Game

  @OR-8552 @P1 @defect
  Scenario: The encyclopedia hangs together: whole accounts, true tables of contents
    Wanted: The encyclopedia is quite disappointing: no individual (member) pages; an ancestry's prose broken apart under "how they are seen" and "a life begun as one"; tables of contents impoverished, not showing a page's structure; broken navigationally and ontologically. Acceptance: each ancestry one account; each page's contents its sections as they stand; every member its page (OR-8504) | the owner, 13 December, night (asks/2026-12-13-way-back-gold-encyclopedia.md (archived: docs-decisions-2026-12-28))
    Spec: test/book-walk.test.ts
    In: a navigational read of the books
    Test: reaches every member of the book from the question, each on a page of its own
    Status: closed (10 Dec, encyc2-1210): every ancestry one continuous account (the catalog's `account`, its five
      heads woven, read by the book and creation's book alike: peoples-told.pin); every member its own page (OR-8504),
      the making's subjects opened from the whole book, a member the making holds by creation's own page; each
      chapter's contents apart its sections, groups and members as the page stands, each book's index its chapters'
      sections and groups nested; a navigational read from the question walks 2,475 pages of the frame, reaches every
      member and has no dead end. Also proved by › has no dead end: every page its way back, and every way back leads
      home to the question
    How: with OR-8504 (the encyclopedia agent's round 2)
    When: M22-beta, Game

  @OR-8554 @P1 @requirement
  Scenario: Reference prose says plainly what it means
    Wanted: The encyclopedia has some of the worst lines yet: "Blood gives a human life nothing but a quickness to learn. No door is shut on the face, and the market's talk is a human's own tongue", where "Humans learn quickly and speak Common, the language of traders" is what an encyclopedia says. Acceptance: reference prose (the books) written directly, a fact a sentence, no figure standing for a fact | the owner, 13 December, night (asks/2026-12-13-prose-mouthfeel-and-overnight.md (archived: docs-decisions-2026-12-28))
    Status: open (13 Dec)
    How: the encyclopedia's generated sentences rewritten plain (with OR-8508); a lint for figures in reference prose
    When: M22-beta, World

  @OR-8555 @P2 @direction
  Scenario: Prose linted for its sound, not only its words
    Wanted: Prose's mouthfeel is uniformly horrendous: tin-eared, grimy doggerel. Beyond a denylist of fixations and words reserved to at most once an adventure, something deeper: an experiment analysing prosody (stress, rhythm, vowel and consonant texture), read against lines the owner calls good and bad, then a census held by a ratchet | the owner, 13 December, night (asks/2026-12-13-prose-mouthfeel-and-overnight.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/sound.test.ts
    In: the sound of the prose
    Test: is no worse in what every first hour meets than it was
    Status: closed (28 Dec, narratology-1228): every sentence of the first hour is said by a pronouncing dictionary,
      scanned and counted (scripts/sound/sound-census.ts), against twelve books that are good in the mouth; held are
      its leaden sentences (1,195: 13 in a hundred of what is told, 2.5 in the books), its short sentences that jingle
      (102) and its words kept back and said past their allowance (data/editorial/reserved-words.json: the unlovely,
      once an adventure, and the worn). Its vowels and consonants were found to be English's own; its rhythm is not
      (doc/reviews/2026-12-28-narratology.md §5). The lines the owner calls good and bad are OR-13311
    How: an experiment first (a scorer over stress patterns and phoneme clusters, checked against labelled lines); the denylist and the at-most-once words as prose ratchets
    When: M22-beta, World

  @OR-13311 @P2 @requirement
  Scenario: The sound census is tuned to lines the owner has called good and bad
    Wanted: The census of the prose's sound (OR-8555) was set against twelve books, since no line of the game's has yet
      been called good, and one alone bad ("Then stand where the ladder lands."). Thirty lines of each, read aloud by
      the owner (OR-4023's passages are the place to begin), kept as a table; the census's faults read against them,
      one that calls a good line bad dropped or mended, and what the good lines share that no measure sees written
      down | the cloud builder's review, 28 December (asks/2026-12-28-narratology.md); OR-8555's remainder
    Status: open (28 Dec)
    How: `bun scripts/sound/sound-census.ts --show=leaden` and `--show=jingles` give the sixty to be read first
    When: M22-gamma, World

  @OR-13312 @P2 @requirement
  Scenario: The first hour's telling is brought within the books' range for leaden sentences
    Wanted: Thirteen in a hundred of the sentences the first hour tells are all beats and shut syllables ("This pay loft
      has two drain boards: reeds poke through one marked with waves, and water runs under the other"), against 2.5 in
      twelve books and 4.7 in the heaviest of them; what is said is within it (4.7). Acceptance: the first hour's
      telling at 5 in a hundred or under, by rewriting and never by the count's bounds | the cloud builder's review,
      28 December (asks/2026-12-28-narratology.md)
    Status: open (28 Dec)
    How: an editor's pass down `bun scripts/sound/sound-census.ts --show=leaden --top=200`, the tables of
      data/generation first; a light syllable between two beats is the usual cure (an article, a preposition, a longer
      word in place of two short), and the ratchet sound.leaden lowered with each
      First pass, 28 Dec (town/woods.kyrt and a few lines beside it, 30 sentences): 1,195 held to 1,172. The cut of a
      second stressed modifier works; "something" for a beast is refused by the empty-words ratchet; and a pass must
      cut words, never add them, for the corpus's count only falls (doc/reviews/2026-12-28-narratology.md §8.3)
    When: M22-gamma, World

  @OR-8584 @P2 @requirement
  Scenario: The frame's book pages deleted, the one encyclopedia standing
    Wanted: Since the title's mark and play's links open the one encyclopedia (the owner, 14 December: its rail, its
      front door, its chapters at once; OR-8504's note), the engine's book pages in the frame are reached by nothing:
      BookPages' question and subjects, BookEntries' sections and entries, web/reader/book-page.tsx and book-content.ts,
      the 'book' page act and its phase, and the specs that hold them (test/book-entries,
      test/features/interface/encyclopedia-four's in-frame cases), deleted, not kept beside it | asks/2026-12-14-encyclopedia-navigation.md (archived: docs-decisions-2026-12-28)
    Status: open (14 Dec)
    How: a census of what still reads them first (the terminal's books, the Spectrum's), each moved to the one
      encyclopedia or deleted with its reason
    When: M22-beta, Game


  @OR-8600 @P1 @requirement
  Scenario: The adventures' prose and dialogue cut toward ten thousand texts
    Wanted: "50k+ lines of prose? What is happening here, that's so much? … (a) massively reduce that number [we
      should target _maybe_ 10k, I think it's a ratchet for now]; (b) still make sure everything actually loads in one
      world". From 21,159 texts and 1.17 million words (kyrie stats, 14 December) toward 10,000: first the inert
      (1,201 acts and topics nothing reads) and the said-again (2,105 texts); then each large adventure cut by the
      prose rulings (the axe, at most three sentences a turn, drama in the speech) and decomposed into reusable
      situations and kits where its story allows, its endings and ids kept; held by the world gate's `texts` ratchet,
      every adventure still loaded in one world (test/all-in-one-world, test/adventure-library) | the owner, 14
      December (asks/2026-12-14-prose-volume.md (archived: docs-decisions-2026-12-28))
    Status: open (14 Dec)
    When: M22-beta, World

  @OR-8601 @P3 @direction
  Scenario: A completely generated world: every module a kit, every choice a Deem selection, realised lazily
    Wanted: "a _completely_ generated world -- move all adventure modules to kits, make almost everything roll on a
      scenario table of some kind … force us to lazy-generate things because -- the world just became infinite and it's
      generated all the way down … almost everything in the game probably should have a Deem selection involved at
      some level with the person, setting, scenario etc." An experiment beside the reference game, not over the
      maturity goals: three or four small adventures broken into kits chosen from a scenario table, the world realised
      as the company moves; measured by the start, the heap, the kits a walk meets, and the reference game's checks
      unchanged. Shares OR-8600's decomposition and closes OR-8360 from the other side | the owner, 14 December
      (asks/2026-12-14-generated-world.md (archived: docs-decisions-2026-12-28))
    Status: open (14 Dec)
    When: M23, World

  @OR-8604 @P2 @requirement
  Scenario: A creature's page says what the creature is: its breath, its family, its variants
    Wanted: "Is there really nothing more we can say about a dragon? Do we even model breath weapons faithfully?
      Aren't there dragon families? Maybe we need a variants section?" A creature's entry from what the bestiary and
      the rules hold of it: its attacks and its breath as the fight engine plays them (checked against the SRD, a
      breath weapon's shape, save and recharge), its family (the chromatic and metallic dragons, their ages), and a
      variants section from the catalog's variations; where the engine does not model what the SRD says, a row of its
      own | the owner, 15 December (asks/2026-12-15-encyclopedia-browse.md (archived: docs-decisions-2026-12-28))
    Spec: test/handbook.test.ts
    In: the handbooks
    Test: say on a creature's page its kinds, their breath and its variants
    Status: closed (21 Dec, bestiary-1216): a creature's page has three run-in parts derived from the catalog's
      variations alone (src/handbook/mm-kin.ts), with nothing declared for the book. Kinds: what it is always met as
      (a dragon's ten lineages, an elemental's seventeen elements, a golem's materials), each with what it gives,
      plainly ("Red: fire breath; resists fire."). Breath: the power its kinds share, as their own entries tell it.
      Variants: every variation that may be laid on it, by axis ("by age, young or old; by size, runt or great").
      Its kinds' powers are told in its body (OR-7785), and each kind altered from it (the hound's dog) is linked
      under See also. What the SRD says and the engine does not model (the chromatic and metallic families, a
      breath's cone or line, its save, the metallic dragons' second breath, a recharge on a die, the ages as stat
      blocks): OR-9610
    When: M22-beta, World

  @OR-9610 @P2 @requirement
  Scenario: A dragon's breath and family as the SRD has them
    Wanted: Split from OR-8604, whose pages now say what the engine holds. Where the engine departs from the SRD's
      dragons: (1) no family: the SRD's chromatic (black, blue, green, red, white) and metallic (brass, bronze, copper,
      gold, silver) dragons are not told apart, in the lineages or their temperament; (2) one shape: every breath falls
      on everyone between the dragon and its aim, where the SRD gives a cone (red, white, green, gold, silver) or a
      line (black, blue, brass, bronze, copper); (3) one save: a Constitution save halves every breath, where the SRD
      asks Dexterity against fire, acid and lightning, and Constitution against cold and poison; (4) the metallic
      breaths are Orsino's (disintegrating, deafening, blinding, holy, maddening), not the SRD's pair of breaths each
      (brass fire and sleep, bronze lightning and repulsion, copper acid and slowing, gold fire and weakening, silver
      cold and paralysis); (5) the recharge is three turns and three times a day, not a 5–6 on a d6 each turn; (6) the
      ages (wyrmling, young, adult, ancient) are a separate Wyrmling and Wyrm and the young and old variations, not
      one colour's four stat blocks. Each a decision: take the SRD's, or keep Kyr's and say why in its source note |
      the bestiary builder, 21 December (from OR-8604)
    Status: open (21 Dec)
    How: the lineage's family and breath shape as variation data (data/catalog/variations.json), read by the fight
      engine's breath and by CreatureKin; a fragment spec of a line against a cone
    When: M22-beta, World

  @OR-9611 @P3 @direction
  Scenario: A creature's entry opens on the old manuals' stat line
    Wanted: The early manuals set each monster on one compact run of figures before its prose (Armour Class, Hit Dice,
      Move, Attacks, Damage, No. Appearing, Save As, Morale, Treasure Type, Alignment, XP), so that a referee reads a
      monster at a glance and every monster is read the same way; ours sets a table of facts whose rows differ from one
      creature to the next, and says nothing of how many are met or what they keep. Each figure derived from what the
      world holds (its armour and hide, its hit points, its routine, its den's numbers, its den's Deem treasure table,
      its temperament, its worth), never declared for the book; where the world holds none (move, morale), the line
      leaves it out rather than inventing it | the bestiary builder, 21 December (design pass after OR-8604)
    Status: open (21 Dec)
    How: a StatLine read from the species and its dens' generation, drawn by the creature's entry above its text;
      after OR-9610, so that a dragon's line is right
    When: M23, World

  @OR-9612 @P3 @direction
  Scenario: The bestiary closes on the encounter tables the world rolls
    Wanted: The early manuals close their monster books on tables of what is met where (by terrain, by dungeon level),
      which a referee rolls on and a reader browses as a map of danger. Ours lists Found in on each creature but never
      gathers it. A table a habitat, each row a creature with its chance, read from the same tables the world draws its
      dens and wanderers from (Deem), so that the book and the world can never disagree; nothing kept for the book
      alone | the bestiary builder, 21 December (design pass after OR-8604)
    Status: open (21 Dec)
    How: an encounters section of the Monster Manual from the habitats and each species' abundance, as generation
      weighs them; a spec that the book's chances equal the generator's
    When: M23, World

  @OR-8605 @P2 @requirement
  Scenario: The book of magic opens on the spells by calling and level, each a link, not on the slots table
    Wanted: "PHB magic shouldn't start off with spell slots, it has to be the least interesting possible thing? Orsino
      _did_ have a similar table -- but it was actually clicking links to the spells by level (which would be nice to
      do here in the same table spaces, ie by class)." Magic's first page a table by calling and spell level whose
      cells are the spells themselves, each a link to its entry; the slots table later, under the callings that cast |
      the owner, 15 December (asks/2026-12-15-encyclopedia-browse.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/encyclopedia-depth.test.ts
    In: the encyclopedia gives every part of Imbar a useful account
    Test: opens Magic on linked spells by calling and level, with slots later
    Status: closed: the chapter leads with linked spells by calling and spell level, including the Bard's own grants; slot tables follow under Spellcasting
    When: M22-beta, World

  @OR-8606 @P2 @requirement
  Scenario: The encyclopedia's contents condensed: a level whose only child is its entries is one folder
    Wanted: "The TOCs are similarly very chaotic and unhelpful. They either need to condense some levels more
      intelligently (`Level 1 > 19 entries v` could logically be one folder instead of two entries -- it has no other
      siblings than 'entries')." A contents node with one child folds into it (Level 1 with its 19 entries, one
      folder), held by a spec over every book's contents: no node with a single child folder | the owner, 15 December
      (asks/2026-12-15-encyclopedia-browse.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/encyclopedia-depth.test.ts
    In: the encyclopedia gives every part of Imbar a useful account
    Test: folds a section of entries alone under its own name
    Status: closed (15 Dec, books2-1215): EncyclopediaContents.li makes a section whose only children are its entries one fold, its name the head and its count beside it; one with groups keeps them apart
    When: M22-beta, World

  @OR-8607 @P2 @requirement
  Scenario: A calling's page: an epigram, plain prose joined, its aspects with its feats
    Wanted: "The callings are still a mess. There are italicized paragraphs that should be strung together, and not
      _all_ need to be italicized. The first sentence can be an italicized epigram floating above though. 'Its ways'
      is _not_ a helpful heading; again, maybe better just to say 'Aspects' or not say it at all (ie merge with the
      feats table, which also suggests that we haven't really modelled feats very effectively)." The first sentence an
      italic epigram, the rest one plain run of prose; "Its ways" gone, its aspects told with the feats table; and the
      feats' own modelling reviewed (what a feat is, what it grants) as a row of its own if wanting | the owner, 15
      December (asks/2026-12-15-encyclopedia-browse.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/encyclopedia-depth.test.ts
    In: the encyclopedia gives every part of Imbar a useful account
    Test: sets a calling as an epigram, one run of prose and its aspects
    Status: closed (15 Dec, books2-1215): CallingPage.told sets the first sentence as an italic epigram and the rest as one run of plain prose; CallingPage.aspects tells its ways among its aspects with its feats, "Its ways" gone; the feats' own modelling is left to a row of its own if wanted
    When: M22-beta, World

  @OR-8608 @P3 @requirement
  Scenario: "In play" forbidden in the encyclopedia's words
    Wanted: "What does 'In Play' mean? Everything is 'In Play'. I'm tempted to forbid that phrase from the
      encyclopedia user text." The phrase removed from every heading and line the encyclopedia shows, each section
      named for what it holds, and a lint that refuses it in the books' text | the owner, 15 December
      (asks/2026-12-15-encyclopedia-browse.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/encyclopedia-depth.test.ts
    In: the encyclopedia gives every part of Imbar a useful account
    Test: never says "in play"
    Status: closed (15 Dec, books2-1215): no chapter, entry, part or rule of the books says "in play"; a section of rules is named for what it holds (EncyclopediaHtml.rulesNamed: Special abilities, Use, Effect; Rules on a calling's page)
    When: M22-beta, World

  @OR-8639 @P3 @requirement
  Scenario: The encyclopedia's front cards each drawn alike
    Wanted: The calling icons on one card of the encyclopedia's front page make the others look empty (the owner, 5
      December, inside OR-7720): each card drawn with its own emblem, or none with any, so that no card reads as
      unfinished | the owner, 5 December (asks/2026-12-05-encyclopedia.md (archived: docs-decisions-2026-12-28)); found unticketed by the lead's sweep
    Status: closed (25 Dec): each volume on the Imbarion shelf has its own emblem, name and scope.
    Spec: test/small/encyclopedia-emblems.test.ts
    In: the encyclopedia organised by them (OR-7171)
    Test: gives each book and each subject its part's emblem, and a chapter's contents every group, none dropped
    When: M22-beta, World

  @OR-9620 @P2 @requirement
  Scenario: The Imbarion set as an early manual, in two columns
    Wanted: "It would be nice to make this look _very close_ to an early OSR manual"; "we should resurrect the
      two-column layout"; "beautiful texts you get lost in … prose clarity, typography, clean integration of media like
      images". A chapter's entries and an entry's own page set as the handbooks of 1978 to 1981 were: two
      hyphenated columns ruled between where the page holds two measures, one on a phone; heads in bold capitals; a
      creature's and a spell's facts as run-in stat lines; tables ruled; plates inset in the column | the owner, 21
      December (asks/2026-12-16-imbarion.md)
    Spec: test/small/encyclopedia-register.test.ts
    In: the encyclopedia in the one register
    Test: sets its listings and an entry read alone in two hyphenated columns, one on a phone
    Status: closed: EncyclopediaManual sets every listing (the creatures' and peoples' too) and an entry read alone in two hyphenated columns ruled between, ragged right as OR-7500 holds every page (the old manuals justified theirs), one on a phone; a listing in spreads each balanced on its own, an entry kept whole unless its spread runs it on (tests: "sets a long listing in spreads…", "runs a spread holding an entry too long…"); heads and names in bold small capitals, an entry's name the link to its page, stat lines of bold capital terms, tables ruled in the book face, plates inset in the column. Looked at in a local contact sheet (64 pictures at 1280 and 390, 0 lines below AA) before the run-on and ragged columns; those two are held by the specs alone until CI's contact sheets
    When: M22-beta, World

  @OR-9621 @P3 @direction
  Scenario: Nothing in the books lives in a structure of its own
    Wanted: "nothing should live in specialized data structures just for itself; everything should be uniform Deem
      tables we can utilize for variation". Every list, table and account the books show (the encyclopedia's kinds,
      wonders, words, plates) a uniform Deem table the world also draws on, so that variation and the books read one
      source; a census of the books' own data files, held to fall | the owner, 21 December (asks/2026-12-16-imbarion.md)
    Status: open (21 Dec)
    How: a census first: data/rules/encyclopedia-kinds.json and src/handbook's own lists, each with the Deem table it
      would be
    When: M23, Instruments

  @OR-9622 @P3 @direction
  Scenario: No ontology hard-coded in the books
    Wanted: "There should be no hardcoded information about the structure of the ontology for the encyclopaedia
      (although the overall tripartite book structure of phb/mm/dmg is probably fine); it should all be projected from
      the world database". The books' chapters, sections and kinds projected from the world's ontology (Mercy's kinds),
      the three books' order alone fixed in the books' code | the owner, 21 December (asks/2026-12-16-imbarion.md)
    Status: open (21 Dec)
    How: after OR-7718 (one query layer over the known) and OR-9621
    When: M23, Instruments

  @OR-9573 @P3 @direction
  Scenario: The cyclopaedia as one page over a world query
    Wanted: "maybe it even simplifies because Cyclopaedia can in theory be 'one page' with a given world query result
      transformed into components? But more of an open-ended question". An open question: whether every page of the
      books is one page drawing a world query's result as components, the chapters and entries its queries | the
      owner, 21 December (asks/2026-12-16-imbarion.md)
    Status: open (21 Dec)
    How: a design note, after OR-7718 and OR-9622
    When: M23, Instruments

  Scenario: The encyclopedia opens over the game, as its own page, with links that are links
    Spec: test/encyclopedia-overlay.test.ts
    In: the encyclopedia, from a game
    Test: opens an entry over the game in play, the encyclopedia's own page at it
    Status: closed (14 Dec, 636414a67): the owner's navigation of 14 December (asks/2026-12-14-encyclopedia-navigation.md (archived: docs-decisions-2026-12-28):
      no menu-driven navigation, the group view and top rail kept, a link to the front door), delivered by
      EncyclopediaOverlay and EncyclopediaHtml.within, met here since it had been only a note on OR-8504

  @OR-13316 @P2 @requirement
  Scenario: In the first hour a trace is told and its history is asked of somebody
    Wanted: "Moving exposition into dialogue, let people carry the story and for the descriptive/environmental prose
      voice itself to be less directly expository." In the first hour the narrator carries 78 in a hundred of the words
      that tell history, age, making and custom, and speech is a fifth of the telling (`bun
      scripts/census/exposition.ts`); one sentence, "The warlords who came after the Barrow-Kin made a fort of the
      forecourt", stands in four tables (data/generation/deep/barrow.json:291, waterworks.json:294, deep.json:962,
      singing.json:257). Wanted: the narrator tells the trace (the bank, the post-holes) and never who made it; seeing
      it teaches the company a question; whoever would know has it to be asked, and so has something new to say
      (DR-526, OR-7714). Acceptance: the four tables first, one seen and asked end to end in a spec; the narrator's
      share of the first hour's marked exposition held by a count that only falls, from 78 toward 50 | the cloud
      builder's review, 28 December (asks/2026-12-28-narratology.md; doc/reviews/2026-12-28-narratology.md §1)
    Status: open (28 Dec)
    How: an Observation that teaches a fact and a Topic that waits on it, no new concept (DR-023); the census prints
      the worklist of the first twenty lines
    When: M22-gamma, World


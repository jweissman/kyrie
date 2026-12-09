# The character page as the character's home (OR-8189)

The owner, 10 December: "the character page is galling and I sort of suspect one of the central problems with the app,
since anything meaningful in the system about your character should show up here and almost nothing there is helpful.
There's no body plan for inventory management, stats are completely hidden or abstracted; it's not a build plan, you
don't get a sense for how this character fits into a world" (doc/architecture/mission-22/beta/asks/2026-12-10-character-page.md).
An external review of 11 December, with the lead's reading of it, gave the spine: a dashboard, not a database
(asks/2026-12-11-character-page-review.md). The casters' ask (asks/2026-12-10-casters.md) meets the page in its
spellbook slot.

This document supersedes doc/design/character-page.md where the two differ. It keeps three things from it: the
likeness held by its face (LikenessFrames, OR-7412), the company's faces in the page's flow (OR-7411), and the order
of a phone's column. It reverses one: the qualities said by word or number (OR-7410). It is written to be built in
slices (§6), each landing alone with its pin and a contact sheet.

## 1. What the page is for

The character page is the character's home: every fact the rules hold about the character that changes play shows here,
worked out by the engine and drawn by the page. A player comes to it with four questions and leaves with the answers
at a glance: how strong am I and how hurt; what can I do now, and with what dice; what am I wearing and carrying; how
will I grow, and who in the world knows me. The most used figures are the largest and nearest the likeness (the
health, the qualities' modifiers, the main blow). Flavour and the long rules come second, each behind its own focus.

What the page is not:
- **Not a database.** It never lists a field because the engine has it; each section answers one of the four questions,
  and a row the rules never read is dead (OR-6301).
- **Not a second menu.** It offers no act of its own. Its few acts are the engine's rows, drawn beside the thing they
  change (a slot, a body slot, a development).
- **Not the journal, the map or the encyclopedia.** It links to none of them. Where it names a rule, the rule's text is
  the engine's, opened in place.
- **Not the company's page.** It is one member's. The company's purse sits under the pack because the pack spends it;
  the company's goals stay on the journal (or here only while no scribe keeps one, as today).

## 2. The layout

The page sits on the folio (data-theme="folio", the dark table of 6 December). One fixed frame, no boxes: sections are
separated by space and a hairline (`--hair`), never by panels with a fill of their own.

**The company's faces** run across the top of the page in its flow, above the columns (CharacterPage.Roster, as now):
they choose whose page this is, so they head it. A company of one draws none.

### At 1280 (and wider): three columns

| Column 1, about 300 px | Column 2, the widest | Column 3, about 340 px |
|---|---|---|
| **A. The character and the body** | **B. What they do** | **C. What they carry** |
| | **E. The build** | **D. Where they stand in the world** |

Column 1 is fixed in width and never scrolls apart from the page. Columns 2 and 3 each hold two sections, one under the
other. At 1280×800 the first view holds all of A, the head of B (the main blow and the first row of spells or
abilities) and the head of C (the body plan). Between 641 and 1100 px, A and B stay side by side, C and D drop under
them in two columns, and E spans the width beneath.

### At 390: one column, in this order

1. A. The character and the body
2. *A development to spend,* where there is one (the head of E, lifted: §4 E)
3. B. What they do
4. C. What they carry
5. E. The build (the rest of it)
6. D. Where they stand in the world

The order is the four questions': strength and hurt first, then acts, then gear, then growth, then the world, which
changes least from day to day.

### The sections

**A. The character and the body.**
- *The likeness,* round and held by its face (LikenessFrames), 96 px at 1280 and 72 px at 390.
- *The name* at the title size, then one line: people, calling and level ("Elf mage, level 3"), and the path where the
  character is on one ("on the scholar's path, second of four").
- *The health bar,* full column width and 8 px tall (it is 3 px today), with "11 of 14" above it at the right. The
  power points bar under it, for a mystic. What is changing them on one line beneath ("badly hurt · poisoned"). The
  bar is the one colour in the column.
- *Armour,* beside the health: the armour class as a large figure, the armour's name under it ("chain mail").
- *The qualities,* six in a grid of three by two (two by three at 390): each a large modifier ("+3"), the name small
  above it ("DEX"), the graded word under it in italic ("spry"), and the score in the focus.
- *The saves,* six lines the SRD's way: "CON save +2", and under it, small, what it holds out against ("vs poison and
  death"). Where a kind differs (a perk's +2 against charms), that kind's figure follows on the same line
  ("· charms +4"). The whole list of kinds opens in the focus.
- *Who they are,* eco's persona in its four quarters, at the column's foot (§4 A: one word per faculty).

**B. What they do.** Every act the character can choose in a fight or out of one, each labelled by its kind:
- *Blows:* the weapon's blow with its dice, kind and average ("Longsword · blow · 1d8+2 slashing · 6.5 avg"), what it
  needs on the die ("hits on 9+") and who goes first ("+2 first"). The off-hand and a missile weapon, where held, on
  their own lines.
- *Abilities,* headed by the calling's totem (§3): techniques and specials, each with its cost and its uses left
  ("Backstab · ability · ×2 damage, from hiding · 2 left today").
- *Spells,* headed by the spellbook or the god's sign (§3), in three groups:
  - **at will** (cantrips: "Spark · cantrip · 1d6 lightning");
  - **prepared,** by level, each level's slots drawn as filled or empty circles in ink (● ready, ○ spent), the spell
    names beside them;
  - **not yet** (known, of a level with no slot), in the quiet ink, one line.

  The spell difficulty to resist stands under the heading ("resisted at DC 13").
- *Skills,* one line of names, each with its check ("Lore +4 · Stealth +2"), the means held apart ("Holds: a lit
  torch").
- *Cards set here:* a card in the abilities or spells mark, drawn in its own group with what it gives (§3).

**C. What they carry.**
- *The body plan:* the worn slots laid out by the body, each a cell with its slot's name in small caps and the thing
  in it, or the slot's name alone in the quiet ink where it is empty:

  |  | head |  |
  |---|---|---|
  | neck | cloak | light |
  | arms | body | hands |
  | ring | waist | ring |
  | weapon | feet | shield |
  | charm | focus | tool |

  A slot the character has nothing for and never will (a shield for a mage without the proficiency) is still drawn,
  empty. The weapon and shield cells are the hands; a two-handed weapon fills both and says so.
- *The pack:* the existing grid (PackGrid), each thing in the same square frame, the same things counted together.
- *Weight:* "carrying 38 of 60 lb, unburdened" in one line under the pack (OR-6300 counts what can be carried as hidden
  today).
- *The purse* (the company's), as now.

**D. Where they stand in the world.**
- *Station:* the company's (a commoner, a hero, an aristocrat, a prince: station.kyr), and what it opens or shuts in
  one clause.
- *Bonds:* each person whose standing with the company the world has raised, by name, word and step (BondsShown),
  with the bonds mark's slot (a card pledged) at its head.
- *Distinctions:* a title the world has conferred (§3, new), each with who conferred it.
- *Known as:* where a card set in the legend mark has turned its price into a name, the name, and how many have heard
  it (legendHeard).

**E. The build.**
- *Level and the next:* the experience bar ("to level 4: 820 of 1,000"), then the next three levels, each with what it
  gives and what it lets the player choose ("4 · a perk to choose · +1d6 hit points · second-level spells").
- *A development to spend,* where there is one: the quality points and skills, as today, each with what it changes
  (CharacterSheets.development).
- *Perks and feats:* each held perk by its glyph, name and tier, and what it does in one line (PerkText).
- *Legends:* each legend held (OR-6080: a deed made a fact, which changes how the world treats its holder), with the
  deed under it, and the legend mark's slot.
- *The book's open places:* free slots not yet set (§3), each with at most four rows that set it.

## 3. The slot system

### What exists: the book's five tiers

data/rules/arcana.kyr already has a book with slots. Each member has five tiers, left to right (the owner, 29
November): **skills, abilities, spells and effects, legend, bonds** (`booktier`). A card of the arcana is set in one
tier of one bearer's book, one card to a tier (`slotted(item, member, booktier)`, `setIn(group, itemkind, booktier)`,
the acts `slot_card` and `unslot_card`). What it gives is shaded by the tier: in skills, a skill; in abilities, a knack
(`tierGives`); in spells and effects, its first price held off (`firstHeld`); in legend, its second price turned to a
name heard in towns (`legend_*`, `legendHeard`); in bonds, a pledge no table can take (`cardPledged`). A card that
leaves its bearer's hands leaves the book (`card_unset`). Six cards have their gifts written; the twenty-two major
arcana wait on theirs.

Separately, a card is a charm in the body plan: carried, a quality +1; worn in the charm slot, +2 and its ability
(arcana.json's `charm.carried`, `modifiers`, `grants.ability`); carried three days, the +1 kept for good.

### The design: sections hold slots, and the tiers are the marks

The owner's sections are the five tiers, called **marks** on the page. A **slot** is one place in the book. A thing set
in a slot is set under a mark, and the mark decides what it gives there. Each mark is drawn in the section that reads
it:

| Mark | Drawn in | A card there gives | Other holders |
|---|---|---|---|
| skills | B, the skills line | its skill (tierGives) | — |
| abilities | B, abilities | its knack (tierGives) | the calling's totem, by right |
| spells and effects | B, spells | its first price held off | the spellbook (arcane), the god's sign (divine), by right |
| legend | E, legends | its second price turned to a name | — |
| bonds | D, bonds | a pledge no table takes | — |

Three kinds of thing fill a slot:
1. **A card,** under any mark, as today (slot_card). Worn in the body plan's charm slot instead, it gives its whole
   gift (the quality and its ability). This is the owner's two uses: "add a tarot card and have a certain set of
   spells/abilities" (worn), and "put the tarot card into an existing slot and have it become an ability or spell"
   (set under a mark).
2. **The calling's totem,** under abilities. It is the calling's emblem (data/paintings/emblems.json), not an item: it
   cannot be dropped, stolen or sold. It holds what the calling gives: its techniques, its specials and at-wills, its
   features (a fighting style, a domain, a specialty). The page draws the abilities group under it, so that every
   ability says where it comes from.
3. **The spellbook,** under spells and effects (OR-8181). An arcane caster's known spells are the spells their book
   holds; while the book is carried, it holds its slot by right, and the spells group is drawn under it with the book's
   count ("Averil's book · 9 spells"). A divine caster's slot holds their god's sign the same way. A second book (a
   found one, a captured rival's) may be set in a free slot under spells, and its spells are prepared from as well.

**By right and free.** The totem and the caster's book or sign hold slots by right: given at creation, outside the free
count, and never offered as a choice. **Free slots** are the configurable ones: one at level 1, and one more at levels 3,
6, 9 and 12 (five at most, one per mark). A perk may open one early (the cartomancer's build start, OR-8195). An empty
free slot is drawn in E as an open place in the book until a thing is set in it; then it moves to its mark's section.

**One thing per mark,** as `tierTaken` holds today, with one exception: under spells, a found book may sit beside the
caster's own book.

### What is new in the engine

Rules (Kyr, data/rules/arcana.kyr and a new data/rules/book.kyr):
- `Measure bookSlots(member)`, set by a rule on level (1, 2 at 3, 3 at 6, 4 at 9, 5 at 12) plus `Relation
  slotGiven(member, trait)` for a perk's early slot.
- `Query slotsSet(m)` counting `slotted(?i, m, ?t)` over free slots; `slot_card` gains
  `and slotsSet(bearer) < bookSlots(bearer)`.
- `Relation byRight(member, entity, booktier)`: the totem (a `calling` entity) under abilities, the god's sign under
  spells; asserted at creation, never retracted by an act.
- `Relation studiesFrom(member, item)`: a spellbook whose spells the member knows and prepares (OR-8181 owns the
  book's contents; this relation only places it). The caster's own book is by right while `ownedItem`; `set_book`
  and `unset_book` acts set a found book under spells, at an hour's study (Time 4) and only at rest.
- `Relation distinguished(member, group, distinction)`, `Kind distinction`: a title conferred by a group or a person.
  Its first case (§4 D): a person's standing with the company at its top step confers "trusted of <name>".

The engine's sheet (src/presentation/character-sheet.ts), new fields, each a projection of the rules above:

```ts
interface CharacterSheet {
  // … the fields of today, and:
  qualities: QualityRow[];          // QualityRow gains mod: number (the check's), said keeps the word
  saves: Bearing[];                 // Bearing gains short ("CON") for the SRD's line
  does: DoesRow[];                  // B: every act, labelled by kind
  spellcasting?: { dc: number; levels: { level: number; ready: number; spent: number }[] };
  book: BookSlot[];                 // every slot, by right and free, set or open
  worn: WornSlot[];                 // C: the body plan, in the body's order
  burden: { carried: number; most: number; word: string };
  world: { station?: string; distinctions: Distinction[]; known?: { name: string; heard: number } };
  build: { path?: { name: string; step: number; of: number }; next: LevelPreview[];
           perks: PerkRow[]; legends: LegendRow[] };
}
interface DoesRow { id: string; name: string; kind: 'blow' | 'cantrip' | 'spell' | 'ability' | 'knack';
  level?: number; dice?: string; average?: number; cost?: string; left?: number; from: string;  // slot id
  text: string; emblem?: string }
interface BookSlot { id: string; mark?: 'skills' | 'abilities' | 'spells' | 'legend' | 'bonds';
  holder?: { id: string; name: string; kind: 'card' | 'totem' | 'spellbook' | 'sign'; face?: string };
  gives: string[]; byRight: boolean }
interface WornSlot { slot: string; item?: { id: string; name: string }; blocked?: string }
interface LevelPreview { level: number; gives: string[]; choose?: ('perk' | 'feat' | 'quality')[] }
```

The record-keyed cache (CharacterSheets.sheet) keeps what a creature's record alone decides (qualities, saves, does,
worn, burden). The book, the world and the build read world facts; CharacterSheets.of adds them per page, as it adds
the persona now, so the cache stays honest.

### Interactions are engine rows

The page draws only the engine's sheet (OR-6304) and plays only the engine's rows. It invents no control:
- Setting or clearing a slot: the existing `slot_card` and `unslot_card`, and the new `set_book` and `unset_book`, are
  offered in a menu section `book:<member>`, each choice carrying the slot id it acts on. The page draws a slot's
  choices beside the slot, as PackGrid draws an item's beside the item. **At most four rows per slot:** the engine
  ranks the candidates (cards carried first, then the rest), and the rest are reached from the thing's own cell in the
  pack, which offers "Set in the book…" among its acts.
- Wearing and taking off: the pack's existing acts, drawn beside the body slot's cell as well as the item's.
- Preparing a spell: the existing `prepare` section, drawn beside the prepared level's circles.
- A development: as today.
- Reading a rule (a spell's text, a save's list of kinds, a quality's score and what it bears on): the page's one
  disclosure, a focus opened in place under the row, no state written. It is the reader's affordance, as scrolling is;
  the engine marks which rows have one (`text`, `rests`, `parts`).

## 4. Each section: its source, what the player does, what later play reads, its pin

Every pin is `test/features/interface/character-<section>.pin.test.ts` (the names are free), headless against the
engine's sheet and the page object (no browser), each landing with its kept time in test/timings.json.

### A. The character and the body
- **Source:** MemberRow (name, line, likeness, hp, mana, conditions), CharacterSheet.qualities (new `mod`), saves (new
  `short`), battle.armour; path from build.path. Persona: CharacterSheets.persona, changed so a quarter omits the
  persona attributes that grade a quality's faculty (intellect under mental, might under physical); the quality's word
  stands for them. One word per faculty closes the contradiction "INTELLIGENCE dense … Mental incisive" (OR-7999).
- **The player:** reads. Chooses another member from the faces. Opens a quality or a save for its full text.
- **Later play reads:** every figure here is one a fight or check reads (the census's liveness, OR-6301).
- **Pin:** `character-body.pin.test.ts`: a first-level elf mage's sheet says each quality's modifier as a signed figure
  and its graded word, both from one score; each save says its quality short and its figure; no persona quarter
  holds a word for a quality's faculty; the armour figure equals Fighting.armorClass.

### B. What they do
- **Source:** new CharacterSheet.does (from BattleLines, Content.abilities, Spellcasting.known and slots,
  MechanicsText for dice), spellcasting.dc (Effects.modifiers' bonusSpellDC with the caster's base), skills with their
  `check` (already in SkillRow; the page drops it today, OR-6304).
- **The player:** prepares a spell into a spent or open circle (the prepare rows); sets a card under abilities or
  spells; reads a spell.
- **Later play reads:** the fight's hand offers exactly these acts; a cast reads the DC shown; a check reads the
  skill's figure shown.
- **Pin:** `character-does.pin.test.ts`: every ability and spell a member can use in a fight is a `does` row with a
  kind, and no row is one the fight's hand would not offer; a cantrip is `cantrip`, a first-level spell `spell` with
  level 1; a third-level spell on a first-level mage is in the not-yet group; the DC equals the one a cast rolls
  against.

### C. What they carry
- **Source:** new CharacterSheet.worn, in the order of a new `ItemCatalog.body` (the slots of data/catalog/items, with
  `holds`: two rings); burden from src/rules/burden.ts; the pack from the existing `pack:<member>` section.
- **The player:** wears, wields and takes off (the pack's acts); sees an empty slot and knows what to look for.
- **Later play reads:** a worn item's modifiers in a fight and a check; burden in travel; starting gear by calling and
  profession (OR-8178: a scribe's quills read by the copying act).
- **Pin:** `character-carries.pin.test.ts`: every slot of the catalog has its cell; a ring worn fills one of two ring
  cells; a two-handed weapon fills the weapon cell and marks the shield's `blocked`; the worn cells and the pack's
  equipped items are the same set.

### D. Where they stand in the world
- **Source:** stationOf (station.kyr), BondsShown, new `distinguished`, legendHeard counted by group.
- **The player:** reads; pledges a card under bonds.
- **Later play reads:** station gates heroic undertakings (`lowly`, `genteel`); a bond's step opens talk; a distinction
  is a condition a scene may ask (`distinguished(?m, ?g, ?d)`); a name heard changes a stranger's first line.
- **Pin:** `character-world.pin.test.ts`: a company raised to a person's top step holds the distinction "trusted of"
  that person, and the sheet says it with the person's name; a card set under legend shows its name and a count that
  rises when a new town's peaceable group perceives the company.

### E. The build
- **Source:** MemberRow.toward and next (extended to three levels by Advancement), development (as today), perks from
  the member's traits of the perk category (PerkText, the glyph), feats from `take_feat`'s facts, legends from deeds
  made facts (OR-6080), the open book slots.
- **The player:** spends a development; sets a free slot; reads what the next levels give.
- **Later play reads:** every perk listed moves a reading (test/small/perk-forms); a legend is a fact rules read.
- **Pin:** `character-build.pin.test.ts`: a third-level warrior's sheet previews levels 4 to 6, and level 4's preview
  holds the perk choice the advance will offer; a free slot opens at level 3 and is offered with at most four rows;
  every perk held is listed once.

### The book (across B, D and E)
- **Pin:** `character-book.pin.test.ts`: a mage has the totem and the spellbook by right and one free slot at level 1;
  setting the Fool under skills adds tumbling to the skills line and moves the slot from E to B; taking the card out
  takes the skill away; the book offers no fifth row to any slot.

## 5. Rulings that constrain it

- **Dark glass.** The folio, the game's dark table; no parchment, leather, stone, navy or plum ground (6 December).
- **Words never in a hue** (test/small/colour-grammar). A spell's school is its emblem in ink, never a colour on its
  name; a card's face keeps its painting.
- **No glow, no light behind, nothing flashes** (29 November; test/small/no-flash). Slots are drawn filled or empty
  circles in ink; a ready slot is not lit.
- **No hover-only rule.** A phone has no hover. Every long rule opens in the page's focus on a tap; no `title`
  attribute carries a rule.
- **The type stays the design system's.** The hierarchy is size and weight: the modifiers and the armour class at the
  title size in the design system's figures (tabular), names in the caption size and small caps. No Cinzel, no Inter.
- **Nothing floats over text.** The faces in the flow; the focus opens in the flow and pushes what follows down; no
  popover.
- **Four rows at most where rows are offered,** per slot and per body cell; elsewhere rows are one flat level (no
  unfolding outside a fight).
- **The reversal: numbers shown on the sheet.** OR-7410 (4 December) said each quality by its word or, after act II,
  its number, never both. The sheet now says both, the modifier large and the word under it, for the sheet alone. The
  owner's 3 December words were about the two said as equals in one line ("robust 13"); here the number is the figure
  and the word its caption, in the review's form. Persona words stay words, never with a figure. test/small/sheet-word-or-number
  changes with slice 1 to prove the new form, and the change is filed against OR-8189 with OR-7410 named.
- **One projection.** The Spectrum's statbox and the terminal (src/cli/playtext.ts) draw the same new fields; each slice
  changes the engine's sheet first and every client reads it.
- **Every change to the page is looked at:** each slice lands with a contact sheet at 1280 and 390
  (`bun scripts/contact-sheets.ts --walks character --sizes 1280x800,390x844`), looked at page by page, its contrast held
  by scripts/contact-sheet-contrast.ts.

## 6. Slices, in order

Each lands alone: its engine fields, its page part, its pin, a contact sheet. Rows advanced stay open until the slice
that closes them.

1. **The frame and the body.** The three-column frame (and the 641–1100 and 390 orders) with today's content placed in
   it; section A whole: the qualities' `mod` large with the word under it, saves the SRD's way (`short`), the health
   bar 8 px, armour beside it, persona one word per faculty. sheet-word-or-number changed to prove the new form.
   - Closes OR-7999 (one word per faculty).
   - Advances OR-1977, OR-1121 (a modern sheet's layout), OR-2448 (the power points gauge seen on a contact sheet),
     and OR-8189 (its layout and reversal).
2. **What they do.** `does` with kinds and dice; spells at will, prepared as circles, not yet; the DC; skills with their
   checks.
   - Closes OR-6304's first half (skills drawn with their checks); its second half (the yard's reading as an engine
     page) is split to a row of its own.
   - Advances OR-6300 (a caster's spell difficulty, 27 of the hidden).
3. **The hidden rows.** A Bearing per condition held (as MechanicsText says it), the will save, the search, the level, a
   perk's bonus to an untrained check; the specialty row made live or removed.
   - Closes OR-6300 when the census's hidden count reaches zero, or files the named remainder as its own row.
   - Advances OR-6301 (the dead rows).
4. **What they carry.** `worn` in the body's order, burden, the pack framed alike; a light out of doors said as carried,
   never as lit.
   - Closes OR-8008 (the torch said lit in daylight).
   - Advances OR-6300 (what can be carried, 9) and OR-8178 (starting gear seen in its slots).
5. **The build.** Three levels previewed, perks with glyphs, feats, legends from deeds, the path.
   - Advances OR-6080 (legends read on the sheet) and OR-7745 (one ontology: skills, perks, abilities, legends).
6. **The book's slots.** `bookSlots`, `byRight` (the totem and the god's sign), the `book` field, the `book:<member>`
   section with at most four rows per slot, cards drawn under their marks in B, D and E.
   - Advances OR-7745 and OR-1977 (the owner's 27 November columns: skills, abilities, perks, distinctions; charms in
     any slot).
7. **The spellbook in its slot,** landing with or after OR-8181: `studiesFrom`, the caster's book by right, a found book
   set under spells, the spells group drawn under the book.
   - Advances OR-8181 (the page's part) and OR-8182 (a copied scroll seen in the book's count).
8. **Where they stand.** Station, bonds with the bonds mark, `distinguished` with its first case, the name heard.
   - Closes OR-8189's last section. OR-1977 closes here, on this slice's contact sheet and a cold-play round on the
     rendered page (rung 4), with no human gate.
9. **Cards on the page.** A card's face in its slot drawn with OR-8188's treatment (the black border, rounded corners,
   no motion on the sheet); the cartomancer's early slot as a build start.
   - Advances OR-8188 and OR-8195.

Slices 1 to 5 need no new rule and can go in any order after slice 1. Slices 6 and 8 add Kyr and carry a kyr-lint gate
(`bin/kyrie lint`). Slice 7 waits on OR-8181's book.

## 7. Open questions, decided

1. **Numbers and words together.** Call: both, the number large and the word its caption, on the sheet alone; the
   persona stays words. Trade-off: it reverses a ruling of the owner's three days old. The page is the one place the
   figures are needed (the owner, 10 December: "stats are completely hidden or abstracted"), and the 3 December
   objection was to two said as equals.
2. **The figures at act II.** Call: the sheet no longer reads `the_figures`; the fact stays in the world for any other
   reader, and what each quality bears on moves into the quality's focus. Trade-off: the page loses a thing that grew
   with the life; the slots and the build now grow with it instead.
3. **Whether the totem can be taken out.** Call: no; it holds its slot by right. Trade-off: less configurable than the
   owner's sketch. A removable totem would let a player trade the calling for a card, a price the rules cannot set
   until a second calling exists; when one does, the totem becomes movable.
4. **How many free slots, and when.** Call: one at level 1, then at 3, 6, 9 and 12, five at most; a perk may open one
   early. Trade-off: few at the start (composition by contrast: poor at the start); a slot every third level keeps
   each one an event.
5. **A spell school's colour.** Call: an emblem in ink, no hue. Trade-off: the lead's reading allowed one small left
   indicator, but the Atlas colours mean an opportunity in the current scene and nothing else (25 November).
6. **The body plan: a silhouette or a grid.** Call: a grid arranged by the body, slot names in small caps; no
   silhouette. Trade-off: less pictorial. The likeness is the body, and a figure would be new art for every people and
   build.
7. **Factions.** Call: none drawn until the engine has a faction relation; D draws station, bonds, distinctions and the
   name heard. Trade-off: the owner named faction sense; drawing a list the rules do not hold would be a lie.
8. **Legends: the build or the world.** Call: legends held in E (they are earned like perks and read like perks), the
   name a legend card makes in D (it is how strangers see the company). Trade-off: the word "legend" in two sections;
   the headings say which ("Legends" in E, "Known as" in D).
9. **The reading focus.** Call: kept as the page's one disclosure, marked by the engine, no state written. Trade-off:
   a strict reading of "invents no controls" would forbid it; but a phone has no hover, and a rule needs a way to be
   read in full.
10. **A development waiting.** Call: at 1280 it opens column 2 above B; at 390 it follows A. Trade-off: it moves B down
    on the day it appears; it is the one thing on the page to decide, so it comes first.
11. **The health bar segmented.** Call: unsegmented, 8 px. Trade-off: ticks read a small maximum at a glance, but add
    marks and break at large ones.
12. **The epigraph (OR-7423).** Call: held, not on this page now. Trade-off: a charming line, against the doctrine's
    sparse; the likeness already says who they are.
13. **Where the company's faces go.** Call: across the top, above the columns, in flow. Trade-off: one row of height
    taken from every column; it is the control that chooses the page, so it heads it.
14. **A found spellbook.** Call: it can be set under spells beside the caster's own, prepared from at an hour's study.
    Trade-off: two books under one mark breaks "one per mark"; but a captured book is the best treasure a mage can
    find, and the page should show it as a choice, not hide it in the pack.

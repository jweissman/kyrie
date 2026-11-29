# The encyclopedia as an old manual (the owner, 29 November)

The owner, after reading the encyclopedia's new pages:

> The encyclopedia _feels_ somewhat better initially but there are pretty deep flaws; the class icons are not
> well-aligned with text, and in general the content is very poor. 30% of the screen goes to show six stats. … it
> seems like most classes only get feats up to level 5 … In general it should feel like an old manual guidebook.

And later the same day, "encyclopedia-first": each calling a page to lose yourself in (its nine figures, how it works in
the world, its abilities each with a page, its progression, how each ability changes an early outcome, exemplary
figures of its fiction); every type of thing in turn, its ontology in Kyr and a handsome account; the world's history;
browsing, with marks for pages liked; no orphans. And the encyclopedia as an instrument: "If planes only have a few
words per plane, why is that? What aren't we modelling?"

This note sets what each type of entry should hold, what the game must model for it to hold that, and which of those
are SRD or Orsino migrations. It is read from the census (`bun scripts/encyclopedia-census.ts`), and steers the
encyclopedia builder's slices (encyclopedia-1129).

## The census, 29 November

Words an entry carries (its text, its rules, its facts and its aspects):

| Chapter | Entries | Median words | Under 25 words | Thinnest |
|---|---:|---:|---:|---|
| The gods | 52 | 4 | 52 | Airmid (2), Arawn (2), Balor (2) |
| Imbar and the planes | 19 | 14 | 19 | Imbar (0), Cthelll (11), Pandemonium (11) |
| Callings | 29 | 15 | 21 | the specialists (13) |
| Conditions | 213 | 16 | 184 | Braced (1), Consecrated (1), Disrupting (1) |
| Arms, gear and treasure | 331 | 13 | 276 | Zoological manual (2) |
| Lives and skills | 80 | 19 | 62 | Strong back (6), Patient (7) |
| Wonders | 60 | 21 | 45 | Amulet of Vitality (10) |
| Perks | 12 | 20 | 8 | Tactician (13), Divine Favor (13) |
| Magic and prayer | 329 | 51 | 23 | Melee Attack (9) |
| Creatures | 191 | 53 | 28 | Marsh adapted (4) |
| Plants | 55 | 35 | 1 | Alder (23) |
| Ancestries | 22 | 74 | 0 | Goblin (47) |
| Lands of rumour | 41 | 76 | 0 | the Aldwater (61) |

Each calling's own (its techniques, calling traits and feats), as the game plays it, to the tenth level:

| Calling | Feats | Last of its own by 10 | What 6 to 10 bring |
|---|---:|---:|---|
| Warrior | 3 | 10 | Rapid Strike (7), Weapon master (9), a feat (10) |
| Mage | 0 | 1 | spells only |
| Thief | 1 | 7 | Slippery (7) |
| Cleric | 1 | 5 | spells only |
| Bard | 2 | 10 | Major Inspire (9), a feat (10) |
| Ranger | 0 | 10 | Arrow Volley (7), Weapon master (10) |
| Monk | 0 | 7 | Rapid Strike (7) |
| Mystic | 0 | 9 | Diamond body (9) |

The game already plays every calling to the twentieth level (Progression, Advancement); the page drew only the first
five (CallingPage.top). The owner's "feats up to level 5" is the page's horizon and the content's both: a feat is offered
at the fifth and tenth levels only, and four callings have none the game can run (the mage's Mana Focusing and the
ranger's Natural Bond are unsupported; the monk and the mystic have none). Orsino has ten feats in all, every one
already in Kyr's catalog: levels 6 to 10 cannot be mined from it. They are Kyr's own, SRD-shaped, by proof slices.

## The roots

1. **A calling has little of its own after the first level.** Techniques at 3 and 7, a trait at 9 to 13, a feat at 5
   and 10. Composition by contrast asks for a feat or perk chosen at every level (OR-1083). The cure is content, a feat
   ladder per calling, each feat a proof slice the player can meet in the first dungeon.
2. **The gods are names with domains.** religion.json has each god's epithet, gender and domains; nothing of what the
   god is for, what it asks, where it is kept, what its priests do or forbid, what it gives. Orsino has 15 deities with
   blessings (`deityBlessings`: a quality and a bonus) and 14 drafts; none is played.
3. **The planes are a threshold and a law.** data/imbar/outer.kyr gives each plane its threshold room, one sentence seen
   there and a law (a spell DC). Orsino's planes carry terrain, order, alignment, domain, weather, race and global
   effects (`planeModifiers`); three are executable, none read by the encyclopedia. Imbar itself has no words.
4. **Conditions are mechanics without a body.** 184 of 213 are under 25 words: what it does is told, what it is (how it
   looks, how it is got, how it is ended) is not.
5. **Arms and gear are a price list.** A weapon is its die and kind; nothing of who carries it or what it is good for.
6. **Wonders are items without histories.** The encyclopedia's Wonders are the magic items; Orsino's 80 `wonder`
   entries are places (an obelisk of runes, a well of stars), and the owner's emblem for Wonders is a castle on a cliff.
   Both are wonders; the places are unmigrated.

## What each type of entry holds

The standard is the calling's page. Every type holds, as far as the game models it:

| Part | What it is | Drawn as |
|---|---|---|
| Its name and kind | A line under the title: what it is, in a few words | the title, the kind in small capitals |
| What it is | Its description: what it is like, not what it does | the lede paragraph |
| What it does | Its rules, from its mechanics, in quality words (src/presentation/quality-words.ts); the numbers on a drill-in, never hidden | sections with bold run-in heads |
| Its table | Where a table helps: a calling's progression, a god's domains, a plane's laws | a ruled table |
| Where it is met | Where in Imbar it is found, who keeps it, what folk think of it | a section |
| A worked example | How it changes an early outcome, from the first hour | a boxed aside |
| Its exemplars | Figures of its fiction, contrasting its poles (the thief: the ninja and the pirate) | a short list |
| What it names | Links to every entry it names, and back | italic names for acts, links throughout |
| What is not modelled | The encyclopedia as an instrument: what the game does not yet do with it | filed as a wanted scenario, never printed |

Per type, what must be modelled for its entry to hold that, and where it comes from:

| Type | Must be modelled | Source | Kind |
|---|---|---|---|
| Callings | A feat at every level to 10; each ability a page; exemplars; a first-hour example per ability | Kyr's own, SRD-shaped feats | content, proof slices |
| Gods | What each is for, asks, forbids and gives; where it is kept; its holy days; its blessing | Orsino `deity` (15, `deityBlessings`), `deityDraft` (14) | Orsino migration |
| Planes | Terrain, order, weather, its people, its global effect, how it is reached | Orsino `plane` (10, `planeModifiers`) | Orsino migration |
| Wonders (places) | The world's wonders, each a place with a gift | Orsino `wonder` (80, `wonderEffects`), `legendaryWonderRoll` | Orsino migration |
| Wonders (things) | Each thing's maker and history: which old makers made it | data/generation/history/arts.json's makers | Kyr's own |
| Conditions | How it is got and ended, what it looks like | the catalog's own, and the spells that give it | content |
| Arms and gear | Who carries it; what it is good for in play | the callings' gear, the lives' tools | content |
| Lives | What each life does in the world, and the work it offers | data/catalog/professions.json | content |
| History | A timeline: the makers, the kingdoms after, the legends on it | arts.json, the lands' rumours | Kyr's own |
| Exemplars | Figures of a calling's fiction | Orsino `npcType` (89: a role, abilities, traits) | Orsino migration, as the poles |

## The library's nine groups

The owner's emblems (assets/emblems.png, cut by scripts/library-emblems.py into data/paintings/library.json) set the
top level at nine: the castle on its cliff is Planes, the stacked discs Wonders (the owner, 29 November). Today's
chapters fall into them as the owner ruled, each placement one line of the engine's to move:

| Group | Chapters |
|---|---|
| Planes | Imbar and the planes; Ancestries ("everyone comes from somewhere"); Lands of rumour; History and Tongues, the world and its ages |
| Wonders | Wonders; the treasure of Arms, gear and treasure (its stones) |
| Gods | The gods |
| Magic | Magic and prayer; Conditions |
| Perks and achievements | Perks |
| Callings | Callings |
| Lives and professions | Lives and skills; mundane arms and gear, the tools of lives |
| Animals | Creatures |
| Plants | Plants |

**Everyone comes from somewhere** (the owner, 29 November). A people's entry says where it comes from, with a legend the
player can follow up, and the world holds it as Kyr facts (data/imbar/origins.kyr), not as prose alone: the plane a
people came out of (cameFrom), its legend as a told fact (legendOf: framed as told, as AGENTS.md has what the world
keeps), where the legend points (legendPoints: the plane's threshold), and the Book of Comings that reveals them all.
Most mundane folk came out of the inner planes, with surprises (the dwarves came up of their own accord out of the rock
of the Plane of Earth); the elves are not native to Imbar but came out of Arcadia; most animalfolk came out of Arcadia or
an elemental plane they are close kin to; most of the cruel folk came out of Cthelll; the catfolk fell out of the Tethys
continuity, time-displaced mathematicians, oddly advanced. Two peoples, the half-elves and the half-orcs, were born in
Imbar.

## The manual's look

An old printed guidebook, in both clients, carefully, not pastiche. The engine says the structure; each client draws it
in its own dress (BookPages: the painted page's folio, the Spectrum's own pages):

- **Sections** with bold run-in heads (a part's head is a kind the engine names, not a client's markup).
- **Names of acts** (a spell, a technique, a feat drawn as something done) always in italic: the engine marks them.
- **A table** where a table helps: a calling's progression by level.
- **Red** for the sparing emphasis, a warning or a key term on its first use, on the manual's pages alone. Everywhere
  else words stay unhued (the colour grammar); the exception is scoped and counted in test/small/colour-grammar.
- **The six** compact: one line, never a block that takes a third of the screen.
- **The figure** aligned with its title: the same box, the same baseline, at 1280 and 390.
- **Dark parchment:** the manual's pages take a darker parchment that sits with the game's dark, a theme set globally
  (a hint of the engine's), its contrast held by the contact sheets' ratchet.

## A calling's page

Its nine figures (assets/pcs/classes i–ix, one cell of each sheet: data/paintings/pcs.json) as a plate across the top
and a gallery of all nine; its statbox as a line; what it is in the world (who becomes one, how they are seen, where
they gather, what they are paid); its progression to the tenth level as a table; each of its abilities by name, in
italic, with its own page; how each changes an early outcome; and its exemplars, two poles and what lies between.

## The order

1. The callings, to set the standard (the page, the plate, the progression to ten, the manual's look, the pins).
2. A feat ladder per calling, levels 2 to 10, each a proof slice.
3. Every type by the census's thinnest first: the gods, the planes, the wonders, the conditions, arms, lives. Each type's
   ontology in Kyr as far as it can go (a Mercy form and its instances, as data/rules/atlas.mercy).
4. The history and its legends, as a timeline.
5. Browsing: a page per ability, links between entries, marks for pages liked (the reader's own).
6. No orphans: a census and its spec, every catalog and Kyr thing a player can meet has an entry, every entry reachable.

The census is read before and after each slice.

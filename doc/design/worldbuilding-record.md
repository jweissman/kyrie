# The worldbuilding record

A creative canon for Westernesse and the worlds beside it, gathered on 21 December from the owner's archaeology
(doc/architecture/mission-22/beta/asks/2026-12-21-archaeology.md, sections L, M and N and the punchlist's design
records) and from the canon already written: the Imbar bible and history (doc/imbar/14-bible.md, 02-history.md,
15-lore-ledger.md), ATLAS.md §8 to §11, VISION.md, the civilisation direction (direction-2026-11-24-civilization.md),
the Tethys direction (direction-2026-11-26-tethys.md), the grammar direction's singular instruments
(direction-2026-12-02-grammar.md) and the Cosmopolite sketch.

It is revisable, and it is not a work list. Nothing here is an implementation obligation; where a row of the registers
bears on an idea it is named, so the idea can be found from the work and the work from the idea. The reconciliation
that placed each item is
doc/architecture/mission-22/beta/archaeology-reconciliation.md (archived: docs-prune-2026-12-28).

**Three marks.** Every entry carries one:

- **Settled:** canon. Said in played content in a voice the text vouches for, or ruled (the bible's rulings, the owner's
  rulings). Authors write to it; changing it is a decision, made openly.
- **Direction:** what we mean to be true or to build toward. It shapes new work, and may change as it is built.
- **Open:** a question kept open on purpose. "There is creative value in keeping some of these things indeterminate"
  (the owner, 21 December). An author may let characters disagree about it, never answer it in the narrator's voice.

A fact said in the world is further marked by who says it, where that matters: tradition, scholarship, local lore,
documentary (02-history.md's convention). A tradition can be profound, partly wrong, interested or incomplete.

## Part I. Historical depth, peoples and civilisation

### The layers

| Layer | What is held | Mark |
|---|---|---|
| The primordial | Imbar of immemorial age; the *prima materium* binding body and soul, worked by magic; innumerable planes, hard to cross, joined by rare portals | Settled (ATLAS.md §8), as tradition |
| The Mathematical Age | A civilisation, or a succession of them, whose mathematics and engineering the present calls magic; its works "shaped like questions", cut so exactly that "no Aenean could have made the joints" (Halm); the Reckoner under the Mere, running three thousand years | Settled in its works; its nature Open |
| The fall, or falls | The Age ended, and not in one catastrophe: "there was not one Fall; there were falls". Its inheritance is more often ecological than treasure | Settled that it ended; the plural a Direction (02-history.md §3) |
| The long darkness | Roughly fifteen hundred to two thousand years; knowledge survived as craft, taboo, liturgy and profession; religions made of maintenance | Direction (02-history.md §4) |
| The Aenean order | A Latinate administration that **found** the Age's works, learned to start some, fenced the dangerous ones and wrote law about keeping them (*custodia*: a keeping that is not ownership) | Settled (the bible's ruling, 14.3) |
| The Aenean disappearance | Sudden, or felt so; four accounts kept alive, each with its own physical trace: a drowned city, writs without issuers, fenced machines, inscriptions read two ways | Open, on purpose (02-history.md §6) |
| The present | Kingdoms, cities, peoples, faiths, guilds; some claiming Aenean succession, some repudiating it; whether to restore Empire is a political question, not a moral one | Direction |

### L01. The Aenean stratum

**Settled.** The Aenean language is Latin by construction (the languages package's `aenean`); the generator names old
works in it and the folk wear the names down (src/world/history/wearing.ts). Aenean inscriptions stand on works the
Aeneans did not make. Their language outlived them in three channels: place names (Merrow from *murus*; the Long Man
from *murus longus*), legal formulas a later clerk mistook for whims, and scholars' Latin. "Aenean" is a language of
administration and a claim of descent, not one people.

**Direction (L01).** Inscriptions, place-names and structures survive where present people scarcely understand their
origin; the player can learn to read them (OR-9250, OR-9251).

### L02. Geography remembering history

**Settled.** Names are worn from older names (wearing.ts); the bible's calendars are local reckonings, never converted,
and characters who compare them disagree aloud.

**Direction.** Foundations, conquests, migrations, disasters and changes of language survive in the names and the shape
of the world. The owner's example: **Port Aline becoming Porthalen**. (Aline is the canon coastal city near the start;
Porthalen is the reference first town in iscoed. **Open:** whether Porthalen is Aline's old port, a namesake, or a
false etymology its people believe.)

### L03. The ancient catastrophe's geography

**Direction.** Certain wastelands, altered ecologies and extraordinary phenomena are consequences of the Mathematical
Age, understood only in part by the present. Prefer the dull and the working: the Long Man's wall still maintains a
river and cuts saplings; a valley called cursed is avoided by a custom that is right for reasons nobody knows.

**Open.** Which phenomena are the Age's, which are the planes', and which are only nature. Institutions offer different
causes (a creditor never paid, a punishment, a mistake), and the evidence may disagree with each.

### L04. Designed biological diversity

**Direction (hypothesis).** Some remarkable species and ancestries may descend from ancient biotechnology and deliberate
diversification; species that did not exist before, fens and fisheries that are an engineering side-effect.

**Open.** The origins of difference are not exhausted by present myth; no people's own account of its making is
overruled by this.

### L05. Intelligent books

**Direction.** Intelligent books may be refugees or surviving persons of the Mathematical Age, not enchanted tools
(review-1201-product; direction-2026-12-01-perks.md §7: "a book that speaks knows which lives it was written for").

**Open.** What their capacity to think means for memory, embodiment, death and the soul; whether a book is one person
or a copy of one.

### L06. The plane of writing

**Direction.** An infinite library with its own inhabitants, spatial laws and difficulties of entrance and escape (the
Infinite Library of VISION.md). A cult might exploit intelligent books without understanding what makes them.
(Related: OR-7522, the library's books animated and talked down; OR-7523, books that madden their readers.)

**Open.** Whether the library is a plane, an installation, or both; whether the books came from it or went to it.

### L07. Ancient installations in the everyday landscape

**Direction.** Ordinary buildings stand over things whose significance appears much later. **The windmill and the
great astronomical installation** are a recurring motif to develop: a mill whose footing marks the rising of stars
(OR-9272), an orrery under the heavens (OR-7211). Cities built over infrastructure (Merrow under a dam it believes a
king) are the same principle at scale.

### L08. Distinct great cities

**Settled** (the civilisation direction, 24 November; OR-451): canonical cities are stable anchors, the same under the
same seed: **Aline** (the coastal city near the start), **Marith** (city of the archipelago), **Dun Rìerdan** (the
valley metropolis, City of Seven Towers; Dun Rì its short form), **Garzab** (desert city, the Southern Lamp),
**Andaeen / Ydgn** (the desert metropolis, City of Immortals: one identity, named by who speaks), **Miyan** (sky city),
**St. Thera's Reach** (sky metropolis).

**Direction (L08, H11, H12).** Each embodies a particular form of civilisation, relationship to history and possibility
of life, not an interchangeable quest hub; the great city is an order of play of its own (WD-01). The owner's list of
21 December also names **Porthalen**, **Babylon** and **the deep city**.

**Open.** Babylon and the deep city have no written identity yet; whether the deep city is beneath an existing
settlement (the commission "a lost city beneath an existing settlement") is open.

### The motifs of the Account

**Settled** (the bible, 14.1 and 14.2). Westernesse is a country of ledgers: under every place a count somebody started,
above it people who inherited the count without the first page. Four questions: who keeps the count, what it counts
really, who pays when it is read aloud, and whether it can be closed, handed on or forgiven. Shared objects, used
sparingly: **the kept light** (lit for no one now living), **eleven strokes and a blank** (the twelfth missing, not
lost; already the corpus's most worn motif), **a fish and over it a flame** (an Aenean keepers' device marking keeping,
never ownership; in at most five adventures, explained in none), **"owed" versus "kept"**.

**Settled rulings** (14.3). The three Collegia: Veyra teaches, Measures weighs, Lesser Instruments collects. The Hesk
are a people, a script and the places they walked, never explained and never contradicted. Concord names three bodies
(a treaty, a warden's office, a chorus); say which.

## Part II. The Mathematical Age and the larger cosmology

### M01. Magic as intervention in possibility

**Direction (hypothesis).** What present people call magic may arise from technology able to navigate or control
neighbouring possibilities, exploit favourable physical conditions and make extraordinary transformations possible.
The Imbar history's four premises for a work (new physics; computation involving other places; contact with an
intelligence that sent answers without proofs; manipulation of reality's constants) are compatible readings.

**Open.** Whether all magic is this, or only the Age's works; a priest's magic and a mathematician's need not have one
cause.

### M02, M03. The long defeat, and changing its odds

**Direction (hypothesis).** In much of possibility space humanity never freed itself from an alien domination; the
history Westernesse shows belongs to a complex, statistically unusual set of outcomes. The mathematicians could not
erase catastrophe; their greatest achievement may have been to change the conditions under which histories become
possible, raising the proportion of liberated worlds.

**Open.** Who the aliens were, whether the Varakiiri of tradition are their memory, and whether "liberation" is how
they would describe it.

### M04. An embassy to the first aeon

**Direction (horizon).** Tethys's culminating mission might be an expedition beyond inhabited space, perhaps beyond
ordinary chronology, seeking the cooperation of a primordial civilisation.

### M05. Arbiters and the separation of the planes

**Settled, as tradition** (ATLAS.md §8): the Virina, High Arbiters, are said by the Wise to have been sent by the
Allfather to broker peace after a divine conflict nearly unmade the world, separating the contending powers among the
planes. The Varakiiri dwell, or dwelt, beyond the ordered planes; nine Kiritarun jewels are said to bind their hearts.

**Direction (hypothesis, M05).** Such theological accounts may preserve a historical memory of the mathematicians'
strategic transformation of reality: an intervention of peace, evacuation, preservation or retreat.

**Open, and a standing tension.** The Imbar commission's rule for authors still stands: no module uses the Mathematical
Age to explain a Virina, a Varakiiri or a Kiritarun, nor a Kiritarun to explain an Age work; where both appear, they
disagree. M05 is a hypothesis about what the truth might be, not licence for a narrator to say it. Whether the
Mathematical Age and the cosmology are one story is the deepest open question of the setting.

### M06. The limits of the present mathematicians

**Direction.** The Age once spread across vast regions of the galaxy. Its remains are scattered; working installations
are rare; most discoveries are of ruins or empty places.

### M07. The singular instruments

**Settled as a direction of work** (OR-7210, 2 December): the Age's great instruments are singularities that exist in
the world whether or not anyone finds them, one of each per world, each a permanent way of perceiving or intervening,
some still operating, some intelligences. By Atlas affinity: **red** force, **gold** the correspondence of events,
**green** matter and transformation, **blue** the orrery and knowledge, **violet** possibility and the planes.

**Open.** The owner's list of 21 December names six domains (force, matter, knowledge, correspondence, time,
possibility) for five instruments: whether time is its own instrument, one of the five's, or the observatory's.

### M08. The observatory's patient work

**Direction** (OR-7211). An ancient sentience still scans the skies over immense durations. Its observations may concern
the fate of humanity across worlds rather than anything the present understands; its purpose is not answered quickly.

### M09, M10, M11. One game across ages, fictions within fictions

**Settled.** Tethys is the Mathematical Age at its height, "star trek on steroids until something happens and it all
stopped, but what could do that?" (the owner, 26 November). Cosmopolite is contemporary life: an apartment, a few
relationships, a profession (the sketch of 15 December). Each is a world of its own, reached at the site's door, on one
platform (OR-8598, OR-8621).

**Direction (M09).** Westernesse, Tethys, Cosmopolite and perhaps an ecumenopolis are different conditions of
historical and social existence, not unrelated engines: one profession graph across ages (E14), realised in different
regions by different worlds.

**Direction (M10).** In Cosmopolite one meets Westernesse and Tethys as television, radio or other cultural works, their
relation to historical reality growing strange.

**Open (M11, exploratory).** Whether events in one world can leave evidence found in another: the legacy in Westernesse
of something witnessed in Tethys.

### M12. The catastrophe and time

**Direction.** The catastrophe is not only an event long past; memory, historical possibility, technical ambition,
religion and imagination have reorganised around it as around a disturbance.

**Open.** Whether that disturbance is in time itself. (Time travel was raised once as "an idle thought", ATLAS.md §9,
and stays one.)

### The planes

**Direction** (VISION.md). The elemental inner planes are not combat arenas with damage types, nor the outer planes
distant countries of odd monsters: Fire is not Gehenna, Air not Pandemonium. The House of Doors may open the greater
cosmos; some planes challenge distance, matter, duration, individuality, causality or language. (GT-01: every plane
differs in play.)

## Part III. The expansion of scale, and directions held

### N. The five acts

**Direction** (the owner, 21 December). Not a prescribed linear campaign but a theory of the unfolding scope of the
simulation and of the player's relation to it; each order makes visible, intelligible or actionable what the earlier
could not.

| Act | Its order | The threshold into it |
|---|---|---|
| I. A life | local survival, a home, companions, discoveries, the first expeditions | greater reach and independence |
| II. A region | travel, diverse adventures, a company, institutions and regional powers | authority and strategic intervention |
| III. A world | political history, great magic, sovereign conflicts, the ancient remnants and the planes | an extraordinary departure |
| IV. Tethys | an ancient ship on its mission, planetary exploration, the fate of humanity, the primordial embassy | a reversal of perspective |
| V. Cosmopolite | the apparently ordinary world, social and scientific life, the extraordinary histories met as fiction | |

An ordinary beginning may eventually lead to the events of Tethys, while a new game in Tethys begins within that order
directly: more than three selectable settings. (Today Act I is the reference game; the standings of
IV-experience/standing-start begin a life at higher orders without the climb.)

### Directions and hypotheses from the punchlist (class 4)

Each kept as the owner put it; none is work until a mission takes it up.

| Item | The direction | Near it in the registers |
|---|---|---|
| A03 The five campaign frames | One sustained frame per principal Atlas colour: a commission, an investigation, a military enterprise, a productive livelihood, a quest for wonders; the frame gives direction without prescribing responses | OR-7715, OR-7491 |
| A12 Demobilisation as drama | What happens to a free company after victory: veterans, obligations, ambitions and capabilities persist when their purpose is gone; an epic resolution makes new social tensions | OR-8622, OR-8648 |
| E07 Independent roots of civilisation | Several initial sets of root professions in different geographies, observed for which paths of the algebra each society can take | OR-1208, OR-3985 |
| E12 Social standing emerges historically | A profession's prestige depends on its society's circumstances; a smith, a farmer or an astronomer may stand exceptionally high somewhere | OR-3989 |
| E14 One profession graph across ages | Primitive, medieval, contemporary and Mathematical occupations in one continuous space; worlds realise different regions of it | OR-1208, M09 |
| H13 Physically extraordinary geography | Aqueducts, causeways, mountain fastnesses, lost vertical cities, volcanoes, archipelagos shaping routes, institutions and possibilities | OR-450 |
| I09 Meditation changes attention | Reflection or contemplation as another relationship to the world and to what the character knows, never another administrative screen | OR-424 |
| I10 A science of affects | How quietness, melancholy, fear, exhilaration, radiant joy, serenity and embarrassment are made by situation, language, image, rhythm and music | the doctrine (DOCTRINE.md); composition by contrast |
| I11 Comedy | Comic situations, characters with obsessions, social misunderstanding and absurdity; depth need not be solemn | OR-8359 |
| I12 The ordinary made extraordinary | Something simple met early (a song, a windmill, a book, a companion) changes meaning through later discovery | OR-7209, OR-9272 |
| J04 Two properties of an Atlas mark | Colour says what kind of possibility; a second, distinguishable treatment says certainty, contest, accessibility or strength of promise. **Open:** the mapping needs the owner's ruling, within the colour grammar and "nothing flashes" | OR-4630 |
| J13 A tiny kinetic world instrument | Abstract map geometry admitting restrained animation: a travelling figure, moving ships, a settlement in miniature whose people go through their day | the map as an in-world instrument (AGENTS.md) |

### The creative commissions

The owner's units of creative work for gamma, each a small extraordinary world that puts much of the platform under
pressure. Which capability files each would populate is in the reconciliation's last table.

| Commission | What it places under pressure |
|---|---|
| A condemned gladiator | combat, builds, growth, restrictions, rewards, autonomy, performance |
| A remote astronomical academy | knowledge, scholarship, institutions, professions, wonders, cosmology |
| A fishing cooperative | production, social life, trade, weather, ordinary work, material economy |
| A necromancer's distributed conspiracy | evidence, independent wills, cults, strategic opposition, historical consequences |
| A magician's laboratory | substances, transformation, instruments, spells, experiment, invention |
| A travelling troupe | arts, audiences, reputation, journeys, friendship, economy, memory |
| A lost city beneath an existing settlement | history, archaeology, deep exploration, material culture, naming, revelation |
| A prince's succession crisis | delegation, authority, intelligence, factions, social agency, time |
| A final journey to an ancient installation | epic growth, cosmology, strange technology, extraordinary travel, the horizon of the game |

## What stays unknown

Kept from 02-history.md §8 and added to:

- What the Mathematical Age was for.
- Whether the Hesk were its late hands or something plainer.
- Why the Aeneans vanished, and whether anyone did.
- What the Virina decided, and whether it was a peace.
- Whether the Kiritarun are objects.
- Whether the Mathematical Age and the cosmology are one story (M05's hypothesis against the commission's rule).
- Who dominated humanity in the long defeat, and whether any of them remain.
- What the observatory is watching for.
- Whether the intelligent books are people.
- Whether Porthalen was Port Aline.

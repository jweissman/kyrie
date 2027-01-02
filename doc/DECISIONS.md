# Kyrie's decisions

A decision is a standing ruling: something the owner (or the lead, as creative director, where the owner let the call
stand) settled about the product, the world, the engine, the language, the way work is done or what comes first. It
is distinct from a feature: where a product decision constrains a capability, it is that capability's requirement, and
its proof lives in the capability's feature file (`doc/features/<aspect>/<capability>.feature`), not here; the entry
names the capability and the rows. To add one, save the owner's ask verbatim in
[asks/](architecture/mission-22/beta/asks/) the same day, then distil it into an entry here, numbered next, with its
source and the rows it became. A later ruling never deletes an earlier one: the earlier entry stays, its status struck
through as superseded, and the two name each other. (The owner, 28 December: "items put into an ADR register or
similar … a register of 'rules' or 'directives'".)

Each entry reads `DR-NNN · title · date · status`, then the decision (the owner's words where short), and its
`Source`, `Supersedes` or `Superseded by`, `Capability` and `Rows`. Statuses: **active** (binds now), **next** (ruled,
the next to build), **held** (ruled, not commissioned), ~~superseded~~, **done** (met; the last section, one line
each). Ids run in date order across the register; "undated" marks a standing ruling AGENTS.md carried without a date,
older than the asks. `asks/` is `doc/architecture/mission-22/beta/asks/`; an ask before 21 December, and the old
ledger of directions (doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28)), are read at their tag
([ARCHIVE.md](ARCHIVE.md)). What is still undecided is [the bible's open decisions](BIBLE.md#9-open-decisions); how
work is done is [AGENTS.md](../AGENTS.md) and [doc/dev/workflow.md](dev/workflow.md).

## Product and experience

### DR-001 · The doctrine is the tie-breaker · undated · active

"does this help the player forget the interface and become interested in what happens next?" Invitation, not inventory; attention repaid; "a quiet, stable, game-native interface".
Source: AGENTS.md (27 December) › preamble; Design and experience › The doctrine governs.

### DR-018 · The resting scene: the painting dominates · undated · active

A short description, small floating portraits of those present, and a discreet Go… / Explore… control. "A painting is never replaced by text."
Source: AGENTS.md (27 December) › Design and experience › The resting scene. Capability: IV-experience/paintings.feature.

### DR-020 · Focus, activity and engagement are distinct; casting is causally legible · undated · active

Each is "set by the engine through the act that begins them. Prove one excellent focused activity before many." "A calling grants named capabilities; an authored act invokes them, at a stated cost, under the rules."
Source: AGENTS.md (27 December) › Design and experience › Focus, activity and engagement; Casting is causally legible. Capability: I-play/spellcasting.feature.

### DR-027 · Nothing floats over text · 2026-11-24 · active

The frame reserves the menu column and no content runs under it. Transparency is used very sparingly, "never where it makes words unreadable ('it just looks cheap')".
Source: AGENTS.md (27 December) › Design and experience › Nothing floats over text (24 November).

### DR-030 · Paintings answer the weather without multiplying asks · 2026-11-25 · active

A room's painting follows the weather where its outside is seen; elsewhere it holds. A missing variant falls back to the weather-free painting, "never to a contradicting one". Weather is modelled for what it does in play.
Source: AGENTS.md (27 December) › Design and experience › Paintings answer the weather (25 November). Capability: IV-experience/paintings.feature.

### DR-031 · Atlas indicators belong to menu action rows alone · 2026-11-25 · active

"No left-border indicator, Atlas colour or coloured mini-toast on narration, notes or any other text". Atlas colours mean an opportunity in the current scene. The journal is quiet: "a pip or none, never a counter". (To reconcile with 2026-12-23 toasts)
Source: AGENTS.md (27 December) › Design and experience › Atlas indicators belong to menu action rows alone (25 November). Capability: IV-experience/atlas.feature.

### DR-033 · The map is an in-world instrument; ways to another hex only on it · 2026-11-25 · active

"Put away the map" is an act. "Ways to another hex appear only on the map"; the scene's menu offers only the ways within its hex, and an aim leaving the hex leads, in gold, to the map. Destinations are worked out only while the map is open. (The map hidden under compactification)
Source: AGENTS.md (27 December) › Design and experience › The map is an in-world instrument (25 November). Capability: I-play/wayfinding.feature.

### DR-035 · Colour grammar · 2026-11-26 · active

One small left indicator per opportunity; the title modestly tinted; words never in a hue except the books' red rubrics (13 December); nothing flashes, the map least of all. The folded lenses' diamond is filled, still, with their opportunities' colours (26 November).
Source: AGENTS.md (27 December) › Design and experience › Colour grammar. Capability: IV-experience/atlas.feature. Narrowed in the Spectrum by: DR-631. Rows: OR-1084.

### DR-036 · Composition by contrast · 2026-11-26 · active

"what should be felt starts low, so that its rise is noticed": sparse, terse, poor at the start; a feat or perk at every level; few quests in a thin first town. A question about the world is offered only on grounds the character has.
Source: AGENTS.md (27 December) › Design and experience › Composition by contrast (26 November). Capability: I-play/progression.feature.

### DR-038 · The conversation page: portraits by calling, not by name · 2026-11-26 · active

The page "is not yet right". Its composition comes from the old masters' portraits. Use the corpus first: "a painting for nearly everyone met, chosen by profession". A commission is only for a calling the corpus lacks. Conversation moves toward one scrolling page, then engine-owned dialectic.
Source: AGENTS.md (27 December) › Design and experience › The conversation page (26 November). Capability: I-play/talk-focus.feature. Rows: OR-149, OR-165.

### DR-039 · Compactification: unity of place · 2026-11-26 · active

The slice is the reference experience; specs serve it, with breadth at night; "everything layers onto one location, with many entries and depth within it". Treasure is rolled on Deem tables, names come by Markov chain, structures from templates. "A skill check in conversation earns experience." (Its lifting is 2026-12-15 entry; "surfaces earned" amended 27 November and 15 December)
Source: AGENTS.md (27 December) › Design and experience › Compactification: unity of place (26 November). Superseded in part by: DR-258. Capability: II-world/country.feature.

### DR-041 · One menu from one source; the rail only when earned by a find · 2026-11-27 · active

One menu with at most four promoted items, places among them. "There is no map." "The rail comes up only when something is genuinely earned by a find." "Backstage is just your character." There are no ovals for opponents, and "The first dungeon is unmistakable from the first town, and its quests connect forward." (Except its lenses clause, superseded by 2026-12-15 "every lens out from the start")
Source: AGENTS.md (27 December) › Design and experience › One menu, four promoted items (27 November). Superseded in part by: DR-267. Supersedes: The lenses at act II (26 November). Capability: IV-experience/rows.feature.

### DR-042 · §1 held: the Spectrum's and monochrome's interpretations · 2026-11-28 · ~~superseded~~

Each treatment interpreted in the Spectrum and in monochrome.
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › §1 held (grammar §9; the Spectrum, 28 November). Superseded by: DR-321. Capability: IV-experience/spectrum.feature. Rows: OR-9208.

### DR-045 · What the world keeps · 2026-11-29 · active

"prose may enrich how an event felt, but it must not be the only place where a consequential event exists. A private flag may remember a scene; it may not stand in for the world change the scene claims." Told things may exceed the simulation when framed as told. (Made mechanical by 2026-12-26 "one command, one truth")
Source: AGENTS.md (27 December) › Design and experience › What the world keeps (29 November). Capability: IV-experience/narration.feature.

### DR-046 · The place-mark is for physical places alone · 2026-11-29 · active

The "current place" indicator marks only a place one can stand in. It is never drawn for a step in a form, a phase or a page, which have quiet marks of their own without Atlas colour.
Source: AGENTS.md (27 December) › Design and experience › The place-mark (29 November). Capability: IV-experience/rows.feature.

### DR-047 · No lights behind the title or creation · 2026-11-29 · active

"the embers on darkness, and nothing else. No highlight, backlight, glow or band."
Source: AGENTS.md (27 December) › Design and experience › No lights behind the title or creation (29 November). Capability: IV-experience/title.feature, IV-experience/creation.feature.

### DR-048 · §2 next: combat with challenge, "OSR-hard but forewarned" · 2026-11-29 · next

Chaos named and removed; challenge and variation added. (Carried as OR-8129 in every r4 order and in BRIEF §11.4)
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › §2 next (combat, 29 November). Capability: I-play/fights.feature. Rows: OR-8129.

### DR-053 · §2 next: spent rows are grey and never among the four · 2026-12-01 · next

What is done, seen or exhausted is grey and never among the four; tried things rest about five world days. (Wanted)
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › §2 next (the owner, 1 December). Capability: I-play/scene-acts.feature.

### DR-054 · §2 next: the four prefer the Atlas-indicated rows · 2026-12-01 · next

The four promoted rows prefer the rows the Atlas indicates. (Reaffirmed 2026-12-21 (OR-9219), reconciled with four colours and four intentions)
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › §2 next (the owner, 1 December). Capability: IV-experience/rows.feature. Rows: OR-9219.

### DR-056 · §3 in force: no map in play until a led life finds a dungeon · 2026-12-01 · active

"a forcing restriction, not the product's shape". (AGENTS.md: the world map hidden; the map earned by a find; 2026-12-24 found it earned obscurely, OR-9746)
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › §3 (the owner, 1 December). Capability: I-play/wayfinding.feature. Rows: OR-9746.

### DR-057 · §3 held: an infinite hexcrawl; the world generator; the hex as the middle · 2026-12-01 · ~~superseded~~

No hard barriers but oceans and mountains, the world continuing lazily; slow creation, an omniscient world page, a strategic view, the hex as the missing middle.
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › §3 held (the owner, 1 December). Superseded by: DR-258, DR-313. Capability: II-world/country.feature. Rows: OR-8657, OR-9511.

### DR-058 · The first screens' pacing targets, measured and ratcheted · 2026-12-02 · active

"Introduce way more game and UI concepts more quickly." The targets: an Atlas indicator within 2 screens, something valuable costing a point within 3, combat or a deep talk within 5, a strategic confrontation within 10, open exploration within 20.
Source: asks/2026-12-02-pacing-targets.md (archived: docs-decisions-2026-12-28); asks/2026-12-12-playtest-night-2.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/openings.feature. Rows: OR-7744.

### DR-059 · The adversarial dreamer: give the player the opposite · 2026-12-02 · held

Analyse the player's behaviour by Atlas colour as the run unfolds (what they're drawn to and what they avoid), "then give them the opposite, and spaced repetition". This comes after the colour walkers' census.
Source: asks/2026-12-02-adversarial-dreamer.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/atlas.feature. Rows: OR-7746.

### DR-062 · One ontology of skills, perks, abilities, legends and senses · 2026-12-02 · active

Unify these "character-sheet out (and atlas down)". Perks are "mostly NOT stat boosts"; abilities can be used outside combat; legends come from achievements; senses show on the sheet and in the top rail.
Source: asks/2026-12-02-ontology.md (archived: docs-decisions-2026-12-28). Capability: I-play/sheet-kinds.feature. Rows: OR-7745, OR-6080, OR-7211.

### DR-064 · §1 next: one grammar for narration, rows, instruments and notes · 2026-12-02 · next

Each with one responsibility; a lifecycle of attention, soft commitment, focus and commitment; one convention for back and reconsideration. (Its convention for back overtaken by 2026-12-15 (Back the fourth row) and 2026-12-24 (an engine-offered dismiss, OR-9744)
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › §1 next (grammar §2–§4). Capability: IV-experience/rows.feature. Rows: OR-7204.

### DR-065 · §1 held: artistic experiments before infrastructure · 2026-12-02 · ~~superseded~~

Backgrounds, atmospheric effects and varied embers are tried, "not an infrastructure project until an effect is enjoyed".
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › §1 held (grammar §7, §8, §10). Superseded by: DR-259, DR-321. Capability: IV-experience/title.feature. Rows: OR-7207, OR-8654.

### DR-066 · §1 held: the dice observable; "gather your thoughts" · 2026-12-02 · held

Dice made observable; "gather your thoughts" as the protagonist's intellectual life. ("Gather your thoughts" was named on 2026-12-21 as Yourself's paradigm act (OR-9218)
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › §1 held (grammar §5, §6). Rows: OR-4001, OR-9218.

### DR-082 · Combat has challenge and asperity; SRD accuracy first, then raised CR · 2026-12-05 · active

"Combat unsatisfying, partly challengelessness and zero asperity." Tactics and terrain bring the asperity. On 9 Dec: "Combat is quite trivial", so make it SRD-accurate first, then raise the existing combats' CR by the encounter budget.
Source: asks/2026-12-05-asperity.md (archived: docs-decisions-2026-12-28); asks/2026-12-09-living-hex.md (archived: docs-decisions-2026-12-28). Capability: I-play/fights.feature. Rows: OR-7739, OR-8129, OR-7536, OR-7545.

### DR-083 · The encyclopedia is three books, a page per entry, at most nine kinds · 2026-12-05 · active

The encyclopedia is three books, not broad categories or a rail of 17. Its identity is "The Encyclopedia" with the book glyph. It has "AT MOST 9 top ontological kinds", and "if worth a custom emblem, worth a few lines of description and flavor text".
Source: asks/2026-12-05-encyclopedia.md (archived: docs-decisions-2026-12-28); asks/2026-12-08-encyclopedia-browse.md (archived: docs-decisions-2026-12-28). Capability: II-world/lore.feature. Rows: OR-7716, OR-7719, OR-7720, OR-7788.

### DR-084 · The five colours as countable economies · 2026-12-05 · held

Five spendable resources, one per colour: red meat, gold coin, green herbs, blue rumours, violet ancient coins. Action points are a productive budget, never spent on navigation or chatter; wondrous items cost only ancient coins; the world is gated by legible costs.
Source: asks/2026-12-05-five-colours.md (archived: docs-decisions-2026-12-28); asks/2026-12-13-priest-plates-simplicity.md (archived: docs-decisions-2026-12-28); asks/2026-12-14-one-world-simplicity.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/openings.feature; III-simulation/crafting.feature. Rows: OR-7715, OR-1206.

### DR-089 · The callings' names fade in beneath their emblems · 2026-12-06 · active

In creation, a calling's name fades in slowly beneath its emblem, if it shows at all, and is never harsh black directly on parchment. (Its parchment half fell away with "Dark glass everywhere", the same day)
Source: asks/2026-12-06-callings-fade.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/creation.feature. Rows: OR-7708.

### DR-091 · The contested opening: an adventure first, the world after · 2026-12-06 · active

"Give them an adventure first. Give them the world afterward." The inciting event comes within 2 minutes and fewer than 5 meaningful clicks. Light comes first, a companion second, combat third. The adversary is a set of knots, and untying them transforms the culminating fight.
Source: asks/2026-12-06-contested-opening.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/openings.feature. Rows: OR-7750, OR-7751.

### DR-092 · No debt openings: every life begins constrained, orchestrated and pulp · 2026-12-06 · active

"These debt openings have got to go. It needs to be all the constrained situation. The constraints need to genuinely feel like puzzles." The opening is orchestrated: a dramatic first light, then a talk, a recruitment and a fight, then the puzzle, then open exploration with very obvious points. (OR-7910 to OR-7912 met)
Source: asks/2026-12-06-opening-orchestrated.md (archived: docs-decisions-2026-12-28). Superseded in part by: DR-376, DR-638. Capability: IV-experience/openings.feature. Rows: OR-7910, OR-7911, OR-7912, OR-7915, OR-7916.

### DR-093 · An exhausted conversation is renewed by the world's changes · 2026-12-06 · active

People need new things to tell. A spent conversation renews after half a cycle (a return from the dungeon or from afar, or day turning to night). The lead's call: new topics come from what the world changed since, never from a timer alone.
Source: asks/2026-12-06-conversation-renewal.md (archived: docs-decisions-2026-12-28). Capability: I-play/asked-in-turn.feature. Rows: OR-7714.

### DR-095 · The embers: alive and hot, one field from studio stab to title to sky · 2026-12-06 · active

The embers are hot, rise fast and disperse, over a short warm gradient at the bottom, and never climb far enough to distract from the inputs. The studio stab and the title are one continuous field; the default stab might be "made with <3 in kyrie"; a tiny wizard icon replays it.
Source: asks/2026-12-06-creation-and-title.md (archived: docs-decisions-2026-12-28); asks/2026-12-06-studio-stab-embers.md (archived: docs-decisions-2026-12-28); asks/2026-12-12-playtest-night.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/title.feature. Rows: OR-7940, OR-7941, OR-7765, OR-7766.

### DR-096 · Dark glass everywhere; parchment is a trap · 2026-12-06 · active

"We should consider the parchment a trap… move fully into dark glass." This replaces the backstage as a parchment folio. On 10 Dec: "Options absolutely cannot be in parchment… mono is the dark glass instrument." No surface switches to parchment as the player moves through it. (Its encyclopedia half superseded by "The books are parchment" (13 Dec)
Source: asks/2026-12-06-dark-glass.md (archived: docs-decisions-2026-12-28); asks/2026-12-10-glass-glossary-annals.md (archived: docs-decisions-2026-12-28); AGENTS.md (27 December) › Design and experience › Themes are set globally (6 and 13 December). Superseded in part by: DR-221. Capability: IV-experience/visual-atlas.feature. Rows: OR-7721, OR-7722, OR-8148.

### DR-098 · The found-family loop: friends, a home, an adventure, home again · 2026-12-06 · active

"I want to find some friends, have somewhere to live, go on an exciting adventure with them, come home, and want to do it again." The home is the protagonist's own: simple, with belonging and real control, "not a hostel". (Its rows closed 7 Dec)
Source: asks/2026-12-06-found-family-home.md (archived: docs-decisions-2026-12-28). Capability: I-play/lodging.feature. Rows: OR-7713, OR-7792.

### DR-099 · Constellation glyphs, a mini character card, a query layer · 2026-12-06 · held

Constellation glyphs (points of connected light) show a character's typed values as a set (calling, constellation, ancestry) on a mini character card. A query layer over the known database, perhaps an existing one rather than a new language, serves the encyclopedia, cards and hover details.
Source: asks/2026-12-06-glyphs-and-query.md (archived: docs-decisions-2026-12-28). Capability: I-play/sheet-kinds.feature; I-play/talk-focus.feature. Rows: OR-7717, OR-7718.

### DR-105 · The renderer is a quality of the world; the one choice is which world · 2026-12-06 · active

URL keys must not be player options or feature flags. The renderer belongs to the world: Westernesse is mono, Tethys the Spectrum, Cosmopolite the text-focused player. "The one player-facing choice is WHICH WORLD to be part of. Be opinionated; avoid options."
Source: asks/2026-12-06-renderer-per-world.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/spectrum.feature. Rows: OR-7707.

### DR-110 · What the engine knows about a thing, the page shows · 2026-12-06 · active

"If the engine knows something, the UI should mostly show it ('scythe — used for farming'), without meters", except where perception forbids it (in the dark, without darkvision).
Source: asks/2026-12-06-things-explained.md (archived: docs-decisions-2026-12-28). Capability: I-play/looking.feature. Rows: OR-7709.

### DR-113 · Combat's energy, situations made real, victory points, build as role · 2026-12-07 · held

Combat needs energy: dynamism, pacing and sound. It needs dexterity and environmental situations beyond the battle space, and a dangerous new situation must be legibly real. Victory points from simulation give broad balancing and default prices an author may override. A role (tank, heal, skirmish) is distinct from the temperament archetype.
Source: asks/2026-12-07-combat-and-build.md (archived: docs-decisions-2026-12-28). Capability: I-play/fights.feature; I-play/callings.feature. Rows: OR-7942 to OR-7948.

### DR-122 · A handful of pages per client; item focus folded back · 2026-12-07 · active

"Ideally we end up with just a handful of distinct pages per client (combat, conversation, resting, backstage, title)", with everything generated inside them from the engine's hints. On 9 Dec the item-focus page is drawn in the one frame.
Source: asks/2026-12-07-pages-and-options.md (archived: docs-decisions-2026-12-28); asks/2026-12-09-consequences.md (archived: docs-decisions-2026-12-28); asks/2026-12-13-coins-rest-combat-options.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/vantage.feature; IV-experience/rows.feature. Rows: OR-7937, OR-8133, OR-8542.

### DR-123 · The story told through the options · 2026-12-07 · active

"We need to make the story expressed almost entirely through the options… very brief, very sharp, and convey useful information about the world."
Source: asks/2026-12-07-pages-and-options.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/rows.feature. Rows: OR-7935.

### DR-124 · A row does what it says, in one press; no modals and no hover text · 2026-12-07 · active

An act goes all the way to its end: "Sell an X" lands at the trade's yes/no confirmation, with "no modals… almost ever". On 8 Dec, a compound "Tell Wenna X" either says "Talk to…" or does it in one press, and the owner's option (b) was built.
Source: asks/2026-12-07-pages-and-options.md (archived: docs-decisions-2026-12-28); asks/2026-12-08-play-notes.md (archived: docs-decisions-2026-12-28); asks/2026-12-08-critical-path-review.md (archived: docs-decisions-2026-12-28); and 1 more. Capability: IV-experience/rows.feature. Rows: OR-7936, OR-2324, OR-8003.

### DR-131 · Delegated, automated combat for those who command · 2026-12-07 · held

Nobles' combat feels different: quasi-realtime, an autobattler between regiments, with social, ship, duel and brawl uses of the same engine. On 8 Dec: perhaps a "play" button. On 9 Dec: automated combat if it is "compelling, intelligible and interruptible".
Source: asks/2026-12-07-retinues-and-procgen.md (archived: docs-decisions-2026-12-28); asks/2026-12-08-play-notes.md (archived: docs-decisions-2026-12-28); asks/2026-12-09-campaign-structure.md (archived: docs-decisions-2026-12-28). Capability: I-play/fights.feature. Rows: OR-7954, OR-7955.

### DR-139 · Dangerous situations need reasons; several starts on the same beats · 2026-12-08 · active

"Things need a reason; and certainly dangerous situations should have one or more reasons to exist." The opening's premise is held as facts the world keeps and told with specificity. Several starts follow the same beats (light, companions, a puzzle, combat, release).
Source: asks/2026-12-08-play-notes.md (archived: docs-decisions-2026-12-28); asks/2026-12-12-openings-voice.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/openings.feature. Rows: OR-8022, OR-8023, OR-8323.

### DR-140 · Combat rethought as a design first, for JRPG clarity · 2026-12-08 · active

Combat "needs a full rethinking": JRPG purity ("really clear indications, very little hidden information"), perhaps action meters and in-battle AP. The page's head is made coherent first; no meters, AP or new battle system is built before the design decides what a fight must communicate.
Source: asks/2026-12-08-play-notes.md (archived: docs-decisions-2026-12-28); asks/2026-12-08-critical-path-review.md (archived: docs-decisions-2026-12-28); asks/2026-12-09-morning-play-and-review.md (archived: docs-decisions-2026-12-28). Capability: I-play/fights.feature. Rows: OR-8025, OR-8024, OR-8059.

### DR-148 · Acts I–III authored firmly, without railroading · 2026-12-09 · held

Act I establishes a life, Act II extends it across the region, Act III gives planetary and strategic agency. Authors specify significant historical developments, and freedom lives in how the protagonist responds to them. "Avoid conflating authorial control with railroading."
Source: asks/2026-12-09-campaign-structure.md (archived: docs-decisions-2026-12-28).

### DR-150 · The safehouse grows into an institution · 2026-12-09 · held

The safehouse is a place the protagonist controls and develops, toward a household, holding, outpost, fortress or seat (a free company, academy, enterprise, order). It is built from shared concepts (ownership, membership, construction, authority), never "separate and disconnected systems".
Source: asks/2026-12-09-campaign-structure.md (archived: docs-decisions-2026-12-28). Capability: I-play/lodging.feature.

### DR-155 · A minimal Kyrie TV: an illustrated radio serial over autoplay · 2026-12-09 · held

Bring forward a modest Kyrie TV or Radio, "an illustrated radio serial is sufficient", to watch autonomous adventures and expose deficiencies, keeping the raw trace and the dialogue-only script. On 13 Dec: no engine id is spoken (no line with a double underscore reaches TTS), dice are glossed, and the speakers are large. (The owner asked to bring it forward; the lead held it on 12 and 14 Dec, on reviews the owner passed on)
Source: asks/2026-12-09-campaign-structure.md (archived: docs-decisions-2026-12-28); asks/2026-12-09-campaign-structure-2.md (archived: docs-decisions-2026-12-28); asks/2026-12-13-tv-portraits.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/narration.feature; IV-experience/vantage.feature. Rows: OR-8137.

### DR-156 · Combat continuous with the world; danger avoidable from circumstance · 2026-12-09 · held

Combat needs coherent semantics for danger, awareness, approach, engagement and disengagement. Foes take the initiative when they detect the protagonist, but the protagonist may investigate, avoid or prepare where the circumstances, not arbitrary delays, allow it.
Source: asks/2026-12-09-campaign-structure.md (archived: docs-decisions-2026-12-28).

### DR-157 · Voice and sound: TTS later, subtitles kept, no speech recognition · 2026-12-09 · held

Explore text-to-speech in ordinary play, keeping optional subtitles and a durable textual record. Develop restrained environmental sound, score and motifs. "Do not reopen speech recognition as a major project at present."
Source: asks/2026-12-09-campaign-structure.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/voices.feature.

### DR-159 · A literary client, and Cosmopolite kept small · 2026-12-09 · held

A modest, textual client with a typewriter-like literary trace presents Westernesse and a first Cosmopolite: an apartment, a few relationships, a profession, news. It is "not… a second vast world alongside Westernesse".
Source: asks/2026-12-09-campaign-structure.md (archived: docs-decisions-2026-12-28).

### DR-163 · The character page is the character's home, built on a body plan · 2026-12-09 · active

The character page needs "a compositional rebuild, deeper queries and less abstraction", with inventory snapped to a body plan. On 10 Dec: sections and slots that hold things and make them do (a spellbook, a totem, a tarot card), designed first.
Source: asks/2026-12-09-campaign-structure.md (archived: docs-decisions-2026-12-28); asks/2026-12-10-character-page.md (archived: docs-decisions-2026-12-28); asks/2026-12-12-playtest-night.md (archived: docs-decisions-2026-12-28); and 1 more. Capability: I-play/sheet-kinds.feature; I-play/the-book.feature. Rows: OR-8189, OR-8540, OR-8541, OR-1977, OR-6304.

### DR-170 · Four rows, always; paging and Back are the frame's controls · 2026-12-09 · ~~superseded~~

"We should never show more than four items, even including 'Back' or 'something else'." Acts are ordered and grouped (ways, people, yourself) and paged by a standard control, not a "More…" row. The lead's call: Back and paging are frame controls.
Source: asks/2026-12-09-loose-not-a-game.md (archived: docs-decisions-2026-12-28); asks/2026-12-09-critical-path-review-2.md (archived: docs-decisions-2026-12-28); asks/2026-12-11-resting-scene.md (archived: docs-decisions-2026-12-28). Superseded by: DR-267. Capability: IV-experience/rows.feature. Rows: OR-8098, OR-8198.

### DR-171 · The character told in play, not in creation · 2026-12-09 · active

"Very little is diegetically defined about your character." The lead's call: people in play ask about the past (origin, reason, standing, a bond) when it matters; Wenna asks why you are in the pit. Creation keeps only calling, ancestry and name.
Source: asks/2026-12-09-loose-not-a-game.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/creation.feature. Rows: OR-8124.

### DR-173 · An Atlas indicator is drawn the same, whatever the hover · 2026-12-09 · active

Atlas indicators "should not respond like that in general since the brightness may eventually become significant so it should always just be rendered the same regardless of hover states".
Source: asks/2026-12-09-morning-play-and-review.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/visual-atlas.feature. Rows: OR-8093.

### DR-174 · The opening's confinement is earned · 2026-12-09 · active

"You can just walk out of the oubliette without breaking door or any skill check." This overrules the 8 Dec call that the slip is a sure act. On 12 Dec: "why is it so easy to escape?… Shouldn't that be harder/resisted?"
Source: asks/2026-12-09-morning-play-and-review.md (archived: docs-decisions-2026-12-28); asks/2026-12-12-oubliette-situation.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/openings.feature. Rows: OR-8092.

### DR-181 · Tarot cards: a card treatment, old masters' faces, rare and earned · 2026-12-10 · active

Tarot cards get a black-bordered, rounded treatment with slight motion. "We should use the old masters paintings for the tarot cards"; carried cards give permanent bonuses. Then (11 Dec): cards "should be pretty rare, and linked to quest progress". Eleven differently named cards let a mage craft a deck of multiplicity.
Source: asks/2026-12-10-character-page.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/creation.feature. Rows: OR-8188, OR-8179, OR-8194.

### DR-187 · The encyclopedia's bookishness as a frame on dark glass · 2026-12-10 · ~~superseded~~

The owner allowed the book or parchment theme for the encyclopedia ("maybe it's enough to have a 'booklike' svg frame"). The lead's call: its content sits on dark glass inside an SVG frame (book, letter or note), and the overleaf becomes the three books' entry.
Source: asks/2026-12-10-glass-glossary-annals.md (archived: docs-decisions-2026-12-28). Superseded by: DR-221. Capability: II-world/lore.feature. Rows: OR-8149.

### DR-193 · The character sheet a dashboard, its numbers shown · 2026-12-11 · active

The lead's reading of a review the owner passed on: "a dashboard, not a database". Three columns: the body; what the character does; what they carry. Each quality's modifier is large, which reverses OR-7410 for the sheet only. Spells split into at will, prepared and not yet; saves are given the SRD's way.
Source: asks/2026-12-11-character-page-review.md (archived: docs-decisions-2026-12-28). Capability: I-play/sheet-kinds.feature. Rows: OR-8189, OR-7410.

### DR-194 · The resting scene's rows stand free on the painting · 2026-12-11 · active

The black scrim stays behind the title and the narration, "but the menu action items — why can't they be free, in their own space…? They're the lifeblood." Each row stands on a faint ground of its own, held by the contrast ratchet.
Source: asks/2026-12-11-resting-scene.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/rows.feature. Rows: OR-8196.

### DR-195 · On the phone: the rail on top, the four pinned to the foot · 2026-12-11 · active

The game menu (the hamburger) joins the rail, which goes on top for the phone. "I'm very tempted to say the four items are pinned to very bottom of the page on the phone." These are engine-owned frame controls, the same in every client.
Source: asks/2026-12-11-resting-scene.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/rows.feature. Rows: OR-8197.

### DR-204 · A voice in the dark says how you came here · 2026-12-12 · active

Add at least one introduction page saying "how you ended up in this country and how you ended up where you are". In a confinement it can be just a voice, sharp and pulp ("Prince Althaniel, that was quite a fall!"). Later, a start is rolled from tens of variations shaped by perks and build.
Source: asks/2026-12-12-openings-voice.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/openings.feature. Rows: OR-8323, OR-8324, OR-8325.

### DR-206 · The menu action item is the central experiment: nothing else looks or acts like one · 2026-12-12 · active

The slow fill is P0, "the central conceit of m22", and should be a flat fill. "Structurally outlawing any layout which presents menu action items… in any position other than the four." A pressed emblem must equal its menu act and never copy the row's look.
Source: asks/2026-12-12-playtest-night.md (archived: docs-decisions-2026-12-28); asks/2026-12-12-playtest-night-2.md (archived: docs-decisions-2026-12-28); asks/2026-12-13-coins-rest-combat-options.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/rows.feature; IV-experience/creation.feature. Rows: OR-8366, OR-8367, OR-8545.

### DR-207 · No page scrolls, on any client · 2026-12-12 · active

"I shouldn't have to scroll for any of these pages (or really in general, on any client)." Notes are compacted. On 13 Dec: the menu is never hidden by a fold or scroll, with individual items scrolled only "in some rare cases".
Source: asks/2026-12-12-playtest-night.md (archived: docs-decisions-2026-12-28); asks/2026-12-13-coins-rest-combat-options.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/rows.feature. Rows: OR-8366 to OR-8375.

### DR-209 · Instruments precisely engineered: snappy, settled before the page moves · 2026-12-12 · active

Creation "should feel snappy, elegant, refined". The sky and the carousel finish their motion before the page moves, and "the cosmos in the sky instrument should feel majestic". On 13 Dec: "instruments still don't feel precision engineered."
Source: asks/2026-12-12-playtest-night.md (archived: docs-decisions-2026-12-28); asks/2026-12-13-playtest-morning.md (archived: docs-decisions-2026-12-28); asks/2026-12-09-loose-not-a-game.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/creation.feature. Rows: OR-8424, OR-8099, OR-7941.

### DR-210 · Big portraits: the speaker large, figures cut out to rest on any scene · 2026-12-12 · active

"Could we have a big portrait of your character show up larger when you're in conversation", and "an aura-farming huge image of the hero" on the sheet. On 13 Dec: portraits are cut out once so a figure rests on any scene, and TV's staging serves several speakers.
Source: asks/2026-12-12-playtest-night.md (archived: docs-decisions-2026-12-28); asks/2026-12-13-tv-portraits.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/paintings.feature; I-play/talk-focus.feature. Rows: OR-8374, OR-8556, OR-8557.

### DR-212 · The rail: one highlight, the diamond holding the lenses, lenses kept as HUD · 2026-12-12 · active

"We don't need two different highlighting strategies" for a lens. The inner sense is treated as a lens, and the lost diamond returns to gather the lenses. A uniform page template and engine-driven content give leverage on layout.
Source: asks/2026-12-12-rail-and-composition.md (archived: docs-decisions-2026-12-28); asks/2026-12-13-playtest-morning.md (archived: docs-decisions-2026-12-28); asks/2026-12-13-rail-and-sheet.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/visual-atlas.feature; IV-experience/rows.feature. Rows: OR-8296 to OR-8299, OR-8423, OR-8538, OR-8539.

### DR-217 · Combat slow and lethal: the OSR posture · 2026-12-13 · active

The owner weighed a fast climb to level 3 against "slow and lethal to maintain broader OSR posture (dangerous but understandable/work-around-able conflicts)". The lead's call is slow and lethal: dullness is fixed in the fight's grammar and stakes, not its numbers, and magic users are kept alive by companions and by choosing their fights.
Source: asks/2026-12-13-coins-rest-combat-options.md (archived: docs-decisions-2026-12-28). Capability: I-play/fights.feature. Rows: OR-8544, OR-8489, OR-8477.

### DR-218 · A row's label holds no glyph; the design system fails a walk that meets one · 2026-12-13 · active

"We should not mix icons into the label of a menu action item which should be forbidden by our design system (and ideally an error in some preprod build so at least one quick browser walk can encounter it and fail)."
Source: asks/2026-12-13-coins-rest-combat-options.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/rows.feature. Rows: OR-8547.

### DR-219 · Options rethought; the product's name said small and once · 2026-12-13 · ~~superseded~~

The Options page is "miserable" and is rethought whole. On the Spectrum it shows every option at once with a one-line header or none. "We don't need to say 'Westernesse' everywhere and on every page."
Source: asks/2026-12-13-coins-rest-combat-options.md (archived: docs-decisions-2026-12-28). Superseded by: DR-279. Capability: IV-experience/rows.feature. Rows: OR-8546, OR-8548, OR-8549.

### DR-221 · The books are parchment: their own light application, red rubrics alone · 2026-12-13 · active

The owner: "The darklight/photo negative really doesn't work… or consider moving back to parchment… that's really the intended shape", and red may be eased "for conveying a rulebook of that era".
Source: asks/2026-12-13-encyclopedia.md (archived: docs-decisions-2026-12-28). Supersedes: DR-187, DR-096. Capability: IV-experience/visual-atlas.feature; IV-experience/paintings.feature. Rows: OR-8507.

### DR-222 · The encyclopedia asks which book, and is ordered by urgency · 2026-12-13 · active

"When you enter, we ask which book are you after", with the referee's guide gated until a life has played past a few scenes; the subjects follow as cards. Entries are ordered by urgency ("how intolerable is it if the player does not know this"), and wandering is kept as cross-links.
Source: asks/2026-12-13-encyclopedia.md (archived: docs-decisions-2026-12-28); asks/2026-12-13-way-back-gold-encyclopedia.md (archived: docs-decisions-2026-12-28). Capability: II-world/lore.feature. Rows: OR-8503, OR-8504, OR-8506, OR-8508.

### DR-224 · The menu row's form: one line, one height, spare; pressing satisfying · 2026-12-13 · active

A row's title never spills onto two lines, and rows are "always the same size". Subtitles are few and what is inside the row is spare. "Remove any hint" of the rounded right border.
Source: asks/2026-12-13-playtest-evening.md (archived: docs-decisions-2026-12-28); asks/2026-12-12-playtest-night.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/rows.feature. Rows: OR-8558, OR-8485, OR-8486, OR-8487, OR-8488.

### DR-225 · Combat active by default: the hero alone in hand, the rest on a timer · 2026-12-13 · active

"Combat needs to be more active/engaging by default." You control only your PC, with companions' casting perhaps unlocked by intimacy. Everything else is automatic and on a timer; chosen actions are queued; each role starts with an automation (healers heal at 20%…). (Waits on the fast combat simulation)
Source: asks/2026-12-13-playtest-evening.md (archived: docs-decisions-2026-12-28). Capability: III-simulation/party-tactics.feature; III-simulation/companion-orders.feature. Rows: OR-8489, OR-8477.

### DR-228 · The closed diamond hides the Atlas; the compass leads without solving · 2026-12-13 · held

Closing the diamond might hide the Atlas indicators, so a player can ignore gold for a while. The compass draws routes in dim grey, can be set on a POI, and by default points out of the current structure, never trivialising mazes. A hovered lens names the kind of thing it marks. (Directions)
Source: asks/2026-12-13-rail-and-sheet.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/visual-atlas.feature. Rows: OR-8535, OR-8536, OR-8537.

### DR-231 · The way back names its destination and stands last of the four · 2026-12-13 · active

"'The way back' is pretty ambiguous… it should express where it's actually taking you; just be located at a conventional position in the four ie last."
Source: asks/2026-12-13-way-back-gold-encyclopedia.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/rows.feature. Rows: OR-8550.

### DR-234 · No hidden switches · 2026-12-14 · active

"We really should avoid hidden flags and switches unless there's also some means in the player to switch between adventures." Every address switch is audited to a way in the player or retired.
Source: asks/2026-12-14-cqs-switches.md (archived: docs-decisions-2026-12-28); AGENTS.md (27 December) › Design and experience › No hidden switches (14 December). Capability: VI-platform/mode-switching.feature. Rows: OR-8597.

### DR-235 · The world chosen before the console boots; the untheme as default · 2026-12-14 · active

"Since the adventure decision makes the player choice, it has to come 'before' the boot of the fantasy console", on a page of square-cut scenes ("rocketships or swords?"). The lead's call: the platform's themeless "untheme" is the default for a world that declares none, and Cosmopolite plays on it. ([after this range, AGENTS.md of 17 Dec: a world is a door of the site's front page])
Source: asks/2026-12-14-cqs-switches.md (archived: docs-decisions-2026-12-28). Capability: VI-platform/mode-switching.feature. Rows: OR-8598, OR-8599.

### DR-236 · The encyclopedia navigated without menu rows; group views kept · 2026-12-14 · active

The encyclopedia "shouldn't have to use the menu action items to navigate". Its "at once" group views are kept as "pretty important for navigability", its top rail is kept, and a link leads back to its front door without going through the title.
Source: asks/2026-12-14-encyclopedia-navigation.md (archived: docs-decisions-2026-12-28). Capability: II-world/lore.feature.

### DR-237 · A game, not a webapp: acts committed and consequences felt first · 2026-12-14 · active

The lead's answer, which the owner accepted ("please try to capture this"): acts committed, not clicked (pressing, commit speeds, sound) and consequences felt come first, ahead of the world in front of the interface and less chrome.
Source: asks/2026-12-14-game-feel.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/rows.feature. Rows: OR-8579, OR-8488, OR-8142.

### DR-250 · The Atlas's colours as challenges to a heroic attribute · 2026-12-15 · held

"a lightweight reinterpretation": a colour may mean "a challenge to the relevant heroic attribute"; green stays the colour of gain; blue and violet need a contested roll or real work; coral is narrowed to genuine charisma challenges; dexterity and constitution are the negative space. (A direction, not applied)
Source: asks/2026-12-15-atlas-attributes.md (archived: docs-decisions-2026-12-28); asks/2026-12-17-design-threads.md. Capability: IV-experience/atlas.feature. Rows: OR-8651.

### DR-252 · An icon stands beside a row's label, never inside it · 2026-12-15 · active

"there should just be no icons in the _label_ for action, it looks gross. There can be a small gray indicator". Heal, rest and sleep indicators (a campfire where one may sleep) go beside the rows that offer them, when they matter to the company.
Source: asks/2026-12-15-indicators-housekeeping.md (archived: docs-decisions-2026-12-28). Supersedes: The lead's misreading that OR-8547 had overridden the heal and rest icons of 6 December. Capability: IV-experience/rows.feature. Rows: OR-8547, OR-8650.

### DR-258 · Compactification rounded off, then lifted: infinite exploration and a well-defined start · 2026-12-15 · active

"round the corner on compactification": prove it safe to combine everything in one world, fill a hex deeply and draw its map of points of interest, "then move beyond it". Reconcile two goals: an infinite world, and a well-defined start ("you're not on Mars").
Source: asks/2026-12-15-pages-creatures-compactification.md (archived: docs-decisions-2026-12-28). Supersedes: DR-057, DR-039. Capability: II-world/country.feature. Rows: OR-8657.

### DR-259 · Just try things: juice everywhere, and a title with character · 2026-12-15 · active

"we are definitely in a phase where we need to _just try things_ … we need to constantly be upgrading little things, adding juice wherever we can". The title needs "a lot more character": motion design, embers multiplied or elemental chaos, and three.js used lightly for the rows and the rail.
Source: asks/2026-12-15-playtest-evening.md (archived: docs-decisions-2026-12-28). Supersedes: DR-065. Capability: IV-experience/title.feature. Rows: OR-8654.

### DR-260 · Yourself is not the calling's emblem, and waiting is not an act of the self · 2026-12-15 · active

The self's lens must not wear the class emblem; a caster's own lens is Magic. "'waiting' doesn't count as 'yourself' (there should be a separate 'time' lens)". On 18 December: "'yourself' should _not_ be a changing icon based on player class", perhaps the player's portrait instead.
Source: asks/2026-12-15-playtest-night.md (archived: docs-decisions-2026-12-28); asks/2026-12-15-tethys-company-rail.md (archived: docs-decisions-2026-12-28); asks/2026-12-18-playtest-night.md (archived: docs-decisions-2026-12-28); and 1 more. Capability: IV-experience/rows.feature. Rows: OR-8658, OR-8625, OR-8724, OR-9218.

### DR-261 · A talk carries no acts but its own · 2026-12-15 · active

"we're in conversation, there shouldn't be actions there (as a general matter, maybe there are exceptions)"; an act already committed is never offered again inside the talk it opens.
Source: asks/2026-12-15-playtest-night.md (archived: docs-decisions-2026-12-28). Capability: none (buglist: rows). Rows: OR-8659.

### DR-264 · One company core in both worlds; the safe-house is central · 2026-12-15 · active

Westernesse and Tethys should "play more or less the same". You start with what a free company needs, plus a safe-house that grows into a barracks, a church or an estate; an aristocrat starts with an estate. Tethys gets its own standing ladder.
Source: asks/2026-12-15-tethys-company-rail.md (archived: docs-decisions-2026-12-28); asks/2026-12-18-playtest-night.md (archived: docs-decisions-2026-12-28). Capability: III-simulation/holdings.feature. Rows: OR-8621, OR-8622, OR-8543.

### DR-265 · The economy reduced, with the story behind resource loops · 2026-12-15 · active

"reduction and simplification": gold rarely, other resources mostly. Fatigue-paid processes build stocks and flows, and a safe-house is bought and improved. The story is "blocked on at least a few basic resource development loops", but the first dungeon, healing and rest, and the safe-house are always reachable. On 19 December, tabletop-style resources. (First slice wanted)
Source: asks/2026-12-15-standings-tethys-economy.md (archived: docs-decisions-2026-12-28); asks/2026-12-19-opening-variation-economy.md (archived: docs-decisions-2026-12-28); asks/2026-12-17-design-threads.md. Supersedes: DR-073. Capability: II-world/expedition-economy.feature, III-simulation/holdings.feature. Rows: OR-8617, OR-8737.

### DR-266 · The rail's grammar: lenses only filter, rows change the world · 2026-12-15 · active

"Left-hand side of the rail -- lenses, always, which only ever filter actions and do not change world state -- the only way to change world state should be through menu action items". The right half holds the diamond, Yourself and the map for the scale, and a lens says its name in words.
Source: asks/2026-12-15-tethys-company-rail.md (archived: docs-decisions-2026-12-28); asks/2026-12-18-playtest-night.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/rows.feature. Rows: OR-8623, OR-8624, OR-8724.

### DR-267 · At most four rows, everything counted; every lens out from the start · 2026-12-15 · active

"there should always be a 'back' capability if it exists, but it should just be the fourth menu item". More… and Back… count; a specification of the menu action item is "a crowning achievement of m22"; a ratchet watches a long walk. (OR-8098 closed 21 December on its census)
Source: asks/2026-12-15-tethys-company-rail.md (archived: docs-decisions-2026-12-28); asks/2026-12-16-playtest-rows-aside-focus.md (archived: docs-decisions-2026-12-28). Supersedes: DR-170, DR-041. Superseded in part by: DR-540. Capability: IV-experience/rows.feature. Rows: OR-8627, OR-8629, OR-8098, OR-8667, OR-8626.

### DR-268 · Buying and selling apart, and a trader asks which first · 2026-12-15 · active

"Buying comes logically before selling. But we may just want to split buy from sell entirely. Not everyone should buy everything." On 24 December: "maybe best to ask 'buying or selling' first before just jumping in".
Source: asks/2026-12-15-tethys-company-rail.md (archived: docs-decisions-2026-12-28); asks/2026-12-17-playtest.md. Capability: III-simulation/trader-stock.feature. Rows: OR-8628, OR-9745.

### DR-269 · One frame: gathering is one act, and focus is no separate path or template · 2026-12-15 · active

"picking up coins should be a single fast action with no focus needed; and in general focus shouldn't be a separate kind of path in the engine."
Source: asks/2026-12-15-tethys-company-rail.md (archived: docs-decisions-2026-12-28); asks/2026-12-16-playtest-rows-aside-focus.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/rows.feature. Rows: OR-8631, OR-8632, OR-8133, OR-8669, OR-8670.

### DR-270 · A fight's menus unfold as a tree · 2026-12-15 · active

"For fights/combat we could organize menus hierarchically ('Magic > Abjuration > ...')". The owner added "maybe the principle applies more generally"; AGENTS.md keeps it to fights, each level at most four.
Source: asks/2026-12-15-tethys-company-rail.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/rows.feature. Rows: OR-8634.

### DR-272 · A world of its own opens on its own way in, never through Creation · 2026-12-15 · active

"the party selection flow should have been disabled a long time ago": a world sets out with its author's company and no roster, and a world named in the address opens on its own way in. On 17 December: "'Another World' should not be an option in Creation."
Source: asks/2026-12-15-tethys-roster.md (archived: docs-decisions-2026-12-28); asks/2026-12-17-playtest-title-tethys.md (archived: docs-decisions-2026-12-28). Capability: none (buglist). Rows: OR-8611, OR-8618, OR-8691.

### DR-273 · The game menu unfolds an aside, never a modal · 2026-12-16 · active

The hamburger becomes "a genuine hamburger" unfolding an aside: a large image of your character and a reactive run-down, still with Options and retirement; "Anything but a modal here".
Source: asks/2026-12-16-playtest-rows-aside-focus.md (archived: docs-decisions-2026-12-28); asks/2026-12-16-rail-kinds.md. Capability: IV-experience/rows.feature. Rows: OR-8668, OR-9217.

### DR-279 · The heroic title, in the game's one row style, its sigil per world · 2026-12-17 · active

"a huge stylized 'westernesse.' hero text and centered menu items … a good lab for m22", the title's job being the menu action item. On 17 December, evening: "Even 'large' menu action items should not have different typefaces or styling."
Source: asks/2026-12-17-cleanse-title.md (archived: docs-decisions-2026-12-28); asks/2026-12-17-playtest-title-tethys.md (archived: docs-decisions-2026-12-28); asks/2026-12-18-playtest-night.md (archived: docs-decisions-2026-12-28). Supersedes: DR-219. Capability: IV-experience/title.feature. Rows: OR-8688, OR-8690, OR-8725.

### DR-280 · The core game's motion: one standing pattern that works · 2026-12-17 · active

"We should try to create at least one standing pattern -- eg go out on patrol, find an Incident, resolve it, return to hq. But again this much should work in Westernesse too". Why: "it seems like the core game engine motion still isn't working anywhere".
Source: asks/2026-12-17-playtest-title-tethys.md (archived: docs-decisions-2026-12-28). Rows: OR-8692.

### DR-288 · Companions are part of the build · 2026-12-18 · held

"Recruiting companions should maybe change the game more fundamentally: it's part of the build". Party combinations get bonuses (three clerics a "Synod"). A companion may bring a "sense", a widget on the resting screen, so that "you see the combination of all widgets enabled by the senses of your party members". (Direction)
Source: asks/2026-12-18-playtest-night.md (archived: docs-decisions-2026-12-28). Capability: I-play/companions.feature. Rows: OR-8727.

### DR-289 · The character sheet is the build, and the sheet and the world mirror each other · 2026-12-18 · active

"Any difference that makes a difference in the engine about a character should show in the character sheet. And anything in the character sheet should be impactful in the world": "at least tens of scenarios" for each skill, ratcheted. The main sheet shows the build, with inventory and spells on sheets of their own. ("it shouldn't come before making the core experience great")
Source: asks/2026-12-18-playtest-night.md (archived: docs-decisions-2026-12-28); asks/2026-12-17-design-threads.md. Capability: I-play/sheet-kinds.feature. Rows: OR-8728, OR-8729, OR-8373.

### DR-296 · Explore… rolls a scenario table for a fatigue point · 2026-12-19 · active

Large areas (jungles, woods, deserts, large structures) offer "Explore...", which "would just roll on a scenario table to see what you find, whether just a new POI in the hex, or roll an encounter table, or a treasure cache, or nothing. It should cost a fatigue point to perform".
Source: asks/2026-12-19-opening-variation-economy.md (archived: docs-decisions-2026-12-28). Capability: II-world/repeated-search.feature, II-world/discovered-things.feature. Rows: OR-8126, OR-8736.

### DR-298 · Nothing is advertised that cannot be had now · 2026-12-19 · active

A would-be companion who could not be asked: "in that case it shouldn't be advertised".
Source: asks/2026-12-19-play-night.md (archived: docs-decisions-2026-12-28). Capability: none (buglist). Rows: OR-8851.

### DR-301 · No dialogue narrativized; conversation stays apart for now · 2026-12-16 · active

"Maybe a good rule would be to forbid that -- I'd rather expand conversation to handle multiple speakers than have convesration that isn't semantically conversation in the engine!" On the scene: "for now I think it's probably best to keep it logically separate", the portrait page being "one of the nicest pages".
Source: asks/2026-12-16-dialogue-and-review2.md. Capability: I-play/talk-focus.feature. Rows: OR-9500, OR-9501, OR-9641.

### DR-313 · The hex view is the world map zoomed in · 2026-12-16 · active

"the hex view map (one hex zoomed in) should 'just' be the zoomed-in view of the current world map". Places are laid out topology first, then mapped onto the hex's space, with props and the portrait hovered "exactly the same way as for the hexcrawl map". (Direction; designed before page work)
Source: asks/2026-12-16-hex-zoom.md; asks/2026-12-16-topology-compass.md. Supersedes: DR-057. Capability: none (buglist: page-ui). Rows: OR-9204, OR-9511.

### DR-314 · The compass is an instrument; in-hex travel takes minutes · 2026-12-16 · active

"The compass should be an _instrument_": it shows the local hex map, a destination is pointed at and travelled to, and it points outdoors from a deep structure "but not through a 'labyrinth'". Outside, travel between adjacent places "is denominated in minutes (maybe seconds sometimes)." (Direction)
Source: asks/2026-12-16-topology-compass.md. Capability: none (buglist: page-ui, travel). Rows: OR-9205, OR-9203.

### DR-316 · The Imbarion: books to get lost in, set as an early manual, derived from the world · 2026-12-16 · active

"These should be beautiful texts you get lost in"; the two columns come back; the brand is the Imbarion; it should "look _very close_ to an early OSR manual".
Source: asks/2026-12-16-imbarion.md. Supersedes: The 17 December review's hold on "further encyclopedia … surface beyond P1 defects". Capability: II-world/lore.feature. Rows: OR-9620, OR-9621, OR-9622, OR-9573, OR-7720.

### DR-317 · The rail's two kinds; misfits to the aside; indicated acts first · 2026-12-16 · active

Rail items are instruments, "tinted by whatever indicators they 'contain'" (the diamond by every lens's pips, the map and compass by their ways), or lenses, each with a pip. The book and Yourself are misfits and go to the hamburger's aside. Multiple lenses at once is a defect.
Source: asks/2026-12-16-rail-kinds.md. Capability: none (buglist: page-ui). Rows: OR-9215, OR-9216, OR-9217, OR-9218, OR-9219.

### DR-319 · One dependable composition; a quieter interface · 2026-12-17 · active

The action area is anchored and "must not bounce". Conversation is one composition of portrait, darkness, type and choices; dark-field portrait variants come from existing assets before commissions; there is "a very small vocabulary of presentational components". "The interface itself should become quieter and more spatially dependable as the fiction becomes richer." (Beta-adjacent, outside the exit's scope)
Source: asks/2026-12-17-design-threads.md. Rows: OR-9680.

### DR-320 · Mechanical consequences told as toasts drawn from the command result · 2026-12-17 · active

"Separate fictional speech and narration from mechanical reporting." There is a minimal vocabulary of toasts derived from command results (resources, acquisitions, checks, knowledge, relationships, conditions, growth). They "never move the action rows or demand acknowledgment", and durable state stays reachable apart from them. Authors need not narrate routine mechanics. (Beta-adjacent)
Source: asks/2026-12-17-design-threads.md. Capability: IV-experience/narration.feature.

### DR-321 · Atmospheric fields; the title reveals its field first · 2026-12-17 · active

"establishes the atmospheric field first, then reveals the identity and choices together"; the embers alive from the earliest frames, without waiting on the world. "Presentation must never obstruct command readiness or produce a long mandatory transition"; a static composition where there is no motion.
Source: asks/2026-12-17-design-threads.md. Supersedes: DR-065, DR-042. Capability: IV-experience/title.feature.

### DR-332 · A talk is left by an engine-offered dismiss, in every client · 2026-12-17 · active

"it makes sense for there to be an 'x' in the upper-right corner during conversation … it should always be available in the play environment ('back', 'take your leave') without needing a menu item", so "remove 'take your leave' from conversation options unless there's literally nothing else", with "analogous affordances for all clients".
Source: asks/2026-12-17-playtest.md. Capability: I-play/talk-focus.feature. Rows: OR-9744, OR-13456 (a trade gone back from), OR-13423 (the rest of play).

### DR-526 · A talk is never only its leave · 2026-12-28 · active

"No diving into conversations that have only 'take your leave' (a longstanding bug)". A cloud builder's calls, each of which can be taken back:

- **Whoever has been asked everything has no row at the place,** and is told of as having nothing to say for now, as one with nothing but goodbye is (DR-500); a question asked once more was no reason to talk to them, and had kept "Talk to Wat" among the four for nearly everyone in a town. Their row comes back with the first new thing that can be said to them. The trade-off: asking again is reached only from a talk that is open, so what somebody said is read again in the Notes or not at all once their talk is spent.
- **One who only greets is heard at the place:** a talk begun with someone to whom nothing can be said stays where it was, their word told there. One who has answered the company before is turned to all the same, for what they said to be asked again and for a counter they keep (met on the rebase onto OR-13285, whose page of such a talk has the way on beside its leave).
- **Within a talk the leave still stands alone once the last thing is asked** (DR-332), with the turn to what can be asked again beside it.
- **One who is still asked a deed in so many words keeps their talk** with what was asked of them before ("Offer the wagoner a hand", OR-8659): it holds more than its leave.

Source: asks/2026-12-28-narratology.md. Adds to: DR-332, DR-500. Capability: I-play/talk-focus.feature. Rows: OR-13310.

### DR-527 · A talk is drawn in the place: its painting over the whole page, whoever is spoken with in it, no card on the line · 2026-12-28 · active, in part (DR-548)

"the interlocutors' name now shows up in a box on the border between the portrait and the conversation area. I don't think we should emphasize that borderline; ideally conversation reads as 'just' the scene page with the individual interlocutor sitting presented against the normal scene background." A cloud builder's calls, looked at in photographs at 1280, 1366 by 650, 820 and 390, each of which can be taken back:

- **The page is the place's own.** Its painting lies over the whole page, a little out of focus; whoever is spoken with stands in it left of what is said, one of the page's own sitters cut out as before (OR-8557), an old painting hung there with its sides and head let go into the place. There is no column for the likeness and no line beside it.
- **Their name stands where the place's name stands on its own page,** on the same ground at the same corner, in the title's type, clear of their face. It is still out of the reading (the owner, 25 December). The card on the line between likeness and words (OR-11373's choice of three) is withdrawn.
- **What is said is in the column the place's telling and rows stand in,** on the telling's ground, as tall as what is in it; the place is seen about it.
- **On an upright screen** the place is behind the likeness in its band, the band's foot goes into the page's ground, and their name is the ground's first line with no rule under it. The scroll's own measures (TalkScroll, Scrolled) are as they were.
- **A toast in a talk is said at the page's foot,** where it stood over the card. The trade-off: it lies over the figure's coat; what a check came to belongs in what is said (OR-13314), and the toast goes from the talk then.
- **Not done:** on an upright screen the name is not yet at the place's corner over the band (it would stand over the face at 390, and the band's sign that more was said hangs from the name's line: OR-13315).

Source: asks/2026-12-28-narratology.md. Supersedes in part: DR-422 (the card of OR-11373). Adds to: DR-018, DR-027. Capability: IV-experience/voices.feature, I-play/talk-focus.feature. Rows: OR-13313, OR-13314, OR-13315.

### DR-528 · A company in want asks anybody after it, and each answers by their own knowledge · 2026-12-28 · active

The owner, 28 December: "Please try to continue, especially on conversation as a query-mechanism for the world." The first slice of DR-215, the builder's call under DR-359, each part of which can be taken back.

- **A want is a thing of the world** (services.kyr's `want`): a healer, for a company with one of it down or sorely hurt; a bed, for one that is weary. Two and no more: a want of another kind, with its people to answer it and its company in need of it, comes with the thing that asks for it (OR-13307; DR-023).
- **The question is offered only while it is of use:** the company has the want, knows of nobody to answer it, and stands with somebody peaceable under no threat. It is one row in their talk ("Ask after a healer"), and anybody with it has a row at the place. The first answer that names somebody ends it for everybody.
- **Three grades of answer, by the one asked.** Everybody knows the people of their own town and of next door, and names one with the place. Those with a town's talk (the innkeeper, the merchant, the priest: `hearsTalk`) have heard of the towns its word comes from, and say so as hearsay. Anybody else names one of those to ask, and the company asks nobody else there meanwhile. With none of the three, the answer is no, and the question waits a day.
- **The place told is kept by the world** (`toldWhere`; DR-045) and read as a telling is (Knowing.toldAt), so an aim that names the person leads there. With one of the company down, the page leads to somebody to ask ("no healer is known: somebody here may know of one"), and after the answer toward the healer told of, by a place it has never stood in.
- **An answer is in the manner of the one asked,** three ways for now: plainly, gladly, shortly.

The trade-offs. The question is narrow by design: two wants, and never offered to a company that already knows an answer, so that it adds no row to a page that has no use for it. Hearsay is always true in this slice. A healer who has moved on is still told of as before.

Source: asks/2026-12-28-asking-and-kind-words.md; the builder, under DR-359. Adds to: DR-215, DR-045. Capability: I-play/talk-focus.feature. Rows: OR-13319, OR-13307.

### DR-522 · Words that warm: praise, a jest and a heartening word, heard by a part of the hearer · 2026-12-28 · active

The owner, 28 December: "start incorporating some basic psychological models -- ie several conversation-carried actions that are available to everyone (inspire, praise/compliment/etc...) and give minor relational bonuses; for most people these are unlikely to have much effect but if you have high charisma or other perks they may be heuristically favored more often". The builder's call under DR-359, each part of which can be taken back.

- **Three words, open to every company with anybody it is talking with** (bonds.kyr): praise of their work, a jest, a heartening word. They are said in an open talk alone, to somebody peaceable, by a company under no threat. They are no reason for a talk: nobody spent keeps a row for a word (DR-526), and no row returns by the day alone (DR-093).
- **Each is a check, hard for most,** by a different skill: praise by persuasion, a jest by performance, heart by insight. So charisma carries two of them and wisdom the third.
- **Each is heard by a part of the hearer,** from the grades bonds.kyr already draws for a town's people. Praise is weighed by their demeanor, a jest by their wit, heart by their faith: sixteen to beat at a grade of three, one less for each grade above and one more for each below. Each of the four natures takes to a word or two, two easier: guardians and artisans to praise, artisans and rationals to a jest, idealists to heart.
- **A company with one of presence, of wit or of warmth** (persona words of four or more) says the matching word with an edge, two dice and the higher kept.
- **Minor, and bounded.** A word that lands is one standing. One word a day to each person, hit or miss. Words alone warm nobody past warm (three): trust is for deeds.
- **A word never takes the place of a thing to ask, and never makes a page fold** (DR-267). One word stands in a talk at most, the likeliest to land, since one is heard in a day. While there is something to ask, a likely word takes a row left free, or goes within a fold already there; an unlikely one waits. With everything asked it goes with the things asked again, a page past the leave. With nothing ever to ask (a deed done, a counter and no question) it stands on the page beside the leave. Restated the same evening from photographs: three words had grown a second page under a wagoner's leave and made a boy's talk of two pages four. The trade-off: the engine picks the word, the player does not.
- **A word holds no talk open.** A talk is over with the last thing said in it (DR-508, OR-13285); a word left to say is nothing it goes on for (Services.asides, read by TalkOver). Met on the rebase onto that change: three words would have held every talk in the game open after its last question. So a word is said while the talk goes on, or by one who turns back to them. The trade-off: after the last question the word is one press further off.
- **No word leads.** The gold follows none of them, and a talk is led for none (Leaves.aside); so with a healer asked after (DR-528), which leads only by the hurt.

The trade-offs. A miss costs only the day's word, so there is no reason not to try once a day in a talk that is open anyway; that is the price of "minor". The hearer's grades are not shown to the player, who reads them off the odds on the row. The edge is by persona, which perks are offered by, and no perk names a word yet. Somebody with one question and no trade is given one word in all, since nothing brings their row back: the people a company returns to are the people it can warm.

Source: asks/2026-12-28-asking-and-kind-words.md; the builder, under DR-359. Adds to: DR-526, DR-093. Capability: I-play/talk-focus.feature. Rows: OR-13308, OR-13309.


### DR-523 · A talk has a few forms, each the engine's; its flow is Kyr's rules, and no second interpreter · 2026-12-28 · active

The owner, 28 December: "questions to the player, skill checks posable 'live' in conversation (but also able to gate possible questions/interactions entirely)? It's almost like we need a little interpreter just for the conversation flow, or at least permit semi-arbitrary widgets (trials, questions etc)" (asks/2026-12-28-talk-forms.md). The builder's distillation, each line a call that can be taken back.

- **One interpreter.** A talk's flow is rules over the talk's own facts (who is addressed, the question that stands, the things asked, the patience left). A form of exchange is written as a block and lowered to topics, acts and rules, as `Riddle` is (kyr-lang's riddle-names). No engine of its own, no script of turns.
- **A closed set of forms, not arbitrary widgets** (DR-006, DR-007). Each is a step the engine hints and every client draws, the terminal and the Spectrum among them: a question put to the company; a trial; an offer; a thing noticed. A new form is a ruling, never a page's invention.
- **A trial is a riddle met by any faculty.** The person sets it in words; each way of meeting it is a row that names its faculty and its odds; it is met once; its end is a line of the talk and a fact of the world (DR-045). `Riddle` is widened to carry it, and no new word is added to Kyr (DR-023).
- **A faculty may open a thing to ask.** Shut, it is no row (DR-267: four rows are too few to spend on one that cannot be pressed). The talk says the shut thing in a line where the person would let it show, and says who noticed when it opens.
- **A person holds the floor in turn.** They ask before they answer, set a trial before they trust, and close a talk whose patience is spent. A talk in which only the company moves is a list.

Rows: OR-13320, OR-13322, OR-13323; the look of each on the page is OR-13314's.


### DR-524 · A talk is exchanges between two who each want something; an answer may be kept back, and won · 2026-12-28 · active

The owner, 28 December: "Let's try to zoom out a bit and try to deepen our approach to conversation overall if we can!" (asks/2026-12-28-conversation-overall.md). The model is doc/design/conversation.md; these are its standing lines, the builder's distillation, each a call that can be taken back.

- **The unit is the exchange:** one line of theirs and at most three replies (DR-267). A topic is stock an exchange is drawn from.
- **The systemic layer is the body of talk.** A move read from the world (a town's healer, a manner, a regard, the company's deeds) reaches every drawn person; a written topic is a peak on it. A systemic move enters a talk only where the talk has a use for it, and never as a row in every talk.
- **Six laws,** each to be counted: an exchange changes something the world keeps; the company's make shows in a row or its odds; people want things, and ask, test and keep back; knowledge has a price; news is the company's coin; one line, three replies.
- **An answer may be kept back** (services.kyr). One close-mouthed, asked after a thing they know, says "Who is asking?" and tells nothing. The need plainly told (persuasion) wins it, or misses and leaves only the purse; a coin wins it surely; a hard word (intimidation) wins it, or shuts them to that company for good. Each word is one try, and the row says so. Won, they answer that company from then on. Anybody else may still be asked. The trade-off: the plain word costs nothing to try before the coin, so the only gamble is the hard word; a stake on the plain word waits on regard being read here (OR-13309).
- **A trial is written as a riddle** whose answers are tried by a check (DR-523): `Answer id "label" by check(actor, faculty, dc) "said" otherwise "said".` No new word in Kyr.
- **One trial stands in play** (the owner the same evening: "make sure at least a simple example is actually integrated into the playable experience"; asks/2026-12-28-a-trial-in-play.md). Honoria Bulstrode's arm-wrestling at the circus every first country keeps is met by an arm, an eye or a joke, and had again with the Feint. It is outside the first hour, which takes mends alone (DR-506). The trade-off: it was a pull of the arm to be tried each day, and is now one try.

Rows: OR-13320, OR-13324, OR-13325 (closed); OR-13326, OR-13321.

### DR-334 · The encyclopedia as a design instrument: links everywhere, slim prose, each world's own books · 2026-12-17 · active

"Almost anything that _can_ be a wikilink should be", with "a modal hover on wikilinks" as an interaction the play will share. Prose is "slim/honest [rather] than repetitious": creatures cross-link their common spells. Unused paintings serve the books. (The fourth theme a direction)
Source: asks/2026-12-17-encyclopedia-design.md; asks/2026-12-17-encyclopedia-notes.md; asks/2026-12-17-spells.md. Capability: I-play/the-book.feature, II-world/creatures.feature. Rows: OR-9990, OR-9992, OR-9995, OR-9996, OR-9724.

### DR-337 · Money and weather are senses; only meaningful changes surface · 2026-12-17 · active

Coin on the resting page is "an 'economics' sense -- we can only show it if you _do_ have currency". Coins are "a distinct concept, a 'Widget' or money-sense", never mixed into the place's head. A weather sense is optional. (The aristocrat's change held: "it's fine as is")
Source: asks/2026-12-17-playtest.md; asks/2026-12-17-letter-of-credit.md. Supersedes: The lead's letter-of-credit calls (withdrawn the same night). Capability: IV-experience/standing-start.feature, III-simulation/senses.feature. Rows: OR-9748, OR-10062, OR-10063, OR-10064, OR-10060.

## The world and content

### DR-017 · Prose: empty words are an obstacle · undated · active

"Avoid compound 'X, and Y, and Z' clauses and 'someone/something'." The first hour's ratchets in test/small hold this. (Its words ceiling superseded by the 2026-12-21 corpus budget)
Source: AGENTS.md (27 December) › Design and experience › Prose. Superseded in part by: DR-318. Capability: IV-experience/narration.feature.

### DR-021 · Directions kept whole, not commissioned · undated · held

The seven programs; the civilizational atlas (gamma's commission, beta building only its six proving cases); adventure → career; a middle scale inside a hex; books and practices as perception instruments.
Source: AGENTS.md (27 December) › Design and experience › Directions kept whole.

### DR-022 · SRD-accurate changes land; rules by proof slices · undated · active

"SRD-accurate changes land without a per-case ruling, even when they move creation cards." Rules come by proof slices, "never a catalog import": a row migrates when the player can meet it, the world can explain it, and its generation impact is known.
Source: AGENTS.md (27 December) › Rules, Kyr and data › SRD-accurate changes; Rules work by proof slices. Capability: VI-platform/rules-meet.feature.

### DR-025 · §7: earlier directions kept whole · 2026-11-20 · held

The seven programs, the golden thread, the first hour's beats, conversation and combat, focus/activity/engagement, identity, the causal world and negative space are "read for their reasoning", superseded where newer directions differ. (Reference)
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › §7.

### DR-049 · §2 next: anchors, standing, a lead per province · 2026-11-29 · next

Anchors (a reliable quest-giver, an institution, the deep to return to); standing as difficulty, its first slice built; one grounded lead per province, offered after the first return from the deep. (The standings' names overtaken by 2026-12-15 (Villein … Lord, OR-8615)
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › §2 next (29 November; 1 December). Capability: II-world/towns.feature, IV-experience/standing-start.feature. Rows: OR-8615.

### DR-055 · §2 held: perks, the arcana, the book and charms, the concept algebra · 2026-12-01 · held

Perks as the reverse map of the game; the arcana (one card, one table first); the book, the charms and the diamond; occupations that combine and drive an economy. (The tarot and cartomancer are filed for the DMG (2026-12-24, OR-9997); the concept algebra is in the archaeology's E-section)
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › §2 held (27 November – 1 December). Capability: I-play/charms.feature, I-play/perks-unlock.feature. Rows: OR-9997.

### DR-060 · The ethics of magic, and herb-craft with consequences · 2026-12-02 · held

Magic used to harm comes back on the caster. Magic takes effort, is never performed for pay, is a divine act never used to attack, and is knowledge and love. The craft (preparing herbs, attuning, enchanting) makes many distinct products, and "all should have in-game implications and ramifications."
Source: asks/2026-12-02-ethics-of-magic.md (archived: docs-decisions-2026-12-28). Capability: III-simulation/magic-sources.feature; III-simulation/crafting.feature. Rows: OR-7748, OR-7749.

### DR-067 · §1 held: the mathematical wonders as singular instruments · 2026-12-02 · held

The wonders as singular instruments; the orrery's permanent senses. (The 2026-12-21 archaeology names OR-7210 and OR-7211 its design)
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › §1 held (grammar §11–§13). Capability: II-world/wonders.feature. Rows: OR-7210, OR-7211.

### DR-068 · §4 held: voiced idioms; narration as Mercy expressions; the senses tagged · 2026-12-02 · held

Idioms voiced per culture and seed; narration as Mercy expressions voiced last; the narration's senses tagged and varied. (Its substrate, lines as objects, is OR-5203)
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › §4 (2 December; 29 November). Capability: IV-experience/voices.feature. Rows: OR-5203.

### DR-085 · Help the fragile callings · 2026-12-05 · active

Give fragile classes perks: for the mystic, "Cosmic attunement" (+1 to all rolls); for the mage, +2 to saves and against spell DCs. Add a basic set of problem-answering cantrips ("boneskin", many lights spells) and build out the psion's arsenal.
Source: asks/2026-12-05-fragile-callings.md (archived: docs-decisions-2026-12-28). Capability: I-play/spellcasting.feature. Rows: OR-7737.

### DR-087 · Perks and feats modelled whole; every Orsino feat moved over · 2026-12-05 · active

"Where are the perks?" Model and migrate a whole set of perks and feats, and close an SRD migration around them or name its blockers. On 12 Dec: move over every Orsino feat, bonus and perk, and design two or three new feats per class (the monk's Deny Death the example).
Source: asks/2026-12-05-perks-and-feats.md (archived: docs-decisions-2026-12-28); asks/2026-12-12-feats.md (archived: docs-decisions-2026-12-28). Capability: I-play/perks-unlock.feature; I-play/progression.feature. Rows: OR-7738, OR-8294, OR-8295.

### DR-094 · Aristocrats and princes have no heroic calling · 2026-12-06 · active

"Aristocrats and Princes don't have a calling (nobility itself is their calling) so they don't get to choose a heroic class."
Source: asks/2026-12-06-creation-and-title.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/creation.feature. Rows: OR-7938.

### DR-102 · The radio test: drama carried in speech, its share held by a rising ratchet · 2026-12-06 · active

A teleplay's drama is carried in speech, with spoken lines well over half of it. Each teleplay's spoken share is held by a ratchet that only rises.
Source: asks/2026-12-06-news-and-record.md (archived: docs-decisions-2026-12-28); asks/2026-12-06-town-encounters.md (archived: docs-decisions-2026-12-28); asks/2026-12-06-opening-orchestrated.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/narration.feature. Rows: OR-7950.

### DR-106 · A very small first settlement, after the confinement · 2026-12-06 · active

The first scenario is a confinement. Once free, the player finds the dungeon and a VERY small town (a fishing village, a hamlet, a nomad camp, perhaps one that moves with its territory). The design tables are revisited on this.
Source: asks/2026-12-06-small-first-settlement.md (archived: docs-decisions-2026-12-28). Capability: II-world/towns.feature. Rows: OR-7706.

### DR-107 · Standing: noble houses founded, realms chosen, status colouring responses · 2026-12-06 · held

Aristocrats found a house, choosing its insignia and animal sign, and it is placed in a high city so that countrymen know them. Kings choose a predefined house and their realm's character as a challenge. Status colours how people respond, through tables of temperament × status and intent × status.
Source: asks/2026-12-06-standing.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/standing-start.feature. Rows: OR-7725, OR-7726, OR-7727.

### DR-130 · The retinue apart from the party, as relationships and authority · 2026-12-07 · held

Aristocrats keep a high party limit (8 to 12, raised by perks); princes start with a retinue of 24, organised in named groups of 8 upgraded by command points. Close friends are distinct from retainers, who may become generals.
Source: asks/2026-12-07-retinues-and-procgen.md (archived: docs-decisions-2026-12-28); asks/2026-12-09-campaign-structure.md (archived: docs-decisions-2026-12-28). Capability: I-play/companions.feature. Rows: OR-7953.

### DR-132 · The world made capable of writing itself · 2026-12-07 · active

"The point of expressivity is not just to write better stories; it's to make the world more capable of writing itself." Procgen builds coherent regions with POIs and hooks; static stories become reusable scenarios and tables, with Deem central. On 9 Dec: features get keepers with hooks (a lake, a fisherman's hut).
Source: asks/2026-12-07-retinues-and-procgen.md (archived: docs-decisions-2026-12-28); asks/2026-12-09-living-hex.md (archived: docs-decisions-2026-12-28); asks/2026-12-12-voice-and-generativity.md (archived: docs-decisions-2026-12-28). Capability: II-world/adventures.feature; II-world/country.feature. Rows: OR-7956, OR-7957, OR-7958, OR-8127.

### DR-142 · Wonders are singular instruments and phenomena; magic items are treasure · 2026-12-08 · active

Wonders are "singular things pointing to depths beyond the story frame": instruments, engines, soft magical phenomena, perhaps a rare relic. Ordinary magic items are treasure. Near-universal actions (flee, defend) are not shown on every creature. A thin creature entry is filed as a gap, "never invent".
Source: asks/2026-12-08-encyclopedia-browse.md (archived: docs-decisions-2026-12-28). Capability: II-world/wonders.feature; II-world/lore.feature. Rows: OR-7782, OR-7810, OR-7812, OR-7789.

### DR-146 · Origins as real antecedents: profession, allegiance, vocation, commission · 2026-12-09 · held

Distinguish constitution, profession, origin, allegiance, vocation, commission and immediate predicament. A start has a historically intelligible reason, and the people, institutions and obligations an origin introduces "should remain significant beyond the opening".
Source: asks/2026-12-09-campaign-structure.md (archived: docs-decisions-2026-12-28).

### DR-165 · The monk and the mystic are one calling · 2026-12-09 · active

"The monk/mystic should maybe just be the same class. Unarmed fighter, with psychic augmentation eventually as a possible feat track." The monk takes the beads-and-lotus emblem. The reference country offers five callings: warrior, mage, thief, monk, ranger. (In part: the psychic feat track by "The monk's paths")
Source: asks/2026-12-09-emblem-order.md (archived: docs-decisions-2026-12-28). Superseded in part by: DR-192. Capability: I-play/callings.feature. Rows: OR-8120, OR-8165.

### DR-184 · A Glossary of every named entity · 2026-12-10 · active

A Glossary in the Cyclopaedia covers every named entity of the lore and stories, each with what a reader may know, "appropriately redacted where we genuinely don't know or there is intentional uncertainty even as DMs", and linked to where it is met.
Source: asks/2026-12-10-glass-glossary-annals.md (archived: docs-decisions-2026-12-28). Capability: II-world/lore.feature. Rows: OR-8152.

### DR-189 · The Mystic a feat from level 3, as the SRD psion · 2026-12-10 · ~~superseded~~

"We should make 'mystic' unlockable as a feat pretty early, say l. 3 or so — it should be functionally equivalent to srd psion."
Source: asks/2026-12-10-mystic-feat.md (archived: docs-decisions-2026-12-28). Superseded by: DR-192. Capability: I-play/callings.feature. Rows: OR-8166.

### DR-191 · The mage's paths: the Scholar and the Elementalist; prestige from act II · 2026-12-10 · active

The owner asked for an early choice "that impacts the character build significantly". The mage's path is chosen at second level, apart from school: the Scholar or the Elementalist. The SRD's arcane prestige classes follow from about fifth level, by proof slices.
Source: asks/2026-12-10-wizard-paths.md (archived: docs-decisions-2026-12-28); asks/2026-12-12-arcane-prestige.md (archived: docs-decisions-2026-12-28). Capability: I-play/callings.feature; I-play/spellcasting.feature. Rows: OR-8167, OR-8130.

### DR-192 · The monk's paths: Mystic, Guru, Hermit, Teacher, Seeker; the Master epic · 2026-12-10 · active

"Arcane monk should be a monk feat, not mage… The monk should get a choice, maybe an unusually broad one." The paths are the Mystic (psionic), the Guru (arcane ki), the Hermit (divine), the Teacher (unarmed) and the Seeker (senses). The Master, the Teacher's epic form, needs every path's build feats and the paragon quest.
Source: asks/2026-12-10-wizard-paths.md (archived: docs-decisions-2026-12-28). Supersedes: DR-189, DR-165. Capability: I-play/callings.feature; I-play/perks-unlock.feature. Rows: OR-8166, OR-8168, OR-8169, OR-8165.

### DR-196 · Many magic-user builds: the Technomancer, the Theurge and more · 2026-12-12 · active

"There should be a lot of these, we want lots of different builds." The Technomancer is very rare and implies an unusual backstory (Mechatronics + Mathematician in the profession algebra). The Theurge is the holy wizard. The mage's paths stay as written.
Source: asks/2026-12-12-arcane-prestige.md (archived: docs-decisions-2026-12-28). Capability: I-play/spellcasting.feature. Rows: OR-8290 to OR-8293.

### DR-198 · Combination algebras grown by experiment; a map through the professions · 2026-12-12 · active

Complete the combination algebras and load them for open-ended combinations: an alchemy workbench, and professions and backgrounds inspired by the profession algebra. "The existing algebra isn't set in stone… shape it around experiments." It is a radial, graph-oriented conception. (A side quest)
Source: asks/2026-12-12-combination-algebra.md (archived: docs-decisions-2026-12-28). Capability: V-language/shared-concepts.feature. Rows: OR-8351 to OR-8356.

### DR-201 · The lights family, a secret school and a Great Work · 2026-12-12 · active

A family of spells on the "lights" stem: homologues for buffs and conditions, one per domain, and great lights (the lumina cannon). Tracer lights, a cycle of glares and the Arcane Chandler's coloured candles. Paragon quests, scrolls, a secret school of light, a Great Work and an "illuminationist" perk. (Designed)
Source: asks/2026-12-12-lights.md (archived: docs-decisions-2026-12-28); asks/2026-12-12-lights-glares-candles.md (archived: docs-decisions-2026-12-28). Capability: I-play/spellcasting.feature. Rows: OR-8333 to OR-8343.

### DR-208 · An entry is one paragraph, not split under small headers · 2026-12-12 · active

"Elide the headers and string all the content together as a single graf." On 13 Dec: ancestries' prose is still "broken apart by 'how they are seen' and 'life begun as one'".
Source: asks/2026-12-12-playtest-night.md (archived: docs-decisions-2026-12-28); asks/2026-12-13-way-back-gold-encyclopedia.md (archived: docs-decisions-2026-12-28). Capability: II-world/lore.feature. Rows: OR-8371, OR-8552.

### DR-211 · The colours' 2×2: red against blue, gold against green · 2026-12-12 · held

With violet as the outlier, the four colours form a 2×2. Red is crossed against blue, which suggests a tension between gold (commission) and green (payout): do you act because of the payout? This is a design space to contemplate.
Source: asks/2026-12-12-playtest-night-2.md (archived: docs-decisions-2026-12-28).

### DR-215 · Talk as a query of the world; people as a world query layer · 2026-12-12 · active

Permit general interactions with every NPC, using dialogue to query the system ("what's the nearest x?"), voiced by setting and class. On 14 Dec: "a more general language around intentions, contexts and sensible possible interactions", with objects as instruments and simulationism "one of the 'shocking depths'".
Source: asks/2026-12-12-voice-and-generativity.md (archived: docs-decisions-2026-12-28); asks/2026-12-14-perf-pins-intentions.md (archived: docs-decisions-2026-12-28). Capability: I-play/talk-focus.feature. Rows: OR-8358, OR-8595.

### DR-223 · A lost fight returns the company to captivity; a bout lost by most of a side · 2026-12-13 · active

Of the owner's two options ("killed outright… or at least be sent back into the dungeons"), the lead chose the second, keeping "fiction rarely kills": Morrow throws the company back. A bout is lost when most of a side is down, never on one fall.
Source: asks/2026-12-13-oubliette-sense.md (archived: docs-decisions-2026-12-28). Rows: OR-8531, OR-8532, OR-8533.

### DR-227 · Prose says plainly what it means, and is linted for its sound · 2026-12-13 · active

Encyclopedia lines are written directly ("Humans learn quickly and speak Common, the language of traders"). Prose is linted with a denylist of fixations and reserved words used at most once per adventure, and needs "something deeper… analyzing prosody or at least vowels and consonants" against "tin-eared" doggerel.
Source: asks/2026-12-13-prose-mouthfeel-and-overnight.md (archived: docs-decisions-2026-12-28). Capability: II-world/lore.feature. Rows: OR-8554, OR-8555.

### DR-525 · Prose is measured for its sound: beats, shut syllables and breath, against books that are good in the mouth · 2026-12-28 · active

"our prose has monstrous mouthfeel and very little phonaesthetics -- we should try to find ways to measure sonority, but I feel like that requires extensive NLP if not modelling vocal tracts? But maybe there's some baseline checks we can do (we should have a list of gross/banned words but maybe there's more there)". A cloud builder's calls, each of which can be taken back:

- **A pronouncing dictionary is enough.** It says each word's sounds and its stress; a sentence's beats, its shut syllables and its consonants are then counted (scripts/sound). No model of a voice is used.
- **A measure is kept only where it tells the game's prose from prose that is good in the mouth,** twelve books read the same way (four of Dunsany's, Morris, Malory, Stevenson, Kipling, Grahame, MacDonald, Conrad). The share of long vowels, of consonants that sound of themselves and of hissing ones did not, and hold nothing: the game's sounds are English's own. Its rhythm is not: what is told in a first hour has 0.47 beats to the syllable against 0.41, and 15 syllables to the sentence against 28.
- **Held, each only falling:** leaden sentences (half their syllables beats, three beats in ten shut by two consonants: 13 in a hundred of the first hour's telling, 2.5 in the books); short sentences that jingle by accident; and the words kept back, said past their allowance.
- **Two lists of words kept back** (data/editorial/reserved-words.json, the owner's to add to and strike from): the unlovely, once an adventure, as DR-227 has it; and the worn, found by counting (ledger, tally, chalk, slate, clerk, wax, seal, brass, bronze, wet, damp), a few times an adventure.
- **The trade-off:** the plain-prose ratchets all take away (no long sentence, no list, no simile), and what they leave is short and all beats; this count is the first that asks for air. Where it and clause-load disagree over a sentence, clause-load holds, and the count is brought down by the word chosen.

Source: asks/2026-12-28-narratology.md. Adds to: DR-227, DR-017. Capability: II-world/lore.feature, IV-experience/voices.feature. Rows: OR-8555, OR-9502, OR-13311, OR-13312.

### DR-239 · The Hologram Mage: a paragon quest of light and sound · 2026-12-14 · held

An illusions guru waits in a labyrinth modelled on the *maze* dimension, which only a light mage and a sound mage together can pass. It opens the Hologram Mage path, whose *simulacrum* is "a 9th level spell, sort of a greater illusion", departing from the SRD on purpose. (M24)
Source: asks/2026-12-14-hologram-mage.md (archived: docs-decisions-2026-12-28). Capability: I-play/spellcasting.feature; I-play/zero-to-epic.feature. Rows: OR-8573.

### DR-245 · The corpus cut toward ten thousand texts; a million words the platform's limit · 2026-12-14 · active

The texts are "massively reduced" toward about 10,000, as a ratchet; everything still loads in one world as a stress test; `kyrie stats` shows prose and dialogue counts. "1 million words overall does seem like a reasonable upper limit… maybe for Kyrie itself": the lint and the world gate refuse a corpus over it.
Source: asks/2026-12-14-prose-volume.md (archived: docs-decisions-2026-12-28). Capability: II-world/lore.feature; VI-platform/honest-limits.feature. Rows: OR-8600, OR-8602.

### DR-251 · "In play" forbidden in the encyclopedia's words · 2026-12-15 · active

"What does 'In Play' mean? Everything is 'In Play'. I'm tempted to forbid that phrase from the encyclopedia user text." The lead filed it as forbidden.
Source: asks/2026-12-15-encyclopedia-browse.md (archived: docs-decisions-2026-12-28). Capability: II-world/lore.feature. Rows: OR-8608.

### DR-262 · The standings renamed historically; only heroes take heroic callings · 2026-12-15 · active

Villein, Freeholder, Guildsman, Knight, and perhaps a fifth, Lord, a strategic start. The core logic is unchanged. The villein gets the commoner class, the freeholder any hero profession, the guildsman and the knight the aristocrat class. On 19 December: "Only heroes should choose heroic classes." (The rename wanted; the heroic-calling defect filed P1)
Source: asks/2026-12-15-standings-tethys-economy.md (archived: docs-decisions-2026-12-28); asks/2026-12-19-play-night.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/standing-start.feature, III-simulation/holdings.feature. Rows: OR-8615, OR-8850.

### DR-263 · Tethys: in medias res, raygun gothic, then Westernesse's fast counterpoint · 2026-12-15 · active

It begins aboard ship, with an alert rolled on a table; noir dialogue in an exuberant setting; high sci-fi paintings from the start; Westernesse's prism-mage sigil not used. On 21 December: "an ecstatic, fast-paced, raygun gothic experience": clipped dialogue, almost no narration, autocombat steered by squad orders, missions, the Spectrum's constraints put to use. (Direction; begins as a design document)
Source: asks/2026-12-15-standings-tethys-economy.md (archived: docs-decisions-2026-12-28); asks/2026-12-15-tethys-paintings-readiness.md (archived: docs-decisions-2026-12-28); asks/2026-12-18-playtest-night.md (archived: docs-decisions-2026-12-28); and 1 more. Capability: V-language/other-genres.feature. Rows: OR-8616, OR-8642, OR-9207, OR-9208, OR-9210.

### DR-287 · Choices are real di- and trilemmas · 2026-12-18 · active

Decisions should be real dilemmas and trilemmas, not "just slight variations". The owner: "Some of this may be deeper simulationism; but some of it is just writing, too." (Direction)
Source: asks/2026-12-18-playtest-night.md (archived: docs-decisions-2026-12-28). Capability: III-simulation/choices.feature. Rows: OR-8723.

### DR-302 · The dialogue rewrite waits until dialogue is modelled as conversation · 2026-12-16 · held

The prose's mouthfeel is "flat and heavy and deathly". "I'd almost declare dialogue bankruptcy … but given that I'm currently not even sure all dialogue is even properly modeled as such, maybe we wait on constraints like that." (Until OR-9500)
Source: asks/2026-12-16-dialogue-and-review2.md. Capability: none (buglist: prose). Rows: OR-9502.

### DR-310 · Gamma as creative commissions, and a worldbuilding bible apart from the register · 2026-12-16 · held

Gamma is "a creative invasion of the platform": small worlds that press much of the platform (a condemned gladiator, an astronomical academy, a magician's laboratory, a sheep-mystery investigation …), "future creative commissions, not reasons to postpone the Beta close". The cosmology and history go into "a coherent, revisable worldbuilding record", settled canon apart from possibilities. (Gamma)
Source: asks/2026-12-16-archaeology.md. Capability: II-world/cosmology.feature.

### DR-318 · A corpus budget of 500,000 words; the first hour's words are no ceiling · 2026-12-16 · held

"I'm not sure the ratchet should prevent us from adding _first hour_ words -- if anything we should probably prune and decompose adventures that aren't working … I do think a global budget of half a million words is reasonable for now". Sentence quality stays held. (How a table's prose is counted is BIBLE §9.7, open)
Source: asks/2026-12-16-word-budget.md. Suspended by: DR-551. Supersedes: DR-017. Capability: V-language/authored-patterns.feature. Rows: OR-9211.

### DR-322 · A character begins embedded in a world · 2026-12-17 · held

"a character should begin as somebody already embedded in a world". Ancestry, nativity, upbringing, household, profession, culture, standing, allegiance and calling are distinct dimensions, and "Demonyms describe belonging to places". Terrain tables drive generation; prefer "a small set of intelligible scenario grammars" over renamed fetch quests. (Gamma)
Source: asks/2026-12-17-design-threads.md. Capability: II-world/peoples.feature. Rows: OR-450, OR-453, OR-454.

### DR-325 · Spells as traditions, worked back from their summits · 2026-12-17 · held

Review the spells as magical families, treating "an extraordinary upper-level power as a possible summit of a magical tradition" (Wish as oneiromancy's summit). The medium is kept apart from the form ("A lance is a form"); "Do not blindly generate the Cartesian product." (Gamma; the SRD and Orsino alignment pass may run now)
Source: asks/2026-12-17-design-threads.md; asks/2026-12-17-spells.md. Capability: III-simulation/spell-anatomy.feature.

### DR-326 · A viable build at every stage of a life, and denser challenges · 2026-12-17 · held

Each supported build has a starting signature, early uses, a progression and advanced possibilities, reachable from creation through perks; the Hologram Mage is "the lodestar". Encounter-pressure tables come before monster tables, because "Ordinary melee attacks too often suffice". A compact proving dungeon is played by martial, magical and mixed companies. (Gamma; "Continue closing beta rather than expanding its critical path")
Source: asks/2026-12-17-design-threads.md. Capability: I-play/progression.feature.

## Stories and generation

### DR-029 · §3 held: the civilizational atlas; peoples; generation; the long campaign; emblems · 2026-11-24 · held

The atlas is gamma's commission, with six proving cases in beta. The peoples' wheel waits ("beta plays humans only"). Also held: generation that reads true, the long campaign by season, and the emblem language beyond the books. (The atlas reaffirmed 2026-12-23 (OR-450, OR-453, OR-454); "all starts are human atm" (2026-12-24)
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › §3 held (24–29 November). Capability: II-world/peoples.feature. Rows: OR-450.

### DR-034 · Adventure material integrated continuously, never left to rot · 2026-11-26 · active

Each branch is "a small book-level investment": study it whole and file what the engine lacked. "Westernesse is maximalist; place material away from the start, to be discovered. Prune by decomposing a story into reusable situations and kits, not by deleting it." (Its decomposition sharpened 2026-12-28)
Source: AGENTS.md (27 December) › Planning and the register › Adventure material is integrated continuously (26 November). Capability: II-world/adventures.feature.

### DR-037 · The starting world: the First Town and the Big Dungeon · 2026-11-26 · active

The first dungeon is within two hexes and deep (two levels, each with a boss and a cache), with a companion and gear near a secure entry. The town's jobs are uncovered by investigation. Situations come from a varied repertoire. "Danger is genuine", with fights dense in easy-to-find places that reward return.
Source: AGENTS.md (27 December) › Design and experience › The starting world (26 November). Capability: II-world/dungeons.feature, II-world/towns.feature. Rows: OR-310, OR-311.

### DR-043 · §3 next: openings chosen by cold play; stories laid into one country · 2026-11-28 · ~~superseded~~

Confined beginnings that release onto a world, chosen by cold play; authored stories laid into one country, and into the starting town without cluttering its menu.
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › §3 next (28 November; 1 December). Superseded by: DR-295, DR-312, DR-344. Capability: IV-experience/openings.feature, II-world/adventures.feature. Rows: OR-8125.

### DR-044 · §3 held: sagas, story shapes, the intervention matrix · 2026-11-28 · ~~superseded~~

Gamma's content, each with one proving case in the reference game.
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › §3 held (28 November). Superseded by: DR-344. Capability: III-simulation/story-structure.feature.

### DR-078 · Names finished through the languages module · 2026-12-04 · active

Every corpus fed to the Markov chain must itself have been generated by the linguistic module. Important roots are passed into the languages; names get phonaesthetic tests; names made at build or assembly time are structured; there is a warming flow. "We ultimately do want a pretty integration with `languages`."
Source: asks/2026-12-04-names-languages.md (archived: docs-decisions-2026-12-28). Capability: V-language/generation.feature. Rows: OR-7741, OR-7480.

### DR-080 · Six city encounters, the werewolf-bitten guard among them · 2026-12-04 · active

Six city encounters are built. The third: a guard swears a werewolf bit him, the full moon is two days off, and he is a known liar.
Source: asks/2026-12-04-werewolf-guard.md (archived: docs-decisions-2026-12-28). Capability: III-simulation/independent-interests.feature. Rows: OR-7742, OR-7520 to OR-7524.

### DR-090 · The first names in plain Common; places deserve names · 2026-12-06 · active

"Why are names still in fantasy languages?" The region, the starting town and the world are named in plain Common, from the languages module's concept dictionary; human territory is left later. A place is never named only by its kind ("the edge of the old woods").
Source: asks/2026-12-06-common-names.md (archived: docs-decisions-2026-12-28); asks/2026-12-18-playtest-night.md (archived: docs-decisions-2026-12-28). Capability: II-world/country.feature. Rows: OR-7704, OR-7705.

### DR-111 · The owner's six town encounters, each found and each kept · 2026-12-06 · active

Build six town encounters (a black market of exhumed bodies, a fading folk hero, the Wizard of the Wicks and THE WICK card, a sickness and a microscope, a leader ruling by fear, the antler tavern). The lead's call: each is found by noticing or asking, and each ends in a change the world keeps. (Batch 1 built)
Source: asks/2026-12-06-town-encounters.md (archived: docs-decisions-2026-12-28). Capability: I-play/charms.feature. Rows: OR-7885 to OR-7890.

### DR-147 · Campaign frames, one per colour · 2026-12-09 · held

Investigate one broad frame story per colour: red a foothold and a free company, gold a commission, green property and enterprise, blue investigation, violet initiation and mysteries. These are "illustrative frames rather than five independent games", supplying continuity, not prescribing acts.
Source: asks/2026-12-09-campaign-structure.md (archived: docs-decisions-2026-12-28).

### DR-153 · Dramaturgy designed backward from teleplays, never concealed · 2026-12-09 · active

Design backwards from ideal teleplays: write the exchanges wanted, then establish what the simulation must hold for them to be true. Strip narration as an editorial test. "Do not use post-processing to conceal deficiencies by inventing events that never took place."
Source: asks/2026-12-09-campaign-structure.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/narration.feature.

### DR-166 · Every adventure present in the home hex from the start, found not shown · 2026-12-09 · active

"Under compactification there should be 60+ adventures in the hex." Each is placed topologically in the home hex with its hooks and key places and faces present at the start and fixed from then. Interiors are generated on approach, and ties and rivalries are live from the start.
Source: asks/2026-12-09-living-hex.md (archived: docs-decisions-2026-12-28); asks/2026-12-09-critical-path-review-2.md (archived: docs-decisions-2026-12-28); asks/2026-12-14-one-world-simplicity.md (archived: docs-decisions-2026-12-28); and 1 more. Supersedes: DR-232. Capability: II-world/adventures.feature. Rows: OR-8125, OR-8562.

### DR-167 · Explore as a table roll; open wandering in the hex; the hex at once · 2026-12-09 · active

"Explore…" is a lottery against an encounter or POI table, with hooks rolled dynamically. On 13 Dec the player can "truly explore the hex" and wander between POIs, with a "meso" map of the hex at once (raised to P1).
Source: asks/2026-12-09-living-hex.md (archived: docs-decisions-2026-12-28); asks/2026-12-13-priest-plates-simplicity.md (archived: docs-decisions-2026-12-28); asks/2026-12-14-one-world-simplicity.md (archived: docs-decisions-2026-12-28). Capability: II-world/discovered-things.feature; I-play/wayfinding.feature. Rows: OR-8126, OR-8127, OR-8128, OR-8560.

### DR-179 · More love for casters, in order of cost and unlock · 2026-12-10 · active

The owner asked for Spell Mastery, a real spellbook, learning from scrolls, an "academician" per subschool and metamagic. The lead's order: scrolls copied into a book, then a real spellbook, then action costs (free, move, standard), then Spell Mastery, then the Academician once subschool data exists, then metamagic.
Source: asks/2026-12-10-casters.md (archived: docs-decisions-2026-12-28). Capability: I-play/spellcasting.feature. Rows: OR-8180 to OR-8185.

### DR-182 · Perks as fast-tracks to build starts · 2026-12-10 · active

A cartomancer perk starts with the deck: "that's kind of my vision of the perks, ie fast-tracks to different build starts that can help test different things", as the aristocrat has enough money to test buying anything.
Source: asks/2026-12-10-character-page.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/creation.feature; I-play/perks-unlock.feature. Rows: OR-8195.

### DR-183 · Specific starting gear by calling and profession · 2026-12-10 · active

"We need more specific starting gear; scribes need quills for instance." Each item is read by something.
Source: asks/2026-12-10-character-page.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/creation.feature. Rows: OR-8178.

### DR-185 · The Annals: history as the game's centre, told as dialogues · 2026-12-10 · held

The Annals are "central to the conception of Westernesse… a crpg about history itself". They hold ages, aeons and eras with your birth pinned, levels and filters, and columns of branching events, and they read straight through as a history told in dialogues, as in Herodotus or Thucydides. (After beta)
Source: asks/2026-12-10-glass-glossary-annals.md (archived: docs-decisions-2026-12-28). Capability: II-world/history-kinds.feature. Rows: OR-8153.

### DR-197 · True uniques authored, everything else procedural; casters kept alive by items · 2026-12-12 · active

Casters survive their early levels through magic items (rings, belts, boots), mixed and matched from full suits. "Certainly true uniques should be authored, not generated; but I think procgen is fine for everything else." A perk or gift may roll two or three magic starting items. Four armour sets are seeded.
Source: asks/2026-12-12-caster-sets.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/creation.feature. Rows: OR-8361 to OR-8365.

### DR-199 · The SRD's conditions, and a sonic caster build · 2026-12-12 · active

Model the SRD's conditions (dazzled, frightened, nauseated, madness…) as SRD-graded, not scoped to a fight. Support a sonic-damage caster build designed like the dancing-lights mage.
Source: asks/2026-12-12-conditions-sonic.md (archived: docs-decisions-2026-12-28). Capability: I-play/spellcasting.feature; I-play/fights.feature. Rows: OR-8344 to OR-8350.

### DR-205 · The oubliette rebuilt as a composed situation and an introduction to the world · 2026-12-12 · active

The oubliette is "incoherent… as a narratological device… miserable", though "the beats are right". The story is rewritten to introduce the world, built as a situation with an internal logic: Wenna is trapped elsewhere and wakes you, and once rescued she plans the door. The escape is resisted.
Source: asks/2026-12-12-oubliette.md (archived: docs-decisions-2026-12-28); asks/2026-12-12-oubliette-situation.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/openings.feature. Rows: OR-8322, OR-8332, OR-8320, OR-8321.

### DR-216 · Jokes and puzzles generated, in registers · 2026-12-12 · active

"The voicing system should be more general": random jokes in different registers and tones, cultural jokes filled with regional rivals, and random puzzles beyond riddles. Most humour still comes from situation, character and mood whiplash.
Source: asks/2026-12-12-voice-and-generativity.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/voices.feature. Rows: OR-8359.

### DR-238 · An experiment: a completely generated world, modules broken into kits · 2026-12-14 · active

"All existing modules probably should be broken down into simple kits that can be themselves chosen from a table, and almost everything in the game probably should have a Deem selection involved." (An experiment)
Source: asks/2026-12-14-generated-world.md (archived: docs-decisions-2026-12-28). Capability: II-world/lore.feature; VI-platform/realised-on-approach.feature. Rows: OR-8601, OR-8600.

### DR-255 · The monk's paths stand; the Master gets a casting of its own · 2026-12-15 · active

"No, the original mapping is fine": the monk's five paths (Mystic, Guru, Hermit, Teacher, Seeker); the Master the Teacher's epic form, after every path's build feats and the paragon quest; the Mystic also a feat for every calling from the third level. (Wanted)
Source: asks/2026-12-15-mystic-monk.md (archived: docs-decisions-2026-12-28). Capability: I-play/callings.feature, I-play/epic-kinds.feature. Rows: OR-8166, OR-8168, OR-8169, OR-8646.

### DR-257 · The core rules are generic: adventure material out, conceptless creatures cut · 2026-12-15 · active

Creatures with no clear concept are cut or reconceived (the Tide-Caller "as a plesiosaur perhaps"). On 17 December, before any lift or extraction: "ensure that the core fantasy rules are generic and don't have adventure elements in them"; the dinosaurs and beasts stay, under generic names.
Source: asks/2026-12-15-pages-creatures-compactification.md (archived: docs-decisions-2026-12-28); asks/2026-12-17-cleanse-title.md (archived: docs-decisions-2026-12-28). Capability: VI-platform/layers.feature, II-world/creatures.feature. Rows: OR-8656, OR-8687.

### DR-281 · Massive reduction, by decomposition, toward unity of place · 2026-12-17 · active

"our goal should become massive reduction -- this doesn't need to be cuts". There should be several acts a place, and "every shred of dialogue methodically advances the plot or character or both". Why: "acts per place 1.0 -- there's no unity of place whatsoever"; most adventures are inaccessible.
Source: asks/2026-12-17-reduction-and-kyr-cli.md (archived: docs-decisions-2026-12-28). Capability: II-world/adventures.feature. Rows: OR-8698, OR-8097, OR-8136.

### DR-282 · A cast is placed by role, never at random · 2026-12-17 · active

Reusable figures form a cast the assembler may draw on. The owner feared "very random placements of interesting figures". The lead ruled that a figure carries roles and hooks and is placed only where a situation asks for that role, with every placement's reason counted.
Source: asks/2026-12-17-reduction-and-kyr-cli.md (archived: docs-decisions-2026-12-28) (the lead's call on the owner's worry). Capability: II-world/adventures.feature. Rows: OR-8699, OR-8127.

### DR-293 · The opening is a knot of interlocking incidents · 2026-12-19 · active

"there should be at least three things to do to resolve the situation. Just killing a captain of the guard … cannot be the only or golden path here. You need to be able to negotiate." There should be contested acts and "a complex knot to untie"; "a Situation being several interlocking Incidents".
Source: asks/2026-12-19-opening-variation-economy.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/openings.feature, III-simulation/choices.feature. Rows: OR-8733, OR-8734.

### DR-294 · Variation: a hundred starts sampled, in every terrain · 2026-12-19 · active

"if we _don't_ introduce _some_ variation soon it really is going to become too difficult to playtest … roll 100 random starting environments and sample them; you should have starts in every terrain"; the starting town has its basics and some unusual sites; "There's a dungeon in your hex." (Its "every opening type" part superseded the same night by "one opening until its beats are understood")
Source: asks/2026-12-19-opening-variation-economy.md (archived: docs-decisions-2026-12-28). Superseded in part by: DR-295. Capability: IV-experience/openings.feature, II-world/adventures.feature. Rows: OR-8735.

### DR-312 · Every adventure installed, and made accessible in the world · 2026-12-16 · active

"The whole point is to install all the adventures, not to kick them out arbitrarily"; and "not only don't _exclude_ the adventures, but _include_ them into the world -- make them accessible". The cost of installing them is the engine's to cut. (Qualified 2026-12-28: adventures dissolve into tables)
Source: asks/2026-12-16-gamma-prep.md. Superseded in part by: DR-344. Supersedes: DR-043. Capability: II-world/adventures.feature. Rows: OR-8125, OR-9820, OR-9821.

### DR-323 · Situations generated from a table of stakes and composable dimensions · 2026-12-17 · active

"a universal table of stakes" (subsistence, safety, liberty … discovery), realized by terrain and culture. Situations are decomposed into stakes, participants, incidents, pressures, clocks, evidence and rewards. Constrained Deem draws "establish persistent world facts, not transient page content". "Variation must change the actual circumstances, available strategies and consequences of play, not merely names". (Gamma; taken up on 28 December by DR-396)
Source: asks/2026-12-17-design-threads.md. Capability: III-simulation/situation-anatomy.feature.

### DR-344 · Decomposition in four moves, until almost no literal adventures are left · 2026-12-21 · active

"(a) turn scenes from existing stories into scenario tables you can roll on; (b) reassemble larger stories as frame stories with rollable components…; (c) extract picaresque stories … into a table of picayunes…; (d) assemble more things organically through procgen and world assembly". (Gamma's prelude; the first chain is BIBLE §9.8, open)
Source: asks/2026-12-21-gamma-ground.md. Supersedes: DR-043, DR-044, DR-312. Capability: II-world/adventures.feature. Rows: OR-9211, OR-8127.

## The engine and architecture

### DR-005 · One projection for every client · undated · active

"Every client (page, terminal, runner) draws the same marks from the same engine rows. Atlas logic lives entirely in the engine. Never fix a divergence in one client."
Source: AGENTS.md (27 December) › Architecture rulings › One projection. Capability: VI-platform/layers.feature.

### DR-006 · The engine owns the question · undated · active

The engine owns the current step, its options and render hints; "A client keeps no phase or step machine of its own."
Source: AGENTS.md (27 December) › Architecture rulings › The engine owns the question.

### DR-007 · The page invents no controls · undated · active

The page plays "the engine's rows, the lenses and the book; nothing else. Riddles and the like are fixed in the engine, for every client."
Source: AGENTS.md (27 December) › Architecture rulings › The page invents no controls. Capability: IV-experience/rows.feature.

### DR-008 · Marks derive from the rows their drawer shows · undated · active

One derivation per lens, "never from a parallel list".
Source: AGENTS.md (27 December) › Architecture rulings › Marks derive from the rows their drawer shows. Capability: IV-experience/atlas.feature.

### DR-010 · Trust contracts, enforced mechanically · undated · active

A pip has a witness; the gold stays continuous to its destination; a lens's contents inherit its mark; travel unfolds leg by leg. "Colour belongs to indicators; action text is neutral." Every selectable row has a nonempty, intelligible label.
The gold among ordinary ways (OR-10295, test/small/led-unchosen; AGENTS.md as amended 28 December): the followed aim's next step leads the promoted four however often the player passes it over; immediate needs such as light in the dark keep their priority; with no followed aim, a first way may yield to another lead after something else is chosen seven times running in one place, its way still reachable.
Source: AGENTS.md (27 December) › Architecture rulings › Trust contracts. Capability: IV-experience/atlas.feature, I-play/gold-thread.feature.

### DR-011 · Layers import only downward; the lint baseline is zero · undated · active

Kyr; the runtime; a generic player that knows no setting; the setting (Westernesse, Tethys); the clients. The lint's counted baseline is at no wrong-way edges and "none may be added". SRD/Orsino is an installable fantasy-rules domain, distinct from the kernel and Imbar.
Source: AGENTS.md (27 December) › Architecture rulings › Layers. Capability: VI-platform/layers.feature.

### DR-012 · Packages: three in the direction, medallion assembly, obligations not shapes · undated · active

The packages are `kyr-lang`, `kyrie-runtime` and `kyrie-player`; TB-09's engine-owned questions are the player's contract. Assembly speaks in bronze, silver and gold layers, each boundary a contract. "Extract repeated obligations, not repeated shapes, and enforce a boundary before moving a directory." "Packages never interrupt the streams." (The extraction gate is 2026-12-15 entry)
Source: AGENTS.md (27 December) › Architecture rulings › Packages, the direction. Capability: VI-platform/layers.feature. Rows: OR-408.

### DR-013 · Standing rulings: keyed draws, isolation, durable narration · undated · active

"Random draws are keyed by stable identity, not one sequential stream. Replays go by semantic id, and cold captures are immutable." Campaign isolation is an invariant. "Narration is durable: history keeps the text the player saw." "There is no save-compatibility promise yet."
Source: AGENTS.md (27 December) › Architecture rulings › Standing rulings. Capability: VI-platform/order-invariance.feature, VI-platform/saves.feature.

### DR-015 · Performance measured by layer; incremental computation, not a port · undated · active

Measure by layer (simulation, decision, frame, page). Beta's targets: a decision under 15 ms median, a non-journey turn under 30 ms, a journey leg under 5 ms, a browser act under 300 ms p95. "The fixes are incremental computation, not a language port." (The targets' standing is 2026-12-18 entry)
Source: AGENTS.md (27 December) › Architecture rulings › Performance. Capability: VI-platform/bounded-cost.feature.

### DR-026 · Every screen is an engine page · 2026-11-24 · active

The title, the beginning of a life, creation and Options are engine pages too. The engine gives hints (a background, an instrument, a placement) and the page draws them in one fixed frame; "the title may differ only by its hints", and a fully unified frame is welcome.
Source: AGENTS.md (27 December) › Architecture rulings › Every screen is an engine page (24 November). Capability: IV-experience/title.feature. Rows: OR-382.

### DR-028 · The data layout: modules in order, ids namespaced · 2026-11-24 · active

data/ holds catalog, rules, regions, sites, institutions, situations, campaigns, generation and sources. "A campaign installs modules in order; ids are namespaced per installation." The direction is `settings/` and `scenarios/` plus a small global part, "researched before anything moves" (the 21 December split is in part 1).
Source: AGENTS.md (27 December) › Rules, Kyr and data › Data layout (24 November). Capability: VI-platform/author-feedback.feature.

### DR-040 · §6 held: packages; Tethys as the platform's proof · 2026-11-26 · held

Packages never interrupt the streams; Tethys, the second game, as the platform's proof. (Packages, behind the gate: 2026-12-15); Tethys done as proof (BRIEF §11.6 met) and reconceived (2026-12-15, 2026-12-21)
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › §6 held (26 November). Capability: VI-platform/layers.feature.

### DR-051 · §6 next: the start seam, incremental execution, one durable consequence · 2026-11-30 · ~~superseded~~

The country built once and a created character's first act under 1.5 s; one dependency vocabulary, incremental equal to full; one consequence made durable and one return changed by it.
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › §6 next (30 November; 28–29 November). Superseded by: DR-249, DR-292, DR-339. Capability: VI-platform/startup.feature, VI-platform/incremental.feature. Rows: OR-4543, OR-4544, OR-1700, OR-1436.

### DR-061 · Tests in order: adventure specs beside adventures, pure Kyr specs in kyr-lang · 2026-12-02 · active

"The tests directory is a mess." Adventure specs go beside their adventures; src's root holds Kyrie.ts plus folders; the kernel boundary is made clear; specs that are "absolutely pure" Kyr move into kyr-lang. (The pure Kyr specs moved on 3 Dec)
Source: asks/2026-12-02-housekeeping.md (archived: docs-decisions-2026-12-28); asks/2026-12-12-kyrie-namespace.md (archived: docs-decisions-2026-12-28). Capability: VI-platform/layers.feature. Rows: OR-7747, OR-8326 to OR-8331.

### DR-103 · The record reconciled with the code; order dependence shown as debt · 2026-12-06 · active

Adopted by the lead from an external review: reconcile the record with the code, report order dependence as visible debt, and settle the reference loop.
Source: asks/2026-12-06-news-and-record.md (archived: docs-decisions-2026-12-28). Capability: VI-platform/docs.feature. Rows: OR-7951, OR-7952.

### DR-114 · One semantic pipeline: silver a real, immutable, bound artifact · 2026-12-07 · active

The owner's direction for maturity is bronze source, then bound identities, then immutable conformed silver, then gold state plus a change set, then a dependency-indexed projection, then page rows. "Make the conformed silver module a real, immutable, bound artifact… and carry its identities and dependencies through committed events into the player projection."
Source: asks/2026-12-07-maturity-path.md (archived: docs-decisions-2026-12-28). Capability: V-language/forms.feature; V-language/installed-domains.feature. Rows: OR-7968, OR-7969, OR-7972.

### DR-116 · Generators hand values, never Kyr text; no generated Kyr in the core · 2026-12-07 · active

The owner's gate: "generators hand the bundle values, never text". A ratchet reaches zero before kyrie-runtime is extracted, and the values go through the same binder. On 12 Dec the owner corrected it: "I really meant no generated Kyr", so no Kyr is written as text in the parser or the runtime's core.
Source: asks/2026-12-07-maturity-path.md (archived: docs-decisions-2026-12-28); asks/2026-12-07-r3-brief.md (archived: docs-decisions-2026-12-28); asks/2026-12-12-voice-and-generativity.md (archived: docs-decisions-2026-12-28); and 1 more. Capability: VI-platform/layers.feature; II-world/lore.feature. Rows: OR-7970, OR-8067, OR-8360.

### DR-117 · Incremental projection proved by three cuts before any framework · 2026-12-07 · active

The performance programme carries the world's precise invalidation upward. Three cuts come first: one offer per revision, consumed by every mark; no chart, routes or forecasts without an earned instrument; one screen section kept by its reads, checked against a full build. No general projection graph comes before them. (OR-7964, OR-7965 closed)
Source: asks/2026-12-07-maturity-path.md (archived: docs-decisions-2026-12-28); asks/2026-12-07-r3-brief.md (archived: docs-decisions-2026-12-28). Capability: VI-platform/incremental.feature; VI-platform/subtractable.feature. Rows: OR-7964, OR-7965, OR-7966, OR-7967.

### DR-120 · Narration from typed events, with formatting last · 2026-12-07 · active

Narration runs from the runtime event to a typed feedback event, then a narration policy, then the formatted sentence: "Formatting must be the last step." No meaning is read back from sentences, and the work goes one family at a time. (Joined to "Every act tells what it changed", 9 Dec)
Source: asks/2026-12-07-maturity-path.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/narration.feature. Rows: OR-5203, OR-5201.

### DR-135 · Integrity is promise fidelity · 2026-12-08 · active

Adopted from the review the owner passed on: "A player-visible promise must have one semantic cause, one execution path, and one durable consequence." The chain runs invitation, row, act, world change, receipt, later consequence, with identity kept at every link.
Source: asks/2026-12-08-critical-path-review.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/rows.feature. Rows: OR-2324, OR-8003, OR-7987, OR-7537, OR-8022.

### DR-151 · Speculative execution as an isolated runtime service · 2026-12-09 · held

Investigate counterfactual evaluation of battle states and actions as a runtime service, with branch isolation, reproducibility and one decision-policy interface. It must never introduce consequences into the authoritative world (randomness, identities, caches, history). Benchmark copy-on-write against alternatives, and keep what an actor knows apart from privileged knowledge.
Source: asks/2026-12-09-campaign-structure.md (archived: docs-decisions-2026-12-28); asks/2026-12-09-campaign-structure-2.md (archived: docs-decisions-2026-12-28).

### DR-154 · One substrate; every client an instrument of it · 2026-12-09 · active

"Westernesse, Spectrum, a literary client, Kyrie Radio and Kyrie TV should be different instruments for experiencing that substrate, not independent implementations of the game", with state, actions, knowledge, processes and events preserved across them.
Source: asks/2026-12-09-campaign-structure.md (archived: docs-decisions-2026-12-28).

### DR-160 · The place tree: containment apart from reach, sight and authority · 2026-12-09 · active

Consolidate locality, containment, focus, navigation, buildings, inventories and body plans into one tree. "Distinguish containment from adjacency, traversability, perceptibility, ownership, authority and reachability", and allow arbitrary links, secret ways and portals. Distinguish being at the top level from being indoors on a storey. Containment nests (a book in a box on a shelf).
Source: asks/2026-12-09-campaign-structure.md (archived: docs-decisions-2026-12-28); asks/2026-12-09-campaign-structure-2.md (archived: docs-decisions-2026-12-28); asks/2026-12-09-living-hex.md (archived: docs-decisions-2026-12-28); and 1 more. Capability: III-simulation/holdings.feature; II-world/adventures.feature. Rows: OR-8128, OR-8132.

### DR-161 · Standing commitments: one machinery for undertakings over time · 2026-12-09 · held

"A commitment should be something presently undertaken in relation to a possible future": it advances, meets resistance, and may be redirected, fulfilled or abandoned. Progress depends on circumstances, not elapsed time. It starts with a foe's intention and a retainer's orders, keeping intention, authority, motivation, knowledge and execution apart.
Source: asks/2026-12-09-campaign-structure-2.md (archived: docs-decisions-2026-12-28).

### DR-164 · Every act tells what it changed: one typed consequence spine · 2026-12-09 · active

"We can't tell the consequences or outcome of an action very clearly." The lead's call: the committed change set becomes typed consequences, told after the authored sentence. On 9 Dec this is one spine with typed narration and a performance guard.
Source: asks/2026-12-09-consequences.md (archived: docs-decisions-2026-12-28); asks/2026-12-09-critical-path-review-2.md (archived: docs-decisions-2026-12-28); asks/2026-12-12-tracks-and-review.md (archived: docs-decisions-2026-12-28); and 1 more. Capability: IV-experience/narration.feature; IV-experience/rows.feature. Rows: OR-8131, OR-5203, OR-5201.

### DR-186 · One transition algebra under the shared concepts · 2026-12-10 · active

The lead's call, on the owner's review: one transition protocol (declare, plan without mutation, admit whole, commit once, durable events, typed continuations) is the substrate under speculative execution, standing commitments and the consequence spine. Its first two slices join the Instruments backlog after the dialect. (The rest after beta)
Source: asks/2026-12-10-glass-glossary-annals.md (archived: docs-decisions-2026-12-28). Rows: OR-7634, OR-8131.

### DR-200 · Kyrie, the front door: boot, high-level API, configuration · 2026-12-12 · active

The `Kyrie` namespace is "free real estate": the boot sequence, a high-level API, common configuration, hot-swappable elements and the scripting front door ("maybe kyrie CLI always goes through here"), affordances for testing and agents included. Kyrie.boot becomes the one composition root.
Source: asks/2026-12-12-kyrie-namespace.md (archived: docs-decisions-2026-12-28); asks/2026-12-12-one-helper.md (archived: docs-decisions-2026-12-28). Capability: VI-platform/layers.feature. Rows: OR-8326 to OR-8331.

### DR-220 · Journey cost measured apart; elementary transactions in microseconds · 2026-12-13 · active

Distinguish player-facing latency from the simulation's computational economy, toward many autonomous parties and armies and fast speculation. Benchmark the movement transaction, rule evaluation, scheduling, world processes and projection separately, and advance a party headlessly. "I would rather retire or redefine a misleading metric than lower our underlying computational ambitions."
Source: asks/2026-12-13-contact-sheets-review-journey.md (archived: docs-decisions-2026-12-28). Capability: VI-platform/incremental.feature. Rows: OR-8443, OR-8432.

### DR-230 · The runtime isolated behind the worker; TypeScript first, Rust only if proved · 2026-12-13 · active

The runtime is isolated so that "an alternative implementation is conceivable": the worker owns authoritative state, rules, scheduling and headless simulation, behind "coarse-grained commands and condensed observations". The TypeScript is optimised first. "A future Rust implementation is… not a current objective", only for a stubborn bottleneck that isolated benchmarks prove.
Source: asks/2026-12-13-runtime-isolation.md (archived: docs-decisions-2026-12-28). Capability: VI-platform/incremental.feature. Rows: OR-8447, OR-8448, OR-8449.

### DR-233 · Fewer things a turn: the frame as keyed, demanded views · 2026-12-14 · active

"Can we please do less than 600 things a turn." On a cached presenter or CQS, the lead's call: inversion of control, with one framework owning a ply's order.
Source: asks/2026-12-14-cqs-switches.md (archived: docs-decisions-2026-12-28); asks/2026-12-14-less-a-turn.md (archived: docs-decisions-2026-12-28); asks/2026-12-14-perf-pins-intentions.md (archived: docs-decisions-2026-12-28). Capability: VI-platform/incremental.feature; VI-platform/startup.feature. Rows: OR-8596, OR-8587.

### DR-241 · Honest performance: starts measured with every hook placed · 2026-12-14 · active

"It does feel like we're cheating on our perf goals if we're hiding 90% of the content from the engine." Starts are measured with every adventure's hooks placed, and the contradiction census runs over placements realised later, so deferred generation never contradicts what was placed.
Source: asks/2026-12-14-one-world-simplicity.md (archived: docs-decisions-2026-12-28). Capability: VI-platform/startup.feature. Rows: OR-8563.

### DR-243 · A narrow kyr-interpreter package, once the cycles are at zero · 2026-12-14 · ~~superseded~~

"Maybe we could think about lifting a narrow `kyr-interpreter` if not the full `kyr-runtime` into packages? But we should probaly wait until cycles-zero."
Source: asks/2026-12-14-perf-kyr-platform.md (archived: docs-decisions-2026-12-28). Superseded by: DR-359. Capability: VI-platform/layers.feature. Rows: OR-8583.

### DR-247 · Packages extracted last, from proved contracts, behind a gate · 2026-12-15 · active

Package extraction is "a consolidation track, not the next blocker"; never by moving directories. Its gate: Commanded the public lifecycle (OR-9503), a structured delta (OR-9505), word reads near zero (OR-9547), player tests off Campaign internals, narrow public imports, and a real scenario through install → begin → frame → submit → receipt → checkpoint. Why: "Extracting before those settle would mostly convert moving internal boundaries into package churn." (The gate stated once: DR-359)
Source: asks/2026-12-15-architecture-review-3.md (archived: docs-decisions-2026-12-28); asks/2026-12-17-architecture-review-4.md (archived: docs-decisions-2026-12-28); asks/2026-12-19-architecture-reframe.md (archived: docs-decisions-2026-12-28); and 3 more. Capability: VI-platform/layers.feature. Rows: OR-9503, OR-9505, OR-9547.

### DR-248 · The consequence policy allows five classes only · 2026-12-15 · active

A committed player-relevant change is (1) typed and told, (2) typed and covered by a witnessed event, (3) internal bookkeeping declared by its owning relation, (4) deferred to a named focused page, or (5) rejected as unclassified. "A namespaced setting relation should not be presumed covered simply because its name looks private."
Source: asks/2026-12-15-architecture-review-3.md (archived: docs-decisions-2026-12-28) (external review; the lead put it into OR-8131's acceptance). Capability: IV-experience/narration.feature. Rows: OR-8131, OR-5201, OR-5203.

### DR-249 · Lazy activation: install only what this life can reach · 2026-12-15 · active

Modules are classed eager kernel, eager local or lazy placed. A pending module contributes no rules, actors, grounding domains or rows. It is activated deterministically in canonical world order, with due modules batched and projected once, and identities stay stable whatever the order.
Source: asks/2026-12-15-architecture-review-3.md (archived: docs-decisions-2026-12-28); asks/2026-12-17-architecture-review-4.md (archived: docs-decisions-2026-12-28); asks/2026-12-19-architecture-reframe.md (archived: docs-decisions-2026-12-28); and 1 more. Supersedes: DR-051. Capability: VI-platform/startup.feature. Rows: OR-7850, OR-8657, OR-23, OR-1138, OR-7110.

### DR-271 · An act takes microseconds · 2026-12-15 · active

"the whole engine is a big tree and you're just sitting on a decision-node … for smooth experimentation we need an action in this system to take microsecs".
Source: asks/2026-12-15-tethys-company-rail.md (archived: docs-decisions-2026-12-28). Capability: VI-platform/bounded-cost.feature. Rows: OR-8635.

### DR-274 · Campaign, Session and Presenter: three authorities joined by one contract · 2026-12-16 · active

Campaign answers "what is true and what may happen?"; Presenter "what deserves the player's attention now?", as "a pure function of authoritative inputs"; Session owns lifecycle, focus and orchestration. "Presentation may interpret a typed semantic value; it may never recover that value from prose, IDs or relation-name conventions."
Source: asks/2026-12-16-two-kernels.md (archived: docs-decisions-2026-12-28) (an outside reading the owner quoted with "Yes."). Capability: VI-platform/incremental.feature. Rows: OR-8671, OR-5201, OR-5203.

### DR-276 · CampaignEvent grows into the command result; no parallel outcome system · 2026-12-17 · active

"`CampaignEvent` should evolve into the missing contract; it should not be replaced by a competing authority." "Avoid introducing another Outcome or transition-summary system beside it" (19 December). "Finish and exploit the command result you have built—not introduce another architectural center" (26 December).
Source: asks/2026-12-17-architecture-review-4.md (archived: docs-decisions-2026-12-28); asks/2026-12-19-architecture-reframe.md (archived: docs-decisions-2026-12-28); asks/2026-12-18-arch-review.md (external reviews, adopted). Capability: IV-experience/narration.feature, VI-platform/incremental.feature. Rows: OR-8671, OR-8131, OR-5203.

### DR-277 · Session coordinates; Commanded is the only public act lifecycle · 2026-12-17 · active

The transaction moves into CommandCoordinator, "a public player-layer contract", and every client sends the grounded act. Old transcripts go through an adapter. A projection is sealed before the next command runs. `perform` and `leg` are made private, a source gate stops clients calling them, and "no client reconstructing semantic feedback from campaign state".
Source: asks/2026-12-17-architecture-review-4.md (archived: docs-decisions-2026-12-28); asks/2026-12-19-architecture-reframe.md (archived: docs-decisions-2026-12-28); asks/2026-12-16-dialogue-and-review2.md; and 1 more. Capability: VI-platform/layers.feature, VI-platform/incremental.feature. Rows: OR-8696, OR-8750, OR-9503, OR-9504, OR-8695.

### DR-283 · kyr-cli: CLI, MCP and API derived from one map of Kyr's powers · 2026-12-17 · held

"lift `bin/kyrie` into a `kyr-cli` package … parallel in capabilities to `kyr-api` and `kyr-stdio` … derived from some central map of powers"; "we should optimize for the hot case" (a warm session already holding the scenario). (After the coordinator, OR-8696)
Source: asks/2026-12-17-reduction-and-kyr-cli.md (archived: docs-decisions-2026-12-28). Capability: V-language/three-interfaces.feature. Rows: OR-8697.

### DR-284 · Packages for cheaper tests; kyr-rules upstream; the test monolith broken up · 2026-12-18 · active

Separate packages "would have additional benefits. We could cheapen tests and co-locate them". `kyr-rules` "just only imports kyr and judges consequences" and checks a ruleset cheaply. "Avoid all but a tiny few tests being long e2es." On 21 December: full-world tests "very few and journey-oriented", adventure tests co-located, "break apart the testing monolith".
Source: asks/2026-12-18-packages-and-inner-loop.md (archived: docs-decisions-2026-12-28); asks/2026-12-16-gamma-prep.md. Capability: VI-platform/startup.feature, VI-platform/layers.feature. Rows: OR-8703, OR-8704, OR-9510.

### DR-291 · Stand: one reading of an aim; the gold capability-aware · 2026-12-19 · active

The world gives the aim's next step, obstruction, help and map need (`Stand`); Presentation only chooses which row bears it, or tells the obstruction. Each turn holds exactly one of: a gold step, a grave but led step, a stated frontier, or a finished aim.
Source: asks/2026-12-19-architecture-reframe.md (archived: docs-decisions-2026-12-28); asks/2026-12-16-arch-review-and-hang.md (external reviews, adopted). Capability: I-play/gold-thread.feature. Rows: OR-8751, OR-8752, OR-8094, OR-8980, OR-8981.

### DR-292 · Incremental by measured node, never a universal graph or an untested cache · 2026-12-19 · active

"Do not build a universal graph first. Convert the most expensive measured node, prove equality, measure". "No cache should land without an eager-versus-incremental equivalence test." The presenter graph grows one query at a time, by the timing profile.
Source: asks/2026-12-19-architecture-reframe.md (archived: docs-decisions-2026-12-28); asks/2026-12-16-dialogue-and-review2.md; asks/2026-12-17-arch-review.md; and 1 more. Supersedes: DR-051. Capability: VI-platform/incremental.feature. Rows: OR-8596, OR-9743, OR-10217.

### DR-303 · A structured world delta, serialized only at the boundaries · 2026-12-16 · active

The live command result carries changed relations, entities and measures as structures. The rule is "structured values inside the engine and player; serialization at persistence and diagnostic boundaries; no internal consumer reparses the serialization". The one delta feeds consequences, narration, invalidation, tracing and the recorder.
Source: asks/2026-12-16-dialogue-and-review2.md; asks/2026-12-17-arch-review.md (external reviews, adopted). Capability: IV-experience/narration.feature, VI-platform/incremental.feature. Rows: OR-9505.

### DR-307 · Catalogue growth must not raise the cost of a local act · 2026-12-16 · active

"increasing the number of possible creatures, spells, perks, items and situations should not proportionally increase the cost of an ordinary local act": definitions are shared, only what is relevant is realized, and catalogue growth is measured apart from world growth. "An alternative implementation language is not a goal in itself."
Source: asks/2026-12-16-expressivity-authorability.md. Capability: VI-platform/bounded-cost.feature.

### DR-311 · data/ split into setting and scenario; the gamma-prep pass · 2026-12-16 · active

"`data` is broken down into `setting` (global campaign details) and `scenario` with specific stories/adventures", with the authoring surface restored and "a massive pruning/decomposition pass". Why: "A lot of the clarity of arch boundaries was to enable more expressiveness in scripting, but that's hardly worthwhile as long as the prose is so monstrous".
Source: asks/2026-12-16-gamma-prep.md. Capability: VI-platform/author-feedback.feature, VI-platform/layers.feature. Rows: OR-8329, OR-9509.

### DR-327 · Telemetry and a play server wait for gamma's platform · 2026-12-17 · held

The owner asked whether telemetry was "maybe overkill while it's just me?". The lead ruled it off beta's path: the flight recorder keeps its record on the device; a play server, a tiny Neon database and a play API belong with gamma's platform work.
Source: asks/2026-12-17-design-threads.md (the lead's call). Rows: OR-9661.

### DR-330 · Semantic lineage from an act to its authored record · 2026-12-17 · active

A conformed action carries action identity → authored semantic record → source span → role or phase. It is proved on four oubliette commands, so that `inspect` answers where an act was authored, which Situation or Incident it served, who was bound, what changed, which phase advanced, and what was told.
Source: asks/2026-12-17-arch-review.md (external review, adopted). Capability: IV-experience/narration.feature, V-language/authored-patterns.feature. Rows: OR-9742.

### DR-333 · Fiction moved into the simulation: needs met by any means · 2026-12-17 · active

"it would be nice to have an effort to move fiction into the sim, to make things inherently open to multiple solutions (eg 'heat' could be from a torch, a spell, a potion, a device etc)". Darkness is simulated, and sight must be separated from light before any darkvision.
Source: asks/2026-12-17-encyclopedia-notes.md. Capability: III-simulation/senses.feature, III-simulation/situation-anatomy.feature. Rows: OR-9741, OR-9740.

### DR-339 · One command, one truth · 2026-12-18 · active

What an act changed is told from its delta, and the parallel snapshots are deleted. An offered act "either: commits a meaningful delta; advances a named authored process; or returns a typed refusal". "A narration string by itself must not count as 'something happened.'" Told events have identities. Present-tense claims are verified against the world.
Source: asks/2026-12-18-arch-review.md (external review, adopted); asks/2026-12-18-structure.md. Supersedes: DR-051, DR-050. Capability: IV-experience/narration.feature. Rows: OR-10210, OR-10211, OR-10212, OR-10213, OR-10216.

### DR-346 · Truly independent workstreams, with a kyr-lang agent · 2026-12-21 · held

"finish package-extract, once we're actually ready for it … to permit multiple truly independent workstreams (… version packages within the monorepo). It would be nice to have an agent _just_ living in kyr-lang and working its issues down." (It would amend the one-builder ruling: BIBLE §9.6, open)
Source: asks/2026-12-21-gamma-ground.md. Capability: VI-platform/layers.feature.

### DR-348 · A database for the instruments, not the runtime · 2026-12-21 · held

The owner's idea of "a prepared/generated sqlite/IDB core for things we need to lookup frequently" ("Maybe overkill for now"). The lead ruled out a runtime store, since the world is already an in-memory relational store.
Source: asks/2026-12-21-retro.md (the lead's call). Capability: VI-platform/startup.feature. Rows: OR-7850.

## The language

### DR-009 · Facets are inferred from what Kyr does, never declared · undated · active

An act that teaches, opens an unvisited way or hands something over is that opportunity; a topic leading to one is someone with something to tell. "Authors write acts and consequences, never indicators."
Source: AGENTS.md (27 December) › Architecture rulings › Facets are inferred. Capability: IV-experience/atlas.feature.

### DR-014 · Semantic tracing: high-level declarations survive compilation · undated · active

Occasion, Promise and Route "should survive compilation as first-class objects linking source, participants, phases and causal history". "Deem's tables and templates are Kyr's 'header files' for procgen."
Source: AGENTS.md (27 December) › Architecture rulings › Semantic tracing. Capability: V-language/authored-patterns.feature.

### DR-023 · Kyr: fewer, stronger concepts · undated · active

"Canonical vocabulary only; legacy is deleted; `bin/kyrie lint` is the gate."
Source: AGENTS.md (27 December) › Rules, Kyr and data › Kyr: fewer, stronger concepts. Capability: V-language/forms.feature.

### DR-069 · §5 next: binding authority, the action lifts, the scene script, Mercy · 2026-12-02 · next

One identity, namespace, type and span for every declaration; `once`/`done`, `with <person>`, shared phases; the scene script with prose apart from code and specs in the adventure; Mercy's commands, ontology and macros. (Mostly done: binding and the lifts done (gates 1, 4 and 5); the scene script done for the oubliette (OR-8097); shared phases down to "one bounded slice")
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › §5 next (2 December; 1 December; 29 November). Capability: V-language/forms.feature. Rows: OR-6500, OR-6503, OR-6501, OR-8097, OR-8449.

### DR-070 · §5 held: the audit's later path; three Kyrs; abilities; transformations · 2026-12-02 · held

One direct silver path; `kyr fmt`, a generated reference, `kyr explain`; an author service; "No new parser, no competing IR, no package rewrite in beta". Also held: three Kyrs in medallion layers, Kyr as a product, the ability wishlist, transformations. (The rest); direct silver done (gate 6); the author service echoed by kyr-cli (2026-12-17, held); medallion layers in AGENTS.md)
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › §5 held (26 November – 2 December). Capability: V-language/three-interfaces.feature. Rows: OR-8067, OR-8697.

### DR-075 · The language line, and when a language change is admitted · 2026-12-03 · ~~superseded~~

The line is reported as a trend, never scored. A change is admitted if it does two of: removes corpus machinery; improves a current situation; strengthens tracing; ends generated text or text inference; makes a proof cheaper; retires a boundary breach.
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › The language line. Superseded by: DR-304. Capability: V-language/forms.feature.

### DR-077 · §5 held: explicit scene flow · 2026-12-03 · held

Every page ends `-> page`, `-> next`, `-> back` or `-> roll [Table]`; markdown tables as Deem tables.
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › §5 held (scene flow, 3 December). Capability: V-language/forms.feature.

### DR-086 · The Mercy demonstration: cheap enrichment, a separate literary layer · 2026-12-05 · held

Make enrichment cheap: gifts, checks, discoveries, responses specific to a constitution. The literary layer is edited separately but stays semantically grounded. The demonstration is a small real adventure, densely enriched through the language.
Source: asks/2026-12-05-mercy.md (archived: docs-decisions-2026-12-28). Capability: V-language/authored-patterns.feature. Rows: OR-7723.

### DR-119 · Settled rules become the default only when order dependence is zero · 2026-12-07 · active

Define fixed-point semantics against the reference interpreter, and hold the host and the interpreter equal. Report forward dependencies and diagnose non-monotone rule sets. Migrate one module at a time; settled semantics become the default only once order dependence reaches zero or a declared baseline.
Source: asks/2026-12-07-maturity-path.md (archived: docs-decisions-2026-12-28); asks/2026-12-08-critical-path-review.md (archived: docs-decisions-2026-12-28). Capability: VI-platform/rules-meet.feature. Rows: OR-7973, OR-7781, OR-7975.

### DR-133 · Kyr taught story-first; topology over coordinates · 2026-12-07 · active

Kyr is taught backwards today, starting from coordinates. For adventure writers the story comes first, with the scene dialect named. Coordinates are perhaps suspended; topology is what matters, checked on a grid that errors on the impossible. Lay foundations for the broadest creative expression.
Source: asks/2026-12-07-teaching-kyr.md (archived: docs-decisions-2026-12-28). Capability: V-language/forms.feature; VI-platform/docs.feature. Rows: OR-7959, OR-7960, OR-7961.

### DR-141 · Adventures in script form, ordered by the reference experience · 2026-12-08 · active

"Finish the conversion to script-form." Conversions are ordered by the reference experience (the opening, the home, the dungeon's first two expeditions…), each keeping its ids and reach and deleting the legacy source. (Paced as stated)
Source: asks/2026-12-08-language-and-scripts.md (archived: docs-decisions-2026-12-28); asks/2026-12-08-critical-path-review.md (archived: docs-decisions-2026-12-28); asks/2026-12-09-morning-play-and-review.md (archived: docs-decisions-2026-12-28); and 2 more. Capability: V-language/forms.feature. Rows: OR-7825, OR-8170.

### DR-149 · Three orders of reality: authored, generated, simulated · 2026-12-09 · held

The authoring architecture distinguishes authored necessities (what must exist for coherence), generated particularities (people, places and details realised procedurally within them) and simulated contingencies (outcomes left open to agents).
Source: asks/2026-12-09-campaign-structure.md (archived: docs-decisions-2026-12-28); asks/2026-12-09-campaign-structure-2.md (archived: docs-decisions-2026-12-28).

### DR-152 · Mercy toward high-level authorship, without interpretive overhead · 2026-12-09 · held

Develop Mercy toward rules, processes and operations, so that origins, commissions, institutions, costs, checks and consequences are authored without bespoke code. Perhaps much of combat follows, as rules over native primitives. "We want expressive authoring and economical execution."
Source: asks/2026-12-09-campaign-structure.md (archived: docs-decisions-2026-12-28). Capability: V-language/authored-patterns.feature.

### DR-169 · Kyr fences in a script are a lint error · 2026-12-09 · active

"We should probably forbid Kyr fences unless they're absolutely required." The lead's call: a fence is a lint error unless it has an allowlist entry naming the dialect gap it stands in for, and that count only falls.
Source: asks/2026-12-09-loose-not-a-game.md (archived: docs-decisions-2026-12-28). Capability: V-language/forms.feature. Rows: OR-8097.

### DR-175 · The next language form is chosen by the friction of real rewrites · 2026-12-09 · active

Gate 5 is restated: "the next product-driven form removes repeated private machinery from the reference experience". The example forms (an act "with a person", "for gold") are proving cases chosen by the dialect rewrite's friction, not predetermined syntax.
Source: asks/2026-12-09-critical-path-review-2.md (archived: docs-decisions-2026-12-28); asks/2026-12-12-tracks-and-review.md (archived: docs-decisions-2026-12-28); asks/2026-12-14-external-review.md (archived: docs-decisions-2026-12-28). Capability: V-language/forms.feature.

### DR-178 · The script dialect reads as a script, and governs the first hour · 2026-12-09 · active

The raised scenes "don't read like scripts". Scene flow runs by links, choices sit under their scenes, conditions are named once, speech is lines and Kyr is fenced. The corpus raise stops until this is right.
Source: asks/2026-12-09-script-dialect.md (archived: docs-decisions-2026-12-28). Capability: V-language/forms.feature; II-world/adventures.feature. Rows: OR-8097, OR-7825.

### DR-180 · An effectless spell is an error at load; Kyr's fragments unified · 2026-12-10 · active

"There should be an error for spells with no effect?… unify the Kyr fragments a bit more." A spell with no effect fails at load unless it is marked unsupported and no caster can learn it. That count only falls, and the fragments move toward one semantic model.
Source: asks/2026-12-10-casters.md (archived: docs-decisions-2026-12-28). Capability: I-play/spellcasting.feature; V-language/shared-concepts.feature. Rows: OR-8186, OR-8187.

### DR-188 · Kyr's formal analysis: fragment model checking, rule and relation kinds · 2026-12-10 · active

The lead's take: a bounded model checker over fragments for the trust contracts (no lying act, no softlock, promises kept, rules settle). Rules are classified as derived, reactive, constraint, scheduled or maintenance, and relations declared by kind (inertial, derived, event, historical…). Typed claims are held after beta. (General model checking held, 12 and 14 Dec)
Source: asks/2026-12-10-kyr-formal-analysis.md (archived: docs-decisions-2026-12-28). Capability: VI-platform/oracle.feature; V-language/shared-concepts.feature. Rows: OR-8154, OR-8155, OR-8156.

### DR-190 · Shared concepts lifted out of the adventures; the corpus onto belief.kyr · 2026-12-10 · active

"Some things just need to become passive patterns/concepts." Register each repeated idea (testimony, debt, witness, messages, needs, fate) as a row. The thread is (a) finish the script conversion, then (b) lift shared concepts out of the Kyr, with modernising onto belief.kyr "really important". "Let the queue calm down a bit first."
Source: asks/2026-12-10-passive-patterns.md (archived: docs-decisions-2026-12-28). Capability: V-language/shared-concepts.feature. Rows: OR-8157 to OR-8164.

### DR-213 · Scene organised by Places, Faces, Ways, Things and Oddities · 2026-12-12 · active

A fivefold for organising Scene Kyr: Places, Faces, Ways, Things and a fifth ("Oddities"). Simple things are easy to say and complex ones possible, and a deep one can be factored into its own scene file. "At some level it's all one product."
Source: asks/2026-12-12-scene-fivefold.md (archived: docs-decisions-2026-12-28). Capability: V-language/authored-patterns.feature. Rows: OR-8320, OR-8321.

### DR-242 · Kyr made exemplary: effects without a verb; how Kyr builds a World · 2026-12-14 · active

"Saying 'Assert' everywhere is clunky." The lead's call: not "Let", which binds names; inside an effect block a bare fact is what becomes so. Review the corpus so that "everything is exemplary, transparent, reasonable Kyr code", with the legacy count at zero. State top-down "how Kyr builds a World" from a blank slate.
Source: asks/2026-12-14-perf-kyr-platform.md (archived: docs-decisions-2026-12-28). Capability: V-language/forms.feature; V-language/authored-patterns.feature. Rows: OR-8580, OR-8581, OR-8582.

### DR-304 · A new form only from shared obligations: incident dependency, then a pause · 2026-12-16 · active

Only concepts shared by the oubliette and the adit become forms; explicit incident dependency comes next. After it, "pause. The language needs corpus migration more than another burst of productions." A form must remove repeated obligations, keep play, improve diagnostics, keep provenance, and simplify a second case.
Source: asks/2026-12-16-dialogue-and-review2.md; asks/2026-12-17-arch-review.md; asks/2026-12-18-arch-review.md (external reviews, adopted). Supersedes: DR-075. Capability: V-language/authored-patterns.feature, V-language/forms.feature. Rows: OR-9506, OR-9162, OR-10218, OR-9641.

### DR-306 · One catalogue of authorable types; compositional Deem; one handoff · 2026-12-16 · active

"one canonical semantic representation of each authored kind of thing", derived "from the actual language and installed definitions". Deem: "Templates describe the construction of kinds of things; tables supply particular choices", with no generator per monster and no "obscure programs written inside Deem templates". (Gamma's, prepared in beta)
Source: asks/2026-12-16-expressivity-authorability.md. Capability: VI-platform/shared-mechanisms.feature, V-language/generation.feature. Rows: OR-9514, OR-9515, OR-9517.

### DR-315 · Authors give topology and depth, never coordinates · 2026-12-16 · active

"We really should not offer geometric coordinates to adventure authors."
Source: asks/2026-12-16-topology-compass.md. Capability: none (buglist: authoring). Rows: OR-9202, OR-9201.

## Process and how we work

### DR-003 · An adventure branch's friction is carried into the registers · undated · active

Friction is checked against main, deduplicated, prioritized and verified. Integrating a branch includes mending its simple dead ends (talk whose words are all it does, a softlock) by "something taught, given or changed that later play reads".
Source: AGENTS.md (27 December) › Planning and the register › Adventure branches' friction. Capability: II-world/adventures.feature.

### DR-004 · Three streams: Game, World, Instruments · undated · active

Game is the experience, owned by the lead; World is content and creative growth, a continuous stream; Instruments is Kyr, Deem, testing and foundations, the maturity track, which "lands only what advances its own direction".
Source: AGENTS.md (27 December) › Planning and the register › Three streams.

### DR-016 · The acceptance ladder, cheapest rung first · undated · active

Setting-independent contracts; seeded headless journeys; cheap automated players; blind cold-play agents; human acceptance only at milestones. "A higher-rung failure becomes the cheapest reliable lower-rung test. Cold-agent success is never reported as human acceptance." (The no-human-gate clause is 2026-12-19.)
Source: AGENTS.md (27 December) › Testing › The acceptance ladder. Capability: VI-platform/testing.feature.

### DR-019 · Every change to the page is looked at · undated · active

A page change lands with a contact sheet at 1280 and 390 that its builder has looked at page by page, its contrast held by the contact sheet's ratchet.
Source: AGENTS.md (27 December) › Design and experience › Every change to the page is looked at. Capability: VI-platform/testing.feature.

### DR-024 · Orsino's catalog and the handbooks are generated · undated · active

data/catalog/orsino/ is generated; a hand entry may replace one only by naming the same `source.orsino`; the coverage report is generated and a spec fails when it is stale. Run `bin/kyrie handbook` after catalog or rule edits.
Source: AGENTS.md (27 December) › Rules, Kyr and data › Orsino; Handbooks.

### DR-076 · Cold play's cadence · 2026-12-03 · ~~superseded~~

One round with a stated player type; its friction filed; the slice's P1s closed and cheap P2s mended; routes replayed as lower-order tests; only then a fresh type. "No broad round while the last round's P1s are open."
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › Cold play's cadence. Superseded by: DR-331. Capability: VI-platform/testing.feature.

### DR-088 · Bots between walkers and frontier models · 2026-12-06 · active

Build colour-craving and colour-averse walkers, with a census of how differently their games go, then a small-model player on the headless runner. The target: "a cheap bot rescues the princess and slays a dragon in 200 steps".
Source: asks/2026-12-06-bots.md (archived: docs-decisions-2026-12-28). Capability: VI-platform/testing.feature; IV-experience/atlas.feature. Rows: OR-7730, OR-7731, OR-7732.

### DR-097 · Contact sheets include desktop shots of the core pages · 2026-12-06 · active

Contact sheets take desktop shots of the core pages: title, creation, resting, combat, conversation, the world map and the character sheet. This sits beside the 1280 and 390 sheets. On 13 Dec: 1920×1440 in the nightly, at least for the key pages.
Source: asks/2026-12-06-desktop-contact-sheets.md (archived: docs-decisions-2026-12-28); asks/2026-12-13-contact-sheets-review-journey.md (archived: docs-decisions-2026-12-28). Capability: VI-platform/testing.feature. Rows: OR-7710, OR-8441.

### DR-101 · An automatically generated project-news report · 2026-12-06 · active

A project-news report is generated automatically: the latest rows merged, the sprint, the workstreams, a map of links (contact sheets, playtest scores), a rough delivery rate and a projected date.
Source: asks/2026-12-06-news-and-record.md (archived: docs-decisions-2026-12-28). Capability: VI-platform/docs.feature. Rows: OR-7949.

### DR-104 · A durable play log as training data · 2026-12-06 · active

Write one JSON line per decision, keyed by engine ids: the run, the character's brief, the scene's rows (ids, labels, Atlas tone, promotion), the choice and the world's change. A play day follows once the game is varied.
Source: asks/2026-12-06-play-log.md (archived: docs-decisions-2026-12-28). Capability: VI-platform/testing.feature. Rows: OR-7733, OR-7734.

### DR-121 · Measure the current tree before choosing the next optimisation · 2026-12-07 · active

Gate 0 is to restore trustworthy measurement: read the nightly, give timing-bearing specs real entries, and separate the kept-country, fresh-process, simulation, screen, frame and browser figures. Restated 9, 12 and 14 Dec: a fresh integrated reading before any further performance optimisation.
Source: asks/2026-12-07-maturity-path.md (archived: docs-decisions-2026-12-28); asks/2026-12-08-critical-path-review.md (archived: docs-decisions-2026-12-28); asks/2026-12-09-morning-play-and-review.md (archived: docs-decisions-2026-12-28); and 2 more. Rows: OR-7975, OR-7951, OR-7850.

### DR-125 · Keep main moving: land small and often; humans never the gate · 2026-12-07 · active

The r3 brief: land small and often, run test:small before every landing, and read the branch's full CI run before landing it ("eight hours with nothing pushed" must not recur). Make ordinary calls yourself, never end a turn waiting, and accept on cold play with agents, never on human acceptance.
Source: asks/2026-12-07-r3-brief.md (archived: docs-decisions-2026-12-28). Rows: OR-7963.

### DR-126 · Helpers beside the lead: three or four at a time · 2026-12-07 · ~~superseded~~

The brief said "No subagents unless the owner says so", then "Try to keep 3-4 subagents going regularly". The lead read the later words as the owner's leave: at most two helpers beside the lead, each in its own worktree.
Source: asks/2026-12-07-r3-brief.md (archived: docs-decisions-2026-12-28). Superseded by: DR-203.

### DR-127 · Hard rules: limits and ratchets never loosened; refusals reported · 2026-12-07 · active

Never loosen lint limits or ratchets; fixing an unsound measure is allowed, with its reason. A refused permission is reported, never worked around. Never run `features.ts run all` locally. Guard every spec path. A red main is mended or reverted at once.
Source: asks/2026-12-07-r3-brief.md (archived: docs-decisions-2026-12-28).

### DR-128 · The owner's asks saved verbatim; every work item in the register · 2026-12-07 · active

"Remember to save owber asks verbatim to the mission record folder, and make sure any work items are reflected in the register."
Source: asks/2026-12-07-r3-brief.md (archived: docs-decisions-2026-12-28).

### DR-134 · The lead decides as creative director · 2026-12-08 · active

"Please don't wait on my choices in general. Try to make your best judgment as creative director and find a path forward." Direction-level and artistic calls too are the lead's, each stated with its trade-off, and the owner may overrule any of them.
Source: asks/2026-12-08-creative-director.md (archived: docs-decisions-2026-12-28).

### DR-143 · Three streams at once; the first days on inherited obligations · 2026-12-08 · active

"Always have one workstream going each for maturity/arch/language; for game/experience fixes; and for content/world buildout." The first days go to burning down inherited obligations, paying architecture debt, and banking the performance and footprint that work gives. (One builder per stream) by "One helper, then depth in the platform streams" (12 Dec); the three streams themselves stand)
Source: asks/2026-12-08-three-streams.md (archived: docs-decisions-2026-12-28). Superseded in part by: DR-203. Rows: OR-7971, OR-7974.

### DR-144 · Batch the landings: docs once a day, CI minutes spared · 2026-12-09 · active

"Definitely consider batching and not maxing out GH wall minutes… obvious docs changes can be aggregated and batched once daily." Docs-only commits land as one daily batch through a docs gate, and a branch's full run is dispatched once.
Source: asks/2026-12-09-batching.md (archived: docs-decisions-2026-12-28). Rows: OR-8147.

### DR-158 · Minimal Studio brought forward · 2026-12-09 · active

From an experienced scene, open its source, edit it, validate it and replay it, "an extremely inexpensive operation". Studio works on the ordinary languages and corpus with no separate semantic representation, making a few common operations "extraordinarily straightforward". (Behind the consequence spine, 9 Dec; scoped to source → edit → lint → replay, 12 and 14 Dec)
Source: asks/2026-12-09-campaign-structure.md (archived: docs-decisions-2026-12-28); asks/2026-12-09-campaign-structure-2.md (archived: docs-decisions-2026-12-28). Capability: V-language/three-interfaces.feature. Rows: OR-8136.

### DR-162 · Each architectural investment shows a creative demonstration · 2026-12-09 · active

"For each significant architectural investment, establish at least one small vertical demonstration of the creative possibilities it enables" (settlement to manuscript, a foe's intention, a retainer's order…), as evidence the architecture raises expressive power.
Source: asks/2026-12-09-campaign-structure-2.md (archived: docs-decisions-2026-12-28).

### DR-176 · Ratchets fall monotonically on main · 2026-12-09 · active

"As long as they monotonically decrease on main I think we're okay." A ratchet's change is judged against main's kept value: a branch may set a measured value at or below main's, and nothing above main's lands.
Source: asks/2026-12-09-ratchets.md (archived: docs-decisions-2026-12-28).

### DR-177 · The cold-play rubric v2: a separate judge, failures that cap · 2026-12-09 · ~~superseded~~

"Our rubric needs work." The lead's call: the player plays and a separate judge scores. A failure met caps its criterion at 1, and an act that lies caps the total at 50. Counts from the log sit beside the scores, levels are anchored, and the owner's plays are the calibration set.
Source: asks/2026-12-09-rubric.md (archived: docs-decisions-2026-12-28). Superseded by: DR-331. Rows: OR-8134.

### DR-202 · Three tracks: defects, architecture, the sprint · 2026-12-12 · ~~superseded~~

"At least one track purely on defects; another track just on architecture/maturity/language work; then another builder working the sprint down." Study the test setup and landing process for the inner loop.
Source: asks/2026-12-12-tracks-and-review.md (archived: docs-decisions-2026-12-28). Superseded by: DR-203.

### DR-203 · One helper, then depth in the platform streams · 2026-12-12 · ~~superseded~~

"The volume is too much/landing queue getting backed up, you can go down to 1 helper." After quiet time, the lead works "directly and in depth (doing spikes ahead of the helper…)" on architecture, language expressivity, performance and product-platform separation. On 13 Dec: work in the foreground alone overnight.
Source: asks/2026-12-12-one-helper.md (archived: docs-decisions-2026-12-28); asks/2026-12-13-prose-mouthfeel-and-overnight.md (archived: docs-decisions-2026-12-28). Superseded by: DR-246. Supersedes: DR-126, DR-202, DR-143.

### DR-229 · A ratchet-zero party; a tighter file limit; source-line ratchets per boundary · 2026-12-13 · active

Drive as many open ratchets to zero as possible. Tighten the per-file SLOC limit by five (380 to 375) to see where the core logic centres, splitting files only along real seams. Study the repeated patterns before extracting anything. Add a falling SLOC ratchet for each architectural boundary.
Source: asks/2026-12-13-ratchet-zero.md (archived: docs-decisions-2026-12-28). Capability: VI-platform/testing.feature. Rows: OR-8479, OR-8480, OR-8481, OR-8482.

### DR-240 · The lookbook as game MWEs, one kept per mission · 2026-12-14 · active

The lookbook is "the closest we'll come to MWEs". This mission adds a working page template that moves between pages, and the inventory tested in isolation ("I really would like us to nail the inventory!"). (The page MWE held behind the reference route)
Source: asks/2026-12-14-lookbook-mwes.md (archived: docs-decisions-2026-12-28). Capability: I-play/sheet-kinds.feature; IV-experience/paintings.feature. Rows: OR-8571, OR-8572, OR-543.

### DR-244 · Fun Friday pins from the pleasant-activities list · 2026-12-14 · active

"We should add at least a few activity/experience pins for fun friday from the pleasant activities list." They are accounted in the Fun Fridays record, not as register rows.
Source: asks/2026-12-14-perf-pins-intentions.md (archived: docs-decisions-2026-12-28).

### DR-246 · Single-file work and hand-over preparation at the revision's close · 2026-12-15 · ~~superseded~~

"plan to just work single-file and not spin up a helper once this one is finished and mostly just prep for handover"; also "cleanup the old rows the spin-down review flagged", and "purge quarantined tests if they have replacements".
Source: asks/2026-12-15-architecture-review-3.md (archived: docs-decisions-2026-12-28). Superseded by: DR-299. Supersedes: DR-203.

### DR-253 · Every instrument applies to a world of its own · 2026-12-15 · active

"in general all instruments should apply to Tethys too. Contact sheets should also draw Tethys pages." Census, quality walks and cold play walk it too.
Source: asks/2026-12-15-instruments-cosmopolite-hs.md (archived: docs-decisions-2026-12-28). Capability: VI-platform/testing.feature. Rows: OR-8645.

### DR-278 · A green nightly every morning; corpus-scale edits run their adventure specs · 2026-12-17 · active

The evidence floor comes first: gating nightly shards and browser groups green, or every red explicitly dispositioned; deliberate changes re-pinned apart from regressions; "future corpus-scale changes run the affected adventure specs before landing".
Source: asks/2026-12-17-architecture-review-4.md (archived: docs-decisions-2026-12-28); asks/2026-12-19-architecture-reframe.md (archived: docs-decisions-2026-12-28); asks/2026-12-16-gamma-prep.md ("Would be really good to get nightlies passing again"). Capability: VI-platform/testing.feature. Rows: OR-8672, OR-8924.

### DR-285 · The inner loop first: fast gates that are honest · 2026-12-18 · active

"making sure the quick tests and fast gates aren't just advertising"; "move the lever back so that Kyr isn't the bottleneck"; a warm play server is worth contemplating. On 21 December: "the perf work is intended to improve inner loop before anything else", then headroom for visual processing and motion. Why: Slow verification "blocks the rapid experimentation that will actually break us out of beta".
Source: asks/2026-12-18-packages-and-inner-loop.md (archived: docs-decisions-2026-12-28); asks/2026-12-16-gamma-prep.md. Capability: VI-platform/startup.feature. Rows: OR-8706, OR-8705, OR-9508.

### DR-297 · No gate on human play; cold-play bots are the score · 2026-12-19 · active

"in general don't gate on human play, just try to close the register and maximize scores with cold play bots (it seems like these might need refreshing)". Rows that waited on a person's call are the lead's to decide.
Source: asks/2026-12-19-opening-variation-economy.md (archived: docs-decisions-2026-12-28). Capability: VI-platform/testing.feature. Rows: OR-8738, OR-8719.

### DR-299 · An agent always on maturity, on defects and on variation · 2026-12-19 · ~~superseded~~

"always trying to have an agent on maturity, on defects, and on variation … this is our probe into gamma expansion readiness".
Source: asks/2026-12-19-three-streams-always.md (archived: docs-decisions-2026-12-28). Superseded by: DR-343. Supersedes: DR-246. Rows: OR-7850, OR-8672, OR-8735.

### DR-308 · Fixed reference seeds beside variable journeys · 2026-12-16 · active

"Keep deliberately fixed seeds and reference journeys for regression verification. Separately develop variable journeys for evaluating the actual experience and the breadth of its possibilities."
Source: asks/2026-12-16-expressivity-authorability.md. Capability: VI-platform/testing.feature.

### DR-309 · Record intentions without activating them; fill capabilities with real experiences · 2026-12-16 · active

Reconcile the archaeology's punchlist "in a bounded pass", strengthening existing rows and not duplicating them; "distinguish recording something from activating it", not "another 150–180 registry entries". Empty capability files are filled with "interesting fictional experiences of their own, not generic scenario names or artificial tests". "The aim of r4 remains to close Beta."
Source: asks/2026-12-16-archaeology.md. Capability: none (the feature map).

### DR-324 · Measure content by participation: an integration pipeline for every catalogue · 2026-12-17 · active

Material is measured as catalogued, usable, connected, reachable and exercised. Gear runs through defined, usable, aligned, placed, useful and integrated: "all items should use usable and useful -- perhaps there's a ratchet". Every retained painting has a consuming context. Some share of the exit is "completeness", with the content pipeline's bottlenecks made visible.
Source: asks/2026-12-17-design-threads.md; asks/2026-12-17-gear.md; asks/2026-12-17-encyclopedia-design.md. Capability: I-play/belongings.feature, VI-platform/testing.feature. Rows: OR-9860, OR-9862, OR-9863, OR-9865, OR-9999.

### DR-328 · Playtesting is design; device failures are proved on the device · 2026-12-17 · active

The iPad hang is "P0 and a beta exit blocker"; "Do not mistake testing an iPad-sized desktop viewport for testing the actual failure. Playtesting must increasingly be an exercise in game design, not repeated discovery of fundamental software defects." On 24 December, every boundary is observable: a flight recorder from input to paint. (OR-9660 awaits the owner's device record)
Source: asks/2026-12-17-ipad-hang.md; asks/2026-12-17-arch-review.md; asks/2026-12-18-arch-review.md. Capability: VI-platform/testing.feature. Rows: OR-9660, OR-9661, OR-9665.

### DR-331 · Cold play v3: no caps; a failed run is patched and run again · 2026-12-17 · active

"I'd say 'no caps' and I'd rather count any test that fails the basic elements or hits p0s/gamebreakers as a 'failed run' and immediately patch any issues from it and run it again. We need clean data here, I can't be the only one playtesting". (Runs paused on 26 December until the invariants land)
Source: asks/2026-12-17-cold-play.md. Supersedes: DR-177, DR-076. Capability: VI-platform/testing.feature. Rows: OR-9866, OR-9867.

### DR-335 · Authoring rope-works: from an entry to its line, edited and hot-reloaded · 2026-12-17 · active

"maybe ultimately the encyclopedia itself can take you to the line it's referencing so you can edit it and hot-reload (we need to think of ways to shorten the inner-loop here if we can and give me a rope-works so that I can help you help me!)". (Direction, P1)
Source: asks/2026-12-17-encyclopedia-design.md. Capability: VI-platform/author-feedback.feature. Rows: OR-9994.

### DR-336 · No pure polish while the experience is rough · 2026-12-17 · held

Formatting kyr-lang with prettier and sharper limits for `packages/` wait for a quiet time: "let's land the transformation first … I'm very hesitant to spend cycles on pure polish when the actual experience is so rough". (After package extraction)
Source: asks/2026-12-17-prettier.md. Capability: VI-platform/layers.feature. Rows: OR-9910.

### DR-340 · A failure is mended by the invariant behind it, not patched case by case · 2026-12-18 · active

"I worry we're just issuing superficial fixes … a clean run through, that may not be possible _until_ arch/trust/structure are repaired." A cold run's failure is mended by its family's invariant at the one act lifecycle, or by the one query a fact has. Cold runs pause until those land.
Source: asks/2026-12-18-structure.md; asks/2026-12-18-arch-review.md. Capability: VI-platform/testing.feature. Rows: OR-10210, OR-10211, OR-10212, OR-10213.

### DR-343 · One builder at a time, working single file · 2026-12-21 · active

"one builder at a time for now, working single file", after "four parallel builders turned main red four times in a day". Read-only work may run beside it. Every heavy run goes through heavy.sh's slots. (A kyr-lang exception is BIBLE §9.6, open)
Source: AGENTS.md (27 December) › Ways of working › Machine load (26 December; not in the asks folder). Supersedes: DR-299. Amended by DR-476.

### DR-345 · Consolidate the guidance; purge only what is captured; bankruptcy deliberately · 2026-12-21 · active

"please update things so they're consistent, especially AGENTS since every contributor looks there". Purge "pretty aggressively", "as long as it's definitively outdated and the actual info is captured _somewhere_". "We could also declare register bankruptcy … but probably good to do that very deliberately". (Bankruptcy held: BIBLE §9.13, the owner's)
Source: asks/2026-12-21-gamma-ground.md. Capability: VI-platform/docs.feature.

## Priorities and the mission

### DR-002 · Burn down before adding surface · undated · active

"Prefer work that closes a row, with its test and evidence."
Source: AGENTS.md (27 December) › Planning and the register › Burn down before adding surface.

### DR-032 · The reference game is the flagship · 2026-11-25 · active

One tiny settlement, the old woods, one persistent and deepening dungeon, "kept playable and made richer, never replaced". "Would a player willingly make a fifth expedition? Until yes, no more world content." The five-colour economy is proved on a tabletop first; failures are classed mechanical, design or editorial.
Source: AGENTS.md (27 December) › Design and experience › The reference game is the flagship (25 November). Capability: II-world/expedition-economy.feature.

### DR-050 · §6's critical path; every maturity landing deletes something · 2026-11-30 · ~~superseded~~

0 instruments; 1 the start seam; 2 incremental execution; 3 causal telling; 4 the consequence census; 5 one changed return; 6 integrity across the prepared start; 7 portability last. "Every maturity landing deletes something, and no new architecture stream opens until one closes."
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › §6 (30 November). Superseded in part by: DR-339.

### DR-052 · §2's order: boredom and economy, then content and variation, then aesthetics · 2026-12-01 · ~~superseded~~

The owner's order after play, on 1 December.
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › §2. Superseded by: DR-305.

### DR-072 · Active 1: the baseline experience repaired · 2026-12-03 · ~~superseded~~

The gold continuous to its destination; the four promoted rows filled by obligation; the act and attention lifecycle; the opening read before it goes.
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › Active, the owner's choice (3 December). Superseded by: DR-275, DR-342. Capability: I-play/gold-thread.feature, IV-experience/rows.feature. Rows: OR-7350, OR-7260, OR-7200, OR-7201.

### DR-073 · Active 2: boredom and the economy of the reference loop · 2026-12-03 · ~~superseded~~

A return that changes what the player wants and can buy; the first dungeon varied by seed; flight that costs by degrees, and companions lost alive.
Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › Active (3 December); §2. Superseded by: DR-265. Capability: II-world/expedition-economy.feature, II-world/dungeons.feature. Rows: OR-7354, OR-7353, OR-7340, OR-7341.

### DR-079 · A play server held for M25 or later · 2026-12-04 · held

A Fly play server comes once performance and memory are under control, in M25 or later. Productization (free to play, gems for cosmetics) is hypothetical and would need a services layer.
Source: asks/2026-12-04-play-server.md (archived: docs-decisions-2026-12-28). Capability: VI-platform/saves.feature. Rows: OR-7740.

### DR-118 · Packages and edge counts are off the critical path; ownership before subtraction · 2026-12-07 · active

Not on the path: package directories, clearing all wrong-way edges, a handwritten parser, Rust/Wasm, more surface forms. Subtractability comes before packages: map ownership (OR-7610) before the map cut. Package extraction follows proofs, separation is "held as a ratchet", and a package is extracted only once both worlds exercise its contract.
Source: asks/2026-12-07-maturity-path.md (archived: docs-decisions-2026-12-28); asks/2026-12-08-critical-path-review.md (archived: docs-decisions-2026-12-28); asks/2026-12-09-morning-play-and-review.md (archived: docs-decisions-2026-12-28); and 2 more. Capability: VI-platform/layers.feature; VI-platform/subtractable.feature. Rows: OR-7610, OR-7613, OR-7965.

### DR-129 · Ruthless about speculative features; architecture moves only through the reference slice · 2026-12-07 · active

"Be ruthless about speculative features. Architecture moves only through the reference slice."
Source: asks/2026-12-07-r3-brief.md (archived: docs-decisions-2026-12-28); asks/2026-12-07-maturity-path.md (archived: docs-decisions-2026-12-28).

### DR-136 · The milestone: a causal expedition loop whose next departure is wanted · 2026-12-08 · active

Prove one loop whose next expedition is wanted for a reason the last one produced. Sharpened 12 Dec ("what specifically makes expedition two different because expedition one happened?").
Source: asks/2026-12-08-critical-path-review.md (archived: docs-decisions-2026-12-28); asks/2026-12-12-tracks-and-review.md (archived: docs-decisions-2026-12-28); asks/2026-12-14-external-review.md (archived: docs-decisions-2026-12-28). Rows: OR-2053, OR-8094, OR-8133, OR-8129.

### DR-137 · The slice's P1s burned down by family before new surface or cold rounds · 2026-12-08 · active

Burn down the cold round's P1s by family: action honesty, guidance, durable truth, presentation trust. There is no new surface until they close, and no cold round before the supported P1 gate is clear (9 Dec). The owner's routes are replayed before new surface (9 and 12 Dec).
Source: asks/2026-12-08-critical-path-review.md (archived: docs-decisions-2026-12-28); asks/2026-12-09-morning-play-and-review.md (archived: docs-decisions-2026-12-28); asks/2026-12-09-critical-path-review-2.md (archived: docs-decisions-2026-12-28); and 2 more. Rows: OR-8021, OR-7976, OR-7978, OR-8024, OR-8059.

### DR-138 · The first opening made sound before openings multiply · 2026-12-08 · active

Several openings (OR-8023) wait until the single opening is causally coherent (OR-8022). On 13 Dec: "We desperately need more variation on the opening, but I'm not sure it's wise while the oubliette opening still feels this nonsensical."
Source: asks/2026-12-08-critical-path-review.md (archived: docs-decisions-2026-12-28); asks/2026-12-13-oubliette-sense.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/openings.feature. Rows: OR-8022, OR-8023, OR-8534.

### DR-145 · Beta stays performance, architecture and closure; campaign structure is direction · 2026-12-09 · active

"Please don't take this as new work for beta." Continue to prioritise beta's performance and architectural gates. The ninety-day plan is "a dependency hypothesis rather than a delivery commitment". Creative realisation is not postponed: small chosen content should press continually on the architecture. The sequence: close beta, scripts, observation, Studio, better adventures, expansion.
Source: asks/2026-12-09-campaign-structure.md (archived: docs-decisions-2026-12-28); asks/2026-12-09-campaign-structure-2.md (archived: docs-decisions-2026-12-28).

### DR-168 · The SRD migration resumed, with Orsino's orphans, by proof slices · 2026-12-09 · active

"Start picking up the SRD migration thread again and maybe also try to make a final pass to see if any orphaned Orsino content can be moved over", by proof slices, after combat's accuracy.
Source: asks/2026-12-09-living-hex.md (archived: docs-decisions-2026-12-28); asks/2026-12-10-wizard-paths.md (archived: docs-decisions-2026-12-28). Capability: I-play/fights.feature. Rows: OR-8130, OR-8129.

### DR-172 · The lead's low-hanging ideas, squeezed in · 2026-12-09 · active

"I like most of these ideas you had — feel free to try to squeeze some in": a day's reckoning at rest, the clock under a deadline, the followed aim on the resting scene, a build's change in figures, a sound for gain and loss, companions reacting, odds and cost shown in one pattern, the owner's routes as one command, a latency overlay.
Source: asks/2026-12-09-low-hanging.md (archived: docs-decisions-2026-12-28). Rows: OR-8138 to OR-8146.

### DR-214 · Held until the reference route is proved · 2026-12-12 · active

The lead's call, from reviews the owner passed on: hold the mass conversion of the corpus, Kyrie TV, Studio beyond source → edit → lint → replay, general model checking, package extraction, new surfaces, breadth without a causal hook, and (14 Dec) encyclopedia depth beyond its defects.
Source: asks/2026-12-12-tracks-and-review.md (archived: docs-decisions-2026-12-28); asks/2026-12-14-external-review.md (archived: docs-decisions-2026-12-28). Rows: OR-8571.

### DR-226 · Simplicity as the gate's measure: information architecture, interaction, economics · 2026-12-13 · active

"The core things to focus on would be simplicity; maybe this is even part of the mission gate. Not just click-counts." On 14 Dec: simplicity "refers primarily to information architecture, interaction design and economics" (five resources gating things, fatigue limiting acts a day). Counting verbs stays a prose signal.
Source: asks/2026-12-13-priest-plates-simplicity.md (archived: docs-decisions-2026-12-28); asks/2026-12-14-one-world-simplicity.md (archived: docs-decisions-2026-12-28). Capability: IV-experience/openings.feature; II-world/expedition-economy.feature. Rows: OR-8559.

### DR-232 · The corpus placement narrowed to three proving situations · 2026-12-14 · ~~superseded~~

The lead's call, on the external review: narrow OR-8125 to three discoverable proving situations in the home hex that change later play, not the whole corpus placed.
Source: asks/2026-12-14-external-review.md (archived: docs-decisions-2026-12-28). Superseded by: DR-166. Capability: II-world/adventures.feature. Rows: OR-8125.

### DR-254 · Maturity, performance and language before Cosmopolite and side designs · 2026-12-15 · ~~superseded~~

"let's focus on maturity/performance/language/sprint work if we can"; Cosmopolite only sketched. The owner pointed to unblocking the exit items (OR-23, OR-7614, OR-1138, OR-7110, OR-5201, OR-5203 …) or the language track.
Source: asks/2026-12-15-mystic-monk.md (archived: docs-decisions-2026-12-28); asks/2026-12-15-instruments-cosmopolite-hs.md (archived: docs-decisions-2026-12-28); asks/2026-12-15-tethys-paintings-readiness.md (archived: docs-decisions-2026-12-28). Superseded by: DR-342. Rows: OR-5201, OR-6503, OR-8067.

### DR-275 · r4's order from the fourth architecture review · 2026-12-17 · ~~superseded~~

The nightly floor (OR-8672); the supported entry; one per-command PlayerProjection; the typed command result; lazy activation; dependency nodes; the gold into the dungeon; one frame and four; the combat–reward–growth–return vertical; OR-8097; packages last. Not now: directory moves, a wholesale graph conversion, mass migration, encyclopedia or title surface beyond P1s, general caches.
Source: asks/2026-12-17-architecture-review-4.md (archived: docs-decisions-2026-12-28) (external review, adopted). Superseded by: DR-290. Supersedes: DR-072. Rows: OR-8672, OR-8695, OR-8696, OR-8094, OR-8097.

### DR-286 · The performance numbers: a guiding direction and a forcing function · 2026-12-18 · active

"The performance numbers are a guiding direction; ideally a forcing function for things like deferred generation under the constraints of compactification. So I'm hesitant to lose them entirely". They are not beta's exit bar: each is measured and said unmet while it is. (Exit 3's sufficiency is BIBLE §9.10, open)
Source: asks/2026-12-18-performance-direction.md (archived: docs-decisions-2026-12-28). Capability: VI-platform/startup.feature. Rows: OR-7850.

### DR-290 · The reframed order and the next maturity milestone · 2026-12-19 · ~~superseded~~

Evidence floor; command transaction; semantic closure (OR-5201, OR-5203) before the gold's walk; startup; turn cost; page contract; product loop; OR-8097; packages. Milestone: "One grounded act enters one atomic coordinator, yields one complete semantic result and one engine projection; the player can follow its gold into a dangerous dungeon…"
Source: asks/2026-12-19-architecture-reframe.md (archived: docs-decisions-2026-12-28) (external review, adopted by the lead). Superseded by: DR-300. Supersedes: DR-275. Rows: OR-8672, OR-8696, OR-8094, OR-7850, OR-8097.

### DR-295 · One opening until its beats are understood · 2026-12-19 · ~~superseded~~

"Let's keep to one until we're sure we understand what beats are needed and then can work out the variances." Every new life draws the oubliette; the other openings stay in the data, reachable by name.
Source: asks/2026-12-19-play-night.md (archived: docs-decisions-2026-12-28). Superseded by: DR-376. Supersedes: DR-043, DR-294. Capability: IV-experience/openings.feature.

### DR-300 · The order of 21 December: the hang first, then closing the contracts · 2026-12-16 · ~~superseded~~

The P0 hang; the floor; OR-9020/9021; OR-5201 and typed narration; the gold with capability-aware danger; coordinator ownership; lazy activation batched; OR-8669, OR-8133; incremental nodes; the oubliette proof; the expedition vertical; packages. Marsh variation "should not displace the reference loop or be counted as beta product maturity".
Source: asks/2026-12-16-arch-review-and-hang.md (external review, adopted). Superseded by: DR-329. Supersedes: DR-290. Rows: OR-9200, OR-9020, OR-5201, OR-8094, OR-8980.

### DR-305 · The marginal cost of creative work must fall; gamma is saturation, not story accumulation · 2026-12-16 · active

"We must emerge from Beta with a platform on which the marginal cost of creative development is substantially falling." The principles: semantic compression, subtraction by construction, the creative dividend measured, preserve-and-extend. "Gamma is to be a mission of mechanical and generative saturation, not another mission of story accumulation." This does not widen beta's exit.
Source: asks/2026-12-16-expressivity-authorability.md; asks/2026-12-17-design-threads.md. Supersedes: DR-052. Capability: VI-platform/shared-mechanisms.feature. Rows: OR-9516, OR-9211.

### DR-329 · The queue of 24 December · 2026-12-17 · ~~superseded~~

OR-9660 and OR-9661 are the P0 reliability pair; OR-9503 a blocker; OR-9547 in the third platform slot; OR-9505 after OR-9503; OR-9162, then OR-9506, in the World stream. "The project no longer needs another general architectural conception. It needs to complete the semantic chain it has already discovered".
Source: asks/2026-12-17-arch-review.md (external review, adopted). Superseded by: DR-341. Supersedes: DR-300. Rows: OR-9660, OR-9503, OR-9547, OR-9505, OR-9162.

### DR-338 · Hold new content except where defects and architecture require it · 2026-12-17 · active

The owner, tentatively: "Perhaps we've structurally or procedurally blocked ourselves from content, which may be right (to basically hold on new content or features except as dictated by fixing defects and improving architecture for the moment, since the changes needed become easier if the platform is more mature".
Source: asks/2026-12-17-encyclopedia-design.md. Rows: OR-9999.

### DR-341 · The queue of 26 December; adventure heads wait on shared installation · 2026-12-18 · active

OR-9660 from evidence; OR-10210 to OR-10213; delta and version invalidation on one family, with a lower measured baseline; the next OR-9547 family; one cold run; then gold (OR-8094) and combat (OR-8129). "Adventure heads should not be wired while they add roughly three seconds and 47 MB" until OR-9820 and OR-9821 close. (Carried into r5)
Source: asks/2026-12-18-arch-review.md (external review, adopted). Supersedes: DR-329. Capability: II-world/adventures.feature, VI-platform/incremental.feature. Rows: OR-9660, OR-10217, OR-9547, OR-9820, OR-9821.

### DR-347 · r5 is short and prepares gamma; the exit read by objective measures · 2026-12-21 · active

"I'm hoping r5 can be short and mostly just prep for gamma"; "we can't let it spin out indefinitely!!". The exit is "reframing as entirely objective measurements, but cold-play readings can be part of that"; "closing perf is also important to unlocking expressive breadth. So is maturity and architecture and language depth". (Beta's end and r5's scope are BIBLE §9.11–12, open)
Source: asks/2026-12-21-retro.md.

### DR-349 · r5 worked on the critical path alone, reported by five readings · 2026-12-21 · active

"Work the critical path in its order… Before starting anything, name the path step it advances. If it advances none, don't do it; file it, or tell me." Each day: cold-play caps with Return and Variety; the slice's P0/P1; the start in the page; the variation census; the share of landed commits on the path. "Delete as you go… Don't grow doc/." "Measure before you claim." The unlanded experiments are not merged: "not being better than what's already there".
Source: asks/2026-12-21-r5-builder-brief.md. Rows: OR-10361.

### DR-350 · The joins sealed before the story layer: ordinal, immutable result, a narrow player contract · 2026-12-21 · active

"why don't you start a few work streams and see about making progress in the foreground on derisking upcoming work?" The review passed on, adopted: the problem is "boundary-completion"; a command gets "a stable ordinal independent of `history.length`", its result finalized and "append[ed] once"; "do not postpone the public player contract until after the undertaking" (proved on Tiny and a canonless scenario); the undertaking's state stays world facts, lifted from the semantic records; OR-10361 landed "as an explicit generation-version transition", its moved seeds inspected, "rather than mass re-pinning"; the first chain read for start, heap, reachability, map and painting. Streams beside the one builder derisk and land nothing (DR-343 stands).
Source: asks/2026-12-21-arch-review-streams.md (the owner's words, and an external review adopted). Rows: OR-10361, OR-8743, OR-10210.

### DR-351 · A spec that weighs the fast gates moves to CI's lane; quarantine is for flaky specs · 2026-12-21 · active

"a single test was like 90% of the weight of `check:fast`, we should exclude/quarantine it if you think that's the right move -- casting-audit." The builder's call: a slow, deterministic spec is moved out of test/small to CI's lane with its kept time measured (test/casting-audit: about 15 s with the parse cache cold, 0.65 s warm, kept at a warm 92 ms), never quarantined; quarantine stays for flaky specs with a replacement. And "integrate `agent/srd-breadth-20261220` if you have bandwidth": landed through the gate on its own green full lane.
Source: asks/2026-12-21-srd-breadth-casting-audit.md.

### DR-352 · Helpers overnight, on debt and the gates; one lander · 2026-12-21 · active

"spin up some background helpers. Try to press overnight and close as much arch and tech debt as you can, and try to make some progress on the major gates!" DR-343 is lifted for the night: helpers build on branches of their own over disjoint files, and the lead alone lands, one at a time.
Source: asks/2026-12-21-overnight-helpers.md. Rows: OR-10373, OR-10374, OR-10361.

### DR-353 · The causes under the cold runs' failures, not another round · 2026-12-21 · active

A failed run and its immediate fixes are "an expensive loop and we also need to focus on arch/perf/content things that will actually resolve the issues they're facing in a less superficial way". Work is chosen by the structural causes the failed runs share; a round is run again to confirm a cause gone. (Sharpens DR-331 and DR-340)
Source: asks/2026-12-21-structure-over-cold-play.md. Capability: VI-platform/testing.feature.

### DR-354 · Power rated by the odds of winning; the sprints again · 2026-12-21 · active

"judge power by sum of spell effect contribution to likely-victory points": an effect's rating is what it does to the odds of winning an even fight, in log-odds, summed and checked against the whole; the SRD first where a spell departs from it. And "get back to using the sprint system": a week, a fixed list of rows, a close-out, counted by `scripts/support status`. "Land whatever goes green."
Source: asks/2026-12-21-balance-and-sprints.md. Capability: I-play/spellcasting.feature. Rows: OR-10410, OR-10411.

### DR-355 · The SRD's rules and content land; the tournament stays an experiment · 2026-12-22 · active

"land as much of the rules and content as you can -- the tournament was just a design experiment although we could adopt some of it if necessary". The breadth branch's spells, feats, weapons, Dispel Magic and rats are taken in, its edits to existing specs with them: "you can make whatever edits are needed to achieve your goals". (Settles what DR-349 left unlanded)
Source: asks/2026-12-22-land-the-rules-and-pace.md. Capability: I-play/spellcasting.feature. Rows: OR-10410.

### DR-356 · Speed won back by component: the ceremonies refocused, the parts separated by a plan · 2026-12-22 · active

"We should not be precious here, if anything we need to claw back the ability to move quickly." The pins and ratchets are to stand "around the specific components -- ie lots of pins and ratchets for the language, the interpreter, the player, the combat engine"; the whole decomposed into "a bunch of small sharp tools", but by "a careful plan". Product and platform separated "ultimately for inner-loop velocity but also enabling expressive breadth in the next phase". The language, expressivity and maturity tracks are kept in view.
Source: asks/2026-12-22-land-the-rules-and-pace.md. Capability: VI-platform/layers.feature. Rows: OR-10369, OR-10484.

### DR-357 · The process view first, then one undertaking; packages last · 2026-12-22 · active

The review passed on, adopted: keyed draws, the first chain and the frozen command are invariants now; "OR-10374 is now the most important architectural node", finished "by capability rather than import count". The runtime owns what a process is (its phase, participants, places, what it waits on, what obstructs it); the player keeps the policy (what is followed, what leads, what is gold). Then kyr-lang's contract, the one real chain typed, one undertaking (the oubliette, then a generated picayune), and only after them threads and beats, and packages. (Sharpens DR-350)
Source: asks/2026-12-22-process-views-first.md (the owner's words, and an external review adopted). Rows: OR-10374, OR-10369, OR-8707, OR-10480, OR-10481.

### DR-358 · A world built without the language: adapted from what there is, not a package · 2026-12-22 · active

"it's not clear where the world model or world assembly itself would live … maybe worth a bit of research into what architecture goals come *after* this". A world "independently constructible, queryable, inspectable and transformable without a campaign, player, renderer or necessarily a Kyr source file", relations its one authority. The builder's call: investigated beside the path, and on the evidence adapted, not extracted: what a world lacks is a change that brings an entity in (OR-10483), which stands after the runtime's contract and before the undertaking; the first real generator shapes the rest; no package of it before the others. World assembly and story assembly share the binder and its trace, no more until the undertaking exists.
Source: asks/2026-12-22-independent-world.md (the owner's words and brief, and an external review). Rows: OR-10482, OR-10483.

### DR-359 · The builder decides; the bible's thirteen open decisions taken · 2026-12-22 · active

"I agree with your recommendations but in general don't defer to me; use your best judgment." Direction-level choices are the builder's too, written down with their trade-off and reversible; what stays the owner's is what cannot be taken back or goes outward. Taken on that word:

1. **The ratchet ledger:** what stands at none is a rule and has no line; the landing writes the falls; speech and presences are only reported. The cost: a fall is held from the landing, not from the commit.
2. **The extraction gate** is DR-247's six conditions, with contract suites that name no Westernesse. The runtime's and the player's suites may be cut into folders of their own before it; no package is.
3. **The roster:** kyr-interpreter retired into kyr-lang, where it already is (DR-243 superseded); kyr-rules is gamma's, `test:combat` its beginning.
4. **The word-read census** is widened to src/campaign and src/rules (OR-9547) before "near zero" is said. Its number will rise once, by the scope alone.
5. **The installed domain** is gamma's, dormant until the undertaking stands; not retired.
6. **kyr-lang** gets no standing stream: its contract lets a helper work on it alone when one is wanted (DR-343).
7. **The count:** literal adventure words are budgeted and fall; a table's prose is counted once and reported.
8. **A fishing hut** keeps its two stand-ins by day and its land's painting otherwise; one of its own waits for the next batch of paintings (OR-10420).
9. **Set works:** two may stay whole, Book of Faces and Hessel, each still installed through the shared machinery. Every other adventure dissolves.
10. **Exit 3** is met by every target measured and said unmet, the start under a snapshot (DR-286: a direction).
11. **Beta ends on its readings,** judged at each sprint's close; no date.
12. ~~r5 is gamma's ground alone; feel takes what play finds broken, and leads the round after.~~ Superseded by DR-360.
13. **Register bankruptcy:** at the sprint's close, by the sweep's rule C, each row's text kept at the archive tag. Not before: the sprint's readings count those rows.

Source: asks/2026-12-22-best-judgment.md. Supersedes: DR-243. Capability: VI-platform/layers.feature. Rows: OR-9547, OR-10420.

### DR-360 · r5 closes the maturity gaps that hold back expressivity · 2026-12-22 · active

"I would r5's scope is closing the longstanding maturity gaps that have been hindering expressivity and higher levels of creative development". A gap is r5's if it stops an author, or makes them write TypeScript to say a thing; seven are named in r5.md, each with its row and the reading that closes it. The builder's calls on it: a thing brought into the world in play, the drawn picayune, the second chain and a role that binds a condition come forward from gamma; beats, shapes, sagas, the kernel's new forms, the packages' move and the fight as a protocol stay out. The trade-off: r5 is longer than its week, and the demo's feel waits on it, except where play finds a break in trust.
Source: asks/2026-12-22-r5-scope.md. Supersedes: DR-359's twelfth. Capability: VI-platform/layers.feature. Rows: OR-10374, OR-10480, OR-10481, OR-10482, OR-10483, OR-8707, OR-10450, OR-9547, OR-7850.

### DR-361 · A story the world draws begins by what happens · 2026-12-22 · active

A staging may say when it comes into the world (`Stage … at … when …`), and one the world draws does. The builder's call, under DR-359. The trade: the start pays for none of the drawn stories, so the library may grow; the turn that brings one in pays its join (about 150 ms, once), and until then nothing of it can be heard of from afar. A story others speak of before the company comes is staged from the start, or begins by the hearing. Taken back by leaving the `when` out.

Source: the builder, under asks/2026-12-22-best-judgment.md. Capability: VI-platform/layers.feature. Rows: OR-10481, OR-7850.

### DR-362 · Putting together what is known is the player's act · 2026-12-22 · active

A conclusion worth the pleasure of drawing is an act (`Inference … from … says …`), offered once all it rests on is known and never again; a thing plain on sight stays a rule that teaches. The builder's call, under DR-359. The trade: the row tells an attentive player that there is something to be concluded, and one who passes it by goes without; three deductions that had made themselves (the wake's lodger, the two who write, the Palazzo's heir) are so now. Taken back, each, by its rule.

Source: the owner's playtest of 25 November (OR-424); the builder, under asks/2026-12-22-best-judgment.md. Capability: I-play/talk-focus.feature. Rows: OR-424.

### DR-363 · The world made a substrate, one operation and one generator at a time · 2026-12-22 · active

The review's order is taken for OR-10482: the planner sound, the world of a narrow definition, a delta that may introduce an entity, then one real chain grown by the planner, then something made in play that lasts; the package question only once two consumers stand on the definition. "Adapt, do not extract" (DR-358) holds of the package and is no reason to leave the world tied to a whole module. The trade: OR-10483's ruling that no act alone makes an entity is reopened, for the steps that ask for one, and each step shares the lead's time with the start, the fights and the first hour's friction rather than displacing them.

Source: asks/2026-12-22-world-substrate.md. Capability: VI-platform/layers.feature. Rows: OR-10482, OR-10485, OR-10483.

### DR-364 · The character told as a story; the book's story before its effects; advantage goes round · 2026-12-22 · active

The owner's thoughts of 28 December, and the calls taken on them. The sheet's graded words are one story in place of four lists, each word judged well or ill beside the words themselves; the trade is that a word is found by reading, not by its column. Every entry and every card of the book tells the story first and then the effects, and an entry with an effect always shows it; a spell's page gives up the SRD's figures-first order for it. A relic stands on its own shelf as well as among the wonders. Techniques are to be a trail over the levels, great staves to rival the Staff of Power, and advantage to go round among the callings: read first by duels, then moved by the trail, since the strongest calling is the one that begins with most. The aim is a loop that can be felt, never an even share for all.

Source: asks/2026-12-22-sheet-encyclopedia-loops.md. Capability: I-play/sheet-kinds.feature. Rows: OR-10495, OR-10496, OR-10497, OR-10498, OR-10499.

### DR-365 · Techniques along the levels; what armour turns; a loop of five · 2026-12-22 · active

The lead's calls, each of which can be taken back. No calling begins with more than four techniques beside its guard; the rest come one or two a level. A warrior has Cleave from the first, as the SRD's fighter may, and Taunt from the second. For a day it was the other way about, since the first fights cost nothing with it; the first dungeons' rats are the SRD's dire rats now, and without it a warrior's first trips came home hurt and poor. A thief hides from the third. Orsino's figures gave way where the duels showed one choice always best: a charge is a blow that can miss, Second Wind is had once until a rest, a sweep and a gust cost one turn and not three, backstab grows with the thief as the SRD's sneak attack does, and a thief opens a fight hidden, as the SRD's rogue strikes the flat-footed. Each kind of armour turns the wound of one kind of weapon (metal a point, leather a bludgeon, cloth has no armour to shred), which is Kyrie's own and not the SRD's. The game's own fighters now take a condition that one of their techniques waits for. The trade is that every fight, forecast and kept walk moves a little; what it buys is that a player choosing a path, a weapon or a staff is choosing among real answers. The measure is loops among paths, not an even share for each calling: a warrior is still the best in a plain duel.

Source: asks/2026-12-22-sheet-encyclopedia-loops.md. Capability: I-play/fights.feature. Rows: OR-10497, OR-10498, OR-10499, OR-10520.

### DR-366 · A host's bed tends the fallen as a healer does · 2026-12-22 · active

A night taken as somebody's service, a pallet or an inn's bed, brings round whoever of the company lies senseless, with no system shock, as a healer's dressing does: the binding that fails says they need a bed or a healer, and the banner says the host can tend them. A camp, a rest or one's own kept room, with nobody to tend them, keeps the roll unless their wounds are bound. The lead's call, under DR-359. The trade: a fall near an inn costs a coin and a night, where it might have cost a life. Taken back in one line, FieldResolver's reading of who tends, with the words that promise it.

Source: the lead, under asks/2026-12-22-best-judgment.md. Capability: I-play/lodging.feature. Rows: OR-8846.

### DR-367 · A first-level body is the SRD's, and the first hour is measured against it · 2026-12-23 · active

A score's modifier is rounded down, a first-level character has the die and the modifier and never less than 1, a warrior's die is d10 and a ranger's d8, and the mage's and the cleric's spell slots are the SRD's table (the bard keeps the setting's: OR-10671). What that made deadlier is mended where it was wrong, never by a looser gate: every kind's challenge measured again, so that the budget weighs a band against the body it meets; a drawn mage puts a better score in Constitution; a wary band of beasts tests its morale at 15, a band that thinks at 10; a first-level barrow stands two zombies and not three, and a cave one spider; the ravine's spider is the cat-sized one its words describe. A thief's Backstab lands on the blind and the helpless as well as from hiding, at the SRD's +2, with no rest between (OR-10606); flanking is left out, as a duel has none and a company's thief is well served already. The builder's calls, under DR-022 and DR-359. The trade: a lone warrior loses two or three hit points and wins fewer of her first fights, and persons above first level keep the old formula until OR-10672. Taken back a part at a time: the slots in classes.json, the morale in Morale, the thief in abilities.json.

Source: the lead, under asks/2026-12-22-best-judgment.md. Capability: II-world/creatures.feature. Rows: OR-1396, OR-10654, OR-10655, OR-10606, OR-10670, OR-10671, OR-10672.

### DR-368 · Cash the architecture out: denser hex, second expedition, two capabilities, then the planner's building · 2026-12-23 · active

The review's order is taken. The seven gaps stand closed unless the confirming run, still on 4 January, finds one open. What a player meets comes first: adventures in the hex, and a second expedition worth making; then the start, one performance lane at a time and no broad campaign. Two of the expressivity probes' gaps are built next and no third is begun: a thing's state changing what it does, then speech with terms and authority, each proved in a situation a first hour reaches. Then one building drawn by the planner gains a room in play. The player contract is finished only where one of these is made simpler by it; packages, a general query engine and an entity store wait for two consumers or a measured bottleneck. The trade: participant sets, compounds, terrain and the laws of places wait, and so does OR-10376.

Source: asks/2026-12-23-arch-review-payoff.md. Capability: VI-platform/layers.feature. Rows: OR-8125, OR-7850, OR-10601, OR-10604, OR-10641.

### DR-369 · An Atlas indicator says one thing: press this, and something of this kind comes · 2026-12-23 · active

An indicator is a promise about a press, true of what the act does, and never a description of the world. It says that
there is something and of what kind; the row's words say how far off, how likely, and what the company knows of it. So:

- each kind is declared once, in the setting's Atlas, with the consequences that keep it, and every reader asks that;
- a mark says whether it is kept now, inside the row, or toward somewhere, as its witness does, and is checked as that;
- a thing that would answer with nothing more bears no mark, however strange it is;
- exploration means one thing, a way toward somewhere not yet been; what is only led for a look bears nothing;
- why a row is led and what it promises are two things, and the first stops deciding the second;
- gold is not a kind of thing found but the player's own aim, and is held by the gold's own contract (DR-010).

The colours and their look stay as they are. No new look is given to "may", "inside" or "toward" unless a cold player is
shown to misread them. The trade: a mark goes on telling the player that something is there when the company could only
guess, said openly as the Atlas's courtesy and counted apart, for hiding it would hide most of what there is to ask.

Source: asks/2026-12-23-atlas-ontology.md. Capability: IV-experience/atlas.feature. Rows: OR-10740, OR-10741, OR-10742, OR-10743, OR-10744, OR-8305, OR-2431, OR-1134.

### DR-370 · A house of the company's own grows by what stands · 2026-12-23 · active

Once the loft is the company's, its keeper will have a still-room built on for forty coin or a cellar dug for twenty-five, a day's work each; the still-room has a healing draught ready each week and the cellar six days' food, found on going in. So the first expedition's coin buys something that a second is the better for. What a house takes, and where, is said by kinds of room (what each brings, needs and takes), and a new kind is a few lines of data. The lead's calls, under DR-359. The trade: the coin might have gone on arms, and the weekly draught makes a long life a little safer; the prices are set above what a week's yield would cost at the counter, so that it pays from the third week. Walls, storeys and stairs are not things in the world yet, and nothing is drawn of a house but what it is built against. Taken back by its file, data/rules/houses.kyr, and the three lines of the loft that name it.

Source: asks/2026-12-23-arch-review-payoff.md; the lead, under asks/2026-12-22-best-judgment.md. Capability: VI-platform/layers.feature. Rows: OR-10641.

### DR-371 · Made when it is needed, and given back when it is done with · 2026-12-23 · active

An install makes only what the code reads as it loads: the generated tables, the encyclopedia's names and the page's copy of `data/`, in one process and about three seconds where ten had taken sixteen. A report (the handbooks, the lookbook, the feature map, the SRD and Orsino readings, the doc inventory) is made by `bun scripts/reports.ts` when someone asks, or by the reader that finds none. The parse cache is shared among worktrees by hard links, its two newest editions alone, and a tree keeps three. An idle worktree is given back by `scripts/machine/sweep.py`, its commits and any edits left in it kept on a branch. The machine is held under 50 GB where it can be. The lead's calls, under DR-359. The trade: a report found in a tree can be older than the tree, since only its absence makes it again; ask for it by name for a current one.

Source: asks/2026-12-23-bootstrap-disk.md. Capability: VI-platform/layers.feature. Rows: OR-7780.

### DR-372 · Close m22 first; the first hex's ideas are filed, its two defects mended · 2026-12-23 · active

The owner's playtest of 28 December asks for much of the first hex (varied openings, more pages about the character, service icons, a dungeon that means something, a countryside to wander, the hex seen at once from the start) and says to "stay laser-focused on closing m22 if we can". So the two defects it names are mended now, and the ideas are added to the rows that already asked for them, one new. None is made a condition of the exit; a wander in the first hex that finds something (OR-8560) bears most on §11.4. The builder's calls on the mends (firsthex-1228), under DR-359. A way both of whose ends the company has been to is known along its whole length, whichever way it went between them. A danger far off that holds an aim's end is told as hearsay before the gold will lead to it, for a company of any size; what is nearer leads, and with nothing nearer left its way is led in no gold, the danger said beside it. The map still goes there by the player's own choice. The trade: a new life has fewer far aims gold, and hears that a place is held before it has seen it. Taken back by AimAside.far.

Source: asks/2026-12-23-first-hex.md. Capability: I-play/wayfinding.feature; I-play/gold-thread.feature. Rows: OR-10760, OR-10761, OR-10762, OR-8128, OR-8560, OR-8633, OR-7750, OR-9911.

### DR-373 · No question word stands as an object · 2026-12-04 · active

"[...] using a question word as 'quasi-indirect' direct object which I'd like to forbid from all human facing writing in the project, docs or adventure or comment or anything else". Name the thing: "Deem rolls dice and works out expressions", never "Deem generates what no one wrote by hand". It had been held for the rows of a menu alone. New writing keeps it; the old is mended as it is touched.

Source: asks/2026-12-23-found-in-transcripts.md. Capability: IV-experience/narration.feature.

### DR-374 · A sprint cut from beta's unmet exit conditions, several streams at once · 2026-12-23 · active

"fill up a sprint, get several workstreams going, do our best to close out beta cleanly". The sprint's rows are BRIEF.md §11's conditions not yet met, and a row that closes none of them waits: responsive play and its defects (1, 3), conversation (4), an adventure entered by a life that follows the page (1), and blind play until three runs in a row pass and score above 60 (4, 7; OR-9867). The lead's calls, each of which can be taken back: blind play begins at the sprint's open and not at its close, since the last ten runs failed and one run on the last day would leave no time to act on it (DR-353 stands in what is mended: the cause a family of failures shares, never the case); helpers build side by side and the lead alone lands (DR-352); no architecture is opened that no unmet condition waits on, so OR-10602, OR-10785 and the planner's building wait.

Source: asks/2026-12-23-close-beta.md. Capability: VI-platform/testing.feature. Rows: OR-7614, OR-5350, OR-23, OR-1138, OR-9665, OR-9660, OR-8125, OR-149, OR-9867.

### DR-375 · A fight is fought on once the company has made its opening choice · 2026-12-16 · active

The owner's B03 (21 December): "After a meaningful opening decision, commit to letting a fight play out. Autoplay respects exactly the same mechanics, dangers and resource expenditures as manual combat and can interrupt at consequential changes." The lead's call, after both blind runs of 28 December gave a press to every swing: "Fight on, until something changes" stands beside the blow from the company's first act, for the page and the runner by one rule (FightPace), and stops where PressOn has stopped since 25 November: one of the company down or badly hurt, a killing blow possible, a foe come or running, blows that barely bite. One turn left to a fighter's own tactics moves under Other. The trade-off: a player can now pass over most of a fight's choices, as OR-8025's larger design will have to weigh. It can be taken back by offering it again only of a fight as good as won.

Source: asks/2026-12-16-archaeology.md. Capability: I-play/fights.feature. Rows: OR-10893, OR-8025.

### DR-376 · Defects to zero P0 and P1; the oubliette is a perk's opening, no longer every life's · 2026-12-23 · active

"open up a workstream on defects and try to get to zero p0/p1 as rapidly as possible"; "Get rid of oubliette opening (ideally: it stays but is gated by perks)"; "Less wandering/circularity in general". The lead's calls, each of which can be taken back. The P0 and P1 defects no stream held get a builder of their own, and each is played before it is mended, since many were filed two weeks ago and may be gone. A new life begins where its origin begins, in the first town, with its errand and an adventure within a short walk; the oubliette is drawn only for a life that takes the perk that means it. That a life opens in debt stays ruled out (DR-092). Explore as a lottery takes the first builder free, and decomposition (DR-344) the next. The five colours as an economy, fatigue as a budget and a shape drawn by Deem wait for gamma, as no unmet condition of beta waits on them. The trade: the oubliette is the most worked quarter of an hour in the game, and a life begun in the town must be as clear in its first five minutes before this is landed.

Source: asks/2026-12-23-defects-openings-loops.md. Supersedes: DR-295; DR-092 in part (every life constrained). Capability: IV-experience/openings.feature, VI-platform/testing.feature. Rows: OR-10895, OR-10896, OR-8560, OR-8736, OR-1200, OR-9211.

### DR-377 · The hero is shown on a page composed as a talk is; what is changed about them is the backstage's · 2026-12-23 · active

"if we _reuse_ the basic composition from conversation … big left-3/4 portrait of the hero, then almost all details on the right, but again -- stripped down, just the core"; "inventory management doesn't belong there"; "reconceive the backstage around 'reconfiguration' and have a nice presentation or 'display' version of the character". The lead's calls, each of which can be taken back: one component draws the hero in creation's last page and in the Book, from the engine's own sheet; the six attributes are one histogram, in a palette of their own that is the Atlas's nowhere and never on a word (DR-035); the fuller sheet stays whole behind one row until reconfiguration is designed. The trade: the Book's character page takes one press more to reach its slots and its kit. Built 28 December: the life shown at setting out is the very one that sets out (test/set-out-ready), carried with the step before so that the page opens filled; what is hovered or touched is said in one line kept under the histogram, so nothing floats; C and I still go straight to the sheet.

Source: asks/2026-12-23-hero-page.md. Capability: IV-experience/creation.feature, I-play/companions.feature, I-play/sheet-kinds.feature. Rows: OR-8633, OR-9686, OR-1977, OR-8189.

### DR-378 · A fight opens on a threshold of two, turns its page across, and is tried in active time · 2026-12-23 · active

"the right menu action list becomes very simple: Engage vs Flee"; "The entire page 'slides' to the left, signalling combat has begun … your enemies on the right"; "We really should experiment with 'active time' combat where your party takes their own actions … _party-wide commands_". The lead's calls, each of which can be taken back: the threshold holds Engage and Flee, and a third or fourth row only where a perk or the foes themselves give it; the page turns once, still where motion is unwanted; active time is read first in fights nobody plays, whether an order to the whole company changes who wins and at what cost, before a page shows a clock. The trade: the fight page is made again before the rules under it are settled, so the threshold and the turn must hold for either. It takes DR-225's timer further and stays within DR-140's clarity. Built 28 December, the threshold and the turned page: the rows are a level of the fight's own question (FightHand), asked until one of the company has acted, so a foe quicker than they are has struck first and it is said there; the reckoning read at the threshold is not said again beside the orders; T, the fight gone on with, engages and strikes nothing. A fight costs one press more, and none where there is no way out to choose. On a phone the page comes across and stays upright, foes over orders, as before. The Spectrum walks a fight's sections in its own way (OR-2414) and does not ask the threshold yet.

Source: asks/2026-12-23-fight-threshold-active-time.md. Capability: I-play/fights.feature, III-simulation/party-tactics.feature. Rows: OR-10899, OR-10930, OR-8489, OR-8025, OR-7954, OR-7955.

### DR-379 · Sitters painted for the talk page come first for whom they fit; the books' pictures are made into plates · 2026-12-23 · active

"I did add a number of portraits for NPCS as `assets/sittings` and some possible incidental illustrations for the encyclopedia at `assets/illustrations` (we'll probably want to process those to align with the encyclopedia's look and feel)". The lead's calls, each of which can be taken back: a sitter is chosen by calling, sex and age, before the old masters and never against what is said of the person, and no two people of one town share one; an illustration is made into a plate on the books' parchment by a script, the original kept as it came, and stands once, at the chapter it belongs to, never as decoration between entries. The trade: the talk page gains one hand and one distance where a sitter fits, and beside an old master the difference shows. Since the fifty-one of 27 December: a child who sat is given only to somebody whose words say a number within the years the painting shows, never to one whose years are not said; and a sitter is a likeness for whoever the game draws, never the legend its file is named for, so that a crown, a knight's badge or a princess's dress sits only for those they would be true of. It follows DR-038 (portraits by calling) and DR-221 (the books are parchment).

Source: asks/2026-12-23-sittings-illustrations.md; asks/2026-12-27-fifty-one-sittings.md. Capability: IV-experience/paintings.feature, IV-experience/visual-atlas.feature. Rows: OR-10940, OR-10941.

### DR-380 · The middle map and the shapes it draws are one long branch · 2026-12-23 · active

"maybe we should have a subagent on long-horizon tasks like building out the middle/meso hex map and topological generation since they sort of have to land together and will change lots of things". The lead's calls, each of which can be taken back: one builder keeps one branch until it is whole, brought level with main every day; what changes nothing a player sees (the graph read from today's places, and checked against them) lands early and alone; the shape is drawn by Deem and only then given positions, so that no author and no table writes a coordinate (DR-315); the hex is the world map zoomed in and no second map (DR-313). The trade: a long branch meets more conflicts, and until it lands the first hex keeps the shape it has.

Source: asks/2026-12-23-long-horizon.md. Capability: II-world/country.feature, II-world/dungeons.feature, I-play/wayfinding.feature. Rows: OR-10896, OR-7960, OR-7961, OR-8128, OR-4012.

### DR-381 · The five colours' loops are tried headless, Explore first · 2026-12-23 · active

"Maybe the five-resource economy loops are another one to try." The lead's calls, each of which can be taken back: a loop is a thing gone out for, spent on something wanted, and gone out for again, and it is read over a week of lives nobody plays before a page shows a new number; Explore as a lottery (DR-167) is the first loop, since beta wants it for itself; no sixth resource, and none of the five made a second coin. The trade: the economy may be read and not adopted. It takes DR-084 from held to tried, within DR-265's reduction.

Explore's own calls (28 December, loops-1228), each of which can be taken back: what a wild holds is dealt as a deck ordered by the country's seed, not rolled, so that no try is a blank and the same country is the same to every life in it; it costs an hour of daylight, no fatigue while the rules have none; it lands the company at the place found; a danger comes only on a company unhurt and past its first level or not alone; it stands third on the green's page, after the aim and the service; a place out of doors once been to is among the town's walks; whoever comes on the company, by its exploring or on their own rounds, leads the page that brings them; and one rule brings every rover of a country, each one's words a fact of its own (roving.kyrt), where each had had a rule.

The week's own calls (28 December, loops2-1228), each of which can be taken back: the reading is said and holds nothing (`bun scripts/five-loops.ts`); of the five the herbs close first, being the only one that grows, grows back and lies an hour from the town; the one who knows herbs asks for them unasked, from the morning after the first descent, since a question for it among a dozen others was put by nobody, and since asked for the same evening it turned lives round at the stair's foot and stood before the board's pay; the two things they ask a newcomer (what brings you; what do you carry) lapse once the company has been below; a bunch is a draught and costs no coin, so that healing is not shut by a price; only what the company picked on the ride will do, or the dealer's own dried bunches would undercut the draught on the same shelf; and it is an aim only while no such draught is carried, by daylight, in the town and its woods and never below, so that it is asked for when wanted, never piles up as a duty, and calls nobody out of the deep; where another aim is being followed it stands behind it. The trade: one more thing is led by daylight, on a morning when no draught is carried, before the board's work; and what is picked is healing herbs in the pack, one kind, where the first bunch had been a stand of woundwort by name. Meat, rumours and ancient coins are read and left as they are (OR-11054 to OR-11056).

Source: asks/2026-12-23-long-horizon.md. Capability: II-world/expedition-economy.feature. Rows: OR-8560, OR-8126, OR-1200, OR-7715, OR-8737, OR-11050, OR-11051, OR-11054, OR-11055, OR-11056, OR-11057.

### DR-382 · The hamburger unfolds a thin aside of the party, and the word Game goes · 2026-12-23 · active

"The 'Game [hamburger]' at the top of every page is immersion breaking and needs to go away. I know I've asked for this before"; "a hamburger that activates a thin aside (phone-width; on desktop you can leave it up as a separate viewport)"; "HUD-style information about your party, it could bear the book link, which leaves only diamond for lenses and nav utils"; "it doesn't change or pause the game"; "a big circular image of some kind [to] ground it compositionally". The lead's calls, which can be taken back: built now and at P1, having been ruled on twice and not built; an engine page drawn beside the scene, the same in every client; on a wide screen the scene keeps its place beside it and it may be left open, on a phone it covers the page's width; Yourself goes into it with the book, and the rail keeps the diamond, which fades unused, and the marks for finding the way. Options, a new life and saving stand at its foot.
As built (28 December), each a call that can be taken back: the aside is 360 px, and stands beside the scene where 880 are left to it, else it covers the window, a tablet's too; Escape unfolds it at rest, as it had opened the game's page, which is gone with its Continue; the health is the ring about each likeness, in the neutral ink; the light is said only where it bears on anything; the mark bears a plain pip where the book holds news or Yourself an opportunity, whose colour is on the row alone; before play it holds the game's rows and nothing else; the crystal ball stays among them, two presses from any page.
Later, by scale: "nav eventually just becomes unified with scrolling in/out", the scene, the hex, the hexes about and the region as one map scrolled through, the same acts on the map and in the menu; then the rail's ways go too. The middle map (DR-380) is its next piece.
Source: asks/2026-12-23-playtest-you-and-aside.md. Adds to: DR-273, DR-317, DR-313. Capability: IV-experience/rows.feature, I-play/wayfinding.feature. Rows: OR-8668, OR-10939, OR-9217.

### DR-383 · The one who plays is always "you", by the structure of the telling · 2026-12-23 · active

"I want to semantically structure almost all non-dialogical output and put it through a normalizer so the protag is always 'you'", after "Sibyl takes your sister's cloak pin". The lead's calls, which can be taken back: what is told outside speech is made of who acts, what they do, to whom and whose things they are, and one place in the engine words it, "you" and "your" for the one who plays, in company as alone; finished sentences are no longer turned by a list of verbs once a family of tellings has moved over, and a count of the tellings still turned that way only falls. Speech in quotation marks is left as it is said. Built 28 December for every telling (OR-10936): a mark stands where the one who plays does, by their id, and one place words it; a name is never looked for in finished words; what is yours is "your" whoever of the company takes it ("Bran takes your shortbow"); the words of rows followed the same day (OR-10997: the player's own act leaves them out, alone or in company, a companion's names them, a thing had back is "Take it from Gareth"; ids and commands unmoved), and the fight's tallies (OR-10998: the order, whose turn, the arrow and the cost say "you"; a card keeps its name). From the same play: "Still no perks page during creation" (the step is built and this world offers it none: it is offered, last; built 28 December, asked after the name in every country, the reference game's empty list of 28 November taken back); the spell page "should be only an option if you want to customize" (a mage sets out with a good set, and choosing is a row on the character's page, in the frame's own rows, never a modal: built 28 December, the set one spell to attack with, one to defend with and one for outside a fight, one at least of the life's own art, for every school and god); "Fights are dull" (filed: the threshold changes the page and not the choices).
Source: asks/2026-12-23-playtest-you-and-aside.md. Capability: IV-experience/narration.feature, IV-experience/creation.feature, I-play/fights.feature. Rows: OR-10936, OR-153, OR-10937, OR-10938, OR-10997, OR-10998.

### DR-384 · The crossing proves the offer and the second authoring; the stolen writing proves the language · 2026-12-23 · active

A review the owner passed on "if it changes our sequencing at all", with "run only 5-6 agents overnight". The lead's calls, which can be taken back: helpers are held to five or six; the sprint's exit blockers keep their place, and after them, in order, the offer carried from its row to its receipt (OR-8750, first slice of OR-10785, with OR-10747: reading the grant or paying the toll changes what the crossing offers, an earlier offer is refused with its reason, and page and terminal submit the same act); a second placement of the crossing, cast from people already in that world, its cost counted as native code touched, private control facts removed and time from edit to passing proof (OR-7956, OR-9515, OR-8870); then the stolen writing (OR-2334) in three steps, its custody and cause (OR-11005), one binding across two situations paid once (OR-2220), one claim corrected by evidence (OR-2331). Rights, agency and participation (OR-2332, OR-2333, OR-10602) wait on a story that needs them. No more freestanding construction demos: a package decision waits on two real consumers of one placement operation (OR-11006).
Source: asks/2026-12-23-crossing-and-stolen-writing.md. Adds to: DR-368, DR-352. Capability: VI-platform/layers.feature, VI-platform/incremental.feature, II-world/adventures.feature, II-world/dungeons.feature. Rows: OR-8750, OR-10785, OR-10747, OR-8471, OR-8870, OR-2334, OR-11005, OR-11006.

### DR-385 · What a receipt is for: subtraction, refusal and schedule independence are proved inside the crossing · 2026-12-24 · active

Two reviews the owner passed on "if it helps our sequencing". They keep DR-384's order, and say what fell out of it: what comes after a receipt. The lead's calls, which can be taken back. First, beta's evidence: each led life of the adventure census says at which step it failed (a lead found, chosen, its way in come to, the adventure entered), and the next work on wayfinding is the first step that fails, no other. Then the crossing carries, beside the offer and its receipt, a first case each of three rows that stood with none: OR-2055 (one way not offered is told apart as withheld by a rule, unknown to the player, passed over by the page, or stale when sent), OR-2056 (the civic vote with one optional instrument left out has no control of it, no computation and no dependency), and OR-2052 (the same commands cold and warm, inspected and not, in the background and before the page, come to the same offers, receipts, digest and next draw; and work begun for one game never publishes into the next). OR-2052's is taken first, with the start's work in the background, since that work grows now. The second crossing is also read by its author: a row's source opened, a condition changed, the walk replayed to that point (OR-8136's smallest case). The stolen writing's later readers read committed history alone, and its one event away from the company is the keeper moving the writing once (OR-9823, OR-2333's first case). The memory lane (OR-9665) answers for OR-2050's map of what is kept and until when. Not taken up: rights, chronicles (OR-2332, OR-2354) and one transition model for Effect and Change (OR-1205, OR-1331, OR-9878) until a story or the custody slice asks for them. The trade: the crossing is a longer slice, and nothing of it starts before the sprint's exit rows have landed.
Source: asks/2026-12-24-receipts-and-subtraction.md. Adds to: DR-384, DR-368. Capability: VI-platform/layers.feature, VI-platform/testing.feature, VI-platform/incremental.feature. Rows: OR-2050, OR-2052, OR-2055, OR-2056, OR-8125, OR-8136, OR-8471, OR-8750, OR-9823.

### DR-386 · A foe's heavy blow is the house's own rule, and a fight easily won is told in a line · 2026-12-23 · active, in part (DR-564)

"Fights are dull." The lead's calls, which can be taken back. **The heavy blow** is a rule of our own beside the SRD, whose nearest are total defense and the concentration a blow breaks. A foe draws back as a round opens and the blow lands as the next opens, so that each of the company has one turn between; one of a band at a time, in turn. A guard by the one it is aimed at turns it whole and leaves the striker open until the round ends; an act that takes a quarter of the striker's strength, or costs it its turn, breaks it; left alone, it lands whole. A guard is ready again in two turns, where it had been four. Each kind has its blow by data. Of the kinds built to the SRD's own numbers the barrow's ghoul, the king's mummy and the long centipede have none; the dead of the mound and the fire beetle keep theirs, since the first hours meet them. Rats and bats have none. The answers and their odds stand on their rows among the four, on that turn alone. It had been drawn as a guard that takes half: measured so, the choice changed little, since at first level any plain hit takes a quarter.
**An easily won fight that comes at you** is fought through from its first moment and told in a line where you stand, its costs said and the world's state written, as one you begin already was; it is handed back if it turns.
**As measured** (scripts/fight-study.ts, s0's deep, 16 trials a band): the best play and the plain blow end a hard fight differently in 41% of fights, from 21%, and a grave one in 52%, from 33%. The best play on other dice differs from itself in 48% and 69%, so that luck still decides more than the choice, and the bar set for it is missed (OR-11030).
**The trade:** whoever answers wins more of the middling fights with one foe, and whoever only strikes loses more. A lone warrior of the first level wins 98% of fights with one revenant by answering, from 70%, and 52% by striking alone, from 57%. In hard and grave fights the plain blow wins 35%, from 55%; the same reading counts more bands as grave than it had.
Source: asks/2026-12-23-playtest-you-and-aside.md. Adds to: DR-383, DR-022, DR-267. Capability: I-play/fights.feature. Rows: OR-3304, OR-10938, OR-11030, OR-11031.

### DR-387 · One decision of where the player should go: the route's answer first, then what was led, then a rest settled · 2026-12-24 · active

A review the owner passed on of the three hottest centres (Glance, AimContinuity, Campaign). The lead's calls, which can be taken back. Its order is taken: first OR-8751's slice, one reading of a route with a known danger on it (a first leg open, the first leg of a clear way round, or what stands in the way, with its passage and the source of its warning), asked by the aim, the retreat and the way to a light, and settled before any row is gilded; the policy is OR-11001's, a clear way round is used, and a danger that is the only way out stays open and is explained, never gold for that alone. Then Glance's memory of what it led: a reading of the page changes nothing, and what was led is recorded only where a page is shown (OR-2052's first case in the glance). Then one interrupted rest settled by values in Campaign, a slice of OR-8671 and wanted before OR-11005. Each cut is judged by the questions its callers stop asking, never by the size of a file. The trade: the route's slice waits for the openings and the adventure branches, which are changing the same files; the memory of what was led does not, and is taken at once.
Source: asks/2026-12-24-glance-aim-campaign.md. Adds to: DR-385, DR-368. Capability: VI-platform/incremental.feature, VI-platform/testing.feature, I-play/gold-thread.feature. Rows: OR-8751, OR-2052, OR-2055, OR-8671, OR-10281, OR-11005.

### DR-388 · Performance: stop whole classes of work; the act now, one outlying site after the country's branches land · 2026-12-24 · active

A review the owner passed on "if we want to start a workstream there". The lead's calls, which can be taken back. Begun at once: the act's own share of a decision (OR-10286, with OR-10802's legs), one costly family of rules or plans stopped by what it reads, counted before it is timed, and held to the fresh pass. Next, once the openings, the middle map and the adventure branches have landed, since all three change how a country is drawn: one outlying site or settlement held back through the first act (OR-8490), its identity, ways and any fact a rumour or a price needs kept early, and its files, declarations, creatures and facts not made at all until it is neared; read on the same seeds at the first frame, the press at once, the first approach and an ordinary turn, so that work moved is not called work saved (OR-9363 had brought the frame forward and made the press slower). After it, the country written twice for its texts (OR-10800), and what a kept country still rebuilds (OR-10491). Preparing may be dropped at any time; installing, the clock and what is published belong to a command. The three starts (prepared, kept country, cold) are read apart. The trade: a sixth helper through the sprint, on ground no other branch holds; beta's exit rows keep the first claim on landings.
Source: asks/2026-12-24-perf-defer-the-country.md. Adds to: DR-015, DR-286. Capability: VI-platform/startup.feature, VI-platform/incremental.feature. Rows: OR-8490, OR-10286, OR-10491, OR-10800, OR-10802, OR-9363.

### DR-389 · Portraits stand in the place; the page is one resting scene; challenge comes from the SRD's own numbers · 2026-12-24 · active

"Don't let this interrupt your sequencing! But just some things to think about." The lead's calls, which can be taken back. **Portraits:** each sitter painted for the talk page is cut out of the black and stands in the painting of the place they are met in, in the light of its hour; on a phone the face stays at the head of the glass while what is said goes by. No edge is a step: "jagged/gross doesn't meet the aesthetic bar". The talk keeps a page of its own while its words need the dark (OR-506); doing without one waits until that has been played. **The one scene:** a thing is taken in one press and has no page of its own where it holds one act; the aside holds the company, the aim and the ways to the game's pages, and no act; hit points are said once, by a lime ring that is not the Atlas's green; the hamburger bears no mark. Then the compass and the map go into the aside, and the character's page is parted by what each is for: the character to be read, gear, growth, cards. **Fights:** 120 lives drawn and fourteen early bands fought over by each calling (28 December). A life's scores do come out at the elite array's total (27 points of point-buy, against 25), a commoner's as good as a hero's; but the warrior's ease is the Toughness trait (armour class and a tenth off all harm, where the SRD gives three hit points), and the first dungeons' foes are mostly weaker than the SRD's. So Toughness, the lizardfolk's armour and the foes' own numbers go to the SRD first, no ruling wanted (DR-022); scores are left, since cutting them moves a warrior less than Toughness does and falls hardest on the thief and the mage, who already lose most fights alone.
Source: asks/2026-12-24-playtest-fights-pages.md; asks/2026-12-24-world-opens-in-microseconds.md. Adds to: DR-210, DR-301, DR-379, DR-382. Capability: IV-experience/paintings.feature, IV-experience/creation.feature, I-play/fights.feature. Rows: OR-8556, OR-8557, OR-11015, OR-11016, OR-11017, OR-11018, OR-11090, OR-11091, OR-8049, OR-10320, OR-10321, OR-10323, OR-10327.

### DR-390 · The oubliette made good before it is made a shape · 2026-12-24 · active

"In general we should _perfect_ things like the oubliette before abstracting and turning them into perk-based story-shapes that we can socket other rolls/generative things into … let's make sure it actually hits the meaningful dramatic beats first before uplifting it into a blessed story shape." Morrow is a person met early, with a portrait and a talk of his own, who wants something of the player and is answered later by what was said; the mill is a place with a loop, a drop, a way the player opens and something about in it to be kept clear of; its troubles bear on each other and may be taken in either order; and each of the page's colours is first met there on a row that means it. One written place and one cast until it plays well; no slots, tables or shape until then. The rule is general: a situation is lifted into a shape only after one written instance of it has been played and found good. The trade: the perk stays the only way into it while it is rebuilt, and what is cut from the present script is not kept as a variant.
Source: asks/2026-12-24-perfect-the-oubliette.md. Adds to: DR-376, DR-374. Capability: IV-experience/openings.feature. Rows: OR-11019, OR-7922, OR-8801.

### DR-391 · A world is opened before it is built; the outlying site is held back where it would be written · 2026-12-24 · active

A review the owner passed on, "maybe useful for us". It sharpens DR-388's next step and does not move it. The lead's calls, which can be taken back. Opening a world fixes its seed, its versions, what is shared and the commitments that stand from the first visit; a place not yet neared is a recipe under its own stable name. So OR-8490's one site is held back at the writer, not at the installing: no file, no creature and no fact of its inside is made at the first frame or at a first press made at once. A question asked of a place not yet built is told that it is not built, never that nobody is there, and what a rumour, a road or a price needs of it is said early. Proved by the same offers, consequences and later draws as a life begun with it whole, through entry and a save taken up; then by ten times as many such recipes adding next to nothing to the start. World open, first frame, a press at once and the first approach are read apart; microseconds are the kernel's measure of the first, and the product's targets stay the frame and the press. The trade: a question that truly crosses the country must say so and pay for it.
Source: asks/2026-12-24-world-opens-in-microseconds.md. Adds to: DR-388. Capability: VI-platform/startup.feature, VI-platform/testing.feature. Rows: OR-8490, OR-2052, OR-11006, OR-9363.

### DR-392 · Westernesse TV is staged as the talk page is, from a life lived by someone who asks · 2026-12-24 · active

"It might also be interesting to try another round of westernesse tv with the more unified compositional approach." The lead's calls, which can be taken back. **The stage:** the place's painting full frame, out of focus behind whoever speaks; a cut-out sitter stands in it, and whoever they speak with stays across from them in less light; an old master's sitter is lit out of the same dark, their own wall gone before the picture ends. The words are the game's, in the game's type. **The life:** played by the engine's lead, but stopping to ask whoever is met (`--curious`), since a life that only follows the lead speaks seven lines in ninety-four. **What is told of a place** is in the script now: it had been left out, and with it every opening. A cook had been drawn as a bacchante half out of her dress; that painting is cast for no one the game makes. Still wanting: every painted person cut out as the sitters are (OR-11015), and a voice better than the browser's.
Source: asks/2026-12-24-westernesse-tv-again.md. Adds to: DR-389, DR-112. Capability: IV-experience/narration.feature. Rows: OR-8137, OR-11015, OR-7815.

### DR-393 · Westernesse TV plays in the game itself, from the title and from a set in Tethys · 2026-12-24 · active

"Maybe there could be a little TV button on the title page that starts up the TV … ie Westernesse is a show in the tethys universe (or an actual historical account!)". The lead's calls, which can be taken back. **One stage:** the engine folds an episode's script into moments (who stands in the place, who is silent, the words, how long they are left), and both clients draw them, the painted page and the Spectrum; the file that played by itself is gone. **The title:** a small set at the head of its corner marks, no third row. **The marks while it plays:** held or going on, read aloud or not, turned off; reading aloud is off until asked for, and remembered. A press on the picture or an arrow goes on. **In Tethys:** a set over the Gilded Comet's bar; watching it takes half an hour and is kept as a fact, so the barkeep can be asked whether Westernesse was ever real (he holds it is the first landing's own record; the studio's lawyers hold otherwise), and the Gloriana's last hail has the episode playing faintly behind it. An act puts an episode on by the fact it writes, so any world may have a set.
Source: asks/2026-12-24-westernesse-on-tethys-tv.md. Adds to: DR-392, DR-026. Capability: IV-experience/title.feature, IV-experience/narration.feature. Rows: OR-11092, OR-11093.

### DR-394 · A perk for each trait of the persona, and a trait for each archetype · 2026-12-24 · active

"It would be interesting to give a perk for each personality trait in the big eco matrix -- it would be a lot but very direct and would help differentiation at least a bit maybe. We could also have traits for the archetypes." The lead's calls, which can be taken back. The twenty-six traits are drawn for everyone already and shown on the character's page, and no perk reads them. **Offered by who someone is:** a trait's perk is offered only to one whose own word stands in its upper half, so a life is offered about half of them and no two lives the same half; the offer says the word it comes from ("because you are incisive"). **What each gives is something done,** not a small bonus alone: a kind of row, a thing noticed, a way of paying or of being answered, each on what the rules already hold; one that can only add to a roll waits for its seam and is said to wait. **The archetypes:** the sixteen roles, by the four temperaments, each one standing trait held from the start, drawn with the person and readable in the people met as well as in the player's own. Twenty-six first, then the sixteen.
Source: asks/2026-12-24-perk-for-each-trait.md. Adds to: DR-182. Capability: I-play/perks-unlock.feature. Rows: OR-11094, OR-11095, OR-11024 to OR-11029, OR-7422, OR-7330.

### DR-395 · A content push, read by what a life meets · 2026-12-24 · active

"More POIs, more combat, more things to do, more items, more spells. Just multiply and see where the pressure lines are before gamma"; and "It's no use if we add a bunch of things to the game that don't actually end up encountered in play, or spells that's don't matter or else can't be used correctly, eg in the overworld (_knock_ etc)". The lead's calls, which can be taken back. **The pipeline first, by participation** (DR-324): its stages end at what a life could come by; one is added after it, **met**, read over lives led by the page alone (scripts/census/met.ts), and nothing counts as added until led lives meet it. **What the first reading says** (thirteen lives, up to a hundred moves each): more than half of what is done is walking; a life meets two kinds of foe, a dozen kinds of thing and no spell cast outside a fight but a healing; of 337 spells 36 can be cast outside one. The first nightly reading (scripts/census/met-night.ts, sixteen lives) keeps the floor: 61% walked, 17% over ground already crossed; 23 kinds of foe, 62 of thing and 4 spells met or cast by any of them, 382 placed things and 319 spells by none; lore asked for in vain three times as often as anything else. **Before multiplying, what is there is made to answer:** a spell that gives what an obstacle asks for (a lock, a light, a climb, a crossing) is offered wherever that is asked, by one rule and never a line a spell, so that a new spell matters at every place that asks, the ones already written among them; Knock opens the deep's own sealed doors. **Then multiplied from tables,** not written one by one, in this order: what stands on the way from place to place; foes and hazards of the deep; things; spells that answer. **Then pressed** until something gives (words, four rows, an act's time, the start, the heap), and that is gamma's ground.
Source: asks/2026-12-24-content-push.md. Adds to: DR-324, DR-305. Capability: I-play/belongings.feature, I-play/spellcasting.feature, II-world/country.feature. Rows: OR-9865, OR-11099, OR-11100, OR-11101, OR-11102, OR-11103, OR-11105.

### DR-396 · Story-shapes: the adventures distilled into bricks with sockets, written as scenes and rolled from tables · 2026-12-24 · active

"Transform at least some parts of our existing adventure corpus into reusable story-shapes (some kind of a nesting-graph structure with bricks/sockets at different orders for scenario, stakes, etc that go into making up a situation) -- fill out a bunch of story-situation tables we can roll on with Deem, and in turn be able to use/embed those in a Kyr scenario. Ideally the resulting kits are still largely `.scene` code and human readable." The lead's calls, which can be taken back. **A brick is a library situation written as a `.scene`:** its front matter says its order, the stakes it is about and its sockets, each a kind of thing it needs from where it stands (a person, a place, a way, or another brick); its `## Stakes` say how it opens, turns and ends. **Orders:** a complication (one trouble, one choice, one end); a situation (stakes, those concerned, and sockets for complications); a frame (an opening, a middle of sockets, an end that reads what they came to). A brick may only hold bricks of a lower order, so that the graph has no rounds. **Tables name bricks by what they are about,** Deem draws one for a socket by its order, stakes and ground, keyed by what it stands on, and a Kyr scenario may stage one by name or ask for any that fits. **Distilled, not copied:** a brick is the choice an adventure turned on, in as few words as say it, and the words leave the adventure as it goes. The staging, its roles and the attachment of a story to what the land grows are built already (story-shapes-findings.md, its first two changes); roles that bind a condition, with a default, are next, and threads only when a frame needs one. The first proof: six bricks from three adventures, one of them held in another's socket, met by led lives in three countries. DR-323's table of stakes is no longer held: it is this work's index.
Source: asks/2026-12-24-content-push.md. Adds to: DR-344. Takes up: DR-323. Capability: III-simulation/situation-anatomy.feature, II-world/adventures.feature. Rows: OR-11104, OR-9689, OR-9211.

### DR-397 · Ten times the fights; no page but the scene; whoever is met is drawn as who they are · 2026-12-24 · active

"I want more combat, this really does need to be 10x-ed and it needs to be more challenging"; "it should all just be options on the one screen"; two thieves on the road were "just generic "Humans"". The lead's calls, which can be taken back. **Fights:** the led life is the measure (the nightly's met lane): the median one fights once in a hundred moves and is to fight ten times, against five kinds of foe, losing a quarter of its hit points to a middling one. It comes by what comes to a life first (the road, the camp, rooms gone back through), then by who stands in the rooms, then by the SRD's own numbers, then by a company in place of a lone traveller. One or two fights a day (the owner, 1 December) is overruled, and the world gate's band keeps its floor alone. The gold no longer goes round every fight: what a company would likely win, three times in four or better, is led to, a hard fight too, its row saying what it may cost; what could go against it is said and not led to; and someone alone, whom nobody would raise, is led to neither. **The one scene:** a talk, a fight, a book and the character's own page are the pages that stand apart; everything done to a thing is a row. **Names and faces:** one of a band is called by the band's own noun and painted by its trade, and a foe who is someone fights in their own likeness; no one is "Human 1". **Said, not labelled:** the page does not tell what its own instruments do. **An aim offered:** whoever goes with the company has a favour to ask, small and near. **Tried after these:** several sitters in one painting, a talk going closer to one of them. **What readies a company comes first (OR-11151):** where a page would lead first into a hard fight, a fight there that should be won leads before it, else another way on with none; and what is safe to do at a snare on the way before going through it; nothing is taken off the page. **A foe's row is its picture (OR-11132):** the painting fills the row from head to foot at its left edge, with no border, and the rows close up, so that six foes are in view on a phone. What it costs: a square painting is cut a little at its sides, and where four or more stand on a phone a foe's row says at whom it means to strike, not with what. And a phone's fight goes further down the page than any other page does, so that its fourth row is whole.
Source: asks/2026-12-24-playtest-footpads-more-combat.md. Adds to: DR-389, DR-395, DR-383. Overrules: the 1 December band of one or two combats a day (OR-6124). Capability: I-play/fights.feature, IV-experience/rows.feature, I-play/companions.feature, I-play/wayfinding.feature, IV-experience/paintings.feature. Rows: OR-11108, OR-11109, OR-11130, OR-11131, OR-11132, OR-11133, OR-11134, OR-11135, OR-11136, OR-11151, OR-11016, OR-11017, OR-11018.

### DR-398 · The crossing next on the platform, after what play asks for · 2026-12-24 · active

A review the owner passed on "if it helps our sequencing". The lead's calls, which can be taken back. Its order for the platform is taken: a crossing settled by the engine from its offer to its receipt (OR-8751, then OR-8750 and OR-10785), the same crossing proved over the public runtime under inspection, restore and both transports (OR-8471), then a second one written by an author in another world with no native edit. The stolen writing (OR-11005, OR-2220, OR-2331) stays the language's next milestone. Its first cause for the slow start is out of date, and the correction is kept beside it: the country is written once and its count again. Fights, aims and the one scene (DR-397) come before it, being what beta is judged by.
Source: asks/2026-12-24-arch-crit-crossing-twice.md. Adds to: DR-384, DR-385, DR-387, DR-388. Capability: VI-platform/incremental.feature, VI-platform/startup.feature, VI-platform/layers.feature. Rows: OR-8751, OR-8750, OR-10785, OR-8471, OR-10800, OR-11005, OR-2220, OR-2331.

### DR-399 · The title as an edition, its line down the side; the lookbook kept live · 2026-12-24 · active

(The title's plate, its line and its edition are superseded by DR-484: they are the stab's.)

"Just wanted to give permission to explore the title a bit and try to revamp it (and maybe the studio stabs too which seem a bit tired to me now)": the line set "vertical-rl" to the left of the name, the name "a 'royal stamp' or even … an edition of a pulp serial of some kind". The lead's calls, which can be taken back. The lookbook comes first, kept live from the checkout, since a title is found by eye and by many small changes. Then eleven titles side by side at both sizes, one kept, with the owner's word on them ("those look interesting as designs -- maybe we lose the corrugated stamp guttering"): an engraved plate straight to its edge, the game's wizard in the middle of its rays, the volume and the issue in its corners, the name under it at the plate's width, the line down its left side; the tower's sigil and the wizard's prism are gone. The stab is that title begun: the same wizard where he stands in the plate, the studio's name and the game's in a ring about him. The field of embers through both stays open (OR-7765, OR-9684). What stands holds: no light behind the title (DR-047), nothing that flashes, no Atlas colour as ornament.
Source: asks/2026-12-24-title-as-an-edition.md. Adds to: DR-047, DR-389. Capability: IV-experience/title.feature, IV-experience/paintings.feature. Rows: OR-11137, OR-11138, OR-11139, OR-7765, OR-9684.

### DR-400 · The bible says what stays true; the status page says what is true now · 2026-12-24 · active

"Making sure status and the bible reflect to present conditions (or in the case of the bible, are changed to be more general in any case)". The lead's calls, which can be taken back. The bible names no mission, sprint, count, date or row; it changes when what is being built changes. How far each part has come is a table of the status page, and the news is written again at each landing batch. What it costs: a reader who wants the numbers opens a second page.
Source: asks/2026-12-24-docs-and-a-general-bible.md. Adds to: DR-359. Capability: VI-platform/docs.feature.

### DR-401 · Crunch before count: each fight and each level made good before there are more · 2026-12-24 · active

"We really need crunch -- both narrative and pressure/energy/movement … Let's move slowly. It hardly matters if it's 1000 if it still feels miserable!" The lead's calls, which can be taken back. More fights and more levels wait on better ones: DR-397's ten times holds as the end and not as the next step. First the fight: the fighter's own moves lead the hand and the way out never stands above them (OR-11154), and a round is seen blow by blow, as the Spectrum's fight nearly does (OR-11158). Then the dungeon as it is, six or seven levels that the page had misnumbered (OR-11155): each level says what it is for, what stands in it and which way leads down, before any is added; then the nested pattern, a site of levels, a level of cells, a cell of rooms, from a hovel to a huge work (OR-10896). The woods were to come next, three rooms in four of them read as hidden dead ends; that was a misreading, set right the same day (OR-11159): the wood is eleven places, eight of them with somebody or something there, and the rest were the ways in to other countries, each hidden until a townsman tells of it. And a favour asked of the company bites: by a time, at somebody's cost, with something changed by the answer (OR-11135). Of creatures, one nobody could picture is cut, not mended: the tide-caller is gone, its water a plesiosaur's, and the slump is what it looked like, the mud elemental (OR-8656). What it costs: the counts the nightly reads will stand still for some days.
Source: asks/2026-12-24-crunch-dungeons-active-fights.md. Adds to: DR-397, DR-380, DR-257, DR-378. Capability: I-play/fights.feature, II-world/dungeons.feature, II-world/creatures.feature, II-world/country.feature. Rows: OR-11154, OR-11155, OR-11158, OR-11133, OR-11135, OR-10896, OR-8656, OR-10930.

### DR-402 · A fight from a deck, tried beside the fight there is, on one core · 2026-12-24 · active

"It might be fun to try an experiment -- a realtime combat flow dispensing with most of the options. You just control your character. Actions are drawn from a deck … But I don't want to punt entirely on making the existing combat flow active/interesting -- ideally the two modes still share a core so that any baseline improvements migrate back". The lead's calls, which can be taken back. A card is an act the engine already has, so the deck is one more way to choose, beside the rows and the tactics, and a story includes it or not. What both want comes first and lands in the ordinary fight: a round seen blow by blow (OR-11158), a barrier told apart from temporary hit points, absorption and turning (OR-11181), and what a blow and a foe's next act will do said before it is chosen (OR-11182). The forecast begins as a range; the exact number, which keyed dice allow, is tried in the deck's fight alone. The deck is read without a page first and gets one only if its choices matter (OR-11183). It is no part of beta's close; kept, it is a ground for Cosmopolite. The sketch: design/fight-from-a-deck.md.
Source: asks/2026-12-24-cards-realtime-combat.md. Adds to: DR-378, DR-401, DR-159. Capability: I-play/fights.feature. Rows: OR-11158, OR-11181, OR-11182, OR-11183, OR-10930, OR-8489, OR-7955.

### DR-403 · The dungeon is a plan before it is text, and the town reads the plan · 2026-12-24 · active

A review the owner passed on "if it changes our maturity work stream sequencing". It does, in one place. The lead's calls, which can be taken back. Checked in the code before it was relied on: the notice board and the priest learn what is in the dungeon by matching patterns in the Kyr lines already written (TownTally.bands, WoodsCounsel.depths), so neither can be written before the whole dungeon is. The plan comes next on the platform's side: a site's levels, each with its purpose, landmark, gate and dwellers by name, kind and rank, committed first, read by the town, and only then written out (OR-11186). It is the same thing DR-401 asks of a dungeon the player can understand, a site of levels, a level of cells, a cell of rooms (OR-10896), so one builder does both, today's text the oracle. Before it, two readings that mislead are mended: the page's journey leg, which reads no leg and passes (OR-8108), and the press at once, which counts placements not yet due (OR-11187). The crossing (OR-8751) keeps its place after them, and what play asks for still comes before all of it. Taken as milestones on the way to DR-286's targets, none a gate: a cold first frame at 3 s, then 2 s; a first act pressed at once at 4 s, then 2.5 s; a turn at 60 ms, then 45. Left for later, each with its row: the company's part of the country's writing split by what it depends on (OR-10800), cheaper taking up (OR-9363), the page's readings kept between acts (OR-10281, OR-10285), and three trials of scale. What it costs: the start gets no faster until the plan is in.
Source: asks/2026-12-24-arch-review-dungeon-plan.md. Adds to: DR-398, DR-401, DR-286. Capability: II-world/dungeons.feature, VI-platform/startup.feature, VI-platform/testing.feature. Rows: OR-11186, OR-11187, OR-10896, OR-8108, OR-8751, OR-10800, OR-8490, OR-9363.

### DR-404 · Cold plays run one after another on the deployed page · 2026-12-24 · active

"You should probably get an agent _just_ running cold-plays, ideally against the deployed site". The lead's calls, which can be taken back. One helper does nothing else: each round a new player who knows nothing of the project, in a manner of their own (one who presses at once, one who reads, one who wanders, one who follows the gold), and a judge apart from them. What hurt most in each is mended before what is only noted, and no landing waits on a round. It adds to DR-342 and does not overturn it: the plays are evidence, the causes are still found and mended in the work. What it costs: a deployed page is a landing behind what is on the branches.
Source: asks/2026-12-24-cold-plays-deployed.md. Adds to: DR-016, DR-342. Capability: VI-platform/testing.feature. Rows: OR-9867.

### DR-405 · A mark is kept through a trade, to the thing itself · 2026-12-24 · active

"If it's green to talk with a trader because of a deal, it should be green to trade with them, and then you should be brought into trade on the side appropriate to the deal (or be given the buy/sell dilemma we've talked about before but _maybe_ that's elided if there's an active atlas indicator being followed)." The lead's calls, which can be taken back. Trade is marked by what is inside it, and is never the row put off to a second page while it is marked. It opens on the side whose thing draws the eye most, the aim's gold before any other colour, and buying where the two draw alike; that thing stands first in its list, and its row is marked on the page as it always was in the terminal. A deal is read in one place for the leads, the journeys' stops, the talk and the trade: a treasure a dealer takes, and, never marked before, a thing the trader has named a price for; never what is worn or in hand. Where nothing inside is marked and the trader both sells and buys, the two sides are asked first, a row for each. With nothing marked, Trade is the last of what can be said on the first page wherever there is room, no longer behind a Something else… that took the row it wanted (it is still never put before the talk for nothing: the owner, 30 November). What it costs: with nothing marked, a ware is one press further off.
Source: asks/2026-12-24-buying-and-selling.md. Adds to: DR-268, DR-010, DR-267. Capability: III-simulation/trader-stock.feature. Rows: OR-9745, OR-11188, OR-11189.

### DR-406 · What is measured next is what more of the game costs · 2026-12-24 · active

A review the owner passed on "if it's helpful for our sequencing". Its measure is taken: how much of the engine is changed, and how much longer a turn and a start take, when the game has more in it. The lead's calls, which can be taken back, each claim read in the code first. Three of its requests were met the day it came: the board and the priest read a dungeon's plan (OR-11186), a press at once is timed apart from what is made after it (OR-11187), and a spell answers an authored act that asks for its skill (OR-11101). Three small faults come next, since the story bricks lean on them: which acts end a situation turns on how its condition is spelled (OR-11192), a skill that shuts an act hides that another would open it (OR-11193), and every act tries every story installed (OR-11194). With the last comes the first of a small suite that grows one thing and holds the rest (OR-11195). Then guidance that carries its own next act (OR-8751, for OR-11106), the one crossing (OR-8750, OR-10785, OR-8471), Knock on the deep's own seals with no line written for it (OR-11100), and a level of a dungeon held unmade until it is neared (OR-11174). The stolen writing stays the language's proof, its first test the small one: a second story, written apart, asks how the writing was come by (OR-11005, OR-2331). Put off, as it advises: a rewrite of the store, an entity-component layout, more packages taken out for their own sake, and a large story grammar. What it costs: the crossing waits a few days behind the small faults.
Source: asks/2026-12-24-arch-critique-marginal-cost.md. Adds to: DR-398, DR-403, DR-396. Capability: VI-platform/incremental.feature, VI-platform/testing.feature, III-simulation/situation-anatomy.feature. Rows: OR-11192, OR-11193, OR-11194, OR-11195, OR-8751, OR-11100, OR-11174, OR-11005.

### DR-407 · The TV is the ear: what cannot be followed by listening is written again at its source · 2026-12-24 · active

"The prose itself is forgettable and doesn't immediately instill interest, and is actively hostile in some cases to listening … the big thing is just incoherence … there's something maddeningly indirect about the prose that the teleplay is exposing for us that we should respond to this however we can." The lead's calls, which can be taken back. **The test:** a line is heard by someone who sees no page and has heard only what came before it, and they can say who is meant, what has happened and what is wanted. A line that points at what was never said ("The place to hear of it is the inn", "The child's mother calls out to you") fails it, and is written again where the game holds it, never in the script (DR-153). **Said straight:** what is wrong, who it happens to and what is asked come first, in the plain order; the oblique remark is kept for a character whose way it is. **The episode:** one story from its trouble to its end. What the player asks and does is said, since an answer with its question left out is where most of the incoherence came from; a scene of another story is left out, not summed up; no caption holds more than two sentences. What is left out is chosen and nothing is made up. What it costs: some of the wry understatement the towns were written in, and an episode is less than the whole of a life.
Source: asks/2026-12-24-tv-shows-the-prose.md. Adds to: DR-392, DR-393, DR-153, DR-017. Capability: IV-experience/narration.feature. Rows: OR-11196, OR-11197, OR-11198, OR-11199.

### DR-408 · What a review of the foundations adds: a held level is never read as an absent one · 2026-12-24 · active

"Interesting arch review that might be good to chew over...": ten initiatives, read of main a batch behind. The lead's calls, which can be taken back. **Met already, or in the batch then landing:** the press at once timed apart from what no press waits for, and a journey that walks nothing read as nothing (OR-11187, OR-8108); the board and the priest reading the plan (OR-11186); the two faults of inference, a skill that shuts an act and an ending spelled another way (OR-11193, OR-11192). **Taken, into rows that stand:** a dungeon's level left unmade keeps its number and its name from the plan, whichever way the company comes in, and nothing in the world may take a thing not yet made for a thing that is not there (OR-11174); an act sent with its row is the row's own and still on offer, or is refused, and no other is done in its place (OR-8750); a thing that changes hands twice within one act keeps both hands, since the difference between before and after shows neither (OR-11005); opening a lock is written once as what happens to the lock, and the pick, the riddle, the blow and the spell are ways to it (OR-11100). **The order:** a led player left with nowhere to go comes before the crossing, and OR-11106 is named among the active blockers. **Not taken:** a report of memory by its owners before the device's own record says where the hang is, and a taxonomy of four stages of making before the first level is held; the first level held will say which stages are wanted. What it costs: the review's own first places, the instruments and the plan, are read again after the batch lands and not before.
Source: asks/2026-12-24-arch-review-leverage.md. Adds to: DR-403, DR-406, DR-398. Capability: VI-platform/incremental.feature, II-world/dungeons.feature, III-simulation/situation-anatomy.feature. Rows: OR-11174, OR-8750, OR-11005, OR-11100, OR-11106, OR-9363, OR-9665.

### DR-409 · The resting scene says each thing once and on a ground; results fade; the compass and the map stand in the aside · 2026-12-24 · active

"It seems like the resting scene just needs rationalization." "Some slight, very simple, fading toast ... to say things like 'You've gained a level' and drain off some pressure from the main narratological element." "No way to access world map before level 4 ... you can't cross without world map so all you've done is explore it." "The compass and the world map should go to the aside ... Unless they're literally lenses in the Rail they shouldn't alter the top four."

The lead's calls, each of which can be taken back:

- **Every word at rest stands in one of five grounds:** the head, the telling, a row, the aside or the toast. A text on the bare painting is a defect, and a browser spec reads the whole page for one.
- **The aim is said once,** in the head. The strip under the rows is gone: what a hand over a row had read there is had by a tap or by a reader of the page, never drawn unasked.
- **A lens says nothing of itself.** The compass's line goes: the row that bears the gold is the answer (amends OR-10307).
- **What an act came to fades.** A level gained, a note taken, coin got or paid: one neutral line in one place clear of all other words, there some seconds and gone, its record in the Book as before. It replaces DR-320's line in the head, which stood until the next act. It bears no colour and does not blink.
- **The rail holds lenses alone,** and only a lens changes the four. The compass and the map are instruments of the aside, shown there always, and opening one leaves the page's rows as they were. The ways not among the four are a lens folded in the diamond with the rest, so that nothing is out of reach.
- **The world map is had at level 4,** and not by a find (amends DR-056). The hex's edge can be walked to, at its cost in days and food, and is not crossed before then. Nothing an aim asks of a company under level 4 may lie over the edge.
- **The hex's own map comes first in the aside** (DR-313, DR-380): it is what a company under level 4 has.
Source: asks/2026-12-24-resting-scene.md. Adds to: DR-018, DR-027, DR-313, DR-380, DR-382. Capability: IV-experience/rows.feature, IV-experience/narration.feature, I-play/wayfinding.feature. Rows: OR-11251, OR-11252, OR-11253, OR-11254, OR-11255, OR-9205, OR-10939.

### DR-410 · What a script asks and what it changes are told apart, and a new idea needs no change to the engine · 2026-12-24 · active

"Some interesting thoughts on language evolution that might be useful for maturity work stream": a review of the grammar, the compiler, the two openings and the bricks. Its promise is taken as the language track's own: **an author can bring in a new idea, give it a meaning, and use it through the whole world without changing the engine.** Two of its faults were run again on the batch and hold. The lead's calls, which can be taken back:

- **Now, in r5, each a small landing:** a phrase defined twice is refused where it is written (OR-11257); an act is read as serving an incident by the way it changes a fact, not by touching it (OR-11256); a script plays alone, on a small world made for its sockets (OR-10365); a condition is a question, so a link to a page writes nothing the choice does not say (OR-11258); a phrase has one meaning by the kinds of what fills it, or is refused with both named (OR-7450).
- **Then one proof of each larger form, on a situation that stands:** a finite property in place of a cluster of flags, on the man in the peat (OR-6501); a named change used by an act, a script's choice and a process (OR-11271); a socket that takes a condition, a change or an outcome (OR-11272).
- **Held for gamma:** the bound and typed scene between the parse and the lowering, choices written as indented clauses, and the two openings written again. Trade-off: the openings stay long to write for now; written again before the forms are proved, they would be written twice.
- **A phrase in brackets still says a change** ("(Ivor lifts the prop)"): it stands at the choice, where its author sees it. What goes is the change nobody wrote, from a page's own condition.
- **Measured by what an author must touch,** not by how little Kyr shows: the places edited to add a third way to end the toll-dish, before and after (OR-9516).
Source: asks/2026-12-24-language-review.md. Adds to: DR-009, DR-023, DR-396, DR-408. Capability: V-language/forms.feature, V-language/authored-patterns.feature, V-language/shared-concepts.feature. Rows: OR-11256, OR-11257, OR-11258, OR-11259, OR-11271, OR-11272, OR-10365, OR-7450, OR-7449, OR-6501, OR-8156, OR-8157, OR-8187, OR-9516, OR-10218.

### DR-411 · An intention the game has given a player is never lost: that comes next, and the wager and the bell prove it · 2026-12-24 · active

"Some more arch thoughts overall if it's helpful for sequencing at all": a review of startup, turns, generation, language and the cold plays. Its strongest point is about play: "The game successfully creates an intention in the player's mind, then loses the thread of that intention." The lead's calls, which can be taken back:

- **Met already, or in the batch now landing:** the press at once timed apart, and a journey of no legs read as nothing (OR-11187, OR-8108); the board and the priest reading the dungeon's plan (OR-11186).
- **Next in the foreground, ahead of the rest:** a led life that runs out (OR-11106), then the one reading of what stands in an aim's way (OR-8751). Their instrument is new: a walk that takes an intention and keeps it until there is a reason to change (OR-11282). An aim is said met by what the act concluded, not by a gain that came with it (OR-11280).
- **Then the start:** levels left unmade until they can matter (OR-11174), which is where the plan pays; turns and legs by their standing rows, cost read as the world grows (OR-11195).
- **The game that proves it is the wager and the bell.** Its first expedition stands (OR-10898). The bell had a purpose: a second and a third expedition come of what the first did (OR-11284). Trade-off: one story made deep before three made broad.
- **Cold plays:** the reader's temper and the screen are varied apart, more than one world is played, and the way in is the page's own (OR-9867). Coming back with something is told from wandering back (OR-11283).
- **Held for gamma:** a planner that orders a rule's conditions by their cost (OR-11285), things that become other things (OR-2330), and acts done together (OR-10602) past the companion's favour. The review's shares of effort are not kept as numbers.
Source: asks/2026-12-24-around-what-matters.md. Adds to: DR-401, DR-403, DR-404, DR-408, DR-410. Capability: I-play/first-hour.feature, VI-platform/testing.feature, II-world/adventures.feature. Rows: OR-11106, OR-8751, OR-11174, OR-11280, OR-11281, OR-11282, OR-11283, OR-11284, OR-11285, OR-9867, OR-10898, OR-11135, OR-11195.

### DR-412 · A check on this machine has a budget, and CI runs every spec · 2026-12-25 · active

"Some interesting thoughts on test eng that might help inner loop": a review of test:small, which took 2 min 21 s on 18 December and 4 min 44 s on the 24th. Measured again on the 25th, three warm processes, 1,282 files: 1,374 s of tests; a hundred files are half of it; the 198 files written since the 18th, fifteen in a hundred, are twenty-eight in a hundred of the time. The same tests on the code of the 18th and of the 25th, run by turns: 70 s and 72 s once, 51 s and 60 s once; so a slowing of the code there may be, and it is the smaller part. The rest is specs written since, and several of us at the one machine. The lead's calls, which can be taken back:

- **Between edits, the nearest specs:** `bun run test:for`, 20 s of kept time over three processes. **Before a push, `test:small`,** which spends 50 s of a CI runner's time on the cheapest, six in ten of them, and runs whatever was changed: 47 and 57 s here beside two other heavy runs, where the whole took eight to nine minutes. **CI runs every one** on every push, as it did, in two jobs of two minutes and a half.
- **What it costs:** a spec left out is red in CI some ten minutes after a push, and no longer before it. A branch that changes what is offered or the rules has a full run before it lands, as before; one that does not may turn main red, and is mended or reverted at once.
- **A dear spec is paid for:** the whole's warm time is a ratchet (`small.whole`). The dearest are made cheaper next: half the pages a small world builds are read by nobody, a tenth of the whole's time (OR-11291).
- **Not taken up:** a hundred specs moved out of test/small by hand. The budget sorts them by what they cost today, and nobody has to.
Source: asks/2026-12-25-test-loop.md. Adds to: DR-016, DR-285, DR-343. Capability: VI-platform/testing.feature. Rows: OR-11289, OR-11290, OR-11291, OR-11292, OR-11293, OR-8706.

### DR-413 · One anatomy for every entry of the books; italics for the seen line and a spell's name · 2026-12-25 · active

"No common structure to an entry (sometimes the stat box is above the text, sometimes below …) maybe true 'descriptive' text belongs in italics, ie something you'd actually hear at a tabletop, whereas sociology and mechanics are always plain, unless reference a spell eg _dimension door_". A cloud builder's calls, which can be taken back. Every entry of the books is set in one order, whatever it is an entry of: its name; its kind; the line a referee would say of it at the table, in italics (Entry.seen); its plate; its figures in one stat block (bold capital terms, each with its colon, between two rules); its account, plain; its rules under a red head ("Special abilities" for a creature, "Use" for a thing used, "Properties" for a thing worn or borne, "Effect" for the rest); its cross-references. A part an entry lacks leaves no gap. Italics are kept for the seen line and for a spell's name in running words, never in a table or a list of spells; an opening, a note, an account and a rule are plain. Labels and heads are in the book face, in small capitals; the sans is for the page's own instruments (its rail, its contents, its search). Each read part is held to 66 characters. Trade-offs taken: a creature's plate now follows its seen line where it stood before its kind; "Use" over a lone rule drops the rule's own "Used:"; a description written as a mechanic ("Charm an enemy, making them friendly towards you") is set in italics until it is rewritten (OR-11472).
Source: asks/2026-12-25-encyclopedia-anatomy.md. Adds to: DR-316, DR-221, DR-334. Capability: I-play/the-book.feature. Rows: OR-11470, OR-11471, OR-11472, OR-11473, OR-11474, OR-11475.

### DR-414 · A country is settled before it is made: a relation is reckoned when it is asked for, and nothing unmade is taken for absent · 2026-12-25 · active

"Some interesting arch crit, with some suggestions for test-small perf it looks like": a review of the assembly, whose thought is that a world can be wholly determined without being wholly made, "the world owns truth; materialization is a strategy for answering questions about that truth". The lead's calls, which can be taken back:

- **First, and small: the hours between places.** The assembly reckons 74,256 of them and is asked 395, to eight places. Each is reckoned when asked, with the same placements to the letter (OR-11294). It asks nothing of the towns, the people or the stories, so it waits on none of them.
- **Then a dungeon's rooms left unwritten** (OR-11174), as before. The review would not have the rest wait on the country's being cut up by distance, and neither do we: OR-8490 found that dear and thin.
- **Lack is claimed only where all of it is known.** An inn charges by whether the road in is tolled, so a toll-keeper not yet made must not read as an open road. Proved on that one relation before anything more is held back (OR-11295).
- **Tiny worlds shared:** tried the same night. The load of a small world is kept by its source and each start makes a new source, as the review says; shared, a start takes 1 ms for 60. A quarter of starts are repeats, so it is worth some two parts in a hundred of the suite. It goes in with OR-11291, whose larger part is the page nobody reads.
- **Held for gamma:** the country's commitments drawn before its writing (OR-11296), a person apart from their body (OR-11297), and a behaviour written once for every town (OR-11298), which is the language's gain as much as the start's. What each costs as the world grows is OR-11195's to read; a long absence caught up by its events is OR-2403's.
Source: asks/2026-12-25-world-determined.md. Adds to: DR-391, DR-403, DR-408, DR-411. Capability: VI-platform/startup.feature, VI-platform/testing.feature. Rows: OR-11291, OR-11294, OR-11295, OR-11296, OR-11297, OR-11298, OR-11174, OR-11195, OR-8490, OR-2403.

### DR-415 · A person is described by what stands out in them, and the day's needs are met where they arise · 2026-12-25 · active

"The most damning thing is how repetitious the character descriptions are; it may be a sign we need to add additional grades/level to the eco microattributes or else think of other ways to say things." The lead's calls, which can be taken back:

- **Descriptions.** The cause read in the code is the form before the words: PersonaStory tells everybody in the same four sentences, in the same order, with all twenty of their graded words. So the form goes first: a person is told by the three or four things furthest from ordinary in them, in one of several shapes, and by something seen (what they wear, carry or are doing) before anything judged. The full set stays on their sheet. Then the grades: a middle that is not said at all, and finer words at the ends. Measured by how alike two people met in one life are told. Trade-off: a description no longer says everything it knows; the sheet does.
- **Eating and resting** are offered where they are wanted: hungry or worn, the page's own row does it, wherever it can be done, with no lens to find first. **One's own loft** is slept in from the room it is in.
- **The hit points' colour** leaves lime for a tone of the page's own, still apart from the payoff's green (the reason lime was asked for on 28 December) and from the aim's gold. Chosen from a sheet of three, looked at.
- **The wandering** is not a new row. OR-11106 and OR-11116 hold it, the lost intentions first.
Source: asks/2026-12-25-descriptions-and-daily-needs.md. Adds to: DR-397, DR-411. Capability: I-play/fights.feature. Rows: OR-11310, OR-11311, OR-11312, OR-11313, OR-11106, OR-11116.

### DR-416 · What an act does to an aim is said once; what is already proved is counted; the missing bell is the next situation · 2026-12-25 · active

"Kind of interesting discussion of critical paths in different areas of the game -- I do think we can probably mark the ipad issue resolved for now, although I'll try to check later as well." The review it passed on sees two programmes: making what there is reliable, and making more of the world playable. The lead's calls, which can be taken back:

- **The iPad** is closed on the owner's word (OR-9660, and OR-9665 with it). Its trigger was never read, so it is opened again the first time it comes back. Trade-off: the release gate loses a P0 nobody has shown to be mended.
- **How an act bears on an aim is said in one place** and read by all who ask: it satisfies, enables, approaches, recovers or reverses it, and what was done completes it or lets it lapse. Five readers now each have their own answer. This comes before any more ranking of the gold: OR-11125, then OR-11256 and OR-11280, then what is left of OR-11106; OR-10869, OR-11036 and OR-11037 after.
- **What is already proved is counted.** Six capabilities with no representative have a spec that passes (how a thing is known, a word given, repair, standing, containers, holdings). Each is given its met scenario, and what it still lacks stays wanted. Counted apart from anything new.
- **Every act offered can be done:** each row of sampled frames is taken on a copy of the state (OR-8843, OR-11053, OR-6195, OR-8173 its first cases).
- **The missing bell is the next situation,** on the shrine that has it: found, hung again or sold, and answered for, are played already; a witness who is wrong, another account, and a change met later are not. Its first proof is OR-8009's.
- **Held:** the workshop, the house, the supply road and the living site, in that order, for gamma. Twenty defects net and four representatives a week is read for a fortnight before it is a target.
Source: asks/2026-12-25-critical-paths.md. Adds to: DR-411, DR-396, DR-368. Capability: I-play/gold-thread.feature, III-simulation/knowledge-provenance.feature, VI-platform/startup.feature. Rows: OR-9660, OR-9665, OR-11314, OR-11125, OR-11198, OR-11256, OR-11280, OR-11106, OR-10869, OR-11036, OR-11037, OR-8009, OR-8843, OR-11053, OR-6195, OR-8173.

### DR-417 · A content flow: lanes read off the pipeline, each slice proved and met · 2026-12-25 · active

"We need more 'everything' … let's try to bootstrap a content creation flow. But part of this has to be pipeline"; "everything should have some critical use"; "The big picture goal is SRD alignment". A cloud builder's calls, which can be taken back. **The pipeline is read first and names the work:** the stages things have (DR-324) are read for spells and creatures too (OR-9865), and a lane takes its next slice from where the counts fall off, never from a list of what could be written. **Lanes by what is stuck, not by kind of content:** gear that does nothing where it is sold (OR-9862); damage types no creature is weak to, so that a plain blow suffices (OR-9726); kinds placed nowhere (OR-11105); then, on those, the families the owner names: traditions worked back from a summit (DR-325, OR-9691; Wish over oneiromancy first), cycles (the staves placed and given powers before a second cycle is written, OR-10498), and the magics of light and sound (DR-201, DR-199, OR-8334, OR-8348). **Each slice is a proof slice** (DR-022): provenance, a mechanic that runs, a spec that fails without it, where it is come by, and a register edit; one behaviour a commit. **DR-401 stands:** a slice that makes a choice matter comes before one that adds a count, and a new kind is written only where a table or a family asks for it (DR-325's "Do not blindly generate the Cartesian product"). **Several builders at once, in the cloud alone** (DR-343 holds on the owner's machine): each in a worktree and files of its own, heavy runs one at a time, one lander. The rule by which a spell answers what an act asks (OR-11101) is the lead's, on its own branch; no lane builds it again.
Source: asks/2026-12-25-content-flow.md. Adds to: DR-395, DR-401, DR-022, DR-325, DR-343. Capability: I-play/belongings.feature, I-play/spellcasting.feature, II-world/creatures.feature. Rows: OR-9865, OR-9862, OR-9741, OR-9726, OR-11105, OR-9691, OR-10498, OR-8334, OR-8348.

### DR-418 · Every SRD feat a perk a level may offer, on its prerequisite · 2026-12-25 · active

"It would be nice to get all the feats in there for all the levels." A cloud builder's calls, which can be taken back. **The SRD's 110 core feats are the list,** and the concordance (data/sources/srd35/feat-concordance.json) names each one's counterpart; the manifest counts them. **A feat is a perk of Mercy's,** a level's choice like any other (DR-087), never a second kind of thing with a list of its own. **It is offered on its prerequisite:** a base attack bonus read as a level, a feat it stands on as a perk held, an ability score as it is, a fighter's as a warrior's; so the feats open across the levels, and a chain comes up for the one who has begun it. **One that names skills raises those the catalog has;** where it has neither, the feat waits. **A counterpart is written only where the rules run it:** a feat whose rule a fight lacks (a mount, an off hand, distance, a cost by spell level) is named as waiting on that rule, and not stood in for by a number.
Source: asks/2026-12-25-feats.md. Adds to: DR-087, DR-022, DR-417. Capability: I-play/perks-unlock.feature. Rows: OR-7738, OR-11480.

### DR-419 · A loadout is a perk: starting equipment named, drawn by lot, simple for those in cloth · 2026-12-25 · active

"A set of perks around starting equipment … we should name each one … we should also roll on a table; and certain classes should always get simple gear: monks, mages." A cloud builder's calls, which can be taken back. **A loadout is a perk of Mercy's** whose effects are the things it carries (`Carry plate/plus3.`), each a kind of the item catalog with what varies it; nineteen are written, each named, as the owner listed them. **One is drawn for a life at its making,** keyed by its country, its name and each loadout's id, and asked on the perk's page as one row beside the gifts, third, so that the first page shows it: a life takes a gift or its lot, never both, and a life begun at once is dealt a gift as before. The lot is the life's own: a name or a calling changed draws again, and a lot already taken follows the draw. **Simple gear is read, never declared:** a loadout with no armour heavier than cloth and no shield is simple, and a calling whose own armour is cloth alone (a mage, a monk, a mystic) draws among the simple. **The things are taken up from the start** (the armour worn, the shield borne, the first weapon in hand) whatever the calling's training (the lead's call, 25 December: a cleric had drawn a harness and a sword they could not use, OR-11500); a monk's hands alone stay free, their weapons carried. **Each thing is written as far as the rules run it and says where it stops:** a round shield is a base the enchantments are laid over; bracers of defence guard as a coat and do not add to one (of two armours worn the better counts, the SRD's armor bonus); arrows and bolts are not counted, so their enchantment is the bow's; levitation and flight are the fight's high ground and open no way in the world; the wand of magic detection warns of a spell, the game having no spell of detecting magic; the potion of polymorph is thrown, the game's Polymorph being laid on a foe. **The trade-off:** a +3 harness at a life's first step is far more than a gift's two points; it is the owner's list, kept as given, and nothing is yet taken from a life that draws it.
Source: asks/2026-12-25-loadouts.md. Adds to: DR-087, DR-383, DR-417. Capability: I-play/perks-unlock.feature, IV-experience/creation.feature.

### DR-420 · The next milestone: an intention formed, pursued and understood · 2026-12-25 · active

"Here's some arch feedback if it helps our sequencing --" The review it passed on: the lives are led and busy, and may have let go of what they set out for; the mechanisms are there, and are not yet used everywhere. The lead's calls, which can be taken back:

- **A life is read by the aim it took up,** seen through, lost or let go, before the gold is ranked again (OR-11282, OR-11283). Trade-off: rows of the gold's order wait, though each is small.
- **An act does what it says it did, or is refused as it is read** (OR-11240, now P1); a condition has one meaning by its name and written out (OR-11288).
- **What is not found, not known and not made are said apart:** a search, a thing heard, a country not yet written (OR-11205, OR-8009, OR-11295), one proof each and no new system.
- **Work is not made until it is wanted,** rather than moved past the first page: the start is read with a first press at once, and with the heap it keeps (OR-7850, OR-11174, OR-11296).
- **The bell has a second of its kind** written in Kyr and scenes alone, or it has shown nothing about authoring.
- **Held** until that is so: another package out, a broad change of the language, a large growth of the catalogue.

Source: asks/2026-12-25-keep-an-intention.md. Adds to: DR-416, DR-411, DR-388. Capability: I-play/gold-thread.feature, VI-platform/testing.feature, VI-platform/startup.feature. Rows: OR-11106, OR-11240, OR-11288, OR-11282, OR-11283, OR-11295, OR-11296, OR-11174, OR-7850, OR-11205, OR-8009.

### DR-421 · Haystack answers a builder's questions from Kyrie's own files, and is held to them · 2026-12-25 · active

"it sounds like we should at least consider integrating 98." The lead's calls, which can be taken back:

- **#98 is taken as it stands, in shadow:** the five layers, the plan's next row, the health reading and what a task cost are asked through `hs`. Kyrie's own gates still decide. Trade-off: the layers are written down twice.
- **The two are held to one another path by path** by a small spec, so a folder added to one and not the other is red here and not found by a reader later. When they have agreed for a mission, one of them goes.
- **A pin retired on purpose is shown as one** beside its replacement at landing (OR-11327); the newer haystack is pinned in a change of its own (OR-11328).
Source: asks/2026-12-25-haystack-98.md. Adds to: DR-011, DR-380. Capability: VI-platform/architecture.feature. Rows: OR-11327, OR-11328, OR-11254, OR-7281.

### DR-422 · Who a character is makes a difference; the page is reviewed as one · 2026-12-25 · active

"maybe the single most important playtesting thing would be introducing variability and meaningful differentiation (not just being able to _create_ a different character but having that difference make a difference in the world)." The lead's calls, which can be taken back:

- **Difference is read before it is written** (OR-11380): one country walked by lives unlike each other, and the share of what each meets that the others do not. The least is raised first, out of tables and scenes. Trade-off: a day goes to the reading before a player feels anything.
- **The page's notes are one review of the page,** the Friday's in place of Cosmopolite, each looked at in photographs: the toast above the portraits in plain words that fade, saying what was learned or nothing; a talk that opens at its first words, its speaker told in the margin; the menu at the foot without what Options holds; the aim's line plain, the places, people and events in it links, "View in journal" its own words.
- **Hit points are drawn on the hurt alone, in oxblood.** This takes the place of DR-415's colour before it was landed. Trade-off: one who is whole is known by the want of a mark.
- **The colours are put on one sheet** read from where they are defined, with pastels, neons and metals beside them. The Atlas's own values change only after the owner has seen it.
- **Twenty to thirty more pleasures** are pinned (OR-11379), some shapes serving several.
Source: asks/2026-12-25-friday-playtest.md. Adds to: DR-415, DR-035, DR-409, DR-397. Capability: I-play/distinctions.feature, II-world/pleasures-not-errands.feature, IV-experience/visual-atlas.feature. Rows: OR-11370, OR-11371, OR-11372, OR-11373, OR-11374, OR-11375, OR-11376, OR-11377, OR-11378, OR-11379, OR-11380.

### DR-423 · An aim that must wait gives its gold to what makes the company readier · 2026-12-25 · active

A company told that its aim wants "more hands, or more seasoning, first" was told where neither is to be had, and led nowhere: 242 of sixteen hundred led moves. The lead's call, which can be taken back:

- **The page leads, in this order,** to somebody here or known of who would come along and can be paid; to a room of the aim's own site known of and not yet seen, by ways that stand open, or past a snare that can be safely seen to, and through nothing beyond the company, saying "There is more of the barrow under the beeches to be seen first." (put before other work the same evening, OR-11621); to another aim held that has a step to take, the one that lies nearest the aim that waits first and one that leads out of the country after every one that does not (26 December, OR-11676), saying "There is other work in hand meanwhile."; and, out of the town with nothing further on, home, saying where hands and work are to be looked for. A room once seen is done with; with none left, the way past a band that holds it and that the company should beat is still the aim's way (OR-11622). Badly hurt, the rest or the bed comes before the room.
- **The aim followed does not change.** It waits, and the page says that it waits. Trade-off: for a while the gold is of one aim and the aim's line of another; the page says so rather than setting down what the player chose.
Source: the led lives' reading, 25 December (scripts/census/met-night.ts). Adds to: DR-416, DR-420. Capability: I-play/gold-thread.feature. Rows: OR-11106, OR-11544, OR-11621, OR-11622, OR-11676.

### DR-424 · A fight that should be won comes before the aim's way past it · 2026-12-25 · active

Now that the page nearly always knows the aim's next step, that step went by the fights that should be won: over sixteen led lives the kinds of foe fought fell from 52 to 19. The lead's call, which can be taken back:

- **The fight leads, and the gold stands next to it,** where the first led row is a way on or an act in place for the aim and a band here should be beaten without asking. A talk still comes before a fight.
- **A company whose aim waits goes on first** to a way not yet taken, by a snare to be looked at too, where nothing there is beyond it; and home only when there is none. A drop it could not come back by is no such way.
Trade-off: an aim is reached some moves later, and with fewer hit points. Kinds fought were 33 with the first of the two.
The price, read on fourteen led rangers of forty moves each: five fell, where about two had. Three of the five fights, fought thirty times each on other dice, were won 89 times in 90, so it is the number of them that tells; the ranger's first hour is held at two of four standing until OR-11007 brings it down.
Source: the led lives' reading, 25 December (scripts/census/met-night.ts). Adds to: DR-397, DR-423. Capability: I-play/fights.feature, I-play/gold-thread.feature. Rows: OR-11334, OR-11106.

### DR-425 · In a fight both sides wear one card, and a condition is on it · 2026-12-25 · active

"In combat, if you have a condition, it should be right there on your card as a glyph with a pip holding the number of turns. Incidentally the player card should be the same component as the enemy; there should be symmetry." And "we _could_ experiment with the opposite flow". The lead's calls, which can be taken back:

- **One component** draws whoever is in a fight, friend or foe: the likeness, the name, the hit points of the hurt, the conditions.
- **A condition is a glyph with its turns left in a pip,** its name and what it does where it is pointed at or held; one with no count has no pip.
- **The exchange of sides is a trial** in the lookbook, looked at beside what stands (DR-378 has a fight's orders at the left). Trade-off: the hand stays where it is learnt until the pictures say otherwise.
Source: asks/2026-12-25-fight-cards.md. Adds to: DR-378, DR-422. Capability: I-play/fights.feature. Rows: OR-11335, OR-11336, OR-11337.

### DR-426 · The language takes no coordinate from an author · 2026-12-25 · active

"I thought we got rid of those and it was all topology." DR-133 and DR-315 had ruled it, and nothing had refused one since. The lead's calls, which can be taken back:

- **An author says what is within what, which ways join them, and how deep they lie;** where a room stands on a chart is worked out from those, in one place, the same however the lines are ordered.
- **The grammar refuses `at x, y` in an authored file,** saying what to write; the data, the books and the scaffold lose theirs in the same change.
- **A way whose name says a side** ("the north lane") may say so to the chart, and need not.
Trade-off: a chart's shape is no longer the author's to draw.
Source: asks/2026-12-25-coordinates.md. Adds to: DR-133, DR-315. Capability: none (buglist: authoring). Rows: OR-9202.

### DR-427 · A walk keeps the undertaking its player chose; helpers are asked for findings first · 2026-12-25 · active

"it may be that we need to change what sort of work we ask for, ie disco and derisk rather than prototype and conflict". And of adventures, "You don't feel the adventures provide useful engine pressure?" The lead's calls, which can be taken back:

- **The first press at which a chosen undertaking has no step, no wait and no word** is what drives OR-11106 from here: a favour and a job walked so (OR-11282), and a place come back to with something told from one come back to with nothing (OR-11283).
- **A named condition has one meaning for every reader** (OR-11288): of a fixed subject, of one the caller binds, and of anyone at all, which says that help exists and not whose. One contract, before a second reader is mended by itself.
- **A helper is asked for a finding or a proof first,** in a tree that changes no engine file; what it finds is built once, by whoever lands. Trade-off: a mend comes a step later, and no two trees change the same file.
- **Adventures come in one at a time,** and each answers one thing it found by a mend before the next. The second companion's favour is of another setting, in Kyr and scenes alone: what it cannot say is the next capability to weigh.
- **Leaving a dungeon's levels unmade is not the next cost to take** (OR-11174 read no gain on s0); the toll keeps its place as the proof that what is unmade is not taken for absent (OR-11295). What is next is chosen from the landed build, measured.

Source: asks/2026-12-25-choice-kept.md. Adds to: DR-420, DR-414, DR-352. Capability: VI-platform/testing.feature, I-play/gold-thread.feature. Rows: OR-11282, OR-11283, OR-11106, OR-11288, OR-11295, OR-11174, OR-11180.

### DR-428 · What cold play is answered by: the whole fault, the second homecoming, the second expedition, and a run after every landing · 2026-12-25 · active

"I think I agree with this approach for thinking about cold play responses". Of the 27 rounds scored, trust and agency never read above 1 of 4, and coming home read 0.3; the beginning, the wonder and the place read 2.7. The order:

- **The whole fault, not each case.** "maybe there's some way to instrument the test runner _globally_ to assert certain invariants … it shouldn't _halt_ the test run just observe for now": the telling's contract is held at every press any spec makes, and summed (test/support/watched.ts). A person, a thing or an aim that was on the last page and is gone is accounted for in words (OR-11382). It gates nothing until what it finds has been read.
- **The second homecoming buys or opens something the first could not,** seen and wanted early; the purse's own reading is 69 in a hundred against 75.
- **The second expedition is not the first:** another place, other foes and finds, and who the character is.
- **Cold play after every landing,** and the score is not looked at until three runs in a row pass.
- **A night's workflow holds what a night runs;** a reading asked for by name is on-demand.yml's ("we don't pollute `nightly` actions").

Trade-off: no places and no prose are added to raise a score, for they are its strongest side. Source: the owner, 25 December (asks/2026-12-25-watch-every-press.md). Adds to: DR-404, DR-395, DR-427. Capability: VI-platform/testing.feature. Rows: OR-11382, OR-9867.

### DR-429 · The hotspots are taken apart by what they decide, not by size: an order of named rules, a list of passes, a settlement in stages · 2026-12-25 · active

"Basically anything here should be broken apart and reconstructed along sounder lines I think. We _can_ keep the interfaces the same but it is an opportunity for some introduction of a pattern." Read by which methods a month's commits touched, the files that `hs repo hotspots` names are three shapes and an instrument. The lead's calls, which can be taken back:

- **One answer chosen from many cases** (AimContinuity 110 commits, Narrator.exchange, AimLeading.lead): a new case had been put in by hand among the branches of a long method, and what it won over was found by reading them all. It is an order of named rules, each reading one case and answering in one way, the first with an answer giving it (AimOrder, AimCase, AimAnswer). AimContinuity first, its answers the same at every glance the specs take; the observer says how often each rule answers, and one that never does is to go.
- **One thing made by many passes** (Glance.of: 62 of its 117 commits): each consideration threaded through by hand, some twice. It is a list of named passes over one page in the making, each said by how often it changes it (OR-11501). So with who has the resting page's four rows (PlaceQuestion.asked): the engine's offer taken through nine claims, each giving one place or none (FourSeats, OR-11507).
- **One act settled in one long method** (Campaign.complete, and execute written twice, once to wait): stages with what each hands on (OR-11502, the interrupted rest first, as DR-387 has it).
- **A place written as lines** (DeepSites.lines, RegionUndertown.catacombs) is DR-403's: the plan is read, and the text follows it. Nothing new is begun for it.
- **The world's own measures** (scripts/quantity) were mended for policies that played badly, not for their shape; they are left.

The interface of each stays, so that nothing that asks of them changes. Trade-off: more files, each small; and an order that is read in one place can be got wrong in one place, so that a rule's place in it is said with why. Taken one at a time, between landings, each proved to answer as it did before any rule is changed. Source: the owner, 25 December (asks/2026-12-25-hotspots.md). Adds to: DR-387, DR-408. Capability: VI-platform/incremental.feature. Rows: OR-8751, OR-11501, OR-11502, OR-11507, OR-8671.

### DR-430 · What a rule says is news when its condition comes to hold, and silence while it goes on holding · 2026-12-25 · active

A rule fires at every watch its condition holds. One that ends nothing it was said for had been told whole and as new each time: the first reading of every press the specs make found a forged word found "in the morning" 389 times in one afternoon, and a feast's doors opened at every blow of a fight in its hall. The host now says nothing for a firing that changes nothing where the same firing was told the watch before, or has gone on since it was told; let go and come to hold again, it is told again. A firing that changes something is news each time (a tide that takes more of you), and a rule with words for `again` says those.

Weighed and left: a check at authoring time for a rule whose changes touch nothing its condition reads. It flagged 87 of 6,182 speaking rules, and most are ended by a neighbouring rule or hold for one watch only, so that an author would have learned to pass over it. Trade-off: words meant to be repeated at every watch, with no change behind them, are now said once unless the rule says what it says `again`.

Source: asks/2026-12-25-watch-every-press.md. Adds to: DR-428. Capability: IV-experience/narration.feature. Rows: OR-11504.

### DR-431 · Rehearsal, exercise, roles, the ensemble and a company's own practices are gamma's, grown from the machinery there is · 2026-12-25 · held

(That a rehearsal is automatic is superseded by DR-482: the player's is a fight they fight. What is said of it here holds for the workshop's reading of a company, OR-11600.)

"The longer-term ambition is to make individuals, companies and institutions develop increasingly distinctive capacities and policies through their activities in the world. Do not establish parallel engines for these systems." And: "Preserve the present stabilization priorities." Beta's order is as it was, which is the same as the five put first here: the first dungeon found, clear confrontations, plain combat with simple autoplay, rewards and recovery that can be read, and an expedition that can be made again.

- **Rehearsal is backstage and touches nothing; exercise is in the world and costs what it gives.** The two are never one: a rehearsal gives no experience and no knowledge (OR-11600, OR-11601), and asking a master to try your arms is exercise (OR-6305, OR-11603).
- **One policy contract** for autoplay, companions, foes, rehearsals and parties by themselves; a role is a policy, given by a calling and not fixed by it (OR-11604). The four policies already asked for one by one are built on it (OR-7948, OR-9244, OR-9243, OR-10930).
- **Experience earned and advancement realized are two things,** joined by time spent in training, begun by one choice (OR-11602).
- **What someone is to the company says how far they may be ordered** (OR-11605), and the company is a thing of its own that keeps what it has learned when its people change (OR-11608).
- **An engagement has terms, and not every fight is to the death** (OR-11609); how many are drawn never alters what happens (OR-11610); other kinds of conflict are found by way of these and not built ahead of them (OR-7955).

Most of the ground is there, and was asked for before in pieces. The lead's order, which can be taken back: the rehearsal first, headless, for it is nearest (Yard.read fights a company up a ladder on the ordinary engine from copies) and measures every one after it; then the policy, which the rehearsal shows to matter or not; then a companion's training, on standing commitments (OR-8648); then the company's own practice. The ensemble's page is made last, of parts that work (OR-11606). Trade-off: until the policy lands, a rehearsal reads the gear and not the plan.

Source: asks/2026-12-25-rehearsal-and-ensemble.md. Adds to: DR-113, DR-130, DR-151, DR-288, DR-223. Capability: I-play/fights.feature, I-play/companions.feature, I-play/engagements.feature, III-simulation/party-tactics.feature, III-simulation/shared-practice.feature, III-simulation/training-trade.feature, III-simulation/contracts.feature, III-simulation/leadership-scale.feature, III-simulation/containers.feature. Rows: OR-11600 to OR-11610, OR-7955.

### DR-432 · The surroundings have a lens, a look turns the company's attention, and meditation on a thing is where the deeper magic is worked · 2026-12-25 · held

"If you activate the lens, you see the objects/environmental features or aspects. You have a choice to look at them, which in itself only 'focuses' the engine and suggests commands related to that object to be promoted to menu action items." Filed for the register, as the owner asked; a direction for gamma, and beta's order is as it was.

- **One lens, not two.** The look lens the rail has ("things here") grows to hold the land's own features beside the objects, with a glyph that says surroundings (OR-11635).
- **A look is attention, and changes nothing.** What can be done with the thing comes up to the four until the company turns away (OR-11636); nothing is reached only that way (OR-8632).
- **Contemplation is anyone's,** and gives by who does it (OR-11637). The magic of dream, chance and what is real is worked on a thing so held (OR-11638); Wish and Miracle begin as the SRD has them, standing for a lesser spell.
- **A chain that serves the aim is one press** (OR-11639), so that a prerequisite never costs the player three.

The lead's order, which can be taken back: the lens and the attention first, for they are of use to every life from the first room; contemplation next; the high magic last. Trade-off: until the last, contemplation is for telling and knowing more than for power.

Source: asks/2026-12-25-things-lens-and-meditation.md. Adds to: DR-006, DR-008, DR-045, DR-267. Capability: IV-experience/rows.feature, I-play/looking.feature, I-play/spellcasting.feature, I-play/scene-acts.feature. Rows: OR-11635 to OR-11639, OR-1209, OR-2158, OR-8632.

### DR-433 · A thing's meaning is kept from the act to the page: twenty problems, and the order they are taken in · 2026-12-25 · held

"The critical path has moved from repairing individual actions to preserving their meaning all the way through play." A review the owner passed on for the register. Fifteen of its problems had rows; the other five are filed with this.

- **First, what a player can catch us in.** The ration's reason and the "why" key are mended and land with the next batches; then the walk that holds one undertaking to its own end (OR-11282, OR-11283) and what it finds (OR-11106, OR-11548, OR-11549); then another blind run on the page as deployed.
- **What became of a thing is one reading** (OR-11666), and never guessed from a count that fell. **"Why" gives the reason that made the mark** (OR-11667), in both clients. **An offer is proved by being taken** (OR-11668), and not by two clients drawing it alike.
- **Guidance has one owner** (OR-8751), a case at a time, each case with a life it helps.
- **In the language, who answers comes before what it is for:** a name changes nothing (OR-11559, OR-11332), then the same person through both facts (OR-11550), then guard and end apart (OR-11551), and named changes last (OR-11271). The proof is a timed favour written in Tethys with no native line (OR-11669).
- **In performance, matched measurement on landed main first** (OR-7850), on a quiet machine; then whichever of the views (OR-8587), the country written twice (OR-11296) or the tally rules (OR-11180) costs most. The toll (OR-11295) and the join of two spaces (OR-11006) are proofs of being right, and are taken whatever the clock says.
- **In the game, one thing seen, earned and used over two outings** (OR-11670).

The lead's order, which can be taken back: trust and the measurement before the 30th, with the first two of the language's steps if a builder is free; named changes, the join and OR-11670 with gamma. Trade-off: the second outing is the likeliest reason to go on playing, and it waits, because three readers in a row have still to get through the first hour (OR-9867).

Source: asks/2026-12-25-twenty-problems.md. Adds to: DR-006, DR-008, DR-016, DR-286, DR-427, DR-428, DR-429. Capability: IV-experience/narration.feature, IV-experience/rows.feature, VI-platform/testing.feature, V-language/other-genres.feature, II-world/expedition-economy.feature. Rows: OR-11666 to OR-11670, OR-11282, OR-11283, OR-11106, OR-11559, OR-11332, OR-11550, OR-11551, OR-11271, OR-7850, OR-8587, OR-11296, OR-11180, OR-11295, OR-11006, OR-8751, OR-9867.

### DR-434 · A cartographer is a plugin: Kyrie keeps the world and its ways, and another library draws them · 2026-12-25 · held

"Kyrie retains ownership of world state, topology, rules and consequences. The cartographer owns geometric layout and visual presentation. A thin plugin mediates between them." Filed for the register, as the owner asked, so that it is not lost. It waits on the runtime and the player being packages; it adds nothing to beta and holds up nothing in gamma.

- **The contract is found by one integration,** and not designed ahead of it: an independent cartographic library, given a generated dungeon's places and ways, lays it out and draws it. An extension point is added when that work needs it.
- **Four proofs, in order:** the dungeon walked in a terminal (OR-11671); the same dungeon as an SVG map that can be pressed (OR-11672); settlements, castles and country (OR-11673); and back to the ordinary page with nothing lost (OR-11674).
- **What it may not cost:** it is optional and loaded when asked for; no new dependency for whoever does not use it, nothing on the start, no second copy of the world's state, and no geometry of its own inside Kyrie.

The ground is partly laid: an author gives ways and no coordinates (DR-426), and a plan is worked out from the ways in one place that every map asks. Trade-off: that one place is geometry inside Kyrie, and stays until the plugin can take it over; the page's own map must not come to depend on an optional library.

Source: asks/2026-12-25-spatial-plugin.md. Adds to: DR-005, DR-011, DR-012, DR-247, DR-426. Capability: VI-platform/layers.feature. Rows: OR-11671 to OR-11674.

### DR-435 · The landing queue is tried as hs's, with our own gate as its hands; and four branches come in by turn · 2026-12-25 · active

`hs landing` was made from this repository's tools. It can keep the queue (each entry an exact commit, its state and its reason in a log that is only added to), wait for a commit's own green CI, let one runner work at a time, stop on a red main, and say where the time went. By its `queue_support` setting a repository's own scripts stay what gates and pushes.

- **What is tried:** `scripts/landing/gate.sh` and `land.sh` land as they do now; `hs landing` takes the place of the lead's waiting by hand and of `queue.sh`. First in a scratch clone with a remote of its own, where a red CI, a branch that moved, a runner killed half way and a red main are each made to happen; then on three real landings.
- **It is kept only if** those four come out right, no landing needs a hand that would not have needed one before, and `hs landing queue` says truly what stands where. Otherwise the scripts stay, and what was found is passed on to its author.
- **The branches, by what each risks:** `adventure/gaddow-steps` with a helper now; then `design/reading-room-1225` and `content/arcane-migrations-20261225`, each once its author has stopped and its own CI is green; then the private play service (pull request 103), read for what it opens to a network before it lands, and run on the tailnet with the owner afterwards.

- **Kept, 26 December.** In the scratch clone a red CI and a branch that had moved were refused with their reasons, a second runner was turned away, a red main stopped everything but a mend, and a runner killed half way was gone on from. On main it landed four batches, and refused one that loosened a ratchet, which was right. No landing wanted a hand that the scripts would not have. `queue.sh` is deleted; what it alone did, asking a play change for its green full run, is now in `entry.sh`.
- **What is wrong in it, for its author:** it says "landed on local main only, not pushed" of a landing that our script pushed; a command written as a list loses the words it is given; `trunk_status` does not know "still running" (exit 2) as `ci_status` does; a task's time limit of twenty minutes would end our gate; a newer commit of a branch does not take the place of its failed entry, though the entry says it does.

Trade-off: the trial costs an hour of the lead's time in the sprint's last days. The lead's waiting on CI by hand costs more than that each day.

Source: asks/2026-12-25-landing-and-branches.md. Adds to: DR-352, DR-412. Capability: VI-platform/testing.feature. Rows: OR-7740, OR-11597.

### DR-436 · A DM can draw a situation and put an extraordinary act to the world · 2026-12-25 · active

The private game needs both before launch. A DM sets the pressures and may leave particulars to Deem. Install the
kept draw before play. Once playing, use the offered acts first. An extraordinary proposal states the stakes before
the engine checks it. The company can read what happened independently of the DM. The first proof is the crew at
Merrow and a promise of wages on credit. A wider choice of forms costs an admission rule and an outcome test for
each. One Fly app can serve the first games. Reserve Neon for the Hub's shared room and release records.

Source: asks/2026-12-25-private-play.md. Capability: VI-platform/saves.feature. Rows: OR-7740, OR-11597.

### DR-440 · The company, its belongings and the books each open on their subject · 2026-12-25 · active

The character walk at 1280 and 390 shows Hulda's battleaxe listed beside her fighting statistics and Elen's leather armour inspected below her attributes. The encyclopedia walk shows the books' emblems clearly at 390, then a single letter of the link home beside the Creatures tab. The calls from that reading can be taken back.

- The hero portrait introduces a person. On their working sheet, read their condition, abilities, progress and ties. Their gear row opens the body plan, pack, burden and company purse together. Choosing a thing gives its plate and account the reading space, with the available acts beside or below it. Returning to the pack should feel like putting the thing down. The trade is one press from a character to their equipment, already reachable by I.
- The Imbarion opens like a shelf of volumes. Each volume has one emblem, a title and its scope. The book mark keeps a permanent place beside the way back to the game. Within a volume the chapter tabs can scroll. A narrow screen spends one mark's width on a dependable route home.
- The Imbarion follows the old-school referee’s manual. Each volume has a headword index. Each article keeps its section in reach. Plates face their figures, words and translations stand in pairs, and arms can be compared in the table they came from.

On the second reading, four sheets follow the work a player brings to camp. The company roll compares present condition. A member's profile gives their identity, gifts, ties and progress. Abilities and qualities have a reference sheet, and an earned development opens its own decision. In the inventory, the place a thing occupies is also the row that selects it. A player can lift a sword straight from the hand that holds it. This gives a packed item more room and leaves fewer items visible at once on a phone.

The books have three scales. A volume is recognised by a plate drawn from its chapters, a chapter can be searched as an index, and a single entry can be read forward or back within its section. A plate gives some of the shelf's room to the world. A page turn costs a line at the foot of an article and gives an interested reader somewhere specific to go.

Source: asks/2026-12-25-books-and-backstage.md. Adds to: DR-221, DR-289, DR-377, DR-389. Rows: OR-8639, OR-11091, OR-8728.

### DR-441 · Gather the company and rehearse its orders · 2026-12-25 · active

(That a rehearsal is automatic and takes no command is superseded by DR-482.)

The party can sit together for a group portrait. Transparent sittings share a ground and other likenesses have their
own frames. Rehearsal puts copies of the company against a foe they have met or heard about. Their doubles first
answer a standing glass, and victory there admits them to rehearsal. A first completed rehearsal against each kind
earns dream experience in Oneiromancy. Three lessons let one member learn Whims at the beaten glass. Its actions spend the copies'
strength and supplies. ~~A rehearsal is automatic, as DR-431 has it: its order is chosen before it, no command is given
in it, and the player watches, pauses or begins again.~~ It lifts DR-431 in one thing, the dream's lesson, which the owner
asked for later the same day and which is no experience of the world. Exercise in the world would have its own stakes,
including injury and experience.

In a live fight the player can pause, direct their protagonist or a consenting ally, and give an order that guides
hirelings' own decisions. Their reactions come from the abilities they bring. Engage starts the live readiness clock.
A held decision shows the ready fighter and the leading threat. An order can be left to run and paused, and the
threshold also offers rounds. A future contest between institutions needs its own actors and costs.

Source: asks/2026-12-25-books-and-backstage.md. Adds to: DR-431, DR-378, DR-401. Capability: I-play/fights.feature. Rows: OR-11600, OR-11601, OR-10930.

### DR-442 · A place the dead go to be paid · 2026-12-25 · active

Design a place worse than the deeps, with evil felt at a distance and explicit advice to bring four to six
adventurers of tenth level or higher. The builder's first proposal is [the Mint of the Dead](design/mint-of-the-dead.md).
Give the players leave to turn back, cheat the garrison or lose everything to a device they could have tested.
The fortress, tomb and tower are possible shapes. Try one circuit on paper first. The choice of Mint and the
two extra adventurers serving at stations are reversible. The travelling company still holds four.

Source: asks/2026-12-25-ultradungeon.md. Adds to: DR-258, DR-401, DR-403. Capability: II-world/deep-sites.feature. Rows: OR-11575, OR-11576, OR-11577.

### DR-443 · A Great Work for each school and domain · 2026-12-25 · active

Each wizard school and cleric domain gets a Great Work. The maker sets the law of the place and the country
changes its shape. Each has at least thirty rooms with distinct challenges, abundant fights, traps and loot,
and a mix of safe and dangerous caches. The builder's first plans reuse the royal precincts. A majority of
the caches are clean. The counts and choice of precincts can change under play. Keep the earlier makers'
history and the Chandler's Great Work. The first tabletop key and its limits are in [Great Works](design/great-works/README.md).

Source: asks/2026-12-25-great-works.md. Adds to: DR-201, DR-401, DR-403, DR-442. Capability: II-world/deep-sites.feature. Rows: OR-11578.

### DR-444 · The Mint marches on the towns · 2026-12-25 · active

The first town offers an early road to the Mint. Give the expedition tools, spells and enemies of its own,
conditional depths and an adversary who can send armies out into the country. Design other enduring seats
of evil, including a company campus and a civic complex. The builder puts the first alarm at the court so
that a traveller can hear the warning and go safely home.

Source: asks/2026-12-25-mint-integration.md. Adds to: DR-442, DR-443. Capability: II-world/deep-sites.feature.

### DR-445 · The Mint hunts the curious · 2026-12-25 · active

Give the company clear warning to keep out. Let the enemy take up an ambush while a marvel, trick,
puzzle or trap occupies the company. Unusual monsters belong here. The builder puts Explore in the
undercroft, a draw from all beasts in the menagerie and a hunting pack behind each of four marvels.

Source: asks/2026-12-25-mint-hunts.md. Adds to: DR-444, DR-381. Capability: II-world/deep-sites.feature.

### DR-446 · A great work in each hex, bound to a person · 2026-12-25 · active

The owner asks for several works in one world, ideally one hidden in each hex. Give the antagonist a tie to a
person of that world and let the tie shape the work. Two works of the same sort should still play differently.

Source: asks/2026-12-25-mint-hexes.md. Adds to: DR-444, DR-445. Capability: II-world/deep-sites.feature.

### DR-447 · A spell of each level in each arcane school · 2026-12-25 · active

"Let's focus on arcane spells" and "a spell of each level". Each school has a cycle from cantrip to ninth level.
~~These are Kyr spells. The trade-off is breadth in the dungeon while the inherited spells keep their own fidelity
judgments.~~ (DR-460) Each spell must be available to its school and castable from a legal command with the right cost.
Source: asks/2026-12-25-arcane-schools.md. Adds to: DR-325, DR-022. Capability: I-play/spellcasting.feature.

### DR-448 · A prayer of each level for every domain · 2026-12-25 · active

Give each faith in the catalog a cleric’s way and a cycle of prayers from cantrip to ninth level. A faith may
already name its prayers by another word, as Order calls its prayers Law. Keep those names. Opening the remaining
ways expands the choice at creation and changes some seeded clerics. Each way still has to serve a first outing.
~~The new prayers are Kyr’s own, with the inherited spells judged separately.~~ (DR-460)
Source: asks/2026-12-25-divine-domains.md. Adds to: DR-447, DR-022. Capability: I-play/spellcasting.feature.

### DR-449 · An item cycle meets its test in play · 2026-12-25 · active

The builder's calls, reversible by table. The old dark draws a warning and a ring with each dragon. It costs a detour to find the ring and a slot to wear it. The old fire ring now turns ten points per attack, stronger against sparks and weaker against a great flame. Wands put low spells in any hand for a few charges. Count the gear a life carries, wears and uses separately. Enjoyment remains a question for the player.

Source: asks/2026-12-25-content-cycles.md.

### DR-450 · Compare Kyr spells with the SRD at the first slot · 2026-12-25 · active

Name a spell for its effect or the thing it calls. Keep the image in the account. For the schools and domains,
compare the cost of each effect with a spell a caster of that level can already cast. One save can halve a blow and
prevent its other effect, even the loss of a ward. Keep the spell's id. A Kyr spell stays Kyr's in the concordance.
The trade-off is a shorter name on the page and less certainty for a caster, especially against a group.
See [the comparison](architecture/mission-22/beta/spell-levels.md).
Source: asks/2026-12-25-spell-levels.md. Adds to: DR-022, DR-447, DR-448. Capability: I-play/spellcasting.feature.

### DR-451 · Migrate spell families before inventing more · 2026-12-25 · active

While SRD alignment remains open, start with the concordance. Prefer completing a family, correcting an inherited
spell or clearing a rule that blocks several spells. Pair new invention with progress on migration. Count the spells
that resolve by the SRD and those proved in play separately. A new name earns neither.
Source: asks/2026-12-25-spell-migration.md. Adds to: DR-022, DR-168, DR-450. Capability: I-play/spellcasting.feature.

### DR-452 · Three studies at each spell level · 2026-12-25 · active

Give each school and domain three playable studies per level from Orsino or the SRD. Schools may teach a spell
together. Keep its own school and list visible. Measure exact levels against the caster’s list and report spells
borrowed from other lists separately. Use the same rule for the lesser and greater spell, limiting the lesser by
time, targets or the strength of spell it can meet.
Source: asks/2026-12-25-spell-studies.md. Adds to: DR-450, DR-451. Capability: I-play/spellcasting.feature.

### DR-453 · Minor schools · 2026-12-25 · active

Offer minor schools from the mage's page of arts at first level. Choosing a focus gives the mage a title.
Keep a subschool on each spell, using the SRD heading where given. A subject can run across the major schools.
Build each course out from a signature spell, with a playable lesson from cantrip to ninth level.
Source: asks/2026-12-25-minor-schools.md. Adds to: DR-452. Capability: I-play/spellcasting.feature.

### DR-454 · Shared spell lists · 2026-12-25 · active

Fill the thinner lists first from Orsino and the SRD. Share a spell's effects across lists and keep the
level of each list. Record the borrowed list and leave differences in resolution visible until play proves them.
Source: asks/2026-12-25-spell-migrations.md. Adds to: DR-453. Capability: I-play/spellcasting.feature.

### DR-455 · The false pay office · 2026-12-25 · active

Let a company exploit the Mint’s law of wages once. Recalling a column relieves a town and adds the same
soldiers to a vault. Let equipment, a spell or a fight decide the price of using the press.
Source: asks/2026-12-25-false-pay.md. Adds to: DR-446. Capability: II-world/deep-sites.feature.

### DR-456 · One SRD rule at a time · 2026-12-25 · active

Take one engine blocker through a playable spell. Maze tests a full turn spent escaping a hold by
an ability check. Only an effect that asks for the check gives its captive that chance.
Source: asks/2026-12-25-maze.md. Adds to: DR-022, DR-454. Capability: I-play/spellcasting.feature.

### DR-457 · Groups of spell targets · 2026-12-25 · active

Prefer spells close to the source rules that share a small gap in the engine. For a group within
thirty feet the player chooses the first foe. Fill the remaining places in the same battle zone,
taking the smallest Hit Dice first when the spell counts dice. Show the group before the cast.
Source: asks/2026-12-25-spell-groups.md. Adds to: DR-456. Capability: I-play/spellcasting.feature.

### DR-458 · Arcane spell review · 2026-12-25 · active

Give each arcane school a reviewer. Check the numbers, targets and effects of every spell,
including the spells inherited from other lists. Prefer a catalog correction where the rules
can already carry the spell. Prove changes to shared rules in play.
Source: asks/2026-12-25-arcane-corrections.md. Adds to: DR-457. Capability: I-play/spellcasting.feature.

### DR-459 · Clerical spell review · 2026-12-25 · active

Review the prayers of each clerical domain on the same terms as the arcane schools in DR-458.
Include shared versions and the prayers available to all clerics. Check targets, saves, numbers
and conditions against the source, and exercise corrections in play.
Source: asks/2026-12-25-divine-corrections.md. Adds to: DR-458. Capability: I-play/spellcasting.feature.

### DR-460 · Source spells before new spells · 2026-12-25 · active

Rebuild the cycles around SRD and Orsino spells. A specialist can study a spell of another school
without changing the spell's own school. Keep original lessons for the minor schools, light, sound,
dreams, the three lesser forms and the two calls of the Mint. A domain without a native cantrip
teaches its first study. This changes the opening choices and gives up some unique prayers.
Source: asks/2026-12-25-spell-pruning.md. Amends: DR-447, DR-448. Capability: I-play/spellcasting.feature.

### DR-461 · Count SRD titles and prove shared rules in play · 2026-12-25 · active

Give each unmapped title one first task. Count it once across lists. A mapped title may still need
rules work. Start with stationary clouds that stay in a battle zone and affect its new occupants.
The first exposure counts against the duration. Later exposures use round boundaries. Movement of
a cloud and persistence outside battle remain open.
Source: asks/2026-12-25-spell-engine.md. Adds to: DR-460. Capability: I-play/spellcasting.feature.

### DR-462 · Follow a spell through the world · 2026-12-25 · active

Prove travel with a company and a paid arrival. Give repairs a particular object and a visible
change of state. Keep a weapon enchantment on the blade through a handoff and test it against
a monster’s defences. A wand uses its own caster level in the field as in a fight.
Source: asks/2026-12-25-field-magic.md. Adds to: DR-461. Capability: I-play/spellcasting.feature.

### DR-463 · Three evocations at each level · 2026-12-25 · active

Give each level of evocation three distinct spells an evoker can learn. Keep a reason to choose
between them, including ways to protect a caster, change the light and answer one dangerous foe.
Source: asks/2026-12-25-evocation.md. Adds to: DR-462. Capability: I-play/spellcasting.feature.

### DR-464 · Choose metamagic when casting · 2026-12-25 · active

Offer a different casting of a known spell through a feat and a higher slot. The choice belongs in the
fight, and the cost and result must be visible before the spell is cast. The spell in the book stays the same.
Source: asks/2026-12-25-metamagic.md. Adds to: DR-179. Capability: I-play/spellcasting.feature. Rows: OR-8184.

### DR-465 · Review the whole wizard list · 2026-12-25 · active

Compare each SRD wizard title with the arcane book. Count a shared spell when the wizard can
learn it at the listed level. Prove the cast and record the limits of each adaptation.
Source: asks/2026-12-25-arcane-migration.md. Adds to: DR-179. Capability: I-play/spellcasting.feature.

### DR-437 · A country can be opened by whoever asks, and moved on by itself; the first of it is a proof and one round trip fewer · 2026-12-26 · active

"I'd make the world independently openable and advanceable": a generator, a test, an authoring tool and a campaign open the same country, ask the same question and get the same answer. The line is drawn between a prepared world (silver, DR-114) and a running one (gold), and a client goes on being given only what its player knows. The lead's calls, which can be taken back:

- **Already done since the review was written:** its toll standing in a country that is not all made (OR-11295), and the warrior's page that led nowhere (OR-11106). What is left of its second step is the toll moved on with nobody playing (OR-11898).
- **In beta, only what makes a start cheaper or says where its time goes:** the stories placed before the country's texts are written (OR-11296, raised to P2 and next for a helper), since a start is the one exit condition of speed unmet; and the opening of a country timed apart from its making and from its first page (OR-11899).
- **One small spec now:** the same inn, store and tolled road opened from typed values and from Kyr (OR-11897). It says how much is independent already, and costs no engine.
- **In gamma, in the review's order:** the watch that passes unplayed, two rooms joined by a proposal (OR-11006), then whether `kyr-world` is a package. The trade: no package is cut in beta for a boundary only one caller uses.
- **The sixth step is the game's own work already:** a choice that has changed a price, a way or a friend by the second homecoming (OR-11670).
Source: asks/2026-12-26-openable-world.md. Adds to: DR-114, DR-403, DR-414. Capability: VI-platform/startup.feature.

### DR-438 · Virtues in five colours are tried in a laboratory first, by what blows and guards do and never by a colour's bonus · 2026-12-26 · active

"It could be a fun experiment to run?" It is run, small, and outside the game. The owner's table was reckoned by hand first: all ten matchups fall as the paper says, and two of them (Green over Gold, 18 to 16; Gold over Violet, 10 to 8) hang on two points of harm in twenty-four. The lead's calls, which can be taken back:

- **The order of proof:** each blow and guard of the table through the game's own resolution, the three-colour ring and then the five (OR-11940); then the same with real characters, one virtue changed between two readings (OR-11941); only then several virtues of a colour (OR-11942) and the standing suite over callings and levels (OR-11943).
- **No table of winners anywhere.** A colour's advantage is read from fights, as a tendency with its margin, and a ring that does not hold is reported as not holding.
- **It uses what there is:** `scripts/balance/duels.ts` already fights every pair and finds the rings; the forecasts and the yard are the ordinary engine. What the rules cannot yet say (a cap on a blow, a limited parry, harm put off) is listed, and a general form is added only where the laboratory needs it.
- **Nothing reaches a player from it** (DR-234), and no colour of it is the Atlas's until it is a rule of the game: an indicator says why a row matters (DR-031), never what a virtue is.
- **It holds up nothing in beta:** one helper, and it stops at the ring of five and one pair of real characters. Virtues as a part of a character, and their kinship with the five resources (OR-11944), are gamma's.
- **"Generosity through simulation"** is gamma's preparation: the domains there are, what can be done in each, and the few additions that would unlock most (OR-11945).
Source: asks/2026-12-26-virtue-tournament.md. Adds to: DR-431. Capability: I-play/fights.feature.

### DR-439 · One or two helpers audit and derisk the maturity path all the time; the first thing asked of them is a town prepared once and opened twice · 2026-12-26 · active

"Increasingly think we should have 1-2 agents auditing and derisking maturity path continuously more or less." So a stream of its own, beside defects and the world: it reads the path ahead of the builders, proves or breaks the next boundary with the least code that will do it, and leaves a contract, a measurement or a row rather than a rival branch. It counts within the five or six helpers there may be at once. The lead's calls, which can be taken back:

- **What it hands over, each time:** what is already true (reviews and rows run behind the code), what the next step needs and what it costs, measured, and one small thing that can land. Where a step is not worth its price it says so, and the row is lowered or closed.
- **The milestone on the board** is the review's: prepare a town once, open it twice, change the economy in one life, resume it, and show why the price changed (OR-11960). Its contract is two tolled roads and one inn, in which one toll lifted leaves the inn dear.
- **First, who moves a watch on:** the settling of rules called with its world, its rules, its clock and its draws given to it, the campaign's own order and results matched before a second duty is moved (OR-11898).
- **The rumour path has a cutover and a ceiling:** ten seeds the same in identities, commitments in their order, slots, refusals and reasons, modules and the inn's last rumour, then one writing (OR-11296). Measured, the second writing is 2 to 4 in a hundred of a start; it is worth doing for the seam as much as for the time.
- **The setting's words stay with the setting:** `RegionLedger` knows innkeepers and priests, and is a producer; what the kernel's side takes is identities, relations, constraints and commitments.
Source: asks/2026-12-26-prepare-once-open-twice.md. Adds to: DR-437, DR-360. Capability: VI-platform/startup.feature.

### DR-466 · Every live defect is given one verdict, and no batch files more than it closes · 2026-12-26 · active

"It might be good to try to staunch the bleeding at some point too and get an agent to triage/derisk/prune our 500+ open defects." Counted: 544 live, none at P0 or P1. On 22 December there were 471, 24 of them at P0 or P1: the worst were closed, and the count rose by 73. The lead's calls, which can be taken back:

- **One verdict a row, each with its evidence:** *mended already* (a spec or a replay on today's code shows it); *its place is gone* (the page, component or adventure it names is no longer there, named with what replaced it); *a duplicate* (of the row that names the cause); *a want, not a fault* (moved to its capability's file); *let go* (a P3 no one has met again, that blocks nothing and stands in no direction of the owner's: a line of the record, which can be revived); or *true*, and then its cause.
- **True rows are gathered by cause,** and the causes are ranked by how many rows one mend would close and whether a first hour meets them. The defects' helper mends from the head of that list, not row by row.
- **A verdict never hides one.** A row that turns out worse than its priority is raised the same day, P0 and P1 with it, though the gate reads none today. Doubt keeps a row live.
- **The inflow:** a fault mended on the branch that found it is told in the commit and not filed; a new sighting of a known cause is added to that cause's row; and each landing batch says how many it filed and how many it closed, the first not above the second. It is a reading and not a gate, so that no one leaves a fault unfiled to pass.
Source: asks/2026-12-26-triage-open-defects.md. Adds to: DR-002. Capability: VI-platform/docs.feature.

### DR-467 · The next proof is a homecoming: what a finished undertaking leaves is answered by somebody, and one prepared country is opened as two rooms · 2026-12-26 · active

The owner passed on a review of main at bdb489a902: "when a player finishes or sets aside an undertaking, does the world give them a reason to choose another?" It asks for homecoming for the Game, typed placement for the World, and cold play and timings on one build for Instruments. The two warriors it names were walked again page by page the same hour, and each loses its purpose at one press:

- **s8's, press 17, the ring-room of Light Tower.** A ruin's aim is to go and see, and is over as its far room is reached; nobody who told of the ruin ever hears what was found, and twenty-seven pages follow with nothing held. Of the nine longest such stretches in the lives read, five begin in the far room of a ruin (s8's tower, and kite's w1 and w6, each met by two lives). What is missing is a consequence in the world.
- **s22's, press 68, the Scale Church of Pellam.** Fifty-two pages follow in a town with a con, a landing at two on the third day and eleven endings, whose adventure declares no Objective. So do 31 of the 63 adventures. The stakes are there and told; what is missing is that the company is ever asked for its part in them.

The lead's calls, which can be taken back:

- **Mended in that order, and not with an aim the engine makes up.** Whoever told of a ruin hears of its end, answers it with something of their own (pay for what was found, or the next thing they know), and may be passed by. Then an author's Objective where a story has its stakes already, Pellam first, each held by what the company has learned.
- **Over, lapsed and set aside are three things** (OR-11551): the language says which part of an aim is its end, by a word of its own (`Objective … when … until …`, 26 December), before any page tells the difference.
- **Two rooms before the rumour path.** The review would have the typed placement (OR-11296) built next. It is kept third: measured, the writing it saves is 93 to 169 ms of a start of four to six seconds, while two rooms opened from one preparation, one toll changed, the service stopped and both resumed (OR-11960) say what a prepared country lacks. The play service is the second consumer that contract asks for.
- **One build, read both ways.** Once the batches in hand are on main, its performance, its world gate and a blind run at the site are read at the one revision; the readings of 24 December are not carried forward.
- **Three answers at the close-out, kept apart:** whether three blind runs in a row clear the bar; whether a consequence is recognised and used over two outings (OR-11670); and which speeds the deployed build meets.
- **A second setting's story of the same kind** waits for the first two mends and the two rooms.
Source: asks/2026-12-26-homecoming-and-two-rooms.md. Adds to: DR-437, DR-439, DR-433. Capability: I-play/gold-thread.feature.

### DR-468 · A model that connects is taught to narrate before it plays: one guide, sent at the handshake and in capabilities · 2026-12-26 · active

"It could be good to have narrator styles described so there's a consistent gloss when chatbots connect. 'Learn how to narrate' somehow as part of their onboarding trail." The owner's points: choose or design an interesting campaign; stay within a scene and a character; invent no actions once the game has started, but adjudicate the player's own; play a strategic adversary without narrativizing; the player is always "you", in-world, an adventuring band, with italics for direct action and indirect speech and simple formatting otherwise.

The lead's calls, which can be taken back:

- **One guide, two channels.** It lives in src/cli/service/play-narration.ts. It is sent as the MCP server's instructions at the handshake, and returned by `capabilities` as `narration`, so the CLI, the HTTP API and MCP read the same words. It is not a separate tool: a model that never calls one would never read it.
- **Each point is bounded by what the tools can do.** "Design" a campaign means shaping one from a world seed, a drafted character and a private situation; natural-language world creation is still unsupported. To adjudicate, the model names the offered action nearest the player's request, proposes an adjudication where one applies, or says plainly that it cannot be done yet; freeform adjudication is not offered. The adversary is played as choosing which threat to bring forward, never as moves the engine did not make.
- **Instructions do not cure fictionalizing.** They narrow it, but a model will still fill a thin observation. The lasting cure is the engine's: observations and receipts rich enough to retell (DR-120's typed consequences), and an adjudication path wide enough that a player's request reaches the world rather than the prose (DR-045). A teleplay checked against its receipts can then measure how often the narrator outruns the record.
Source: asks/2026-12-26-narrator-guide.md. Adds to: DR-045, DR-283. Capability: V-language/three-interfaces.feature.

### DR-469 · The narrator meets ground rules before play; it pursues only to the next moment that is the player's; the walker is a DM's tool · 2026-12-26 · active

"Let's try to level this up significantly if we can!" The owner asked for semantic stopping points, canonical and action fidelity, latency told apart by layer, one strict-DM contrast, open-ended adjudication by Mercy, and a welcome like a BBS's, with four ground rules: do not break; always be closing; narrate honestly, never adjudicating a system shock ("you can fudge anything but death"); never read out or number the four actions. On pursuit: "the agent should still have to choose at each juncture", yet "any useful behavior for building or testing or playing Kyrie should be expressible over MCP".

The lead's calls, which can be taken back:

- **The welcome and the ground rules come first.** play-narration.ts holds a short welcome in a narrator's voice, the four rules and the guide. They are sent at the handshake, returned by `capabilities`, and the rules come back again with every start and resume, where a model that skipped the handshake still meets them. The welcome's prose is the lead's own. The Tomb of Horrors line the owner quoted is kept in the ask, as its tone's source, and is not shipped.
- **Fidelity is in the guide, not yet enforced.** Keep the engine's own words and warnings, and tell interpretation from fact; offer as choices only what is offered, together with the character's own capabilities, and say plainly when a wish is not yet possible.
- **`pursue` commits the narrator's own plan** (one to eight offered actions). It stops before an action no longer offered, and after a step whose receipt holds a discovery, expense, risk (a check), conversation (dialogue, a continuation, or a talk begun), harm, a condition gained or lost (a light gone out), setback, growth, fight or ending; moving alone never stops it. The choice at each juncture stays the narrator's. A strategic decision is the point at which pursue hands back. The page marks no risk before an act, so a risky act stops after it, not before.
- **The walker stays the DM's.** `autoplay` lets the lab's walkers choose among the offered actions: every temper but the gold, which acts outside the command path; up to 24 steps (one stretch); and, with `stopAt: 'moment'`, it stops wherever pursue would. A player-scoped narrator cannot set one going.
- **Death is the dice's, mechanically.** `propose_adjudication` and `adjudicate` refuse while anyone in the company has fallen; a fall, a death and a system shock are never adjudicated.
- **Latency is told apart by layer.** Every HTTP request's log line carries the tool, the service's milliseconds, the encoding's, the bytes and the receipt. Measured on ChatGPT's first 131-receipt game: the median gap between its tool calls was 3.62 s, of which the server took 205 ms (p90 437) and the engine 123 ms (p90 239). The MCP handshake's extra three round trips through the tunnel took 0.66 s: the SDK answers 400 to protocol 2026-07-28's `server/discover`, and the client falls back to `initialize`. The rest is the model's. The lever on Kyrie's side is the handshake; the narrator's own pace is the larger one, which the ground rules and `pursue` address.
- **Open-ended adjudication by Mercy is designed, not built** (built: DR-472). doc/design/adjudication-by-mercy.md: a proposal names a skill, a difficulty and its effects only as Mercy phrases from the scene library, and is lowered to one Kyr action installed on a copy as the Merrow surety is. Refused by name: hit points, conditions, death, and magnitudes past a cap. Its risk is compiling at run time within a command's budget. Recorded as OR-12011.
- **Every useful act of building, testing or playing is to be reachable over MCP.** That is a direction, recorded as OR-12010, not yet a census.
Source: asks/2026-12-26-dm-fidelity-and-ground-rules.md. Adds to: DR-468, DR-045, DR-016. Capability: V-language/three-interfaces.feature.

### DR-470 · One meaning for an undertaking from its declaration to its outcome, and a prepared country whose cost is known · 2026-12-26 · active

The owner passed on a review of main at 79405209ad. It holds two milestones done: a small country opened from Kyr and from values, and two rooms of one country kept apart through a restart. The roadmap it asks for is taken, in its order; the lead's calls, which can be taken back:

- **An aim's end, now.** The word for it (`until`, OR-11551) is built. What is next is the review's own: the act that ends an aim records which aim, and whether it was done, lapsed or set aside, and the page reads that record (OR-11552); then the readers that still take a condition as written (OR-11678). The words "Your aim is met" are said of an end that came, never of a circumstance that went.
- **The cost of opening, now, beside it.** One build and matched seeds: a fresh country, a second room on it, a process begun again, and a first act pressed at once, with what recurs in each and the spread between runs (OR-11899), before any other work is done for speed. The figure for speed that follows is said before the change and read whole after it, p95 and memory with it.
- **The count of pages with an aim is an instrument, not a goal.** An aim is written where a story has a stake, and an adventure is done when somebody recognises how it came out and offers something to take or pass by. DR-467's rule stands: none is made up by the engine.
- **Two rules of price** (OR-11962, OR-11961), built the same day: the toll's coin is what everybody pays, put on the meal once and taken off once; a haggle is won of one trader for all they sell (the owner, 15 November), so it stays won while tolls come and go, through a watch and a restart. The review would have had a haggle hold for one purchase: that is not taken, since the page promises a coin less on each thing on the shelf. Another life's company sees the public price. Whoever keeps the inn says why food is dear, everyone there names who keeps the bar, and the keeper says when it is over.
- **The typed way into placement stays at P2, for the boundary and not for speed** (OR-11296). A helper would have had it lowered, the saving being 2 to 4 in a hundred. What it gives is a country's rooms and ways as values that placement reads, which the next consumer needs. It begins once the timings are fixed, and it is held to a placement made impossible on purpose, since none of the ten seeds refuses one.
- **Then** the story of the same kind in Tethys (OR-11669, with what it cost its author, OR-9280), a change with a name only if both stories repeat one (OR-11271), and the thing seen, earned and used on the next outing (OR-11670).
- **The package waits** (`kyr-world`) until those consumers have settled what it would show.
- **The verdict is read at one revision,** as DR-467 has it. The first such reading is of 79405209.
Source: asks/2026-12-26-one-meaning-and-measured-cost.md. Adds to: DR-467, DR-437, DR-439. Capability: I-play/gold-thread.feature.

### DR-471 · What a world is, written once; and a homecoming that answers what was done · 2026-12-26 · active

The owner passed on a second review of main at 79405209ad. It puts the save boundary first and what counts as success second. Most of both was built that afternoon and is not on main yet; what is taken from it is what was still missing. The lead's calls, which can be taken back:

- **The save boundary** is built as the review asks (OR-7740): a room's file is its own life, beside its country, kept once by the digest of what it is. An ordinary command writes nothing of the country; a stop between the two leaves what stood last; a request made before a restart is answered as it was; a room kept whole by an earlier build is read as it is. Measured on s0: 2.6 MB a room beside one country of 18.8, where each room was 21.4, and a later command 155 ms where it was 811. **Not yet:** a country drawn in play is the room's own, and all 8 MB of it is written by every command after. It becomes an artifact of the room's, by its digest, written once.
- **What counts as success** is the author's word `until` (OR-11551), and the act that ends an aim records whether it was met, lapsed or led on, and by what (OR-11552). The review's four cases are one spec, with a condition written out and by its name (test/small/aim-ended); the third, an aim set aside and taken up again, was added for it. A change with a name (OR-11271) waits still: the favour in Tethys did not ask for one.
- **Which rule owns a price:** the toll's coin goes on once and comes off once, beside whatever a haggle or thanks did, as the review has it. The separate parts of a price are not kept: both orders, two roads, the least price and a restart agree without them.
- **A homecoming answers what was done.** Whoever sent the company to a ruin hears that it went, and says the same whatever happened there. They are to answer the outcome: what lived there dead or left, its treasure brought or not; and offer something that may be passed by (OR-12078). This comes before any further aim is written, and before the next outing (OR-11670), which it leads to. Built the same day: whoever was left alive or never met has a price put on them, which is what sends the company back; and a den is smoked out rather than burnt, since half of them are water-stairs and stone yards. To be taken back: the shepherds' purse is new coin, twenty to sixty a ruin.
- **The heir's debt is nine thousand of the ten** (OR-12062, from the blind run of the same day). A hundred could not be failed. After the fifth day an heir has a thousand at most, ten times another life's purse and no longer a hundred times. The owner's purse of ten thousand stands, and so does buying widely, for four days or at the house's cost.
- **`kyr-world` waits,** as DR-470 has it: the artifact on the disk is the first thing that is world and not turn, and need not settle what a prepared country is.
Source: asks/2026-12-26-save-boundary-first.md. Adds to: DR-470, DR-467. Capability: VI-platform/saves.feature.

### DR-472 · A narrator rules a player's own attempt: one action, written from Mercy phrases or Kyr changes, compiled on a copy and vetted change by change · 2026-12-26 · active

"Let's try to make a much deeper pass for adjudication if we can!", then "It really needs to be as fully general/powerful as we can make it."

The lead's calls, which can be taken back:

- **A ruling is an action like any other.** `propose_ruling` writes one Kyr action, extending the place's own module (`under` its installation), installs it on a private copy, and returns its terms; `rule` names the same proposal id and commits it. Its check is the keyed draw; its receipt is `adjudicated`, its consequences the world's delta; it is saved compiled, so it outlives a reload and a replay.
- **Its effects speak the authors' vocabulary or Kyr's.** Each effect is a Mercy phrase from data/rules/scene.mercy, its holes filled only by the place's own names, or one Kyr change (Assert, Retract, Increase, Decrease, Give, Spend, Set) of names alone: no string, block or query; another module's names are refused.
- **The authority is the compiled change, not the words.** RulingVet reads what the action compiled to. A body, a place, a power, the dice and every goal or ending an installation reads are refused, as are the world's verbs that make things. A truth may be learned only if some act of the world already teaches it. Gold and rations are capped at 10 and items at 2, and standing moves by at most 2 per person. A gain needs a check, and a failure cannot reward. Phrases for a death, a fight, travel, a companion's own will and the dice are refused by name before compiling. Nothing is ruled while anyone has fallen (DR-469).
- **Once, or once a day.** A ruling is latched per attempt (`ruled_<key>`). One with `standing` teaches the world an act offered again at that place, once a day (`ruledNext_<key>`). Either way the same words are not ruled twice; a standing act is then commanded like any other.
- **`with` a person.** The act is offered only while they are there.
- **Measured.** On the Long Man, a proposal takes 0.3–0.45 s (compiling and vetting on a copy) and a ruling 0.6 s, against the engine's median of 123 ms a command.
- **A save another build made holds no room.** The owner found all four rooms refused as of another build, and none could be started for the room limit. Such a save is now listed `resumable: false` and not counted against the limit. A DM may try it on this build with `resume_session` and `acrossBuilds: true`, after which it is saved under this build. There is still no save-compatibility promise (DR-013). A served tree is not to be edited while it serves: the build is a hash of its sources.
- **Not yet:** partial successes and opposed checks; a cost in time beyond the act's minutes; rulings the opposition initiates; rulings outside an adventure's own places.

Source: asks/2026-12-26-deeper-adjudication.md. Adds to: DR-469, DR-045, DR-013. Capability: V-language/three-interfaces.feature.

### DR-473 · A narrator designs a generated world before it is drawn: its country, where a life begins, and no opening unless named · 2026-12-26 · active

"Let's try to think about campaign _design_ as well, ie the DM should be able to define at least some things about the world", then "It would be nice for DMs to be able to specify time of day and setting to start out -- and whether or not there will be an opening (ideally "no openings" I think)".

The lead's calls, which can be taken back:

- **A design is an input to the draw, not a patch.** `start_session.country` names the land, the people and the faith; each is given to the region template as its own input (CountryDesigns), and Deem draws the rest from it. Kept in `Drawn.country`, so a resume and the country beyond draw it the same. An authored campaign takes none.
- **Only what the tables draw.** The choices are the region tables' own values (`capabilities.design.country`). A gnome or halfling country breaks in tables grouped by people, so it is refused until they have groups (OR-12018).
- **Previewed, read only.** `draw_country` returns the country as that seed and design draw it, with the origins it offers in their own words. The origin is the setting a life begins in.
- **No opening at the text table unless named.** The service already began in none; it is now said and validated (`opening`: an id or `none`). The browser keeps its openings: this is the text table's default, not a change to creation.
- **The hour is not faked** (OR-12017): beginning later by waiting is the player's act and loses the origin's first-hour lines; doc/design/text-table-design.md sets out the real build.
- **DR-234 holds:** a text-table option is reachable by every text-table player; the browser may offer it later.

Source: asks/2026-12-26-campaign-design.md. Adds to: DR-472, DR-469, DR-376. Capability: V-language/three-interfaces.feature.

### DR-474 · A hosted table: the player's own model narrates, each account keeps its own rooms, and an idle room makes way · 2026-12-26 · active

"It might be time to think about productionizing so I am able to play even when this machine is offline ... figuring out some simple user auth strategy, developing simple marketing copy and instructions for setup, bootstrapping the onboarding flow ... make sure the API has the right verbs and capabilities -- we should inventory those as part of this".

The lead's calls, which can be taken back (doc/design/hosted-table.md):

- **Bring your own narrator.** The player's ChatGPT or Claude pays for the model; Kyrie hosts the engine behind the same MCP. Its cost is a live room's memory (230 to 460 MB measured), not inference or disk.
- **Accounts are tenants.** `KYRIE_OAUTH_PLAYERS` (subjects, or `*`) admits accounts the issuer signs in; each is a DM over the rooms it opened alone, another's answered as absent, its room limit its own (PlayRooms). The owner stays a DM over all. Kyrie stays a resource server; sign-in is a hosted issuer's (AuthKit or any that signs JWTs for /mcp).
- **An idle room makes way.** At the room or memory ceiling the least recently entered room no request is in and no fight holds is put down, and read back when entered again; a new room is refused only when none is idle.
- **Deployed on the owner's word only.** Fly is configured, never deployed; it, the issuer and any money are the owner's accounts. Money waits for players who come back (the bible's fifth expedition) and for a save promise (DR-013).

Source: asks/2026-12-26-hosted-table.md. Adds to: DR-468, DR-469, DR-473. Capability: V-language/three-interfaces.feature.

### DR-475 · The first frame makes only what it shows; then a blind second outing · 2026-12-26 · active

The owner passed on a third review, of main at 17e6702766, "if they help with our sequencing". It asks four things in an order, and the order is taken. The lead's calls, which can be taken back:

- **The first frame's demand** (OR-7850, OR-11899). Asked which read of the first page pulls each held-back story in, the answer was: none. On twelve lives begun on the way in to a town, or at its edge, six to eight stories were made before the frame because one row leads to the green they stand on, and the frame is the same to the letter without them. Two things did turn on them. The town's plan was set out again round each as it came, so it now lays the town's own places first; and one row told of a way in that nobody had found (OR-12160), which was a fault. A life begun a step from its green now makes none of them first: 7.1 to 4.2 s on a1, 7.2 to 5.2 on kite, 10.5 to 7.3 on a3. **The cost:** a hand that presses at once waits longer for its first act (1.1 to 2.6 s on a1), though page and press together are shorter or the same; and a few ways on the town's plan cross that did not.
- **An ordinary turn is its own number** (OR-12075), read by the experience gate's walk and never by how fast a room is written, and set right for the machine by the fixed reckoning the gate times beside it. So read, the middle turn was 86 ms on 24 December (the median of the 23 readings before the step), 103 at the revision reviewed and 89 now: that part of the regression is gone. The slowest one in twenty was 143, then 323, and is 224: what is left is a few turns, and the next cut goes to them.
- **A blind second outing** is the next play that is read: a stranger comes back to a town with something done or left undone, unprompted. What is recorded is the first place a consequence is overlooked, misunderstood, or understood and passed by: three findings, not one.
- **The next cut of the platform** is the country taken up past a march (OR-12121): a command after it writes none of what has not changed, and both countries are resumed as they were. It is built and is landing after the first frame.
- **An effect a story says three times** (OR-11271): Tethys's was written again with a form that exists, the core's log teaching what each of three acts had asserted. When it happens, what is recorded, what leads there, what the page says and how long it takes are the same, and the author says it once. No word is added to Kyr; the row is put off until a repetition is found that no form carries.
- **No further package is split off** until it can be said who would use it, what work it saves and what would be seen.
Source: asks/2026-12-26-first-frame-demand.md. Adds to: DR-471, DR-470. Capability: VI-platform/startup.feature.

### DR-476 · Four or five helpers most of the time, those past the first two ahead of the queue · 2026-12-26 · active

"Remember you should try to keep 4-5 agents going most of the time if you can -- they can be derisking upcoming stories or similar, they don't have to compete with landing queue". One or two build what lands next, each on its own branch and capability; the rest read ahead, measure, audit, or prove the riskiest part of a story not yet begun, and may build a small mend they are sure of. The lead alone lands, one batch at a time; the queue's heavy runs go first. What DR-343 guarded against, four builders turning main red in a day, is guarded by the queue and its full CI run.
Source: asks/2026-12-26-helpers-ahead.md. Amends: DR-343 (one builder at a time), DR-352.

### DR-477 · What a narrator can reach: a ruling's consequence comes due later, a country holds the adventures chosen for it, and a room keeps its narrator's notes · 2026-12-26 · active

"Let's do another pass really trying to identify what's possible here with adjudication and the broader campaign management/design side of things".

The lead's calls, which can be taken back (doc/design/dm-reach.md, the survey of every lever with its cost):

- **What comes due later.** A ruling's `later` (1 to 72 hours, on success, failure or either) is a measure set to its due watch and a rule that keeps it once, wherever the company is, its words heard only where it was ruled: in the world from the moment it is ruled (DR-045), vetted under the ruling's caps, and never a gain on a failure's side or either.
- **Chosen adventures.** `country.adventures` names up to four scenarios, placed first where the country can hold them and refused with the library's reason where it cannot; kept in Drawn.country, so replays and the country beyond draw the same.
- **The room's desk.** `note` keeps the narrator's private notes with the room, never read by play; `close_session` puts a room aside (closed/), no longer listed, resumed or counted.
- **Not built, costed:** a companion's or a contested check and degrees of success need the dice port; a narrator still makes no one and nothing new, and never moves the opposition, only brings an engine clock forward.

Source: asks/2026-12-26-dm-reach.md. Adds to: DR-472, DR-473, DR-474. Capability: V-language/three-interfaces.feature.

### DR-478 · The hosted table on Fly carries OpenAI's tunnel beside it, so ChatGPT plays there before any sign-in is built · 2026-12-26 · active

"include some guidelines for how to test the productionized flow you designed on fly and what steps the agent would have to do and what I might need to do as a human operator".

The lead's calls, which can be taken back (doc/design/hosted-table.md, "Trying it on Fly"):

- **The tunnel first, OAuth after.** The Dockerfile's `hosted` target (fly.toml's) runs the service and, where a tunnel's id and key are set, OpenAI's tunnel client (fetched from its release, checked by digest) dialling out to it with the DM's bearer: the same way in as the tower's, with no issuer to stand up. OAuth (DR-474) stays the way in for anyone else; both can run at once. The default image is unchanged.
- **Prepared, not opened.** The app, its volume and a DM bearer were made in the owner's organization and smoked over MCP, then the machine stopped; the tunnel's key is the owner's to set.
- **Who does what:** the owner chooses the tunnel, sets its key and spending limit, and starts or stops the machine; an agent deploys from a reviewed commit, backs up rooms before a build changes, smokes every deploy and reads the logs; neither prints a secret or scales past one machine.

Source: asks/2026-12-26-fly-trial.md. Adds to: DR-474. Capability: V-language/three-interfaces.feature.

### DR-479 · A ruling's check is made by one of the company, helped or hindered, against a difficulty or a person, and comes out by degrees · 2026-12-26 · active

"Let's think carefully about adjudication even further, and make sure it's as powerful and useful and general as possible".

The lead's calls, which can be taken back (doc/design/dm-reach.md, "Making a ruling more real"):

- **The engine's, not the ruling layer's.** `check`'s first argument may be a member, who makes it alone; a difficulty may carry an `edge` (the higher of two dice, or the lower, each from a stream of its own) and keep its `margin` (`keptMargin`, core.kyr) before the act's changes are read. Authors have all three as a ruling does.
- **Advantage is earned at the table, never granted.** A ruling's edge is a helper's (one of the company, awake and present) less a hindrance the narrator names with why; it is never more than one die either way.
- **A contest is a passive defence.** Against someone present, the difficulty is 10 and the best of their group's skill (the SRD's passive check), so the roll stays one keyed throw, replayable.
- **Degrees at five.** A strong success (beating the difficulty by five) and a bad failure (missing by five or more, the SRD's) add effects and words under guards of the margin, vetted as their side's and under the one tally.
- **Still refused:** a ruling makes no person, no death and no fight, and never touches a fall or system shock (DR-469).

Source: asks/2026-12-26-deeper-adjudication.md (its later two). Adds to: DR-472, DR-477. Capability: V-language/three-interfaces.feature.

### DR-480 · An adventure is integrated at once, and what its author stumbled on is mended before the next author comes · 2026-12-26 · active

"our ritual with the adventures should be integrating them as quickly as possible; and also addressing any feedback and fixing them quickly so the next author runs into fewer problems." Two streams run on the day a branch is seen: one integrates the adventure, and one takes its friction.md line by line, tried on main. Each line comes out one of four ways:

- **Mended,** with a spec, where the wish is reasonable and small. This is what most lines should come to.
- **There already, and not found.** Then the finding is mended: the guide's table of what to look for first, or the refusal itself, which names what was probably meant and where the list is.
- **Another way that works,** written where the author would have looked, when the thing asked for is not given.
- **A row,** for the larger ones, with what has to be proved first. A row is never the answer to a small one.

Source: asks/2026-12-26-adventure-friction-first.md. Adds to: DR-003, DR-034. Capability: V-language/authored-patterns.feature.

### DR-481 · The gate holds the verbs of one page, and only says how many there are over four first hours · 2026-12-27 · active

The experience gate had held the distinct verbs the rows offer over four first hours at 23, the reading of 11 December (160 pages of a warrior, a mage, a monk and a thief on the reference seed, forty moves each). By 27 December the same count read 38, over 164 pages, and the night had been red on it.

- **The game grew broader, and a page did not.** The fifteen since are ways past a band (ask, warn, pretend, drive, throw), what companions and people on the road ask (hold, tell, teach, tend, keep), a chest's puzzle (press), the dark and the camp (lie, sit, rouse, explore), and try and read. No player meets them together: the most verbs on one page went from 11 to 10, and the middle page's stayed at 6.
- **Held now,** each a count that may only fall: the most verbs the rows of one page offer, what a row unfolds to with it (`pageVerbs`, 10), and the middle page's (`pageVerbsMid`, 6). The count over all the pages is still read and printed, with no bar (`verbs`).
- **This changes the instrument, and nothing in the world.** No row was folded, renamed or cut for it, so this line turning green is no gain that a player would notice.

The lead's call, which can be taken back: the count over all the pages held again at a bar set on the game as it is, with its reason.

Source: OR-12350 (the reading, night-1227). Adds to: DR-226, DR-267. Capability: IV-experience/openings.feature. Rows: OR-12350, OR-8559.

### DR-482 · The foes are the picture of a fight's page, and a rehearsal is that same fight with nothing lost by losing · 2026-12-27 · active

Combat "really seems to not be as engaging now at all and somehow lost a lot of what made it interesting as a screen"; "the rehearsal was intended to be _identical_ to the combat experience, just without consequences for losing -- it shouldn't be a separate simulator environment". The lead's calls, each of which can be taken back:

- **The foes hold the page's right half from the head to the foot,** each a fifth or a sixth of the screen's height as was asked on 23 December, and one or two alone larger still. They are pictured at the threshold too.
- **The company, the telling and the hand hold the left,** in that order down the page: who fights for you, what just happened, what you can do. The banner of active time goes. What it told that nothing else did, whose blow falls next, is on that foe's card.
- **The telling takes the room its lines fill,** and the whole fight stays a touch away. No panel stands empty.
- **The clock is seen, not named.** How near each one is to acting is a bar on their card that fills; no page says a beat's number or a role's name.
- **A meter of health is still drawn on the hurt alone, in oxblood** (DR-422, the owner's words); in a fight it is drawn large enough to be watched.
- **A rehearsal is the fight's own page:** the threshold, the hand, the clock, orders, flight and the end, on copies of the company and of a foe they have met or heard of. No page is made for it. Won, lost or fled, nothing of it reaches the world but the dream's lesson, which the owner asked for. The page says it is a rehearsal, and its end offers it again, another opponent, or the way back.

This takes back from DR-441, and from DR-431 before it, that a rehearsal is automatic and takes no command. The trade: trying a build by many fights at once is no longer promised to a player; it stays an instrument of the workshop (Yard.read), and OR-11600 keeps what is left of it.

Source: asks/2026-12-27-combat-screen-and-rehearsal.md. Adds to: DR-378, DR-397, DR-425. Supersedes in part: DR-441, DR-431. Capability: I-play/fights.feature. Rows: OR-12540, OR-12541, OR-12542, OR-12543.

### DR-483 · What the game has said is held to over the presses that follow, and what guides the player is decided once · 2026-12-27 · active

From a review the owner passed on "if it's helpful for sequencing". The fight's page and the rehearsal stay first (DR-482). Beside them, in this order:

- **The return conversation is the next slice.** Its breaks were mended the same morning. It is held as one sequence: from the press before the bell is found, carried by whoever took it up, asked for by somebody who has heard of the tinker or never has, to the page at Aiden's where it is told and answered. Then the same is read on the deployed build.
- **A promise is held across turns by one kind of spec.** Said on one page, acted on some presses later, answered by whatever part of the game answers: the bed from the paying to nightfall, the weapon from the making to the first blow, an aim over two rooms and back.
- **A chain of needs is read as far as it goes** (OR-11332), first in a fragment, with a part that is missing and a part that cannot be reached.
- **Then one undertaking has one decision about what stands in its way** (OR-8751): the obstruction, who or what can help, the act on offer that shows it and why. The menu, the aside, the page of reasons and a remote client read that decision, and none works out its own. What it does not depend on leaves it standing, and what it does depend on renews it.
- **The reopened room's first frame** (OR-12124) follows the ordinary turn (OR-12075), read on one revision, with the first act after it.
- **A passage that joins two rooms** (OR-11006) is studied, not built, until those are in.

No stronger direction is added to the page by any of this. The lead's calls, which can be taken back: the order, and that the study comes before any building of the passage.

Source: asks/2026-12-27-guidance-the-runtime-owns.md. Adds to: DR-470, DR-475, DR-408. Capability: VI-platform/incremental.feature. Rows: OR-12640, OR-12641, OR-11332, OR-8751, OR-12124, OR-11006.

### DR-484 · The title is the game's name and the ways in; the cover belongs to the studio's stab · 2026-12-27 · active

"I think we need to go back to very simple layout, it's currently too noisy and chaotic. Some of those elements (rays, 'cover' styling) could go into a sequence for the studio stab though." The lead's calls, which can be taken back: nothing stands on the title but the name, New Game and Continue in words with no box about them, and the rail's three marks, in both dresses; the embers keep to the page's foot, under the words; what the game is and its edition are said on the cover alone. The stab is a sequence of three within its old length: the seal about the wizard, the seal gone, and he on the cover of an issue.

Source: asks/2026-12-27-simple-title-and-a-world-that-answers.md. Supersedes: DR-399, of the title's plate, line and edition. Capability: IV-experience/title.feature. Rows: OR-12571, OR-12572.

### DR-485 · A person has an idea of the company, of something it did, and acts on it · 2026-12-27 · active

"The world should in general be much more reactive/responsive to you, there should be many more legal actions you can take. We should think in a simulationist way, but also design custom triggers." And: "it would be nice if people had a disposition in addition to a temperament, and a specific idea about you that depended on your actions. If I break something in front of you, it could be intimidating, or make you annoyed at me." The lead's calls:

- **The simulation first, the trigger on top of it.** An idea is the act somebody saw or was told of, by whom and when. How they take it is read from who they are. A messenger or a reprisal is an ordinary arrival whose cause the world holds.
- **No psychology.** No mood that drifts, no meter shown. A page shows what somebody does and says about it, and the reason can be asked for.
- **One small slice in the beta, if it is felt in play:** what is done in front of somebody is answered by them. The rest is gamma's, in the order of the rows.
- **A band may belong to somebody (OR-12576).** Three countries in four, the footpads answer to an institution that
  stands in a settlement; one in four, to nobody. It asks after them, then comes by the road and names a price. The
  calls, which can be taken back: three of the second level, hard for one alone and always payable; twenty-five coin; they
  come once a day until it is settled; beaten, their head pays the company to have it end there.

Source: asks/2026-12-27-simple-title-and-a-world-that-answers.md. Adds to: DR-045. Capability: III-simulation/temperament.feature, III-simulation/witnesses.feature. Rows: OR-12573, OR-12574, OR-12575, OR-12576, OR-12577, OR-12578.

### DR-486 · A fight is trivial when it costs nothing however it is fought · 2026-12-27 · active

The world gate counted the bands that cost a first-level company under a tenth of its hit points, as fought by the game's own tactics. Since a heavy blow is seen gathering (DR-441), those tactics turn every one, and a captain or a hound who fells whoever does not answer had read as costing nothing: 39 in 100 on s0, against 26 before there was anything to answer. The lead's call, which can be taken back:

- **Two companies are asked.** One turns every gathered blow; the other only presses Attack. A band is trivial when it costs both under a tenth: 14 in 100 on s0, and the gate holds it there.
- **What playing well saves is said beside it.** The first company's share stays in the gate's report, held to nothing.
- **The bands cheap to both stay a defect** (OR-12302): the first hour's are left so on purpose, the rest are not.

Source: the lead, on OR-12301 (fights-1226). Adds to: DR-441. Capability: VI-platform/testing.feature. Rows: OR-12301, OR-12302.

### DR-487 · Whoever is of the company is one of the sitters, and one of each calling can be hired where a life begins · 2026-12-27 · active

The owner: "player characters and recruitable party member portraits _must_ be drawn from sitters so that we can compose the party cleanly in combat and backstage scenes. It would also be nice to make sure there's a recruitable character of each class in the starting town." The sitters (DR-379) are cut out of true black by one hand at one distance, so any four of them stand together; the older portraits of player characters each bring a ground and a distance of their own. The lead's calls, each of which can be taken back:

- **One face for one person.** Who is made at creation, who is hired and who joins is painted as a sitter of their calling, their sex and their years: in the talk where they are asked, on the company's page, in the fight and at the fire alike. No two of a company share one, and nobody else in the world wears one of theirs.
- **A calling with nobody left to sit for it takes the nearest who is left,** never a portrait of another make.
- **A people nobody has sat for is not offered.** Every sitter is human. The peoples a life is made of, and whoever a drawn country has for hire, are those with sitters; the others are met as before. In every country the peoples creation offers are read from the sitters' own records, and with one alone nothing is asked: the day somebody of another people sits, a life of theirs is offered (OR-12854). An adventure's own companion of another people still comes along, in the portrait they have, its edge let go into the company's ground, until one of theirs sits.
- **A life written as another people is still played.** A kept life of any people loads, and `kyrie play --as` and the play service's `character` and `party` begin one, in the portrait its people have. What creation asks is another thing: on the page, at the terminal and in the service's `creation_flow` it offers nobody who has not sat, and `--people lizardfolk` (`?people=` on the page), which had begun a lizardfolk's life, begins a life in the lizardfolk's country.
- **A child is painted as a child, or by nobody.** Whoever is said to be under thirteen, and whoever is called a child and nothing more, has the children's painting nearest their years that nobody else has, two years off at the most; where none is left the talk is held over the place itself, with nobody painted in it. No grown person is painted as a child (OR-12900).
- **The company is one picture.** The fight, the company's page and the camp draw its people on one ground, in one light, side by side.
- **One of each calling where a life begins.** Each of the eight callings that go adventuring has somebody in the first town who would come, counted first among those already there, each found where such a one would be, and none of them said on the town's first page.

Source: asks/2026-12-27-the-company-from-the-sitters.md. Adds to: DR-379, DR-482. Capability: IV-experience/paintings.feature, I-play/companions.feature. Rows: OR-12616, OR-12617, OR-12618, OR-12619, OR-12854, OR-12900.

### DR-488 · Two adventures of one idea are melded into one, and neither author's work is dropped · 2026-12-27 · active

The owner, of `adventure/the-tuning-of-saint-orrin` and `adventure/strawking`: "They seem to have _very_ similar content so may be better melded or similar?" Both are the Straw King, crowned for a day with three decrees, written apart. The lead's calls, each of which can be taken back:

- **One village and one day,** under the one id, with the frame that holds the most troubles of one kind: the knots tied to the King's cloak. The other's people come in as knots of their own, and its best turn, that at dusk the village may say anything to the King, stands before the end.
- **The doubling is spent on variety.** The world draws which of the troubles are tied this year, so that two lives meet two days.
- **What finds no place in it is set apart as a situation** the towns and roads can use (DR-003), never deleted.

Source: asks/2026-12-27-two-straw-kings.md. Adds to: DR-003, DR-034, DR-480. Capability: II-world/adventures.feature.

### DR-489 · A deadline an adventure sets is spent by what is asked, and what an act costs is stood beside · 2026-12-27 · active

The owner, of `adventure/soulby`: "I think there's a new adventure at `adventure/soulby` for a subagent to integrate if you haven't seen it yet." It is The Hill Goes Home, integrated whole. The calls made on it, each of which can be taken back:

- **Its three days are spent.** What a person is asked to do takes hours, the kind way waits a night for its answer, and the bones are lifted after dark and laid before light. The quickest ending takes a night, where it had taken twelve steps of a morning.
- **The cheapest way costs the thing people came for.** The hill comes to meet the bones by the straight way, over eleven rows of the damsons, unless a child walks in front of it or it has been sung to (the author's own idea). The rows are down afterwards, and can be stood up again.
- **What was bought is told in the ending it was bought for** (the barn, the purse, the trees, the rope), and stands in the country afterwards.
- **It lies in the north, as the Soulby dale,** heard of from the first town by a milestone.

Source: asks/2026-12-27-soulby.md. Adds to: DR-003, DR-034, DR-045, DR-480. Capability: II-world/adventures.feature.

### DR-490 · Whoever plays through the service is made as the page makes them, and nothing of a room is public but by its DM · 2026-12-27 · active

The owner: "Please integrate `play-qol-1227` and restart the local play service when you can too". What the branch settles, as it was read before it was taken in:

- **Creation is asked by the engine's own questions,** over the service as on the page (`creation_flow`): what the page does not offer is refused there too. The shortcut by name stays, and takes a specialization by its id, name or title, refused where two would answer.
- **A sheet and a painting can be read by whoever is in the room; only its DM can give out a link.** A link is a snapshot, readable by anyone who holds it, for an hour, until the room closes or the service stops. None is given out unless the host has named the address it is reached at (`KYRIE_SHARE_BASE_URL`).
- **Only what the company can see is pictured:** the scene it stands in and the people in it, never in the middle of a fight.

Source: asks/2026-12-27-play-qol.md. Adds to: DR-006, DR-468, DR-470. Capability: V-language/three-interfaces.feature.

### DR-491 · High arcane spells lead the SRD work · 2026-12-26 · active

The sustained priority is high-level arcane magic. Carry shared rules into divine magic and other
parts of the catalog as they arise. Keep the source comparison and a focused test beside each
change. A test of an adaptation proves only the play it exercises.

Source: asks/2026-12-26-high-arcane.md. Adds to: DR-022. Capability: I-play/spellcasting.feature.

### DR-492 · Check each use of high magic against the source · 2026-12-27 · active

A second use of a spell belongs to the same lesson. Gate is the first case. Check both
travel and calling, including the different costs, before treating the comparison as complete.

Source: asks/2026-12-27-gate.md. Adds to: DR-491. Capability: I-play/spellcasting.feature.

### DR-493 · World magic and rulings share consequences, and the books try their creatures in a fight · 2026-12-27 · active

A spell may change a situation outside a fight. Offer the concrete change among the company's intentions. The same change can follow an adjudicated trial through the play session, with the authority of each route kept separate. The encyclopedia can put its creatures, peoples and callings to the test in isolated automatic fights.

(On the branch these were called rehearsals. A rehearsal is a fight the player fights, on the fight's own page (DR-482), so the book's is called a trial: the same engine, both sides by the game's own tactics, to be read. Since 28 December it is watched on the fight's own page, and may be fought there (DR-507, OR-12920).)

Source: asks/2026-12-27-world-magic.md. Adds to: DR-472, DR-482. Capabilities: I-play/spellcasting.feature and I-play/fights.feature.

### DR-494 · Review the full bestiary against the SRD · 2026-12-27 · active

Account for every creature when reviewing SRD differences and look for further adaptations. Distinguish the local species from its named forms and record the limits of each comparison.

Source: asks/2026-12-27-creatures.md. Capability: II-world/creatures.feature.

### DR-495 · Try more high prayers and world changes in play · 2026-12-27 · active

Extend upper-level cleric magic, Wish and Miracle. Use concrete attempts to find the places where the simulation needs more detail.

Source: asks/2026-12-27-cleric.md. Capability: I-play/spellcasting.feature.

### DR-496 · Shared rules across the spellbooks · 2026-12-27 · active

Review magic across traditions. Prefer small changes to shared rules that improve many spells and open more to authors.

Source: asks/2026-12-27-shared-magic.md. Capability: I-play/spellcasting.feature.

### DR-497 · Complete more of the arcane list · 2026-12-27 · active

Prioritise missing upper-level magic on the Sorcerer/Wizard list. Record the limits of each playable adaptation.

Source: asks/2026-12-27-upper-arcane.md. Capability: I-play/spellcasting.feature.

### DR-498 · Review upper arcane magic · 2026-12-27 · active

Check the new spells across repeated encounters with the same magic, the world clock and saved journeys.

Source: asks/2026-12-27-review-arcane.md. Capability: I-play/spellcasting.feature.

### DR-499 · A turn's time is judged beside a reckoning of the machine that ran it, and a notice read makes one aim · 2026-12-27 · active

Two calls of the lead's own, under the owner's "in general don't defer to me; use your best judgment" (DR-359):

- **The night's turns are judged as a share of a fixed reckoning** done on the same machine at the same time (OR-12855),
  as the start of a life has been. The runners differ by half again, and a band wide enough to pass on the slowest hid a
  turn that had grown by a third on the rest. The milliseconds are still read and kept; none of them gates by itself, and
  beta's targets (DR-286) are still in milliseconds.
- **A notice read makes one aim, not one for each job on it and not none** (OR-12910, amending HP-01): whom to ask, and
  where, for the first of its jobs that can be done, till a first job is taken. Every other job stays a lead in the Notes.
  With none, a company that had just read of three jobs stood on the green with nothing led to. It is given only to a
  company that holds no other aim: the owner's ruling that a story's aims are not crowded by a notice (OR-74) stands.
  The world gate's count of the first town's jobs handed out leaves it out, since it hands out no job but says whom to
  ask for one; counted in, it read 17 in a hundred against 14 (28 December, the lead's call, which can be taken back).

Source: the lead, under DR-359. Adds to: DR-286, DR-415. Capability: I-play/first-aims.feature.

### DR-500 · Whom a page has just told of is the first thing behind its turn, and nobody is said to be here whom no row reaches · 2026-12-27 · active

The lead's call on the study of why blind players' clarity stays at six (doc/design/2026-12-27-why-clarity-stays-at-six.md), each part of which can be taken back. On 817 pages of thirteen blind plays, two in three of the people a page said were here had no row among its four, and one in four had none on any page.

- **The page behind the turn begins with whom this page has just told of** and has no row for among its four, in the order they are told of; then a thing told of that has a find in it. After them the order is as it was, the ways first (the owner's playtest of 27 November), and where nobody told of is behind the turn nothing changes.
- **Nobody is said to be here whom no row reaches.** Somebody met on the road and helped has a word for the company there, and so a row. Whoever has nothing but goodbye, or has had done with them what there was to do, is told of in words that promise no talk, and that say why there is none (amended 28 December, OR-13150: "has nothing to say to you now" was said of a man who had just called out, and of people never met): who has never spoken with the company takes no notice of it, who has has nothing more to say to it now, and there is no stopping to talk to somebody while a danger would have the company gone; at an occasion of the company's own (a hand of cards), when nobody else can be spoken to, they are not told of. That such a person is not talked to stands (the owner, 9 November).
- **The turn has one name** at every place and every visit, "Something else…", as a talk's has, and says in its note the kinds of row behind it ("Ways, people, things and time": OR-11202). Amended 29 December (OR-12258, the lead's builder, which can be taken back): ~~the turn keeps its name, by the kinds of row behind it~~. Called so, one turn had six names in a day of a returner's play, and she took them for as many drawers. One that called it by those told of, and by how many rows more ("Oswy Hart, Wat and 9 more ›"), was built and tried before, and nobody found more by it.
- **A player's one mark of clarity is two:** whether they followed what happened, and whether they could find and judge what to do. Older runs keep their one.

Over the same pages, played again on the code before and after (scripts/census/told-of.ts, people alone): 982 told of as here before, 346 among the four, 397 behind the turn and 239 on no page; 760 after, 362 among the four, 398 behind the turn, and nobody without a row. A row behind the turn was 3.2 presses off in the mean and is 2.1; 130 of the 397 were on the page the turn goes to, and 368 of the 398 are.

What a test of finding said (two blind readers, twelve kept pages, 27 December): both the old page and the new had every row found, twelve of twelve; the old took 38 presses and the new 29. Every first press was the turn, whatever it was called, but on the page that says its person has nothing to say, where nothing was pressed. The order and those words, and not the turn's name, saved the presses. A reader sent to find somebody already believes that they can be found, so this does not measure whether a player who is not sent looks behind the turn at all.

Source: the lead, under DR-359. Adds to: DR-005, DR-006, DR-267. Capability: I-play/scene-acts.feature.
### DR-501 · An act stands with whom or what it is of, and with the place only when it is of the place · 2026-12-28 · active

Calls of the lead's builder, under DR-359, to bring the most verbs on one page back to ten and the middle page's to six:

- **A light is put out for good in the pack** (OR-12932), on the row of the light and in the pack of whoever carries it,
  as a light by day already was. It spends the light, and is seldom wanted.
- **A favour's answers are rows where it is asked, and after that are said in talk with whoever asked** (OR-12933), as is
  anything said to somebody that is too long for a row (QuestionTitle). The talk's row says "waits for your answer".
- **The spells to prepare are the caster's page's alone** (OR-12934): the place's row only opened that page.
- **An aim to take up is not offered before a danger** that it has nothing to do with (OR-12935), while anything else is
  led: it is offered a step away, and is in the Notes throughout.

Each can be taken back by itself. Source: the lead's builder, under DR-359. Adds to: DR-267, DR-481. Capability:
IV-experience/rows.feature.
### DR-502 · A player who presses what is lit and follows the gold is guided by a few rules, kept by the engine · 2026-12-28 · active

The lead's call after the ninth impatient presser (doc/architecture/mission-22/beta/cold/results/2026-12-28-impatient-presser-v3-9/findings.md),
whose marks were 6 for following, 5 for finding what to do and 7 for going on. Mending single faults had not moved
them, so what the page owes such a player is kept as rules:

- **The light is on the row the engine lights, after every press.** It is the gold where there is gold, else the first
  row that is safe. A client keeps no height of its own, and Enter is the page's again once a side panel's row has been
  pressed (OR-12675, OR-12676).
- **What the aim waits on, once it lies here, comes first,** before help is asked for and before the bed, and never
  behind the page's turn (OR-12677).
- **The gold does not stop without a word.** Where nothing leads on, every page says in short what keeps the way (not
  once, as OR-12834 had it), and never leads round between places where nothing has changed. The quiet rooms of a site
  come before a fight the company should win, and a wait is gold where it is all there is to do (OR-13050 to OR-13053).
- **A forecast is of the fight that Engage begins,** for the company as it stands, hurt as it is, and what the foe has
  and does is said before Engage and not after (OR-13040 to OR-13043).
- **Each life has its own dice** (OR-12674). The first a page begins in a world has the world's own, so a seed still
  plays as it did; each after it others, kept with the life. World and people are the same.
- **An act is a step of an aim only where it can bring it about for the one the aim names.** What rules make so of one
  person alone is no way to it for another.

Trade-off: a fight is told darker than it was, so an impatient player may turn back from one they would have won. Source:
the lead, under DR-359. Adds to: DR-005, DR-006, DR-010, DR-013, DR-267. Capability: IV-experience/rows.feature.

### DR-503 · Which fights the page leads into is one rule, in two degrees, and a danger at a threshold is told there · 2026-12-28 · active

A cleric's four had been led in gold into the hall of a deep's keeper, no word on the way in, and fell in one fight
(OR-13021); and a page's gold and its forecast had read two lines (OR-13047). The builder's calls, each of which can be
taken back:

- **Never led to** (LedFight): a fight a company may well lose, one time in four or more, and for one alone any they
  could fall in (DR-397, kept). It is not led "at a risk" either. The page says what keeps the aim, and what would change
  that is the gold: hands, a level to sleep for, rooms not yet seen, other work, the way to the town.
  An act that would spend the last of a keeper's patience is as beginning its fight.
  Only with nothing at all to do instead, no hands, bed, work, room nor way to a town known of, is it the one way on, and
  led plain, at a risk (as OR-12833's least danger is): the ladder in the mill is one.
- **Led to last:** a fight the company would likely win, and that the one who plays may well fall in. What is worth doing
  first is gold while there is any of it; after that the way is led plain, at a risk. To one under half their hit points
  it is never led to.
- **What is at a risk comes after what is not:** beside the aim's own way at a risk, any other way at a risk is led
  after what is here at none, and after other work (OR-13097); and the row the aim is led by at a risk is always drawn,
  its danger on it (OR-13095).
- **Where the gold turns back, the page says from whom,** and what is wanted first (OR-13094); and with one of the
  company down, the way to their care is the only gold (OR-13093).
- **Whoever has their lair past a way, and is heard there, is reckoned on that way's row,** whether or not a noise would
  draw them out. The keeper of every deep place is heard so, in its art's words, and not named.
- **Nobody sits out hours in front of people who have not let them be** (OR-13020); a few minutes, still. Of
  whoever has a temper of their own, and is not beaten: not of a yard-hand nobody had written down as harmless.

Trade-off: a company goes home oftener, for hands or a night, before a hard room, and an undertaking may wait on that.
Source: the lead's brief, under DR-359. Adds to: DR-397, DR-502. Capability: I-play/gold-thread.feature,
I-play/fights.feature. Rows: OR-13020, OR-13021, OR-13047, OR-13093, OR-13094,
OR-13095, OR-13097.

### DR-504 · A disposition is read from who somebody is, and is what an act before them is answered by · 2026-12-28 · active

"It would be nice if people had a disposition in addition to a temperament, and a specific idea about you that depended
on your actions. If I break something in front of you, it could be intimidating, or make you annoyed at me." The
builder's calls, each of which can be taken back:

- **Five, and never declared** (people.kyr's `leans`). Stern: proud or grim, or able to face people down. Curious: one
  who knows lore, locks or a stage. Easy: cheerful or jovial. Timid: compassionate. Greedy: whoever is left. An author
  writes a manner and a calling, as before.
- **The idea stays the act** (DR-485). Nothing new is kept of anybody but whose thing was asked for back, and who has
  refused to come along. No page names a disposition.
- **One thing broken, four answers.** Laughed off, once; put on the price of everything; a bed or a coin off, out of
  fear; the door shut. Paying for the damage ends the second and the last.
- **A stranger with no coin** has a bed on their word from an easy host, and from nobody else.
- **A thing taken from whoever keeps an inn, a shop or a shrine** makes an enemy of one who is stern alone. The timid
  let it go; the rest will have it back, or its worth. Handed back, it settles the taking and not the box it was in.
- **Who comes along.** Somebody for hire who is stern or timid will not, until it is put right with whose it was. One
  who is easy or curious, or who saw robbers put down, comes for nothing.
- **Word goes round a deep.** Folk whose stronger neighbour the company felled lay down their arms, unless they are
  stern; whoever has moved in since has heard nothing.
- **A town's three keepers have three manners, by the country's draw** (OR-12683), so that no two first towns answer
  alike.

Trade-off: breaking a box before a timid priest pays, in a bed for the night, and a first deep whose captain is felled
first has one fight fewer.
Source: asks/2026-12-27-simple-title-and-a-world-that-answers.md, under DR-359. Adds to: DR-485. Capability:
III-simulation/temperament.feature, III-simulation/witnesses.feature, IV-experience/voices.feature. Rows: OR-12575,
OR-12682, OR-12683, OR-13170, OR-13171, OR-13172, OR-13173, OR-13174.

### DR-505 · The gains are made to hold across a whole interaction, and one slot of five is the language's · 2026-12-28 · active

From a review the owner passed on "if it helps with sequencing". The batch in hand lands first, since its last branch is
the family the review puts second; then, in this order:

- **What is offered first is the same on every client.** The runner's own fault first (OR-12567), then scripted walks
  that give their commands as they are carried (OR-9750).
- **A followed undertaking has one answer that outlives a step into the next room** (OR-12660, OR-8751): the place, the
  hour, whether it can be done now, and what to do next, each said apart.
- **One of the five builders is the language's, always.** Its measure is an author who can say from the source and the
  inspector alone why a story went as it did, and rename a stage without changing it (OR-12937). Until now the language
  had been worked on where a story or an engine row needed it.
- **Reads are taken away before anything more is put off** (OR-12938, OR-12624), then the reopened room (OR-12124).
- **The passage that joins two rooms** stays a study (DR-483), and **who handed a thing on, and why** (OR-11005) follows
  what people think of you (DR-485).
- **The blind return with the bell** is read on the deployed page as soon as the batch is there (OR-12647).

The lead's calls, which can be taken back: the order; that a rule's conditions are left in the order they are written
until a second rule is found slow for it (OR-11285), the first being mended and held by a spec. Trade-off: a builder kept
for the language is one fewer on what a player sees this week.

Source: asks/2026-12-28-arch-review-nine-steps.md. Adds to: DR-483, DR-475, DR-476. Capability:
VI-platform/layers.feature, V-language/authored-patterns.feature. Rows: OR-12567, OR-12660, OR-12937, OR-12938, OR-12124, OR-11005, OR-12647.

### DR-506 · Something smaller is finished: one choice of the player's carried whole, and a first hour that only gets mends · 2026-12-28 · active

The owner asked for "a tiny miniretro just trying to understand what would help us make better progress against larger
goals", and answered it with a review. What the week's numbers said: all 29 blind plays by the third rubric failed, the
last eight at some 6 failures in 100 recorded presses, no fewer than on the 26th, though some 690 rows were closed on
the 27th and 28th; a new life's first frame read 3.6 s on the 22nd and 3.7 s on the 28th; of 230 runs of CI on branches
since the 26th 56 were green, and of 26 red ones looked into none was red by a check of bookkeeping alone; and a batch
grew to 141 commits. What is changed:

- **No batch joins more than two branches,** and nothing finished waits on what is not.
- **A builder runs the specs that most often go red** before a branch is sent to CI: the specs of the adventures and of
  the gold that a shared rule reaches, not only those nearest the change.
- **Until the blind plays pass, the first hour gets mends and cuts,** and no new rule of guidance. New stories land
  outside it.
- **Two of the five builders read** the pages of a life to its end, round the loop, wherever it was drawn (DR-508).
- **What is made next is one choice carried whole**: a player makes it, an author can change it in Kyr, somebody written
  apart answers it, and it is there after a resuming (OR-12940, OR-11005, OR-8136, OR-12647).

Trade-off: fewer kinds of thing are added this week, and a country drawn that nobody has read may still show a fault. A
question put here to the owner, whether three named countries should be the bar, was the wrong one and is withdrawn: the
bar is the loop, wherever a life begins (DR-508).

Source: asks/2026-12-28-arch-review-a-player-decision.md. Adds to: DR-505, DR-045, DR-428, DR-502. Capability:
III-simulation/lasting-bonds.feature. Rows: OR-12940, OR-12941, OR-11005, OR-8136, OR-12647, OR-3180.

### DR-507 · The books' card hovers, their trials are fights played back, and their pages lay out what is read · 2026-12-28 · active

The owner: the card of a cross-reference had come to stand above the contents, "displacing all nav links which looks
miserable"; the trials a page offers "should be playbacks in the full combat interface, not just a sim -- we should be
able to pause, replay etc."; and the whole "feels a bit heavier/sluggish/bloated". Of the last they asked whether the page
must be virtualized, and suspected "poor component-craft". Measured on the 1,130 KB page of spells, 18,647 elements: 1,215
of its 1,849 ms went to laying out all 732 entries, and one spell opened alone laid out the same 732 first.

- **The card hovers** beside its word and moves nothing (OR-12939). The books are the one exception to DR-027's rule that
  nothing floats over text, by the owner's word.
- **The browser virtualizes, not the page.** Each spread of entries and each table is laid out as it nears the screen
  (`content-visibility`), its height told beforehand from its words. Every entry stays in the page, so that a link, the
  browser's own find and a printing reach it. The same page loads in 320 ms, one spell in 221 (it was 1,692), and the
  creatures in 279 (OR-12418). No script draws rows as the reader scrolls.
- **A trial is a fight on the fight's own page,** played by the one engine, which can be paused, stepped and begun again;
  no second page of a fight is kept for the books (OR-12920). It is the game's page opened at that fight, with a worker of
  its own: played in the game's own worker, a trial would have met the game under way there, which holds its installation
  through its waits. So a trial over a game is a second engine beside it, about 300 MB while it is open.
- **What is left of the weight is gone through once** (OR-12419): the marks written out at every entry, the cards' words
  sent with every page, and the 7.2 MB sent for a trial.

Trade-off: the scroll bar's length is an estimate until a page has been read through.

Source: asks/2026-12-28-encyclopedia-pass.md. Adds to: DR-256, DR-493, DR-027. Capability: I-play/the-book.feature,
I-play/fights.feature. Rows: OR-12939, OR-12418, OR-12419, OR-12920.

### DR-508 · The loop is the bar, and the page is laid out by where the company is in it · 2026-12-28 · active

The owner: the goal is "a performant, architecturally-sound, engaging, meaningful play experience that achieves what to
my mind the bare minimum adventuring loop: enter a world, find a dungeon, return to town, use services, set out for
open-ended quests/investigations", and that this "is still _really_ challenging in the current system … seems like the
core playability knot we need to unravel".

What was measured the same day, on the lives of the 17 blind plays kept with their records:

- **Led by the page's lit row alone, the loop closes.** Of those 17 lives 16 went down, came home, used the town and
  went down again, in 24 to 107 steps, 63 at the middle. One company fell in its first ruin. Of seven more, begun by
  hand and followed for up to 260 steps, five went round four to seven times, one fell and one was led nowhere.
- **Read by a player, it seldom does.** Of the 17, 11 went down, 7 came home, 3 used a service and 2 went down again, at
  their 117th and 144th commands. On 762 commands replayed beside the page, 23 in 100 took the lit row, 31 opened, turned
  or closed a page or a fold, and 11 began or ended a talk. Coming home cost the two who did it about thirty commands.
- **Nothing in the game knows of the loop.** The gold is how the aim followed goes on from here; to be hurt, laden, weary
  or out of light is an interruption to it, each found out by a rule of its own. So the light lay on a room beyond a
  dying company, the store's page is the same for whoever comes in laden as for whoever is setting out, and what a
  player is in the middle of stands behind a fold.

What is ruled:

- **Beta's bar is the loop,** in any country a life may begin in. It is read three ways: by the page alone at every
  landing, by a scripted reader who opens each fold and speaks to everyone once, and by blind plays, which are said by how
  far round they came as well as passed or failed. Beta is not closed on a calendar day.
- **One reading of the outing** (OR-13282): where the company is of it (making ready, below, on the way home and why, at
  home and what is owed there), read once from the world. The rules that each find out their own part of it ask it
  instead, and those it answers for are deleted in the landing that replaces them. It is no new rule of guidance.
- **The page is laid out by it.** Making ready: what the company lacks and the way there. Below: the way on, and home by
  one row once there is a reason. At home: the hurt seen to, the finds sold together, whoever waits told, and what to set
  out on next (OR-13283). What is in hand stands first, and no fold stands within a fold (OR-13284).
- **The order:** the measure; coming home; the town's page; the talk that costs two presses beside what is said
  (OR-13285); beside them the lives in which it does not close at all (OR-13286, OR-13287).

Trade-off: beta is not closed on 30 December. New stories already written still land, as DR-480 has it, but none is
begun for beta, and the page of a town changes under every walk that is pinned to it.

Source: asks/2026-12-28-the-loop-is-the-goal.md. Adds to: DR-032, DR-136, DR-267, DR-428, DR-429. Amends: DR-374, DR-506.
Capability: II-world/expedition-economy.feature. Rows: OR-13280, OR-13281, OR-13282, OR-13283, OR-13284, OR-13285,
OR-13286, OR-13287, OR-9867.

### DR-509 · Each hand a thing goes through is kept as it is done, and word of it goes as any other word does · 2026-12-28 · active

The reviews of 28 December ask that another story, written apart, be able to ask who handed a thing on, to whom and
why, after a save. The builder's calls, each of which can be taken back:

- **The engine writes it, and no author does** (dominion.kyr's `handedOn`: who had it, who has it now, the thing, the
  handing). It is read as each act or rule becomes the world, so that two hands within one command are both kept. The
  receipts of DR-115 were looked at first and are not it: a receipt says that an act was done, once.
- **A handing has a name of its own**: the act or rule that did it, and its number. It is that name which is heard of
  (`heardOf`, as a rumour is), so that the ways word already goes (`passesTo`, `overhears`) carry it with no new rule, and
  somebody who saw the first hand knows nothing of the second.
- **The reason is the story's to say** (`handedFor`), in a fact another's person can repeat. Nothing guesses at it.
- **People speak of a thing by the last hand they heard of** (`saidToHave`), and may be out of date.
- **Nothing is written of the company's hearing it**: the player has read it.

Trade-off: a thing given on a busy green writes one fact for each who was by, fifteen of them in Porthalen. And a thing
given out of a talk, which nobody was said to keep, still leaves no record (OR-13176).
Source: asks/2026-12-28-arch-review-nine-steps.md, asks/2026-12-28-arch-review-a-player-decision.md. Adds to: DR-115,
DR-408, DR-506. Capability: VI-platform/layers.feature, III-simulation/witnesses.feature. Rows: OR-11005, OR-13176,
OR-13177.

### DR-510 · A life begins in a village, and the opening is held to a count of presses · 2026-12-28 · active

The owner: "What if what we have now as the "First Town" is really a _second_ town somewhere in the hex, and the first
place you land is much simpler -- a tiny farming village"; "keep the top-level set of actions pretty spare"; "10 clicks
to a recruitment, 20 clicks to a dungeon, 30 clicks to combat, 50 clicks to a major reward/incentive to keep exploring,
70 clicks to carrying-capacity limits".

What was found the same day:

- **The first town had been asked for as "almost absurdly small"** (25 November, DR-032) and was built so. It has since
  grown to 24 to 26 people in about 20 places, one encounter, hire and story at a time, because nothing counted them.
- **The lit row is inside the budget, a reader is not.** Of the 17 blind lives, the 11 that went down did so at their
  35th command at the middle, and the 12 that fought at their 57th.

What is ruled:

- **A life begins in a village:** six places, nine people about at any hour at most, two at most on a page, three
  things each to talk of (who would come along, what is worth going to see, what is bought and sold). A trader at the
  gate buys whatever was found.
- **The way down is under the church.** Its crypt opens into the deep that lies under the woods, whose stair among the
  stones stays as a second way in.
- **The basic callings,** warrior, cleric, thief and mage, are each there as three different people, who keep hours and
  are found in different places at different times. Every other calling is for hire in the town.
- **Today's first town is the second,** the nearest settlement by road, and keeps everything that made it full.
- **The five counts are a budget,** read each night for whoever takes the lit row and for a reader who looks about, and
  kept as ratchets. So are the village's places, people and topics: one more fails the check.
- **What a world draws** is the village's dress, people, hours, crypt and prize; never how many places or topics.
- **No opening is made a corridor.** The fixed openings stay the perks and origins they are.

Trade-off: about 230 specs name places of the first town, and each is moved, re-pointed or deleted as its place goes.
What the origins and stories lead to in the first town has to be found again in one or the other. The big town's own
page waits until the village's is right.

Source: asks/2026-12-28-a-village-first.md. Design: architecture/mission-22/beta/village.md. Amends: DR-032, DR-487
(which had one of each calling in the first town), DR-508 (OR-13284 is the village's page first). Adds to: DR-039,
DR-267. Capability: II-world/expedition-economy.feature. Rows: OR-13288, OR-13289, OR-13290, OR-13291, OR-13292,
OR-13293, OR-13294, OR-13295.

### DR-511 · Gear that earns, the company drawn close, anyone won over, cycles by terrain, and more that is possible than is offered · 2026-12-28 · active

"Much more should be _possible_ and modelable", of six things the owner asked to have looked into, in no order.

What was found the same day:

- **The company already stands together** in a fight, backstage and over a sheet, shoulders overlapping (DR-487). The
  panel beside play still gives each a row of their own (OR-12534).
- **Charm Person is an act of a fight alone,** which turns a foe for as long as it lasts. Nothing in talk reads it, and
  nobody without a hire written for them can be asked along.
- **A ruling may already make somebody willing** ("you can recruit …"); what they are worth once they come, and how
  far a ruling reaches beside that, has been tried by nobody.
- **Fishing is one written scene** by the water, once; a hook and a net are for sale, and do nothing there.

The lead's calls, which can be taken back:

- **None goes before the opening** (DR-510). The panel's company is the one small enough for beta. The others are
  gamma's, each begun by a look at what is there, and the fishing pole is the first slice of gear that earns.
- **Possible is not offered.** An act that helps nobody is legal, has its consequence, and is found by typing it, by
  the lens of the thing it is done to, or by a ruling. It takes no row of a page and no gold (DR-267, DR-369).
- **What rulings reach for is counted,** and what is reached for often becomes an act of the engine's. That is how the
  possible grows, and the tests of a ruling's power are the list it grows from.

Source: asks/2026-12-28-six-things-to-investigate.md. Adds to: DR-472, DR-479, DR-487. Rows: OR-12534, OR-13296 to
OR-13301.

### DR-512 · Trace shared SRD gaps through play · 2026-12-28 · active

Compare monster, item, spell and ability coverage and identify shared engine work.
Keep source mappings separate from measured resolution and focused play proofs.
Source: asks/2026-12-28-srd-path.md. Adds to: DR-022, DR-491. Review: [critical path](architecture/mission-22/beta/srd-path.md).

### DR-513 · Follow each creature into play · 2026-12-28 · active

Aim beyond 300 mapped monsters. Track the form actually encountered, the rules it demonstrates
and the choices it gives a player. Prioritize shared engine gaps and carry each proof into play.
Source: asks/2026-12-28-monster-pipeline.md. Adds to: DR-494, DR-512. Capability: II-world/creatures.feature.

### DR-514 · Prove the shared SRD rules · 2026-12-28 · active

Advance spell sources, lasting objects and places, creature identity, monster combat and perception
through small playable fixes and tests of the remaining risks.
Source: asks/2026-12-28-engine-path.md. Adds to: DR-513. Capability: I-play/spellcasting.feature.

### DR-515 · Carry shared rules into the catalog · 2026-12-28 · active

As engine blockers fall, check the spell, item and creature catalogs for content that can use the new rule.
Source: asks/2026-12-28-horizontal-sweep.md. Adds to: DR-514. Capability: I-play/spellcasting.feature.

### DR-516 · Continue the SRD critical path · 2026-12-28 · active

Prove shared casting rules with creatures that can use their powers in play.
Source: asks/2026-12-28-innate-spells.md. Adds to: DR-515. Capability: II-world/creatures.feature.

### DR-517 · Sweep the catalog for shared rules · 2026-12-28 · active

Look for small rules changes that bring several remaining creatures into play together.
Source: asks/2026-12-28-fast-healing.md. Adds to: DR-516. Capability: II-world/creatures.feature.

### DR-518 · Refresh the SRD branch regularly · 2026-12-28 · active

Rebase the SRD worktree onto current main between batches and verify the combined changes.
Source: asks/2026-12-28-srd-rebase.md. Adds to: DR-517.

### DR-519 · Review the SRD work against play · 2026-12-28 · active

Repair gaps in the branch and distinguish source coverage, resolution, focused tests and access in play.
Source: asks/2026-12-28-srd-review.md. Adds to: DR-517. Review: [closeout](architecture/mission-22/beta/srd-path.md).

### DR-520 · Follow SRD content into encounters and trade · 2026-12-28 · active

Review items, spells, creatures and encounter tables together. Prioritise shared gaps in play and repair them.
Source: asks/2026-12-28-srd-content.md. Adds to: DR-519. Review: [closeout](architecture/mission-22/beta/srd-path.md).
Make both wonders work. Source: asks/2026-12-28-srd-wonders.md.
Use the owner’s rule for Spell Turning and keep the older effects on the Ring of Reprisal.
Source: asks/2026-12-28-srd-turning.md.
Review and push the repaired branch. Source: asks/2026-12-28-srd-branch.md.

### DR-521 · A push is checked in about a minute, the whole suite is the night's, and nothing waits on it to land · 2026-12-28 · active

"It doesn't really help that we have a fast push lane if we still gate all batches on a full CI push and some of the
nightly." On the day it was said, main had stood still for twelve hours; a batch waited for 23 jobs of CI and up to nine
of the nightly's, each branch's run was cancelled three or four times over, and a push to main took 15 jobs, eight
minutes from end to end and some fifty of a runner's.

- **A landing waits for its own gate and the push's check, and for nothing else.** The gate is what it was, on the
  machine: check:fast and test:small on the tree as it will stand on main.
- **The push's check is three jobs of about a minute:** lint and types with the ultrafast specs; the small worlds within
  their budget, the cheapest first; the page booted. A builder may ask for those three on a branch in place of a
  heavy slot here (`gh workflow run ci.yml --ref <branch>`), and for no more. What cannot be done in that is the night's.
- **The whole suite is run every night on main,** with the language's corpus, the images, the player contracts and every
  small world. A red night is a red main, mended first thing: the price is a red found the next morning and not before
  the landing, among a day's landings.
- **The nightly is last night's run and no other.** What a person asks for, of any branch, is On demand's
  (on-demand.yml), one lane or several by name, the suite among them.
- **A branch starts no run by itself,** and a builder asks for the push's three jobs at most: one lane, On demand, where a
  change is of a kind the gate cannot see, and the lead says so.
- **A spec too dear to keep as it is** is made cheaper, put lower or retired, the dearest first (OR-13306); one that
  flakes goes to the quarantine the day it does.

Supersedes, in part: the full-lane run a branch had to pass before a change of rules, data or pages could land (AGENTS.md,
Landing), DR-412's lanes where they differ, and "branch nightlies are the lead's" (21 December).

Two calls of the same message: a toast says what came to the company as a sentence with a verb ("You find 10 gold"),
never as a sum with a sign; and creation asks man, woman or other on a page of three large cards and little else, its
sky behind every painted page.

Source: asks/2026-12-28-the-push-in-a-minute.md. Adds to: DR-412, DR-320, DR-047. Rows: OR-13302 to OR-13306.

### DR-529 · The first expedition and the choice to make a second go before all else · 2026-12-28 · active

A review the owner passed on "if it helps sequencing". It puts the village, its crypt and the return to its gate ahead of
all other work, as DR-508 and DR-510 do, and gives each stream an outcome of its own.

What was checked in the code the same evening, and holds:

- **The loop's gate read nothing of the opening.** The nightly drew the five milestones in a table and compared others.
- **Who hears of a deed is found by how an id is spelled** (OR-13330), which the town's move would break.

What is ruled:

- **The five milestones fail a night.** For whoever looks about, each may come no later than was kept, but for a tenth;
  and the lives that never came to one are counted beside it.
- **The order:** the village, crypt and town, landed as one; then the one answer about turning back, on its smallest
  case (OR-13282) with its promise followed through the press (OR-13331); then the return and the second outing.
- **Beside it, each with evidence of its own:** the first press, the fights foreseen and the bounties as data; the
  author's own line found by the inspector; one story told, doubted and answered (OR-8158).
- **A successful play hides nothing.** A slow turn, a misleading row and an author sent into the engine are each
  measured apart from whether the loop closed.

Trade-off: the supper and the names two modules share wait. A dear interior put off till it is neared waits for the
village's landing, and is judged by the time it saves, not by the bytes.

Source: asks/2026-12-28-first-expedition-and-the-second.md. Adds to: DR-505, DR-508, DR-510. Rows: OR-13330, OR-13331,
OR-13332.

### DR-530 · The lookbook holds the instruments alone and live, tried with other sets · 2026-12-28 · active

The owner: "perhaps the lookbook may be an underappreciated design tool here. If it's somewhere we can house MWEs for
major components it seems very interesting? If we could see the sky instrument in isolation, or the circular carousel
wheels and test them with different objects/entities/glyph sets -- it just seems like we could do much more directed and
granular interaction design thinking".

- **An instrument is a third kind of specimen,** after the frame and the element: one of the page's instruments alone,
  answering the hand as it does in play, by the game's own component and wiring and no drawing of the lookbook's
  (OR-13355). The wheel, the sky of the making and the sky opened in play are the first three.
- **Each is tried with several sets,** every set a step's own cards from the lookbook's rows, and at any size its
  window is given. A component that draws only one set's picture is widened in the game, never copied: the wheel now
  draws a card by its painting, else its figure, else its glyph.
- **What it holds is said under it** (attended, facing, drawn up, taken), in a tool's neutral words. The sets' links and
  that line are the lookbook's own and no control of the game's (DR-007 stands for the game's page).
- ~~**The census counts them.** The Spectrum draws none of the three, which the frame census had not seen: it is held at
  14, from 11. Nothing new diverges; three that did are now counted.~~ **The census lists them apart** (as it was joined
  to main): the engine hints an instrument and says that a client may leave it, so the Spectrum, which reads the same
  rows without one, diverges in nothing; and how many the lookbook shows is no measure of the pages a player meets. The
  count is of those pages alone, and falls from 11 to 9.

Trade-off: the opened sky's reading is a stand-in of the lookbook's until its fragment has a night (OR-13356), and an
instrument's timings are still read from the source, not set in the page (OR-13357).

Source: asks/2026-12-28-lookbook-instruments.md. Adds to: DR-240, DR-399. Capability: IV-experience/paintings.feature.
Rows: OR-13355, OR-13356, OR-13357, OR-13350.

### DR-531 · One template: the frame owns the page, and the design system is read as a ladder · 2026-12-28 · active

The owner: "I would love to see 'exactly one' page-level template, as well as menu-action item component and button,
and see everything else reuse it or provide content for it ... especially the main flows (combat/conversation/resting
scene) should definitively be variations of an identical template. Ideally our design system itself builds up this way,
from foundations to atoms all the way to fully built-out templates ... the outer frames should be owned, and everything
passed inside should be uniform/drawn from design system organisms".

Measured the same day, from the pages as they are drawn (lookbook/template.html): at a desk the rows stand in one
column, 643 px across and 481 wide, on a place at rest, a conversation and the making; a fight is the same column at
the left, the character's page a narrower one, Options a pixel off; on a phone every page but the title has the one
column. So the pages are one template already in what a player sees, and not in how it is made: the frame's slots lay
nothing out, and eight sheets each place their rows by the frame's tokens in a rule of their own.

- **The frame owns the layout,** and a page names an arrangement and fills the slots (OR-13358). A fight's menu at
  the left is an arrangement of the one frame, never a page's own grid. This adds to DR-026 (every screen an engine
  page) and to OR-305 (the frame owns the menu's place), which had stopped at tokens.
- **The resting scene is the first page owed to the frame** (OR-2540): of the three main flows it alone makes its own
  page.
- **One row, one button** (OR-13359). The row is one already. The 46 buttons written out by hand are held by a count
  that only falls, until one atom draws them.
- **The lookbook is the ladder** (OR-13360): foundations, atoms, organisms (the instruments among them), templates.
  A thing joins the game by its rung, and a page is given organisms, never markup of its own.

Trade-off, and a call that can be taken back: nothing of the three main flows' markup was moved today. The frame's
ownership is a page-by-page change behind the contact sheet, and the browser suites that hold those pages are CI's;
today's part is the measure, the ladder and the two ratchets.

Two pages left the census the same day, eleven to nine (as DR-530 now counts). The fight told by its end is drawn by
the one frame, its boxes and pixels as they were at four sizes, its rows in the scene's own column. The place's
glance page was drawn by nothing, and is deleted (its rules in the sheets are OR-13362's). The resting scene and the
place's page had shared one obstacle, which the scene still has: the telling and the rows are one component
(GlanceStage), and the frame wants them apart, a narrative and a menu.

Source: asks/2026-12-28-one-template-and-the-embers.md. Adds to: DR-007, DR-026, DR-240, DR-530. Capability:
IV-experience/rows.feature. Rows: OR-13358, OR-13359, OR-13360, OR-13362, OR-2540.

### DR-532 · The embers are a material: tried in other motions in the lookbook, the game given none yet · 2026-12-28 · active

The owner: "It would be interesting to explore some motion design with the particles (in title and creation pages). I
always thought it would be neat for them to be a design element: they could scatter and become stars, or fall to
become rain/meteors etc. It would be interesting just to spend a lot of time with them especially if they're going to
be the _entire visual idea_ of the title page".

- **One field, other motions.** The lookbook's embers instrument draws the game's one field (EmberField, EmberLoop,
  as the page has it) alone, in the fire's motion and in five trials (EmberTrial, EmberWay since DR-533): thrown out and come to rest as
  stars; the nearest settled into a sign's own stars; the sky turning about a pole; the lift gone and the sparks
  fallen as rain; stars, and a meteor now and then. The same sparks and the same light throughout; only the thing
  moving a spark differs.
- **The passage is the motion.** A trial begins from the fire as it stands, and a press gives the sparks back. No
  spark is put anywhere while it is seen and no light is there at once: measured headlessly a frame at a time, no
  light changes by more than four parts in a hundred between frames (test/small/ember-trials). So "nothing flashes"
  holds in every motion.
- **No light is added** (DR-047 stands): each motion is the embers on darkness and nothing else.
- ~~**The game is given none of them** (DR-234): the field has a seam for a motion and the page sets none; the trials
  and the title's page with its embers in a motion are reached from the lookbook alone.~~ The stars are the game's
  since DR-533; the other four stay the lookbook's.

Seen on the title's page at 1280 by 800, stills and exposures of four to six seconds:

- **Stars** read as a night sky at once, and the name stands well on them. Ninety sparks make a thin sky.
- **A sign** reads as a figure from eleven sparks, on a phone best of all. Centred, it stands behind the name; it
  needs a place of its own on the title.
- **Rain** reads in motion and not in a still, and it crosses the name and the row all the while, the thing the
  slower fire was chosen to stop (OR-4853). It suits a page with no rows.
- **A meteor** is an event, one every three to eight seconds: better as an answer to an act than as weather.
- **The turning sky** moves five pixels a second at the page's edge: the quietest, and the one to live with longest.

Calls, each of which can be taken back: the trials live under web/lookbook, the game's bundle carrying none of them;
the title's mask (its embers kept to the foot of the page, clear of the name) is lifted in the trial alone, since a
sky is the whole dark; each spark takes the free place nearest it, since by a place of its own number every spark
crossed the page; two sparks are kept dark for the meteors, so that no star is seen to go out. The lead's
recommendation: the stars, with a sign settling out of them, as the passage from the title into the making (OR-535),
begun by New Game; the fire kept as the title's resting state.

Source: asks/2026-12-28-one-template-and-the-embers.md. Adds to: DR-047, DR-234, DR-530. Capability:
IV-experience/title.feature. Rows: OR-13361, OR-535.

### DR-533 · The star passage: New Game lets the fire go into a sky, and the sign is made of its sparks · 2026-12-28 · active

The owner: "Build star passage" (asks/2026-12-28-the-star-passage.md), of the lead's recommendation in DR-532 and
the owner's ask of 25 November (OR-535: "the cooled sparks drift and settle into the observatory's own stars").

- **The engine says what stands behind a page** (DR-006), and the embers move by it: the fire's on the title
  (`backdrop: 'embers'`), the stars wherever the sky stands (`backdrop: 'sky'`: New Game's page and every page of the
  making). No page sets a motion (test/small/ember-trials holds that a motion reaches the field through
  EmberLoop.move alone, called by the embers' own drawing). ~~A hint of its own, `PageHints.sparks`~~, for as long as
  the making had a curtain and not the sky.
- **One sky, not two** (OR-13303, as it was joined to main): the night's own stars come up slowly behind the sparks,
  over the four seconds after New Game, so that the sparks are seen to go first, and stand behind every page to
  setting out. The sparks are among them, each drawn in to a point as it comes to rest, for the night's stars are
  points (OR-2516). The ring of signs turned, or the sky left to its own drift, both go by one clock and one turning
  (SkyStand), the near sparks a little further than the far, out at one side and in at the other. Those called to a
  sign stay on it.
- **The passage is the motion** (DR-532 stands): at New Game the sparks are thrown out from the fire as it stands
  and come to rest, each at the free place nearest it; the title's veil (its embers kept to the foot of the page) is
  drawn up off them over the same second and let down again on the way back, so no spark is there or gone at once.
  Back gives the sparks to the fire. One field carries it from page to page: a sky once settled stays settled.
- **The sign is made of them.** Where the sky's instrument stands full behind the page, its ground is the page's own sky,
  so the sparks stand under it; once the sky rests on a sign, the sparks nearest that figure are called to its
  stars, one each, cooling and drawing in as they land so that the instrument's mark is the star (no halo: OR-2516).
  The sky turned to another sign, they go to that one; the page left, home to their own places.
- **Both dresses** (DR-005). The Spectrum, the page most players see first, draws the same hint as the machine
  would: from the tick it is told, no spark goes out or is born anew; each rises on to a row of its own and stays, one
  white block. Its making's pages keep the sky, on one clock for the application's life.
- **No light is added** (DR-047 stands): the embers on darkness and nothing else, the same sparks cooled.

Calls, each of which can be taken back: the stars and not the turning sky, rain or meteors, which stay the
lookbook's trials (the making is read for minutes; a still sky is the one to read on); the sky begins at New Game's
page, before the first page of the making, so that the passage is seen while there is little to read; ~~the making's
page on the folio (the callings' emblems) has no curtain and so no sky~~ (every page has it, OR-13303); the sparks are called
to the sign only when the sky has rested (two looks that agree), so they follow a reading and not a turning hand;
the motions moved beside the field (web/reader/ember-way.ts), the lookbook importing them from the game.

Not done, each a row: on a phone the sky is a window with a ground of its own, and no spark is called into it
(OR-13363); the calling is read from the page as drawn, and no spec in the push lane opens a browser on it
(OR-13364). The Spectrum has no instrument for the sign, so nothing is called there. Seen at 1280 by 800 and 390 by
844 in Chromium alone.

### DR-534 · A star is drawn as a star: a white-hot point and crisp fine points, its colour a pale cast · 2026-12-28 · active

The owner, of the sky's instrument: "maybe you could improve the stars -- they're just orange circles, they could
look much more like stars" (asks/2026-12-28-the-star-passage.md).

- **The mark** (Observatory.Star): a small point, white at its heart; about it, by magnitude, straight-sided fine
  points: none for the faintest, four for the brighter, and four shorter between them for a sign's brightest. A
  star's size is said by how far its points reach, never by a larger disc.
- **Its colour a cast.** The sky's seven colours (SkyTexture.stars) are taken half way to white for the marks: a
  star to the eye is nearly white. The sky's dust keeps the full colours; it is points of one pixel.
- **On the lit sign alone** where one is opened: the others, points of the sky behind the list, small and dim, have no
  fine points, which had stood under the sentence and the rows.
- **What stands** of the owner's word of 29 November (OR-2510, OR-2516): no halo, no gradient, no blur, no twinkle,
  no light behind the instrument. ~~OR-2517's "crisp discs … no rays"~~ is superseded in this alone: the mark has
  points, crisp as the figure's lines are, and spills no light on the page (test/features/interface/sky-drift.pin
  holds both: no gradient or filter in the instrument, and each mark's points by its magnitude).

A call that can be taken back: points and not a drawn glow, since the glow was the thing the owner had removed.

### DR-535 · Short scales for shape, ink, shade, the dark about a word, the ring and time; one pressable · 2026-12-28 · active

The owner: "go through the design system as a whole and find ways to add polish broadly; and also if you identify
things that _aren't_ in the design system, you could try to migrate them in. Try to make sure everything gets a
slight touchup" (asks/2026-12-28-design-system-polish.md).

- **Corners** (foundations.css): square (`--radius`), then `--radius-mark` 3, `--radius-control` 6, `--radius-row` 10,
  `--radius-panel` 14 and `--radius-pill`; round is 50%. Twenty values became these; a sheet writes no corner of its
  own (test/design-constraints.test.ts).
- **Ink and shade:** ivory at named strengths (`--ivory-4`, `--edge`, `--ivory-16`, `--edge-strong`, `--ivory-35`,
  `--ivory-55`, `--ivory-78`, `--ivory-90`, `--ivory`) and black at three (`--black-35`, `--black-55`,
  `--black-75`). 106 alphas written by hand name a step; a word's colour was never moved to a weaker one. Gradients
  keep their own stops. The colours written out fell from 478 to 346 (OR-13353 stays open: its acceptance is 150).
- **The dark about a word** over a painting: `--halo`, `--halo-wide`, `--halo-soft`; twenty text shadows became
  these three, and two outlines of four shadows are kept and counted.
- **The ring:** where the keys stand is `outline: var(--focus)` at `--focus-gap`, one ring in the accent, on every
  page that had drawn its own.
- **Time:** a transition of 60 to 170 ms is `--quick`, and an easing keyword on one is `--ease`. Longer movements
  (a sky's drift, a card's turn, a page's arrival) keep their own times; they are choreography, each pinned by a spec.
- **One pressable** (web/reader/pressable.tsx, `Pressable`): the button that is no row, in two forms so far, a rail's
  mark and a quiet word. ~~Eight of the 46 written out are drawn by it; the count is 39 (test/small/buttons-written).~~ Every one is,
  since DR-536.
  The page's allowed controls (test/small/page-controls) read its uses where they stand, by name, as before.
- **The lookbook** shows the scales on its first rung, each swatch drawn from the page's token (web/lookbook/scales.tsx),
  and the pressable among its atoms.

Calls that can be taken back: the nearest step took each value, so some corners moved a pixel or two (a 7 px or 8 px
control is 6, a 9 px row is 10) and some faint washes by a hundredth; three values pinned by specs were left as
written (two drawers' cast shadows and the sky's cross-fade). Box shadows and layers have no scale yet (OR-13372).

### DR-536 · A button is written in four places: the choice, the row, the Spectrum's row and the one atom · 2026-12-28 · active

The owner: "Finish the buttons" (asks/2026-12-28-design-system-polish.md), of OR-13359 and DR-535's one pressable.

- **Four places and no other** (test/small/buttons-written): an engine's choice (Act.View, which the one row and a
  glyph both draw by), the row's own (ChoiceRow), the Spectrum's row (ZxRows), and the atom (Pressable). 46 buttons
  were written out in 29 files that morning.
- **The atom has two doors.** `Pressable.View` draws the forms whose look is the atom's: a mark (eight places, the
  map's and the Spectrum's diamond among them; it must be named aloud, which the types hold) and a quiet word. `Pressable.Own`
  draws a pressed thing whose look is still its component's: a card, a tile, a likeness, the game's mark, a map's
  control. The element and its contract are the atom's there; the class is the place's.
- **Counted, and only falling:** 33 pressed things have a look of their own, in 23 files. A look becomes a
  form one at a time, each looked at on a contact sheet (OR-13373).
- **The allowed controls** (DR-007, test/small/page-controls) are read where they stand through either door, by the
  same names; their count is unchanged at 46.

Calls that can be taken back: a second door and not a class handed to the first, so that a look of its own is
visible in the source and countable; the engine's choice kept as a button of its own, since it is the row's, in
both its looks. No look changed in this: every page draws the markup it drew.

### DR-537 · A hero is painted as somebody who could be one, of their standing; the company is tried across the title · 2026-12-28 · active

The owner: "try the party/character spread (ie as in combat, the aside, backstage etc) on the homepage ... left-to-right
with their gazes going in a circle around the viewer", and "specially marking certain ones to serve as different social
statuses/standings (we picked one for a protagonist that wasn't really appropriate for a hero and it would be nice to
prevent that at least -- ideally we'd start picking appropriate portraits for each of the classes)". The lead's calls,
each of which can be taken back:

- **Two marks on a sitter, written down by looking.** Whether they could be the hero of a life, and what standing they
  are of: low, middling or high. A player character is painted only as one who could be a hero, of their calling first
  and of the standing they were born to where one is left. Whoever is hired or met is chosen as before (DR-487).
- **Every calling has heroes of its own,** a man and a woman at the least and more where the sittings allow. A calling
  short of one is said, as a plate the owner may paint next, and never filled by somebody unfit.
- **A circuit is drawn, and none is written out** (the owner, the same evening: "classify the sittings by facing
  direction and randomly pick a circuit for now"). Each sitter's gaze is written down once; a draw takes one or two who
  look left, one or two who look at the viewer and one or two who look right, in that order, and stays as it is while
  the page is up.
- **Heads stand level.** Where a sitter's head is, and how large, is measured once from the cut-out, and whoever stands
  higher in the frame is set lower: Courage by about a sixth. One painted at another distance (Telemachus, a whole
  figure at less than half the size) is in no company until painted again.
- **It is tried in the lookbook first,** several draws of it, at a desk, a tablet and a phone. The title is the game's
  name and the ways in (DR-484): the company may stand under or behind them only if the name and New Game are still what
  is seen first, and it is drawn by what draws the company in a fight and at the fire, never by a second drawing.

- **It stands behind the name** (the lead, on the photographs, the same evening). Their faces are over the name, which lies
  across the dark they fade into; under New Game they had stood behind the rail's marks. DR-484 is kept: the company is
  a picture, says nothing and takes no press. The title is drawn first and whole, the likenesses are fetched after it,
  and it is as it was wherever one does not come. One company a visit. The Spectrum's title and the terminal's have
  none.

Trade-off: a company across the title is more to paint before the first press, where the first frame is already slow
(4.5 s against 1). It is to be measured, and may not hold the name or New Game back.

Source: asks/2026-12-28-the-company-on-the-title.md. Adds to: DR-379, DR-487. Tries against: DR-484. Capability:
IV-experience/paintings.feature, IV-experience/title.feature. Rows: OR-13381, OR-13382, OR-13383.

### DR-538 · Prestige classes are many, early, taken level by level, and two make a third; the first is a dancer · 2026-12-28 · active

The owner: "it would be neat to make a combat approach/martial tradition for Dancing ... I guess a prestige class for the
Bard", and of prestige classes "there should be lots of them, you should be able to branch into them early. More important
they should 'recombine' ie if you get 5 levels of two prestige classes there should be a decent chance they unlock a new
one". The lead's calls, each of which can be taken back:

- **A level is taken in a class.** From the third level a life may put the level it gains into a prestige class it has
  found somebody to teach it. Each of a class's levels gives something, so that one taken is not the whole of it.
- **They are found in the big town,** and out in the world, from people who practise them. The village teaches the plain
  callings (DR-510): this is a reason to take the road.
- **Two make a third by what they do.** Each class is read by what its gifts do (steps, song, shadow, beasts, salvage and
  the like: DR-009, never declared). A third class stands on two such kinds and not on two names. With ten kinds there
  are forty-five pairs; fifteen classes written over them would answer about four in five pairs of classes, where each
  has two kinds. By names, twenty classes would want a hundred and ninety pairs looked at.
- **What a crossing needs is seen before it is chosen,** as a class not yet open with the two kinds it wants, so that a
  life can aim at one.
- **How many levels of each is tried at three and at five.** A life that branches at its third level has five of each at
  its twelfth, and three of each at its eighth. The owner's number is five; few lives have come so far.
- **The dancer fights by figures.** Each act in a fight is a step. A step unlike the last goes on with the figure, the
  same step twice breaks it, and three together finish it, to an effect of the three. The choice is what to do next
  given what was just done, which no other calling is asked.
- **After the loop.** Nothing here is beta's (DR-508). The dancer alone is tried first, as a Friday's slice, once the
  village has landed.

Source: asks/2026-12-28-dancing-and-prestige.md. Capability: I-play/callings.feature. Rows: OR-13401 to OR-13403.

### DR-539 · The first fight of a life has its own page, however easily it is won, and so has one with whoever bars the aim's way · 2026-12-29 · active, in part (DR-564)

The lead's call, on the second blind play of the village, and one that can be taken back. The cat of the bone-house, "the
best-introduced creature I have met in a while", fell to one press and one sentence, because a fight reckoned easily won
is fought through and told in a line (DR-386). So a new player's first fight was never seen.

- **The first fight of a life is fought on its own page,** whatever it was reckoned: it is where a player learns what a
  fight is.
- **So is one with whoever stands in the way of the aim followed,** alone, and called as nobody else is or drawn by a
  painting of their own: a foe, not a pack of rats again. Every other fight easily won is told in a line as before.
- **An attack says on its row how the fight would go,** lit or not, in the few words the page has for it: "easily won",
  "should be won", "a hard fight", "could be lost", "beyond you". So does "Stand your ground", which begins the same one.
- **Such a fight is short.** A slight foe falls in a round or two. Of fifteen lives of the village, eleven had a first
  fight reckoned easily won, told in a line until now; on its page a first fight takes two to four presses. It is begun
  at the fifth press by ten of the eleven who are led (at the sixty-eighth by the other), and at the fifteenth or
  sixteenth by the four who look about first.
- **One rule for every client** (DR-005): the page, the terminal and the runner read it. The runner had asked every turn
  of a fight the player began, even one easily won, and no longer does past the first.

Trade-off: a life pays two to four presses more, once, and one more for each named foe who bars its aim. What it was to
come to by a budgeted press (DR-510) it still does: the fight is begun as early as it was.

Source: careful-reader-v3-16, P75 to P81. Adds to: DR-386, DR-510. Capability: I-play/fights.feature,
IV-experience/rows.feature. Rows: OR-13460, OR-13461.

### DR-540 · The way out of a page of a place is no row of it either · 2026-12-29 · active

A page turned to (More ways…, a page after the four, the company's own) and what is asked in place of the four (a thing looked at, how long to wait, a riddle) are left as a talk is: by the × in the corner, Escape, the Spectrum's cross, the terminal's back. The × stands there always, a row or none. Back is a row of them only where nothing else can be pressed, so such a page holds four things to do where it had held three. The way the company came is a way, and stays a row. The owner, 17 December: "it should always be available in the play environment ('back', 'take your leave') without needing a menu item", "with analogous affordances for all clients". It takes the place of DR-267's "just the fourth menu item" there. The trade-off: a player who reads only the rows is not told of the way out in words; the × stands beside the game's own mark on every such page. A page of a fight's hand turned to (a kind of move, what More… holds, whom) is left so as well, a page at a time (OR-13469); the way out of the fight itself is a row, Flee. A lens follows (OR-13423). The lead's call, and one that can be taken back.
Source: asks/2026-12-17-playtest.md. Supersedes in part: DR-267. Capability: IV-experience/rows.feature. Rows: OR-13457, OR-13469, OR-13423.

### DR-541 · What the company asked after stands under a heading of its own, and is an aim once it is chosen · 2026-12-29 · active

The lead's ruling, on the returner's blind play of 29 December, and one that can be taken back. A ranger asked at the
shrine for news and was told of a champion's dog in the next dale. "What you mean to do" never held it. First there was a
mill she had never asked about, brought up as she came onto the green.

- **What the company asked after is kept** until it has been to the place or met the person. What was only told it
  unasked is not.
- **It stands below what the company means to do,** on the same page, under "What you asked after". Each line says who
  told it and where it is. The last asked is first, four on the page at most, the rest behind "More of what you asked
  after…".
- **It is no aim until the player chooses it.** So the old reason holds, that six things heard are not six errands, and
  nothing asked is forgotten. Chosen, it is an aim like any other, and leaves the list.
- **A place nobody asked about does not stand there at all,** first or last. An aim that rests on something of the
  country brought up unasked is told as it is said and offered in the talk, and is left off the page until it is chosen.
  A trouble of the town's own, told in its streets, is an offer made there and stays an aim: the crypt under the church.
- **One told of so and put aside is offered once more** (added 31 December; the lead's ruling, OR-14075). The company was
  told of it unasked, and left the town without taking it up. On the first visit home after the errand it was put off for
  has ended (done, failed or given up), whatever is followed since, the same person brings it up again, in other words
  that remember that it was put off, and the row to take it up stands on the page as it did. Gone by again, it is never
  offered a third time; nor is it to a company that has gone back to it by itself. It waits for no next day, as the
  telling of a second trouble does: that errand is often done and the company home on one day. The old rule took a story
  put off for a story declined: of four led lives, two had each been told of one, done something else first, and never
  been asked again. Asked only of a company with no errand open, as first ruled, it was offered in none of six led lives
  of 120 moves, though five had put one off: a led life always has an aim followed or set aside.
- **One rule for every client** (DR-005): the page, the terminal and the runner read it.

Trade-off: a list that grows with every question asked could become a chore. Being there, meeting them, or their story
ending takes a line off without a press.

Source: returner-v3-3, P82 and P191. Capability: I-play/notes.feature. Rows: OR-12254.

### DR-544 · One act known the same from the offer to its author's line, a led question first · 2026-12-29 · active

A review the owner passed on, "if it might impact how we structure workflows or sequencing". It holds that the village
has moved the critical path: from getting home to trusting what a row does, what a person says of it, and what it left.

What was checked in the code the same morning, and holds:

- **What a talk's row asks is found from its title and its place on the page** (FourAsks), so that words changed can
  change the act. Two test readers did as much, counting a talk's pages from "(1 of 3)" in a row, and four of the
  night's specs went red when those words were dropped: the same fault, on our own side.
- **The homecoming of whoever looks about is measured by no night.**

What is ruled:

- **The order:** the night's reds, each with its cause; then OR-8079 on one led conversation; then OR-12477, the
  company's one commitment through five acts, by the same builder. The reader's homecoming (OR-12478) and the engine's
  texts apart (OR-13481) run beside them. The author's own line (OR-12942, OR-12943) follows the texts.
- **"Mended on main" and "seen green together by a night" are two things,** and only the second closes beta.
- **A play whose player had our instructions in view** is evidence of what to mend, and none of the three that must pass.
- **Every play says why it went out again,** beside its marks (OR-12479).
- **Two rooms joined by the one placement** (OR-11006) waits for beta, as the review says.

Trade-off: the encyclopedia's weight and combats a day keep their builders, so the led question starts when the first of
the five now building is done.

Source: asks/2026-12-29-one-act-known-by-all.md. Adds to: DR-505, DR-508, DR-529. Rows: OR-8079, OR-12477, OR-12478,
OR-12479.

### DR-545 · A play is judged as well by the tale told of it afterwards, and the game is mended toward that tale · 2026-12-29 · active

The owner: "analyze our corpus from the standpoint of _final artifacts_ (teleplays, agent glosses of play sessions) and
try to drive changes that move those terminal artifacts _closer_ to our envisioned model for them." The model is "some
very obvious fairy tale structure", and "it would start with a megastructure".

- **The tale** is a play's record told in some 300 words, by a teller who has nothing else, to somebody who was not
  there. It is read for eight beats: a realm and one great wrong; somebody with one quality; who asked them; one thing to
  find; trials of different kinds, each leaving something; a turn or a price; home, changed; and what is still wrong.
- **What a tale lacks is the game's to give, and never the teller's** (DR-153). A beat is mended by an event of the
  world, and the next tale is its proof.
- **It is a reading beside the others:** a play may pass its basics and leave no tale, and the reverse. No score of it
  closes beta.
- **The village's quiet stands** (DR-510). The great wrong is what lies under it, the deepworks, and need not be loud:
  it must be seen early and named in what people say.

Trade-off: one more thing to read of each play. It takes a teller some minutes and replaces no rung of the ladder.

Source: asks/2026-12-29-the-tale-told-after.md. Adds to: DR-153, DR-396, DR-510. Capability:
IV-experience/narration.feature. Rows: OR-13492, OR-13493, OR-13494.

### DR-546 · A page explains itself, health is a meter, the party stands together, and a fight can always be rehearsed · 2026-12-29 · active

The owner's playtesting notes, "nothing urgent". What is ruled of them:

- **Nothing is shown only on hover, and nothing flickers.** What a player needs is on the page at rest. A hand may
  bring a card of the books, in dark glass, over a word that is linked; it is never the only way to know a thing.
  A census of the page's sheets and parts holds it (test/small/hand-alone): a hand may light a thing, by its ink, its
  ground or its edge; whatever else it does is named there with why, and the count only falls. (Trade-off: a wait is
  told in words and ticks alone, with nothing moving to say that the page is alive.)
- **Setting out has no line of hints that changes under the hand.** The likeness is whole, cut out, on the page's own
  dark, there and on the character's page, which are one composition.
  Each figure has its own words under it, a few of them; the histogram keeps its short names, and a sentence says
  what the best and the least of the six are for. What a sign, a perk or a spell does is read on the sheet, a row on.
  (Trade-offs: the middle four attributes go unexplained there; and a small window leaves out what they are like, or
  what they can do at heart, before it cuts a figure of a fight or a face.)
- **Health is a meter in its own colour, drawn of whoever is hurt and of nobody else,** never "x of y", on every page
  and in every client that can draw one.
- **The party is one group wherever it is drawn:** in the aside's circle, in a fight, in a rehearsal, close together. On
  the page of one, the others stand smaller, and are pressed to turn to them; no row says "Turn to …".
- **A fight can always be rehearsed,** if only against straw. The village has a yard for it, early.
- **The stars are formed from the embers.** The instruments are measured in frames before they are mended.

Trade-off: a card on hover in play is a second exception to DR-124's "no hover text", after the books' own (DR-507).

Source: asks/2026-12-29-playtest.md. Adds to: DR-124, DR-377, DR-507. Rows: OR-3193, OR-7766, OR-12534, OR-13511 to
OR-13518.

### DR-547 · Asperity is a price on every act, plainly marked, and no foe's strength; a fight is put as one where it is worth one · 2026-12-29 · active

The owner: "why is there a fight versus a single beetle? Who is that challenging? I think we need to have a serious
discussion about what asperity means in OSR games". The lead's opening of that discussion is
[asperity.md](design/asperity.md).

- **A foe is put to the player as a fight where two of four stand:** it can cost something that matters here; it stands
  before something wanted or carries it; it is not alone, or not all there is; it changes how things are to be done.
- **Any other is an obstacle, a sign, or one line told in passing,** its cost, if any, said in it.
- **The full height of the page is a great enemy's alone.** Any other is a card, however few they are.
- **The first lesson is the yard's,** so that the first real fight may be real.

Trade-off: the village's count of presses to a first fight (DR-510's 30) must be met by a fight worth having, which may
come some presses later than the beetle did.

Source: asks/2026-12-29-playtest.md. Adds to: DR-397, DR-510. Rows: OR-13516, OR-13519, OR-13520.

### DR-543 · A wandering player is measured over several lives, with the slack its draws take · 2026-12-29 · active

The lead's ruling, and one that can be taken back. The repetition census held the lines told again and the trips
repeated over five walks to the line. One of them is a wanderer, who goes where its draws take it. On one build
thirty-two of its lives were told a line again from 16 to 65 times in a hundred turns. So whatever moved a row of its
four moved the count by more than most mends do.

- **The four walks whose picks no draw makes are held to the line,** as before: lines told again and trips repeated.
- **The wanderer has a measure of its own,** over four lives, the first by name, held on the mean life. The mean of four
  lives moved less between two readings of one build than the middling life did (6.4 against 6.8). For the trips the
  middling life is blind: most lives repeat none.
- **It may rise by no more than its draws alone move it,** nineteen times in twenty: 13 told again in a hundred turns,
  two trips in the four lives. It lowers its ratchet only by falling further than that.
- **The other three counts are read over the five walks,** as before.

On the one build, caff0e6444: the old rule read 23 told again (106 of 452 turns) and no trip repeated. The four walks
read 21 and none, and the bar falls to 21. The wanderer's four lives read 33 and one.

Trade-off: four lives catch only a great change in what a wanderer meets. A smaller one is asked of some thirty lives,
once on both builds, the lives and the test fixed before they are read. The first asked so was whether a room seen and
empty should leave the four (OR-12474): sixteen lives had seemed to say so, and thirty-two fresh ones did not.

Source: the lead, 29 December; On demand 52526196318, 52543524711. Capability: IV-experience/narration.feature. Rows:
OR-13487, OR-12474.

### DR-548 · In a talk the words stand on plain black, and whoever is spoken with fills the height beside them · 2026-12-29 · active

"I think maybe we need to explore going back to the black rhs design, if only because some of the seated figures have sharp discontinuities which produces awkard lines and negative spaces. If the rhs was simple black, we could make sure they're flush with the bottom and right (and always as full-height as we can represent)." The lead's calls, each of which can be taken back:

- **At a desk's size the right side is black again,** from the page's head to its foot: what is said and what may be said stand on it, with no card's edge about them. The place is seen on the left, behind whoever is spoken with.
- **A figure is set by the figure, never by the picture's frame.** Where the paint begins and ends is measured once from the cut-out. The figure stands on the page's foot and against the black, as tall as the page can hold with the head whole.
- **A side the painter cut straight is hidden:** it lies along the page's foot, against the black, or, for whoever is cut on the left, against the page's own left edge, where a cut reads as the page's own. Nobody is turned about: a lute would change hands, and most who are cut on the left look right, to the words. Of the few cut on both sides the open one is let go softly into the place. (Trade-off: some seventy of the 237 are flush with the left and not with the black.)
- **The place goes down into the black** over its last third, so that no line is drawn between them.
- **Their name heads the black, what they are under it,** on a line apart from what scrolls, as it does upright; no card stands over the place (in place of DR-527's corner). (Trade-off: the words begin some seventy pixels lower.)
- **It is chosen by looking:** three compositions of the same dozen sitters, the seated and the cut among them, side by side at 1280, 1600 and 1920. Not taken: every figure against the black, those cut on the left turned about; and the figure on black at the page's far right, the words left of it and the place left out, the other reading of the owner's words (the sheets: OR-13523). The upright page keeps its band, held to the same measure.

Source: asks/2026-12-29-the-likeness-in-a-talk.md. Supersedes in part: DR-527 (the place over the whole page, and no column). Adds to: DR-018, DR-379. Capability: I-play/talk-focus.feature. Rows: OR-13523.

### DR-549 · What teaches is told, and a row that takes up another aim names the one it puts off · 2026-12-29 · active

A blind player in her twelfth life lost her aim three ways in fifteen presses: it was taught by a line she was never
shown, it stopped with no word, and a lit first row replaced it with an errand (impatient-presser-v3-12).

- **What the company learns by somebody's words is told,** whatever else the page has to say, and what was said on the
  way is told where the journey ends. So is a line of a place that a question or an aim rests on. A line of a place that
  teaches what neither rests on may still be left for a look about.
- **An aim that waits is said to wait,** and for what, whether it is followed or was set aside with nothing followed since.
- **"Resolve to …" may stand first, in gold, only where the aim followed has nothing to do from here,** or none is
  followed. It is not taken off the first place there: a page with no gold had left lives with no lead at all (OR-8125).
  It says which aim it puts off, and the page after says that one is kept.

Trade-off: a line beside the row in the one case where a commitment changes, and one more line on a page where an aim waits.

Source: asks/2026-12-29-one-act-known-by-all.md. Adds to: DR-544. Capability: I-play/notes.feature. Rows: OR-12477,
OR-13500, OR-13501, OR-13503.

### DR-550 · Who somebody is opens what they may say, at either end of a word; and a role is something to live up to · 2026-12-29 · active

"Skills should be a source of conversation options; but equally so should heroic attributes … eg you should be able to say 'Why yes, my dear, I do give a damn [high verve]' or alternatively 'Hmmm, why is that you think? [low cunning]'"; and "quest lines and perks for 'living up' to your role (ie 'champion') and temperament (ie 'idealist')". The review is doc/design/2026-12-29-who-you-are.md. The lead's calls, each of which can be taken back:

- **All twenty-six matter, at both ends.** High is 5 or 6, low 1 or 2, a quarter of all heroes each; the middle opens nothing. For the six words that stand for an ability score, the score is the word (OR-13532).
- **A word is a licence, a skill a trial.** A line a word opens is never rolled for. It has its word at its end, in brackets, quietly and in no colour; at most one of a page's four rows is one; one not held is not shown (DR-523).
- **It leads somewhere of its own,** or it is not written. A companion's is said by them.
- **How true a hero has been to their role is one measure,** raised by the deeds that role esteems already (bonds.kyr), and never lowered. It brings a word from somebody who saw, then a perk, then an errand that presses on what the role is. A temperament is one question put three times in a life, and marked neither right nor wrong. (Trade-off: sixteen errands and four longer lines are much to write; one of each is made well first.)
- **The making of a character tells it,** and asks for one lean, by a memory and not by sliders.

Source: asks/2026-12-29-who-you-are-opens-words.md. Adds to: DR-394, DR-523. Capability: I-play/talk-checks.feature, III-simulation/temperament.feature. Rows: OR-7330, OR-13532, OR-13533, OR-13534, OR-13535, OR-13538.

### DR-551 · The count of all the words is suspended; a sentence's length and sound are held as before · 2026-12-29 · active

"You can suspend the global word count for now I think. We need to prep to enter Gamma. We should still retain a sentence word count limit and all phonaesthetic/mellifluousness ratchets ofc". The corpus's words (corpus.read) and the world gate's words and texts are counted and reported, and hold nothing. Every ratchet of a sentence stays as it was: its length, its sound, empty words, repetition, labels, the first hour's. What is written must still be met by a life (DR-395).
Source: asks/2026-12-29-who-you-are-opens-words.md. Supersedes, while it stands: DR-318. Capability: V-language/authored-patterns.feature. Rows: OR-10360, OR-9211.

### DR-580 · Beta is measured by seven things it was to establish, and what is left of it deepens the simulation · 2026-12-29 · active

- **The seven** (the owner's): layers coherent and apart; Kyr and Mercy expressive and reliable; assembly and activation
  economical; campaigns kept and taken up again; navigation intelligible; the ordinary experience genuinely playable;
  the loop of adventure and advancement working again and again. Trust, the parting of platform and product, and speed
  serve these, and do not gate beta in themselves.
- **How they stand is said plainly** in doc/design/2026-12-29-what-beta-was-for.md: one holds, two
  mostly, and four do not, among them the three a player feels. That a condition is structurally proved is never told as though it were played.
- **What is left deepens what the engine can simulate** (the lead's, and can be taken back): first a count of what is
  said and not held (OR-13583), then one construct for what spreads (OR-13580), then a past that was played (OR-13581),
  then households and bands that want things (OR-9258, the shop and one band).
- **How it is held:** only what is near is worked out; no turn is slower; each replaces hand-written rules and pasted
  lines; one village; no state the page cannot say.

Source: asks/2026-12-29-what-beta-was-for.md. Adds to: DR-508, DR-045. Capability: III-simulation/truth-and-knowledge.feature.

### DR-564 · Two of the four are read from the world, a day's food is a way past a beast, and the first fight of a life must have them too · 2026-12-29 · active

How DR-547's four are read, and what follows where fewer than two stand. The lead's builder's calls, each of which can be
taken back.

- **Nobody writes them.** Cost is the reckoning's: anything over "no match for you". Wanted: it holds a way, or lies where
  something is to be carried off, or stands before the aim followed. Others: more than one. A way: it can be spoken with,
  fed, or met by one of the company's callings, it shrinks from something, or it shrugs off some harm.
- **With fewer than two, a slight or a fair fight is told in a line,** the first of a life and one that bars the aim
  among them (DR-539 had shown both whatever was in them). One that turns is handed back to the player, as before. One
  that could go against the company is always theirs, whatever stands.
- **A beast may be thrown a day's food,** which is sure, costs a ration, and wins nothing: it is there still, and whoever
  wanted it gone says so. The page leads with it only where the fight could go against the company, and else sets it
  under the blow.
- **The crypt's foes are no stronger.** A thief alone must beat each more often than not (DR-510), and every stronger or
  second foe tried either broke that or was still no match for a warrior.

Trade-off: a warrior's first fight is still one she wins in a round, behind which there is something wanted and beside
which there are two other ways; what it costs her is open (OR-13506).

Source: asks/2026-12-29-playtest.md. Adds to: DR-547. Supersedes in part: DR-539, DR-386. Capability:
I-play/fights.feature. Rows: OR-13505, OR-13506, OR-13520.

### DR-565 · The yard is behind the smithy, and its straw man is fought in the world by a rehearsal's terms · 2026-12-29 · active

DR-546 asks for a yard early in a life, so that there is always a fight to rehearse. The builder's calls, each of which
can be taken back.

- **It is behind the smithy, and no place of its own.** The village stays at its six places and the green gains no row;
  the smith is somebody to say what was seen.
- **The bout is a real act and a real fight,** each turn on the page, fought by copies of the company as a standing
  glass's doubles are: nobody is hurt by it, and nothing says that anybody was (`Resolve exercise(band)`). It is never
  told in a line, however easily it is won.
- **It teaches the one rule a new life is hurt by not knowing:** a great blow is drawn back before it lands, and is
  guarded against, or spoilt by a hard enough hit. The straw man draws back its arm so.
- **It has none of a golem's hard hide,** or its first page said that weapons barely bite it. It has no painting: its
  card in the fight is its name on black until one is made, and a stone golem's would be worse.
- **It earns some twenty experience, once.** Beaten, its row goes, and the bout is had from the company's page, for
  nothing more than a rehearsal gives. So it is no way to gather experience without going anywhere (OR-11603).
- **It is the first fight of the life that fights it,** so that an easily won one after it is told in a line unless it
  bars the way of the aim (DR-539).

Trade-off: no aim leads there, so a player who never looks in on the smith never sees it.

Source: asks/2026-12-29-playtest.md. Adds to: DR-546, DR-547. Capability: I-play/fights.feature. Rows: OR-13516.

### DR-584 · What is said and not held is counted by the words' own conditions, as a floor · 2026-12-29 · active

- **A claim** is that somebody did a thing, is somewhere, has or owes something, always does it, or that a thing is
  gone or shut. A room's look and a gesture made now are none: they are the fact.
- **Held** is a condition or a write in the world. Who is present, awake or willing, the hour, and whether it was said
  before only say when it can be heard. **The Book alone** is counted apart: a fact taught is the same words again.
- **Told as told** is left out (DR-045): hearsay, a letter or an inscription, the doings of those long dead, a question.
- **By whom it is said of,** three ratchets: the company, others there, and the speaker's own life. The first is what a
  player can catch out at once; the last costs least, and comes last.
- **The trade-off:** it is read from the source with no compiler, in a second and a half, so a condition on something else
  passes for a ground, and of what it does count about one in five is held after all. A count that needed a world drawn would be truer and dearer.

Source: asks/2026-12-29-what-beta-was-for.md. Adds to: DR-045, DR-580. Rows: OR-13583. Capability: III-simulation/truth-and-knowledge.feature.

### DR-585 · An act of the past that is kept is a fact, and a season is played by a table as the town is drawn · 2026-12-29 · active

- **Kept as a fact,** whose words are what was done, with `doneBy`, `doneTo` and `doneAgo` (days before the life began);
  whoever saw it has `witnessed` it. So all that can be done with a fact can be done with an act: told, asked after,
  noised abroad. Its words are written once, and those who say it say the fact.
- **An act nobody saw** is told by nobody but the two it lies between.
- **A season is played by one table of the kinds of act,** as the town is drawn, and the same rows are written as the
  rules the village goes on by. The engine does not play it: that is thirteen seconds, and the table some two
  milliseconds. At most twenty-four acts are kept in a village; the rest is in the standings and debts they left.
- **The trade-off:** a season drawn so has days and no hours, and nobody walks anywhere in it. And the first slice's act,
  the old acquaintance's, is asserted and not yet played.

Source: asks/2026-12-29-what-beta-was-for.md; doc/design/2026-12-29-a-played-past.md. Adds to: DR-013, DR-045, DR-580, DR-584. Rows: OR-13581, OR-13600, OR-13601. Capability: III-simulation/lives-elsewhere.feature.

### DR-581 · What spreads is one measure the engine works out, and no fact is written where it has come · 2026-12-29 · active

- **An author says three things:** how far an element goes in ways (`goesFar`), who or what gives it off (`gives`), and what
  it does where it comes, by an ordinary rule or line. The engine says how strong it is at a place (`strongAt`): one
  weaker for each way, two for a shut one, none past a way of over half an hour.
- **Nothing is kept where it has come,** so a door shut or a beast gone is so in the next reading, a save holds only who
  gives it off, and a world where nothing is loose does no work for it.
- **No grammar was added for it.** Sound comes first, in the crypt and in the deep; smoke, thunder, light and an alarm are
  rows of their own. What fills a place and stays there (water) is a store and not a strength, and is not this.
- **A line may stand `beside ?w`,** a way its condition finds, as it may `at ?p`: one line for whoever makes a sound, at
  whichever way it is heard by, where one had been written for each band at each door of its room.
- **A shut way keeps sound in.** Nearly a quarter of the ways to a band of the deep are shut until somebody opens them,
  and nothing is heard through those now: it is heard as the way is opened, before anybody goes in (the foreboding of
  OR-1854 is kept).

Trade-off: whatever reads it asks who gives it off first, so a rule cannot ask of a place "is anything here" without
naming an element or a giver. The lead's builder's call, and can be taken back.

Source: doc/design/2026-12-29-what-spreads.md. Adds to: DR-580. Capability: III-simulation/elements-spread.feature.
Rows: OR-13580.

### DR-587 · Whoever would have a name has one: the kinds that think, and a beast that is somebody's · 2026-12-29 · active

The owner: "many intelligent monster races (all fey, dragons, celestials, demons etc) at least _some_ beasts (familiars,
but also just summoned and domesticated ones in particular) should have proper names (not just "Pseudodragon 1")". How it
is read, each call to be taken back if it plays badly:

- **Who has one.** Every fey, dragon, celestial and demon, and any other creature that speaks but the dead, who are told
  by what they have become. Of beasts, the one that is
  somebody's: a familiar, one summoned, one tamed or kept. A wild wolf and a rat of a crypt have none.
- **It is theirs for good,** drawn by who they are, as anyone's name is: the same at every reading and replay, and no two
  of one band alike.
- **The place says the kind, and the fight the name:** "Two pixies are here"; then, as it opens, "They call to each
  other: Pimpernel and Rushlight", and by name in every line after. Two of a kind are told apart so and not by a number.
- **An author's name stands.** A creature its story names, or calls by a title of its own, is called so.
- **The names.** Orsino's `companionName` for beasts, by kind, without those that are well-known characters of others'
  books and films (this repository is public); for those who think, names in the sound of their own tongue.

Source: asks/2026-12-29-names-for-beasts.md. Adds to: DR-009. Capability: III-simulation/temperament.feature. Rows:
OR-13584.

### DR-588 · r5 is closed by an evaluation, and the next lead starts from one page · 2026-12-29 · active

The owner: "it might be time to close r4 and spin up r5 with a fresh context … Try to get things as stable as you can",
and of the close, "it would be nice to see if any perf numbers moved in particular but try to evaluate other things;
`scripts/support health` really hasn't been very revelatory for me lately". (The revision is r5 by our count.)

- **No new stream is begun for the close.** What is built is landed or named; main is made as steady as it can be.
- **One evaluation, one hand-over.** The retro says what moved and what did not, in numbers; one page says where to
  start, and the hand-overs before it say at their head that it takes their place.
- **Health opens with what moved** over the last twelve nights, better and worse, and only then says how the gates stand
  (`scripts/support health`; every night beside the others, `scripts/support trend`).
- **A speed is claimed only of the same act in the same world,** in two builds timed by turns. The nightly's walk changes
  as the world does, and had hidden an act grown slower.
- **Beta itself is not closed by this.** Its readings are [CLOSE.md](architecture/mission-22/beta/CLOSE.md)'s.

Source: asks/2026-12-29-close-the-revision.md. Adds to: DR-286, DR-580. Capability: VI-platform/incremental.feature. Rows:
OR-13586, OR-13587, OR-13588, OR-13589.

### DR-589 · High, purged of the gross · 2026-12-29 · active

"This is deep fantasy in the vein of the legendarium: 'high, purged of the gross' ... there can be melancholic elements,
even tragic ones ... there can be genre horror and violence ... but there should be some majesty in the sweeping vision,
maybe especially in small moments of connection between characters, since it is granted an illusion of depth by
mythological background."

- **Horror is dread, never disgust.** What is terrible is told by what it was, what it wants, or what is silent where it
  passes; not by rot, slime, spilled insides or stink. A wound is a wound, said once.
- **The dead are people first.** They keep a duty, a seat or a name. A dead pet is no foe, and decay is no joke. Barrow
  hounds of clean bone stay.
- **The homely is not the gross.** Dung on a drove road, a rotten rung, fish on a slab and a filthy temper are the world's
  own, and stay.
- **Majesty is mostly small:** one person kind to another, with something old behind it that is not explained.
- The words are kept back in data/editorial/reserved-words.json; the tone stands in the bible and the author's guide.

Source: asks/2026-12-29-no-dead-cat.md. Adds to: DR-017, DR-227, DR-525. Capability: I-play/fights.feature. Rows:
OR-13612, OR-13613, OR-13614.

### DR-591 · A talk's rows are with the person it is with · 2026-12-29 · active

"It feels like I can select an option and suddenly I'm talking to someone else." The lead's call, which can be taken back:

- **No row of a talk opens a talk with somebody else,** nor does an act of theirs, whether the aim leads to them or not.
  They are met on the place's own page, one press of the × away, where the aim's gold is on them.
- **The way on from a talk stays** where it is a thing to do or a way to go (OR-13285): it is plainly not said to anybody.
- **No heading stands over the rows of a talk.** What is said above them tells whether a question was put.

Source: asks/2026-12-29-your-answer.md. Adds to: DR-332, DR-008. Capability: I-play/talk-focus.feature. Rows: OR-13617,
OR-13618, OR-13620.

### DR-590 · Every adventure in the first hex; the capital outside it, and nothing before the map needs it · 2026-12-29 · active

"Are all the adventures in the first hex? I feel like we've been waffling about this ... some quest lines need the
metropolis (I guess under compactification that should be in the starting hex too?)" The lead's call, which can be taken
back:

- **A hex is one hex of the world map,** about an hour's walk across, with many places in it. It has never meant a
  country (the owner, the same evening); a country is twenty hexes by fourteen.
- **Compactification is done, and stands:** in every new game each authored adventure has a way in within the first
  town's own hex, a track half an hour off its woods, found and not shown (DR-166, DR-281). What DR-258 lifted was the
  bound on the world, not that. Each has a second way in, its gate out in the country, which is the map's.
- **The capital stays out of it,** in the next country north. A great city beside the first village would take the first
  hour from the village (DR-036, DR-510), and the way there is what the map of the land is first for.
- **Nothing that can be finished before the map asks for the capital.** The map comes at level 4, and nobody leaves the
  hex before. A line may begin in the first hex and end at the capital, as the Empty Seat, the College and the dragon's
  price do; it says so when it is heard. What the first levels need of the capital comes to them: a notice, a messenger,
  a company of its folk on the road.

Source: asks/2026-12-29-the-first-hex.md. Settles: DR-039, DR-166, DR-258. Capability: II-world/country.feature. Rows: OR-13615, OR-13616.

### DR-596 · Lessons lead to a summit and can cross schools · 2026-12-28 · active

Give every school and domain a course. Oneiromancy culminates in Greater Wish. Follow subjects
across schools, starting with Blink and teleportation. Keep a borrowed spell's own classification.
The first implementation uses the ninth-level ceiling and keeps the SRD's Wish separate.
Source: asks/2026-12-28-spell-lessons.md. Amends: DR-325, DR-460. See [spell closeout](architecture/mission-22/beta/srd-path.md).

### DR-599 · Use Polymorph to test the shared rules · 2026-12-28 · active

Explore changes of self and of another. The first combat slice keeps identity, wounds and gear,
and borrows a breed's physical scores. A willing transformation and a hostile change use separate
spells. The wider transformation work stays in gamma.
Source: asks/2026-12-28-polymorph.md. Row: OR-9878.

### DR-552 · Close shared SRD gaps across spellbooks · 2026-12-28 · active

Take on a sustained tranche of SRD alignment. Measure distinct titles and prove the shared
rules in play. Begin with recipients, resistance and duration across both spellbooks.
Source: asks/2026-12-28-srd-tranche.md. Row: OR-13227.

### DR-553 · Assess multiclassing while continuing SRD closeout · 2026-12-28 · active

Keep the SRD work moving. Record the multiclass dependencies in the closeout review.
The question leaves the single-class rule in place for now.
Source: asks/2026-12-28-multiclassing.md.

### DR-554 · Explore the uses of a borrowed body on the road · 2026-12-28 · active

Try transformation at an obstacle as well as in a fight. Explore Metamorphosis as a course ending in Shapechange.
Source: asks/2026-12-28-metamorphosis.md.

### DR-555 · Use the printed character sheet to check the rules · 2026-12-28 · active

Keep the printed sheet faithful to play. Investigate omissions and disagreements in the engine as well as on paper.
Source: asks/2026-12-28-character-pdf.md.

### DR-556 · Continue the shared SRD work · 2026-12-28 · active

Keep closing gaps across the rules and their uses in play. Adds to DR-552.
Source: asks/2026-12-28-srd-forward.md.

### DR-557 · Find shared rules behind gaps in SRD adoption · 2026-12-28 · active

Count overlapping needs across source records and prove a shared rule in play. Adds to DR-556.
Source: asks/2026-12-28-srd-adoption.md.

### DR-558 · Extend SRD migration through to play · 2026-12-28 · active

Carry the rules through fixed opponents, measured encounters and the engine's checks of their use.
Adds to DR-557. Source: asks/2026-12-28-srd-migration.md.

### DR-559 · Review every SRD spell for closer alignment · 2026-12-28 · active

Compare the whole inventory, including conversions and other versions of each title. Prove common
rules on the spells that use them. Source: asks/2026-12-28-srd-spell-review.md.

### DR-560 · Continue spell alignment on current main · 2026-12-29 · active

Rebase the ongoing work on main and repeat the comparisons. Adds to DR-559.
Source: asks/2026-12-29-srd-main.md.

### DR-561 · Pursue shared SRD capabilities in order · 2026-12-29 · active

Test the lifetime of a spell separately from the conditions it causes. Use the same audience
rules for healing and harm. Continue with saves, object custody and movement. Adds to DR-560.
Source: asks/2026-12-29-srd-capabilities.md.

### DR-562 · Continue the SRD migration through shared rules · 2026-12-29 · active

Continue DR-561 independently. Check each calling’s saves against the same spell in combat,
in tactical forecasts and on the sheet. Count each spell version on its own evidence.
Source: asks/2026-12-29-srd-continuation.md.

### DR-563 · Check the supplied wizard list against the migration inventory · 2026-12-29 · active

Include the wizard-only titles in the wizard book and task counts. Separate the Core rows
from the supplements and compare availability at the printed level. Adds to DR-562.
Source: asks/2026-12-29-wizard-inventory.md.

### DR-600 · Keep closing the SRD gaps · 2026-12-29 · active

Continue DR-562. Carry an enchantment on the weapon through a change of hands and check the
result against a creature’s defenses. Source: asks/2026-12-29-srd-weapon-spells.md.

### DR-605 · Close the wizard list · 2026-12-29 · active

Pursue every wizard title at its printed level. Check the effect in play and report the remaining
differences separately. Adds to DR-563. Source: asks/2026-12-29-wizard-closure.md.

### DR-566 · Start on the extended spell list · 2026-12-29 · active

Bring over supplement spells the existing engine can play. Keep their sources and limits visible
and count the Revised SRD separately. Adds to DR-605. Source: asks/2026-12-29-extended-spells.md.

### DR-567 · Fill the advancement paths of every playable calling · 2026-12-29 · active

Give every playable calling features through level twenty. Keep training, the next level
and the book on the same tables. Source: asks/2026-12-29-class-paths.md. Adds to DR-553.

### DR-568 · Continue the broad alignment pass · 2026-12-29 · active

Work across the catalogs where one rule opens several paths through play. Keep conversion
and evidence visible in the census. Source: asks/2026-12-29-broad-alignment.md.

### DR-569 · Revisit the wizard spellbook · 2026-12-29 · active

Track every wizard title through availability, measured resolution and proof in play.
Source: asks/2026-12-29-wizard-closeout.md.

### DR-570 · Arcane and divine spellbooks · 2026-12-29 · active

Check the wizard and cleric books at class level and the corresponding domains at their own levels.
Source: asks/2026-12-29-spellbooks.md.

### DR-608 · Check the spellbooks through play · 2026-12-29 · active

Check spell availability through creation and advancement, and compare spell previews to the rules in battle.
Source: asks/2026-12-29-srd-review.md. Adds to DR-570.

### DR-609 · Bring the wizard book to eighty percent · 2026-12-29 · active

Add fifteen to twenty wizard titles. Count availability at source level and stricter mechanical
matches separately. Adds to DR-608. Source: asks/2026-12-29-wizard-eighty.md.

### DR-594 · Represent targets, saves and duration across spells · 2026-12-29 · active

Use shared rules to close gaps in targeting, saving throws and duration. Read the field action
and delayed checks alongside combat effects. Adds to DR-609. Source: asks/2026-12-29-spell-fields.md.

### DR-595 · Check the supplied wizard list against the spellbook · 2026-12-29 · active

Keep supplemental availability separate from Core fidelity. Count the spells the wizard can
learn at the listed level and school, with alternate names counted once. Adds to DR-566.
Source: asks/2026-12-29-wizard-supplements.md.

### DR-597 · Give tactical magic a destination and track nonlethal damage · 2026-12-29 · active

Use the existing ranks for short teleports. Track nonlethal damage beside hit points in a fight.
Keep spells requiring a voluntary interruption open until the player can answer a pending act.
Adds to DR-595.
Source: asks/2026-12-29-wizard-investments.md.

### DR-598 · Follow one energy through creatures, gear, spells and the planes · 2026-12-29 · active

Both spellbooks choose the energy of a ward at casting. Electric and lightning share
defenses. Apply the minor energy plane rules in combat and retain the travel rate per watch.
Give each fire elemental a size-dependent ignition save and prove the six forms separately.
Source: asks/2026-12-29-srd-content.md.

### DR-601 · Rehearse one voluntary interrupt before a heavy blow · 2026-12-29 · active

Identify the exact declared command before the blow lands. Passing preserves the ordinary
fight under both initiative clocks. Charge a lost turn on the holder's clock, including a turn
spent dazed. Leave Celerity open until a choice can spend its slot and resume the pending act.
Source: asks/2026-12-29-interrupts.md. Adds to DR-597.

### DR-602 · A borrowed bite carries its special attack · 2026-12-29 · active

Read the bite from the same creature as the scores and attack routine. Resolve a trip, hold or
venom only on a hit. A body may also grant a narrow field ability. When the mouse turns back,
the bolt it drew stays open.

Source: asks/2026-12-29-metamorphosis.md. Capability: III-simulation/spell-anatomy.feature. Rows: OR-9878.

### DR-603 · Celerity can answer a heavy blow · 2026-12-29 · active

Before a gathered blow falls, its target can spend Celerity to take one combat action.
Keep the attack and initiative in place. Passing preserves the original roll. After the
borrowed action, daze the caster through their next turn and check the attack again.
A broken blow or a target beyond reach costs the attacker the blow.

Source: asks/2026-12-29-celerity.md. Adds to DR-601. Capability: I-play/fights.feature.

### DR-604 · Keep the casting as the body changes · 2026-12-29 · active

Shapechange lets its caster choose another body once on each later turn, keeping the
original expiry and dispel group. An animal melds the wearer’s gear until the form ends.
A winged scout can chart a neighbouring place for the company without marking a visit.

Source: asks/2026-12-29-more-bodies.md. Adds to DR-602. Capability: III-simulation/spell-anatomy.feature. Rows: OR-9878.

### DR-606 · Review the SRD work in play · 2026-12-29 · active

Check spell previews, borrowed actions and borrowed bodies together. Celerity costs the
next turn even when a trait lengthens spells. A melded staff lends no act on the sheet
or in the fight.

Source: asks/2026-12-29-srd-roundout.md. Adds to DR-603 and DR-604. Capability: I-play/fights.feature.

### DR-607 · A borrowed body keeps its gear · 2026-12-29 · active

The seven animal bodies keep their packs and training. Until they have hands again,
another companion must work the lock, handle tools or dress a wound. They can receive
care and keep their natural gifts. Dragon form retains the use of gear.

Source: asks/2026-12-29-srd-hands.md. Adds to DR-604. Capability: III-simulation/spell-anatomy.feature. Rows: OR-9878.

### DR-592 · A virtue is what it inclines its bearer to, what it does as a fight begins, and an act of its own; two borne together are written as one is · 2026-12-29 · active

"Demonstrate that these influence actual combat decisions, not just passive numerical bonuses." The lead's calls, which can be taken back:

- **One form for all of it:** a gift names the virtues it is of, and is had by whoever bears each as often as it is named. One virtue, the same twice and two together are three gifts of one shape (`scripts/balance/virtues.json`), and nothing in the engine knows a virtue's name or a pair's.
- **What a virtue makes one do is a leaning** (`Condition.leans`): so many of the tactics' points toward harm, mending, standing between, bracing or hindering, by whom the act is aimed at. It is added to the choice the tactics make already. It never forbids an act and never replaces the tactics.
- **An advantage is of time and technique.** Force spent early, a veil some rounds in rising, a foe who once struck mends badly: no colour, no bonus against a named virtue, no table of winners (DR-438 stands).
- **No virtue has a colour yet,** and the five names are for trying.
- **It stays in the laboratory** (DR-234, DR-438). No content of the game leans anyone.

Source: asks/2026-12-29-virtues-experiment.md. Adds to: DR-438. Capability: I-play/fights.feature. Rows: OR-13630 to OR-13636.

### DR-593 · A story asks for somebody who is there before it brings its own · 2026-12-29 · active

"Condensation, distillation, conservation of detail ... superposition and overlaying certain characters, having more of
them able to operate on the _same_ characters or just pick things out of existing worlds." The lead's call, which can be
taken back:

- **Six people in seven belong to one story alone** (190 of 221 named in s0). Each must be introduced, so the page spends
  its words on introductions, and what they do matters to nobody else.
- **A story says whom it needs by what they are** (a smith, somebody widowed, whoever is owed), and is given somebody who
  lives there and fits. It brings its own only where nobody does, or where who they are is the story.
- **One person may stand in several stories at once.** What they went through in one is known in the others: this is where
  the interest lies, and it must be read from the world and never written for each pair.
- **What cannot be laid over them:** a death, a leaving or a disgrace that another story still needs them for. The world
  refuses that casting, and says why.
- **Named true uniques stay as they are** (DR-197).

Source: asks/2026-12-29-conservation-of-detail.md. Adds to: DR-282, DR-580. Capability: II-world/adventures.feature.
Rows: OR-13621, OR-13622, OR-13623.

### DR-616 · A word given is a kept act that is owed for, and any story may ask who stands owing · 2026-12-30 · active

The World builder's call, which can be taken back, from three stories of the first village laid over one cast by hand.

- **A promise or a loan is a kept act** (DR-585), and is owed for (`owedFor`) until it is made good, or until whoever it was
  given to lets it go (`letGo`, of that one alone), or makes up a quarrel (`letsOff`: all that is owed that day, and
  nothing owed after; OR-13899). All are the world's, in data/rules/bonds.kyr.
- **Another story asks who stands owing, and to whom** (`standsOwing`, `owesWord`), and never which story it was of. So one
  history tells on somebody's coming, trust or prices in stories that were not written for each other.
- **Only those it lies between and whoever saw it speak of it.** Somebody who could not know has no line about it, and no
  question to be asked.
- **A story whose person is dead or gone says so, and goes on by another way.** It keeps its own written person for that.
- **The trade-off:** a person in four stories needs a line in each for when they cannot come. Fewer strangers are met, and
  the words told and the flags rise a little.

Source: asks/2026-12-29-conservation-of-detail.md; doc/design/2026-12-30-three-stories-one-cast.md. Adds to: DR-585, DR-593.
Capability: II-world/adventures.feature. Rows: OR-13623, OR-13720.

### DR-617 · A story of the first village leads out of it, by what was done in it · 2026-12-30 · active

The World builder's call, which can be taken back, after three stories at home kept led lives at home.

- **What a village's story ends in shows a way further out,** to somewhere the town leads already. Nobody asks the company
  to go: something it did is what tells it of the place, and what it is told is so when it gets there.
- **Its aims follow one after another** (`Objective … after`), so that a company that takes it up is led to that end.
- **It is judged by the two readings that saw it:** the towns and sites that led lives meet, and whether any comes into an
  adventure. Neither floor is lowered for a story.
- **The trade-off:** the first adventure of a country can now be come to without the person who knew of it being asked.

Source: asks/2026-12-30-beta-to-gamma.md; doc/design/2026-12-30-three-stories-one-cast.md. Adds to: DR-616, DR-627.
Capability: II-world/adventures.feature. Rows: OR-13720, OR-13724.

### DR-610 · The title's company is drawn by a kind, hue among them, and a company is composed by its figures wherever it stands · 2026-12-29 · active

The owner: "why not have a character spread organized by atlas colors, or just in hue order?", "the transparency looks a
_bit_ messy sometimes", and "if we can't get the whole party _even more closely_ together, not just in the title but in
any places they show up". The calls, each of which can be taken back:

- **A spread has a kind,** drawn by the visit's own key: by the glances alone, as it was; by hue, a figure to a colour
  round the wheel from red to violet; or by a theme (the divinities, people of story, the archetypes). The glances still go
  round whoever looks, in every kind, and both men and women stand there. Hue has two chances to each other's one.
- **The Atlas's colours are the hue spread.** Without its russet it is the Atlas's five, round the wheel; the russet stands
  in for the gold or the green the rest of the time, so that more people come. The Atlas's own order (gold, red, green,
  blue, violet) was tried and laid aside: nobody who plainly wears gold looks left, so it had one face to begin with.
- **A kind is drawn only when three sitters could begin it.** The virtues begin with Temperance alone, and showed her
  first every time. They stay in the lookbook, and come into the title by themselves once two more are painted looking
  left.
- **A colour is measured from the picture,** at the breast, the painter's warm light taken off, and written into the
  registry's data by a script; a page works out nothing. Whoever wears no plain colour is in no spread by colour.
- **Themes are few and broad,** and every sitting has one at the least: divinity, virtue, fiction, archetype.
- **Nobody is seen through.** Figures overlap as people do who stand together. One whose picture is cut on a side stands
  with a neighbour before the cut, and never at that end; one cut on both sides, or whose shaft runs out of the top, is
  not in the line. The only fade left is downward, behind the name.
- **One composition everywhere.** A place is as wide as that figure is painted, never as its frame is, and no page has a
  number of its own: the title, a fight and its threshold, a rehearsal, the company's page and the character's. Whoever
  acts is marked by the line at their foot and stands a little larger, and no longer steps before a neighbour's face.
- **The aside shows two or more together** where its large round was (OR-12534, asked for three times): each pressed for
  their page, the names in a line under them, how much is left of whoever is hurt, and what ails anybody under all of it.
  One who goes alone keeps the round and its ring. The Spectrum's aside is as it was.
- **The faces seen across the title are likelier for the life made after it:** about twice as likely as another who fits
  as well, and never before one who fits better. The life keeps the face, so it is the same on replay. Nobody else is
  weighted. The people of a world are painted when it is made, and the worlds the site ships are made before any title is
  seen: weighting them would have made one world two. A life drawn whole ("Set out now") is not weighted either, since
  its start is made ahead by its face.

Trade-off: the composition is measured from today's pictures, so a new sitter must be measured before it can stand well
(`sitters-figures.py` does it as it makes the figure, and `--check` refuses a stale one).

Source: asks/2026-12-29-the-title-spread.md. Adds to: DR-487, DR-537, DR-484. Capability: IV-experience/title.feature,
IV-experience/paintings.feature. Rows: OR-13640 to OR-13647,
OR-12534.

### DR-611 · A talk ends under the face of whoever gave the last answer · 2026-12-29 · active

The owner, 29 December: "it feels like conversation is jumbled now -- it feels like I can select an option and suddenly
I'm talking to someone else". The last thing there was to say had brought the place's own page with its answer: the face
was gone as the words came, and the next row was a talk with somebody else.

- The last answer is read on the page of whoever gave it, their face still there. Under it stand the way on from the
  talk, where the place has one that is nobody else's, and what can be asked again; the × turns back to the place.
- The world holds the talk to be over all the same, with the last thing said (OR-13285): nothing need be done to leave.
- Whoever joins the company with nothing more to say is met on the place's page at once: they are of the company now.
- Where nothing else is left on it, the page has the one row back to the place.

OR-13620.

### DR-612 · The structure of a world is checked on its graph, not by walking it · 2026-12-30 · active

The owner, 30 December: "construct the big graph … make sure all wonders have violet pointing to them from the nodes
preceding them, same for knowledge/aims/etc … It seems like we shouldn't even have to spin up a proper play environment
just to validate structure."

- A composed world's places, ways, acts, facts, aims and wonders are one graph, read from what its modules declare: an act
  needs facts and gives them. No campaign is begun to build it.
- What it finds is structure: something nothing leads to, a wonder no place before it speaks of, an aim that cannot be
  finished, knowledge nothing asks for. What cannot be decided without playing (a roll, an hour, a purse) is taken as
  possible, so that "nothing reaches this" can be trusted, and "this is reached" is said only as "not shown otherwise".
- The censuses that walk stay, for what only a page can show: which marks are drawn, in what order, and whether an act
  keeps what its mark promised.

[The ask](architecture/mission-22/beta/asks/2026-12-30-story-graph.md). OR-13668.

### DR-626 · r6 is ordered by whether the next outing is worth choosing, and whether the page's account of it can be trusted · 2026-12-30 · active

The owner, 30 December, sending a review of main: "Some thoughts on critical path if it helps sequencing or giving tasks
to World/Game/Instruments subagents". Its test for the whole: "can a writer change a fact once, can the engine propagate
it cheaply and correctly, and does a player care enough about the consequence to come back?"

- First, side by side: main green at night; one fight's warning and its lit order made to agree; three village stories
  that share their people and one loan or promise; the story graph held to played lives; the wait with no aim followed.
- Then where a declaration came from, told by a map and not guessed; then the season before you come, a loan at a time.
- A global casting system, a package for the world and identity for every row each wait until one of these shows the need.
- What a graph finds possible, what is told of before it is come to and what is met in play are three counts, kept apart.

[The ask](architecture/mission-22/beta/asks/2026-12-30-critical-path.md). Adds to: DR-580, DR-593, DR-612. Rows:
OR-13683, OR-13690, OR-13623, OR-13581, OR-13587.

### DR-627 · A thing is judged by whether it alters play, and beta closes on a circuit worth going round again · 2026-12-30 · active

The owner, 30 December: "Do not mistake the accumulation of content, the existence of mechanics, passing individual effect
tests, or successful autoplay traces for resolution of these problems." The problems: adventures that do not join, coin
with nothing to decide, shallow situations, places and people too alike, and too little reason to go on.

- **Evidence:** a passing spec closes its row, and never one of those five. They are answered by successive expeditions
  read as a player meets them, over several builds and seeds.
- **Beta** is not added to. Its own work goes on, and beside it one circuit is made exemplary: a situation understood,
  companions and gear, a dungeon known when seen, home with something, bought, mended, and back to a new frontier.
- **Topology is a value** in the JSON theme templates there are (paths, branches, cycles, enclosures, thresholds, complexes
  within complexes), with real consequences for the way. No second map, and no other language to write in. What stands and
  works in a place is kept apart from what happens there.
- **Gamma is saturation,** and not more prose: the rules and catalogues filled, joined to the simulation, the stories there
  are taken apart and bettered, deep tables, and dramatic situations made on purpose. A capability counts where the world
  gives a circumstance in which using it changes something.
- **An opening is a scene:** something has happened, people who want things are talking, and it asks something of who you
  are. The talk carries what must be known. One consequence, tie or debt outlasts it.
- **Not every chance is a quest.** A meeting may be only that; beasts are met by the same dispositions and ties as people.
- **An author's loop first:** a line, its source, the edit, the same circumstances again. Editing from both ends waits.
- **Three ways of seeing one world:** the player's page, play through MCP, and the talk alone. What the engine made is
  told apart from what a mediating agent made up, and what a player meant and could not do is kept.

Trade-off: the circuit and the scenes take builders from the row count, which will fall more slowly.

[The ask](architecture/mission-22/beta/asks/2026-12-30-beta-to-gamma.md). Adds to: DR-347, DR-593, DR-626. Rows: OR-13780 to
OR-13785, OR-9689, OR-7960, OR-10550.

### DR-640 · The checker is given what changed before it is given a boundary, and a spec is let go only on evidence · 2026-12-30 · active

The owner, 30 December, of the inner loop: "working out how we can make typechecking take less mem (the "obvious" track to
me is finishing package-splitting since tsc/tsgo can use the package boundary!)", and of sixteen hours of tests: "I'm
tempted to say that might be _too_ much testing". Measured first; the builder's calls, which can be taken back:

- **What was found is kept, and what changed is checked.** The whole program is 3.4 GB each time; with tsgo's own record
  of it, declarations written out so that it knows which edits reach further, a body edited anywhere is 1.6 GB and two
  seconds. No package moves for it, and CI has nothing kept, so it checks the whole on every push.
- **The language's boundary saves no memory:** it is a fiftieth of the program (3.40 GB without it, 3.44 with). One that
  would is all the sources read as declarations by specs and scripts (test/small 2.5 GB to 1.4, the scripts 2.2 to 0.8),
  by TypeScript's references and with nothing extracted: OR-13822. DR-247's gate stands as it is.
- **Results kept by their input** pay where the input stands still. The language's specs would be kept 97 times in 100,
  and are seven seconds; the dear ones read most of the runtime, and a change to it undoes them. The hubs come first
  (OR-13827). Only a pass would be kept, and the night runs everything.
- **A spec is retired** where the one that still fails is named, by breaking the behaviour and seeing which goes red. Slow,
  old and unnamed are where to look, and never a reason. A life many specs walk is walked once.

Source: [the ask](architecture/mission-22/beta/asks/2026-12-30-inner-loop.md). Adds to: DR-012, DR-247, DR-412, DR-521.
Capability: VI-platform/testing.feature. Rows: OR-13820 to OR-13828, OR-13306.

### DR-641 · The tree is typechecked by its parts, and a package brings nothing for it · 2026-12-30 · active

The owner, 30 December: "I just keep thinking `tsc` should take tens of seconds, not minutes". The builder's calls, which
can be taken back:

- **Each part reads those beneath it by their declarations:** the packages, the sources with the page, the tools, and the
  specs in two. The whole with nothing kept is 22 to 27 s and 2.3 to 2.8 GB, where tsc took 199 s and 3.6 GB.
- **One script writes the parts,** from the files as they are. A package is found by its folder: no folder of types in it,
  no export of them, no project of its own to keep.
- **`bun run typecheck` is that, by tsgo.** The night checks the whole at once by tsc (`typecheck:tsc`), which is also
  what would find an error the parts let by.
- **No type is said through a private member,** nor one reached by its name in quotes from another file: a declaration
  leaves it out, and the check would let an error there by. The check says so itself, and the member is opened.
- **A public member added to a class everything reads is still the whole again.** The parts do not mend that; what would
  is fewer files reading `Campaign`.

Source: [the ask](architecture/mission-22/beta/asks/2026-12-30-packages-further.md). Adds to: DR-521, DR-636, DR-640.
Capability: VI-platform/testing.feature. Rows: OR-13822, OR-13820, OR-13891, OR-13893.

### DR-643 · A life opens on one person who wants one thing, and a plan may say who · 2026-12-31 · active

For DR-675's plan, which could name a country and not its first scene (OR-13847). A builder's calls, which can be taken
back:
- **Five first turns, one table** (data/origins/prologue.kyrt): someone found dead, a child gone, a stranger hiring, a town
  shut, a wreck. A sixth is one section more: it is then drawn, offered and named with nothing else written.
- **Bound to the plan's words.** Who wants it, whom for, what is the matter and where it leads on to are the plan's, or
  drawn. The people are the world's own: they can be talked to, remember at the inn, and may come along.
- **And one in the plan's own words** (`word`). A second cold narrator said fourteen first turns in its own words, and each
  was refused, the person with it. What is like none of the table's now happens as it is told: who is there, what they
  ask, and what is really there to be found where it leads. The game draws it as it does the others.
- **Whoever it is about is what the plan says they are:** a goblin of the goblins, a wolf a wolf. A creature stays where it
  is met, and walks with nobody.
- **Somebody sent to look finds something.** The errand is done by looking about the place, not by coming to it, and what
  is found is the plan's or the table's; where a plan has not said, nothing is there, and the plan is told so.
- **What is asked may be done where they stand.** A turn in a plan's own words that names nowhere is answered on the spot
  (to be read to, to be hidden), and what comes of it, and what the asker says to it, are the plan's.
- **In a village start an errand leads under the church** (DR-510): an aim past the edge of the first map is not held, and
  so the plan is told, and not left with a stranger's errand that the notes never show.
- **The game's own openings too.** Half the lives made at creation open on one, half on the road's meetings as before; a
  life scripted without a sign meets whom it always met.
- **A turn stands alone.** One come over the hills is not stopped by the town's trouble in the same breath.
- **It leads to a place of the country's:** the one named, else under the first town's church (DR-510), else one near.

Source: [the ask](architecture/mission-22/beta/asks/2026-12-30-a-narrator-made-ready.md). Adds to: DR-267, DR-675.

### DR-645 · A fight left to the company drinks the potion it carries, once one of them is badly hurt · 2026-12-30 · active

A turn fought for the company used up nothing that it carried, and neither did the fights its reckoning plays. So a
potion bought was worth nothing to whoever pressed on, and was told as nothing before the fight.

- **What:** a potion that heals, for one of them at a third of their strength or less. A fight pressed on is handed back
  there first, with the potion on its page; whoever presses on again has seen it.
- **Everything else is the player's:** a wand, a scroll, a flask of fire; and herbs and linen, which somebody may have
  asked for.

Trade-off: a potion saved for later may be drunk by a fight pressed on. It can be taken back in one place
(`CarriedUses.needed`).

Rows: OR-13803, OR-13804.

## Done

Met and closed; kept as one line each for the record.

- DR-063 · §1 active: the immediate repairs · 2026-12-02: The title's ways in; the menu's rhythm; the sky instrument; the class page; the fight's portraits. Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › §1 (grammar of the interface, 2 December).
- DR-071 · A scene's "There is treasure here" rolls loot through Deem · 2026-12-03: Deem generators run from world Kyr through a `make`/`create` statement and from Script Kyr: a line such as "There is treasure here" triggers loot generation through a template. Source: asks/2026-12-03-scene-treasure.md (archived: docs-decisions-2026-12-28).
- DR-074 · One instruments slot: performance where the player waits; the held list · 2026-12-03: The fight's forecast prepared before the fight, then the first way, then the drawn world. Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › Active (3 December).
- DR-081 · The turn from cutting edges to semantic identity · 2026-12-04: Next in the instruments slot, the Action and Topic binding slice (stable identity, exact spans, no reparsing); then `Action once` and `done(<action>)` with durable receipts. Source: doc/design/DIRECTION.md (archived: docs-decisions-2026-12-28) › The instruments slot's next item (the lead, 4 December).
- DR-100 · The mission folders folded under mission-22/ · 2026-12-06: Fold mission-22-beta and mission-22-gamma into mission-22/beta and mission-22/gamma. Source: asks/2026-12-06-mission-folders.md (archived: docs-decisions-2026-12-28).
- DR-108 · The start broken down, with staged targets and a prepared snapshot · 2026-12-06: Show the start's breakdown beside its headline figure (5.4 s against 1 s), with staged targets: an acknowledgement under 100 ms and the first question under 500 ms. Source: asks/2026-12-06-start-time.md (archived: docs-decisions-2026-12-28).
- DR-109 · The terminal keeps the colour grammar · 2026-12-06: Remove the terminal's little left arrow wherever there is colour ("2x more usable to me"). Source: asks/2026-12-06-terminal-arrow.md (archived: docs-decisions-2026-12-28).
- DR-112 · Westernesse Radio: a cold run desk-checked in three versions · 2026-12-06: Desk-check the literary substance of a real cold run in three versions: the full transcript, dialogue only, and a dramatic script (no invented dialogue, any narrator marked). Source: asks/2026-12-06-westernesse-radio.md (archived: docs-decisions-2026-12-28).
- DR-115 · Committed-action receipts replace private latches · 2026-12-07: A receipt keyed by the bound Action identity becomes part of the committed event. `once` and `done(action)` read it; save, replay and tracing carry it; the `done_<id>` relation lowering is deleted. Source: asks/2026-12-07-maturity-path.md (archived: docs-decisions-2026-12-28); asks/2026-12-09-morning-play-and-review.md (archived: docs-decisions-2026-12-28).
- DR-256 · Every encyclopedia entry has its own page beside the combined listing · 2026-12-15: "we should still have the combined listing, but you should be able to go to an individual page"; on 21 December: "make sure there's an individual entity/article at-once view". Source: asks/2026-12-15-pages-creatures-compactification.md (archived: docs-decisions-2026-12-28); asks/2026-12-16-imbarion.md.
- DR-342 · Close r4 against beta's goals, not the cold-play loop · 2026-12-26: "let's not get too obsessed with the cold play loop I think!" Source: asks/2026-12-18-close-r4.md.

### DR-618 · A floor is called a floor, and what is known of it is one row · 2026-12-30 · active

How DR-628's "a floor is said as a floor" is kept (OR-13788).

- **The word is floor,** in the page's head, the news of going down, the Book and the plan. Level is a character's.
  How far down a cellar is stays "1 level down": it is no dungeon.
- **One row for each floor come to** (`Screen.floors`): its number and name; its leader, cache and way down, each by what the
  company knows. Every client draws that row, in the aside, the Book and the character's page, and the
  Spectrum on its plan of the floor.
- **What is not known is said by the same words on every floor.** "Not met yet" says neither who it is nor how many. A way
  down is "not found yet" on the last floor too, so that nobody is told it is the last.
- **A leader is met** when seen, stood beside, or beaten in the dark. **A cache is found** by the fact of finding it, by
  coming to the room it lies in, or by taking it from whoever kept it.
- **Who leads and what tells of the cache are declared** (`leadsFloor`, `floorCache`, in passages.kyr), by the generator for a
  drawn deep and by the author for any other place laid out in floors.

Trade-off: the Book's note had told on arrival who holds the way down and where another is. That helped a company choose, and
gave away the unmet; what is heard from the next room still warns of who is there. Can be taken back by one line of
known.kyrt. Carries out: DR-628. Rows: OR-13788.

### DR-619 · The first dungeon goes deeper by being come to: reach first, then danger even, then the barrow alone · 2026-12-30 · active

The lead, 30 December, on [the first dungeon, floor by floor](design/2026-12-30-first-dungeon-by-floors.md).

- **Reach comes before shape.** A floor nobody comes to is not deep. Whatever stops led lives at a floor is found and mended
  before the floors below it are drawn again, and the night says the deepest floor of the middle life and of the furthest
  (OR-13727). That reading holds nothing until it has some nights behind it.
- **Danger goes up a floor at a time, for all four kinds by one rule** (OR-13731): each floor's leader a level or so above
  the last, and whoever lives there within three of its leader. No king of the twelfth level sits beside a gate held at
  the first.
- **A gate may ask for something got at home or in the country beyond,** under two rules. A dearer way that needs nobody
  else always stands, so another town is never the only answer. And no gate is met before the floor above has told of it.
- **A floor may be another people's,** come into in the middle, once the barrow has proved itself.
- **The barrow is built first:** its first three floors, then its lower three. Floors are not drawn late.
- **How deep it goes is hearsay.** Somebody in the village says how deep it is thought to go, in few words, and gives
  away no floor's leader or cache.
- **Towns and sites met stays as it is,** three of three, and is not lowered for a deeper dungeon.

Trade-off: the workings, the cisterns and the singing deep keep the shapes they have until the barrow is proved, and lives
drawn there go through floors of lines and stubs meanwhile. The king of the barrow is a lesser fight than he was. Carries out:
DR-628. Adds to: DR-617, DR-618. Rows: OR-13787, OR-13726 to OR-13732. Capability: II-world/dungeons.feature.

### DR-628 · The first dungeon is deep, says its floors, and stories are drawn with what they bring · 2026-12-30 · active

The owner, 30 December: "the starting dungeon needs to be much deeper, with much clearer indication of floors, end bosses,
treasure caches, ways down etc; and there needs to be much more variety at the level of situation/scenario/story-shapes".

- **Depth first.** The first dungeon grows downward by floors, each unlike the one above in what it was for, what lives
  there and how it is gone through; not by more rooms of a floor. Each has its leader, its cache and its way down.
- **A floor is said as a floor:** which one this is, who holds the way on, whether the cache is found, and where the way
  down is once it is known. What is not yet known is said to be unknown, never given away.
- **Deeper is for later outings.** No new life goes down it at one go: floors ask for what is got at home or elsewhere, so
  that depth and the country beyond feed each other. The floors on towns met and adventures entered stand (DR-617).
- **A scenario is a value before it is an event.** Drawn from a Deem table, it says what it would bring (people, things,
  places, facts), what it needs, and what it would carry on. The assembler reads that, and nothing is in the world until
  one is chosen; what is chosen is there wholly.
- **The draw is among what fits:** the place and its theme, and the threads the world already holds, one of which is
  preferred to a new one. Why one was drawn, and others were not, can be read.
- **Variety is counted by shape:** what is at stake, who opposes, what can be done and how it can end. Another name on the
  same shape counts for nothing.

Trade-off: the first press after a new life opens (OR-7850) waits, its helper's place given to this.

[The ask](architecture/mission-22/beta/asks/2026-12-30-deeper-and-more-kinds.md). Adds to: DR-510, DR-626, DR-627. Rows:
OR-13787 to OR-13791, OR-9689.

### DR-629 · For a monk a virtue is a beast's way of fighting, told apart first by how its harm comes · 2026-12-30 · active

The owner, 30 December: "the monk needs lots of abilities like _singing-bell spinning-strike_ and so on, maybe even
connected somehow to the virtues". The lead's calls, which can be taken back:

- **The virtue is general and the beast is the monk's.** A virtue leans whoever bears it (DR-592); for a monk it also opens
  a tradition's moves. Sword is the Tiger, Moon the Serpent, Sun the Crane, Tree the Ox, Eye the Mantis.
- **Harm at once or harm that gathers** is the first difference between two traditions; how each stays alive is the second.
- **Moves work on one another.** One leaves something, another wants it, and when to spend it is the choice. A move that is
  only more blows is not added.
- **Two virtues together have a move neither has alone,** written where it is a new choice and not to fill a table.
- **Three in the laboratory first** (Tiger, Serpent, Crane), then played by hand, then one in the game with somebody to
  teach it. Nothing reaches a player before that (DR-234, DR-438).

[The ask](architecture/mission-22/beta/asks/2026-12-30-monk-traditions.md);
[the design](design/2026-12-30-monk-traditions.md). Adds to: DR-438, DR-538, DR-592. Capability: I-play/callings.feature.
Rows: OR-13792 to OR-13794, OR-10670.

### DR-630 · The Spectrum has no aside and no hamburger: what they held is a page of the engine's rows · 2026-12-30 · active

The owner, 30 December: "the aside _really_ doesn't work with Tethys -- it destroys the illusion of the spectrum … we just
_do without_ the hamburger or aside menu entirely". The lead's calls, which can be taken back:

- **Neither is drawn in the Spectrum,** before play or in it, on a phone or at a desk. The screen has its whole width again.
- **One page of the engine's has what they held,** in the machine's own rows: how the company stands (the hour, light, food,
  coin, the floor, the aim) as its words, and its four rows the company, the aims, the map where it is had, and Options.
  It is come to by Escape from a place at rest, by a press on the place's name, and by a row at the end of the place's own,
  for whoever has no keys and has not thought to press a name. A new life is Options' there.
- **The bar across the top goes too:** "ideally I'd like to get rid of that zone entirely and just take up the whole screen
  real estate". The painting has the screen to its top edge, and where one is stands at the head of the words. Whatever a
  template kept in the bar (the purse, a fight's round) goes to its words, or is shown to be said there already.
- **Nothing is lost by it.** A spec goes through every row and fact of the aside (PartyAside) and comes to each by rows
  alone, so that what is added to the aside later is found missing here.
- **The painted page keeps its aside** (DR-382). It is a shortcut there, and this is the proof of it.

Trade-off: Options is a press further off in the Spectrum than it was. [The
ask](architecture/mission-22/beta/asks/2026-12-30-spectrum-without-aside.md). Supersedes, in the Spectrum: DR-273, DR-382.
Adds to: DR-006, DR-007, DR-105. Capability: IV-experience/spectrum.feature. Rows: OR-13795, OR-13796.

### DR-631 · A page has a strict budget of things to look at, in every dress, and the Spectrum is the measure · 2026-12-30 · active

The owner, 30 December: "playing Westernesse in the spectrum is so much faster and more engaging … I'm tempted to say an
_extremely strict_ UI budget has to be part of this … put all other UI on a diet". The painted page stays painted and is to
be beautiful. The lead's calls, which can be taken back:

- **What is budgeted is places to look, not words.** In the same place the Spectrum tells five paragraphs where the painted
  page tells three, and is the lighter.
- **At rest a page has three:** where one is, what is told, what one can do; in one column, in the same place on every page.
  Whatever else is had by a row or the one way in.
- **Three sizes of letter on a page,** and no more.
- **A fact is said once, and only while it bears on the next choice.** Coin is said at a counter and light when it is
  short; the date, the food and the coin do not stand under the name of every room.
- **Nothing comes in unless something goes.** The count is held by a ratchet that only falls.
- **A press is as soon read in one dress as in the other.** What fades or settles never keeps the words waiting.
- **A dress keeps its own ways.** One projection (DR-005) is the same marks from the same rows, not the same composition:
  the Spectrum's foes are small silhouettes again, and what is asked of one dress is not done to the other unasked.
- **The diamond goes from the Spectrum, and from there alone** (the lead's call, later the same day, narrowing DR-035 in
  that dress): "Something else…" is marked there with the colours of what is under it, and a second mark of the same
  thing was a fourth place to look. The painted page keeps its diamond.
- **What was refused is said once, in the page** (the same): the Spectrum's floating notice with its cross is out, for
  nothing floats over text (DR-027) and the page said the same words.
- **In the Spectrum's fight the company is drawn as the foes are** (30 December, the Instruments builder's calls, and to
  be taken back like the rest; narrowing DR-487 in that dress): a small figure of their calling, with their name
  beside it and, of whoever is hurt, a bar at its feet, on both sides alike. One of a calling with no small figure is
  drawn from their sitter. As painted sitters they had been the largest thing on the page.
- **Who acts next is said once there, by the telling's "Coming up".** The word "next" on a foe and the line filling
  under every name are out; the painted page keeps its own. How hurt anyone is is the bar alone to the eye, and the word
  to a reader.
- **The way out is said once there:** the cross, or the row that goes back; "ESC back" where there is neither. The
  console line says nothing in play: SCENE and FIGHT are out, and since 31 December the day and the weather, which stand
  on the page of how one stands.
- **In the Spectrum "Something else…" is within "More ways…"** (31 December, the lead's ruling; OR-13760): where two or
  more of a place's four rows are ways and none of them asks for more already, the ways are gathered, in the engine, so
  that every dress has the same four, and the turn to the rest is among them. The way the aim leads by keeps its own row,
  and a place with nothing but ways keeps them. (Trade-off: an act in six is a press further off.) Where one row alone may
  be put off it gives its place to the turn, which is then a row of the painted page too, unless that would make the place a
  third page (the same day, the Instruments builder's calls; OR-13763).
- **The painted place is one pane in its painting** (31 December, the lead's choice of three drawings, and the Instruments
  builder's calls in it; to be taken back like the rest):
  - the name, what is told and the rows stand on one solid ground in the menu's column, or across the foot of a phone, its
    foot at one height, so that the rows stand still from page to page. This takes the place of rows free on the painting
    (the owner, 11 December, OR-8196);
  - the lenses, the compass and the map are rows of the menu, with the day, the weather, the town, the food and the coin.
    The diamond stands there, still and coloured, by the row for what is on offer; the menu's own mark has no colour;
  - beside a row's words stand only what it costs, takes or risks. Whatever else was said there is in its second look;
  - a row's words are never cut: on the painted place alone they may go on to a second line (narrowing OR-8558);
  - who is here is drawn on the painting when the talk's lens is opened, or for a danger, and not at rest.
- **A talk and a counter are composed as the place is** (31 December, the Instruments builder's calls; OR-13765): the name,
  what is said and the rows on the place's foot, in its three sizes and its rows, on DR-548's plain black. So the name no
  longer heads the black but stands over the words, and goes up as they grow (narrowing DR-548); and a reply that nothing
  marks has a plain mark, as a place's row has (narrowing OR-149 and OR-187: "no little marks"). At a counter on a
  phone every ware is two lines, its name and under it its price, with seven rows in view as before.
- **A telling on a phone or a desk opens at the start of a paragraph** (the same day): the tail of an older one at its head
  is let go, and the pane is so much the lower.
- **A place the map cannot set out for has its reason whole under its row, which is shut,** and its card says nothing of a
  journey: no time, no arrival, no legs (the same day; OR-13928).
- **The menu says where the place stands in words alone** (the same day): the dash before the town was the place's mark,
  whose colours the diamond's row has beside it.
- **It takes nobody from content.** The dungeon, the stories and the graphs go first.

[The ask, with the two pages side by side](architecture/mission-22/beta/asks/2026-12-30-learn-from-the-spectrum.md). Adds
to: DR-005, DR-018, DR-233, DR-267. Narrows, in the Spectrum: DR-035, DR-487. Supersedes there: DR-482's first point.
Capability: IV-experience/rows.feature, IV-experience/spectrum.feature. Rows: OR-13797 to OR-13799, OR-13757 to
OR-13767, OR-13928.

### DR-632 · A floor is drawn as a plan of its rooms and walls, laid out once and painted by every dress · 2026-12-30 · active

The owner, 30 December: "draw proper visualizations (not just diagrams) of complex structures -- ie lay everything out flat
on a big grid and present it to the player". The lead's calls, which can be taken back:

- **Laid out once, in the engine:** the places and ways the world has, then a cell for each room (PlanLayout), then a plan
  on squares: each room's floor, the walls, the corridors, the doors by their kind, the stairs. One value, the same for the
  same floor always; every dress paints it (DR-005): in ink on the painted page, in its own few colours on the Spectrum, in
  characters in a terminal.
- **It is a drawing.** No rule, no length of a way and no fact of the world is read from it, and no author writes a
  coordinate (DR-315).
- **It is furnished, by hints.** The owner, the same day: "I think it's okay for [the other project] to suggest furniture and other
  things. Ideally we'd give it hints etc but -- a plain map would be boring." So a room is dressed from what it is for, whose
  it is, how old and how wet; the same room always the same. What the world has there is drawn first and is the only thing
  that can be pressed; and nothing is dressed as a find, a way or a foe (a chest is drawn where there is a cache) (DR-010).
- **What is not known is not there:** a room not yet seen is not on the plan, and a hidden door is wall until it is found.
- **The floor itself is cut into squares,** and the plan is made to be looked at: "it should sculpt the floor into a grid,
  and maybe work a little harder to be aesthetically interesting". Of three looks, engraved, lamplit and cut away, the lead
  chose the last: the floor seen a little from above, its walls, pillars and tables with a height, on dark glass. It is
  dearer to draw than the engraved and cooler than the lamplit. Gold is kept for the way the page leads, and neither a
  chest nor the company is drawn in it.
- **It keeps still.** What is drawn already never moves when more comes to be known.
- **It is a page of its own,** come to by the map, and adds nothing to the page at rest (DR-631). Its rooms are pressed as
  the rows are, and it offers nothing the rows do not.
- **Floors first,** then a whole deep with its floors side by side, then towns and keeps.
- **The carving and the ink are a package, `kyr-cartographer`** (DR-636): it is given plain rooms, ways and hints, gives back
  a plan and its drawing, and imports nothing of Kyrie's.

This takes the layout and the drawing out of DR-434's plugin, which waited for the packages: the plugin's terminal walk and
its country scales stay held, and would read this same value.

[The ask, and the trial of it](architecture/mission-22/beta/asks/2026-12-30-structures-drawn.md). Changes: DR-434. Adds to:
DR-005, DR-008, DR-315, DR-631. Capability: I-play/wayfinding.feature. Rows: OR-13870 to OR-13875, OR-13725, OR-11672.

### DR-650 · A thread counts once the company has met it · 2026-12-30 · active

The lead, 30 December, for DR-628's draw of a story from a table.

- **A story that carries on a thread goes before one that starts another,** where the company has met the thread: it knows
  the fact the thread is (`knows(party, word)`).
- **One that carries on a thread the company has not met is left out,** and is not raced with the rest. The world holds
  threads from its beginning (every village has the smith's promise): with any of them preferred, every life would be
  drawn the same story first, which could settle the promise before anybody had spoken of it.
- **The draw is as the story comes in,** by the world as it stands then, for a staging of `any situation` that waits for
  something. A favour (`any complication`) is chosen as its country is made, as before, and its kept traces stand.

Trade-off: the story of the smith's promise can come no sooner than the third going-down, since she speaks only after two
homecomings; six of twelve led lives came to that within a hundred moves (Nightly 52708380356, `met`).

[The reading](design/2026-12-30-shapes-of-story.md). Adds to: DR-013, DR-396, DR-628. Rows: OR-13789, OR-13790.

### DR-636 · What looks back at nothing may be a package now; the gate is for the runtime and the player · 2026-12-30 · active

The owner, 30 December: "Ideally we could bring it over in some isolated fashion though, `kyr-cartographer` so there's a
boundary for typechecking. In general it would be nice to round the package-extraction flow out further (I just keep
thinking `tsc` should take tens of seconds, not minutes)". The lead's calls, which can be taken back:

- **The gate (DR-247) stands for the runtime and the player,** whose contracts are still being settled. A part that reaches
  neither, however far its imports are followed, waits for nothing.
- **A package is a piece of software of its own.** The owner, the same day: "each package should be an independently useful
  piece of software on its own and ideally extend `kyr-lang` more or less directly". So it is named for what somebody could
  do with it and nothing else of ours, and proved by a small program that does it; what stands apart by its imports is only
  where to cut. The lead's first name for the second one, a floor of rules, clock and topology, was a heap and not a package.
- **The roster, each on `kyr-lang`:**
  - `kyr-cartographer`: a Kyr file's places and ways, drawn as a plan. Its core is plain values and imports nothing; what
    reads a Kyr module is a second door.
  - `kyr-runtime`: any Kyr world lived in: acts offered and taken, time passed, receipts, a save and its replay. It knows of
    no hit point. `kyr-interpreter` is not another package: it is in `kyr-lang` already (DR-359).
  - `kyr-rules`: the d20 rules, a fight fought by itself, given to a runtime as a domain is. `test:combat` is its beginning.
  - `kyr-player` after them.
- **The runtime is cut from the rules before either moves.** Of the campaign's 178 files, 68 name the rules and 43 use them;
  most of it is one knot, what a creature is. That count is held, and only falls.
- **A package is read by its declarations,** by the game, the specs and the scripts alike (OR-13822, first, since without it a
  package saves nothing), and is checked by itself.
- **What it is for is measured, before and after:** the whole check with nothing kept in 30 seconds and 2.5 GB, a package by
  itself in 10 seconds, on this machine with a slot free. A package that moves neither is not made for the checker's sake.
- **It never stops the streams:** files move in one mechanical landing, when no helper's branch is open over them.

Changes: DR-012, DR-247, DR-640's second point. [The ask, and the
count](architecture/mission-22/beta/asks/2026-12-30-packages-further.md). Capability: VI-platform/layers.feature. Rows:
OR-13822, OR-13890 to OR-13893.

### DR-637 · The next review is to be shown a company that chose otherwise because of its last trip, and an engine that answered at once · 2026-12-30 · active

The owner, 30 December, with two reviews of main: "Some more arch crit if it helps sequencing". The lead's calls, which can be
taken back:

- **A game reads its own world and no other's.** Mended the same evening (OR-13894), before anything else.
- **First, one homecoming that is a choice** (OR-13781): the saved warrior's, gone on from three ways, a second companion, or
  armour, or the coin kept, by the same draws after it. What each could then reach or live through is said on the page. No
  price moves in the whole economy before that one is a choice. With it, that a town offers its other work while an aim is
  open, which is what holds OR-13800 and OR-13802; the floor of three places stands.
- **Beside it, one place for the first four presses** (OR-13897), read together, on s0 and kite, with the record the same: what
  is settled ahead comes to include the kinds of things declared (OR-13896), then a page's readings are kept over a module
  that joins and touches none of them (OR-13895). A first press made quicker by a fourth made slower is no gain.
- **The stories already written are met before more shapes are made** (OR-13850, its census first). The tables go on as far
  as the two that are begun.
- **The deeper dungeon goes on,** as the owner asked, and is judged by how deep lives come and what they bring home.
- **Then a world composed without a game begun** (OR-13898), with two callers waiting: the story graph and the campaign. No
  package is decided by it.
- **An instrument is shown to fail** on one breach of what it promises before its word is taken, as the gold's was today.
- **Not now:** another store for the world, components in place of the creatures' store, rooms of a dungeon made one by one,
  menus played ahead, and a service for each package. Each waits for the reading the second review asks of it.

[The two reviews](architecture/mission-22/beta/asks/2026-12-30-two-reviews.md). Adds to: DR-626, DR-627, DR-628, DR-636.
Capability: VI-platform/startup.feature, II-world/expedition-economy.feature. Rows: OR-13894 to OR-13900, OR-13781, OR-13780,
OR-13850, OR-7850.

### DR-638 · Gamma is two places where a character can have an interesting life; a place outlasts its stories · 2026-12-30 · active

The owner, 30 December: "Just some broader design thoughts, nothing to interrupt sequencing over I think but maybe some
interesting ideas for the register". The lead's distilling, which can be taken back:

- **The order stands** (DR-637), and beta is not added to. These are Gamma's, but for the circuit and the openings, which are
  under way.
- **Two exemplary places:** a countryside with one town, places of every size and a deep worth many trips (OR-13913); and
  a quarter of Dún Ríerdan, its people busy with one another (OR-13916). The first is proved before the second is begun.
- **A territory is not a scenario.** A story's end does not use up the place it was in.
- **Judged by going back:** the same life, the same world, and "last time we were here, we couldn't do this" (OR-13921).
  A change between two visits has a cause that can be told; no foe comes back by the clock alone.
- **A beginning need not be a cage.** An ordinary life begins freely and in the middle of something; a constrained one is
  the exception, and brings an advantage. This narrows DR-092, where every life began constrained; the constrained
  beginnings there are stay, as some among several.
- **A beat is a change the engine holds,** and more talk is none (OR-13918). A play edited from a life leaves things out,
  and never adds what the world did not have.
- **Voice is the measure,** beside the pages there are: a sentence begins a life (OR-13920).
- **Plans, maps, rehearsals and small games stay downstream** of the one world and its one set of rules (DR-632, DR-636).

Trade-off: two places made deep leave the other countries as they are through Gamma.

[The two pieces, with a table of where each part is](architecture/mission-22/beta/asks/2026-12-30-territory-and-drama.md).
Adds to: DR-627, DR-628, DR-637. Narrows: DR-092. Rows: OR-13913 to OR-13923, OR-13780, OR-8136.

### DR-639 · A third of the hands go to the defects that were there, by cause and not by turn; the bed is first · 2026-12-30 · active

The owner, 30 December: "Here's some strategy ideas for defect reduction if it's useful too", with a review of the
register. Its count was read again and holds: of the rows live on the 28th all but two still are. The lead's calls, which can
be taken back:

- **Two of the six places** are for inherited defects until their number falls week by week. Urgent failures come before
  them, as ever, and nobody is asked to find fewer.
- **By cause.** A cause is a row, and its defects wait on it (OR-13924 to OR-13929). A defect is closed by its own acceptance and
  never by its cause's: five causes on the 26th were judged to close 27 rows, and closed 18.
- **The order:** old rows played again against what was mended since (OR-13930); the bed (OR-13924); the dark (OR-13925);
  a condition by its name (OR-13927); then the fight's words cut short (OR-11146, OR-11147, OR-11330, OR-11633, OR-11634),
  hands sought, names and journeys. The first aim is fifteen to twenty-five inherited rows closed.
- **What an act will come to is read from the rule that does it,** and the page keeps no reckoning of its own. It is grown
  from the bed and the hands sought, and no planner is built before the two of them say what it needs.
- **Whoever mends a thing that comes back** looks first for its kin in the register, and tries them against the mend.

Trade-off: the first four presses (OR-13897) wait one place longer, being taken up second and not next.

[The review](architecture/mission-22/beta/asks/2026-12-30-defects-by-cause.md). Adds to: DR-002, DR-466, DR-637. Rows: OR-13924
to OR-13930.

### DR-651 · Whoever is here with something of the company's to do is turned to before the page leads it on · 2026-12-30 · active

The lead, 30 December ("the one mend that lets most of them in, not five"), for OR-13850; the rule is a builder's call that
can be taken back.

- **Where the page would lead first by a way out of the place,** a row of it done here stands before that way: one for an
  aim the company holds and does not follow, or one that answers what a companion has asked. The way is the next row, and
  is gold still.
- **As a find does** (FindsFirst, OR-13070), and by the same limits: never beside a danger or its warning, in the dark, with
  an answer owed or with somebody down; and once only, so that one led and gone on from stands second from then on.
- **Nor is anybody left in the middle of an answer** (the lead, 31 December, OR-13857: "somebody dying in front of the
  company, with something still to say, leads while they live"). An answer owed here stands before that way for as long
  as it is owed, to whoever it is owed, by the same limits.
- **It adds no row and takes none away.** Only the order of the four is changed.
- **Only before the gold.** With no aim followed the page asks which is to be gone on with, and that order is DR-652's.

Why: of four led lives read a page at a time, two were taken past a boy dying in the vault, by the gold of an aim that had
nothing to do with him, with his row the second of the page. Trade-off: an errand is a press or two longer wherever somebody
on its way has something to say.

[The reading](design/2026-12-30-shapes-of-story.md). Adds to: DR-006, DR-628, DR-637. Capability:
III-simulation/situation-anatomy.feature. Rows: OR-13850, OR-13851.

### DR-652 · A company home in a town is offered the work that leads elsewhere before what leads back to where it has just been · 2026-12-30 · active

The lead, 30 December, for OR-13903: "in a town, an aim held and not followed that has a step here or leads out from here has a
row of the four, second to the aim followed and never gold in its place", and "where an aim is done and the company is home,
which one leads next". The rest is a builder's call that can be taken back.

- **With an aim followed,** whose way on is out of the page the company stands on, one other aim it holds has a row next to the
  gold, plain. It is the first with a step to take now that does not go where the gold goes. It is one of the four and never a
  fifth. Six decisions unchosen here, and it gives its place to the next. There is none while the company is hurt or wants
  something first, nor under the town.
  An aim whose step is a question for somebody here has their talk for its row and no second one, and none once it has been
  left unasked twice (OR-12986; 31 December, OR-14014).
- **With none followed,** or the one followed waiting, one that leads elsewhere is offered before one that leads back to a site
  or a town the company was in since it was last here: in this country, or no more than four hours off. The life's own errand
  gives way as any does, until the company has been out and home again. Where there is nothing else, what leads back is offered.
- **The gold is not moved.** An aim whose next part goes back down is followed on into it as before (the owner, 9 November, on
  the errand's next part lost among the town's).

Why: of sixteen lives four lost a town or a site, and three of them by which aim was offered next at home. Kite's mage was sent
three times to one toll-hall by one man, with the way into Battlegate held; talirawe's cleric, up out of the deep, was offered
the deep. Trade-off: a sister lost past what the company can take waits a day while it goes to a mill, and a town page has a
row more to read.

[The reading](design/2026-12-30-shapes-of-story.md). Adds to: DR-267, DR-510, DR-541. Capability:
undertakings. Rows: OR-13903.

### DR-653 · Who may be in a place is kept on the place, and a plan that contradicts it is refused · 2026-12-30 · active

For DR-670's words, which left open where a realm is kept. A builder's calls, which can be taken back:

- **Realms, tradition and what has befallen a room are said of the room,** in a form and in the graph alike. Whatever is made
  of a form, its rooms take them along; nothing beside the rooms has to be kept in step.
- **A place in no realm is for anyone,** once any realm is said. So a bridge between two realms is put in one of them.
- **Nobody goes through somewhere more shut to come to somewhere less so,** and what only a hidden way leads to is secret. A
  draw that breaks this is refused, as one with a key behind its own door is.
- **What is lost is said of the room and not of its ways:** they are shut while it is lost, and are as they were once it is dug
  out.

[The design](design/2026-12-30-a-pattern-language-for-architecture.md). Adds to: DR-670, DR-672. Rows: OR-13990.

### DR-654 · A tradition is told by what it asks of the room a place is for, and not by which rooms it has · 2026-12-30 · active

For DR-671's table, which said how near a thing must be and not how it lies. A builder's calls, which can be taken back:

- **A place has a heart, the room the rest is for,** and a tradition's first wants are of the heart, whatever that is. So one
  who has seen its shrines can read its halls.
- **A want says how a thing lies:** within so many ways, on a floor below or above, passed by whoever comes, on a way round
  or on none. The old rite goes round by water and has its founder beneath; the march lords let everybody in by one line, past
  their dead and their watch, and stand on their stores.
- **Two traditions may have the same rooms.** They are told by the plan alone, before any dress or ornament.
- **The ground plan is the tradition's, and chance has only what hangs on it.** At first rings and lines were left to chance,
  and a reader shown six plans without names sorted them by those, two of the six wrongly. Shown six drawn as they are now,
  another sorted all of them, and said of two in ruin what was gone and under which floor. Both were agents, not people.
- **The table is data,** `data/generation/traditions.json`, read by every file of patterns. No tradition is known to the code, and
  none is a word of Kyr.
- **A want that is no longer met is one of two things:** a room that is gone, or a way that the makers did not make.

[The design](design/2026-12-30-a-pattern-language-for-architecture.md). Adds to: DR-669, DR-671. Rows: OR-13992.

### DR-655 · A bed that would sleep past the aim's hour is not led to, but for a hurt that will not wait · 2026-12-30 · active

The page reckoned a night at eight hours, and the rule that sleeps it at six to eighteen. So at one and at two in the
afternoon a weary company was led to a bed that went past the ten o'clock its aim waited for (OR-13924, under DR-639).

- **One reading** (`NightAhead`): when the company would wake, by the rule of the sleep itself and with the walk there
  counted, and what the aim followed waits for that would come, or be lost, before then. The night is never played out.
- **Where it would go past,** nothing leads to the bed: not the way there, nor its keeper's talk, nor a rest in the open. The
  bed is on its row as ever, for whoever chooses it, and the page says "Sleep now, and you would wake at 7:00 a.m.
  tomorrow, too late for it."
- **Somebody under half their hit points** is led to it all the same, and told what it costs.
- **An hour of the early morning** that still holds at waking is no hour slept past: a night is slept through to it.
- **A sleep that is over in time is still led to,** so at eight in the morning a bed is, for an aim that waits for ten.

Trade-off: a weary company sits the afternoon out, and goes to its hour weary. The threshold and the exception can be taken
back in one place (`GlanceReading.late`).

Rows: OR-13924, OR-11755, OR-12095, OR-11713, OR-11545, OR-11329, OR-11841, OR-11843.

### DR-656 · Whoever is hired may want something the aim would cost them, and what is answered decides whether they stay · 2026-12-31 · active

A review the owner passed on, 31 December, puts it after the hiring, the arming and the first danger got through: "encounter
a conflict of interest, and decide whether to continue together" (OR-13999). A hire had wanted a wage, a share, and an hour
at some wall of their own; nothing of theirs had ever stood against what the company came for.

- **It is asked where the aim is, of the best thing there.** In the founder's vault, which the company was told to empty,
  whoever is hired by the week will not have the dead man's own thing taken off him (data/situations/borrowed-coat).
- **Three answers, and none is the right one.** Left on him, they go on for no wage, for good, and the priest has a bed for
  whoever left it. Gathered up with the rest, they say nothing, and hold the light; then it may be put back, or promised to
  be worn and never sold, and they stay on their terms. Said neither, at the top of the steps they give the week's wage
  back, and go. The promise comes after the taking, so that leaving it and gathering it up stand side by side on the page.
- **No die is thrown.** Talking them round had been a check at first, and the best talker made it: the one hired argued
  with themselves. A promise is the player's to make and to break, and the world sees which.
- **What was done is kept.** Whoever went over it does not deal with the company again, until the thing is given back to
  them; then they come for nothing. A promise broken loses them as the coin is paid.

Trade-off: a hand for nothing and for good is worth more than most of the eight prizes. It is paid for with the only one a
new company will see for some while, and it can be taken back in one phrase (`{asker} is with you for nothing`).

Adds to: DR-397, DR-673. Rows: OR-14041, OR-13999.

### DR-657 · A share is asked after a night together, once coin has come in, and of that coin too · 2026-12-31 · active

The owner, 30 December: "After a few days they should ask for a share or say they're going to walk" (DR-673), which had them
raise it after a night's rest from the fourth day. **This comes sooner than that,** for a company that does well. Why: a week
is long in presses, and few would ever be asked. Of two lives led by the page to the end of their hands' week, one came to it at its
180th press and the other at its 377th. Of sixteen led a hundred presses by this rule, seven had been asked, eleven times in all.
And a yes cost nothing that could be seen: it was a part of coin not yet found. Nothing was at stake (OR-13999, OR-13781).

- **After a first night with the company, once it has 24 coin or more over what it had at the hiring,** they ask for an equal
  share, of what has come in since and of what is still to be found. From the fourth day they ask whatever it has.
- **Never while somebody else is talked with.** Asked as the coin was paid, a hand spoke across whoever paid it: on the golden walk Holgar's
  offer of work went unsaid, and the sea-gate was led with no more.
- **A yes is paid there and then,** and its row says how much. So the coin that would buy plate goes to a hand, or the
  hand goes when the week is out.
- **The coin spent first, a yes may be past paying,** and is not offered until it can be paid. The question is still put once.
- **One who has said they go on for nothing asks for none of it** (DR-656).

Trade-off: a company that spends its coin the first day is asked only from the fourth day. It can be taken back in one part of
one rule (`raisesShare`, data/rules/bonds.kyr: the purse), and the fourth day is then as it was.

Adds to: DR-673. Rows: OR-14043, OR-13781, OR-13996.

### DR-660 · An achievement is written first as what it asks of the game; a number reached is not one · 2026-12-30 · active

The owner, 30 December: "Just an idea for some more experience/feature pins", with a catalogue of achievements proposed and six
examples: "Prefer distinctive deeds that express the fantasy of a particular life over arbitrary numerical milestones." The
lead's calls, which can be taken back:

- **An achievement is a specification of three parts** before it is anything the player sees: what the game must be able to do;
  what in play offers it; and what the world keeps that shows it was done. A part that is missing is a row.
- **Four things are told apart.** An achievement is something done. A title is given by somebody, and can be refused or taken
  away. A legend is a power held for a deed (OR-6080). A legacy is a thing in the world that outlasts whoever made it. One act
  may bring all four, each by its own rule.
- **Hidden ones are few,** for extraordinary discoveries of the world's shape and nature. The page never hints that there is one.
- **Two or three are Gamma's long tests** (OR-13961): the installation and the dragon first, being nearest, then the conspiracy.
  Nothing is written into a world only to let an achievement be had.

Trade-off: the catalogue is filed and not begun. The order of r6 stands (DR-639), and the seven deeds by number stay until there
are better ones to put in their place.

[The ask, and what the game has toward each](architecture/mission-22/beta/asks/2026-12-30-achievements.md). Adds to: DR-638.
Rows: OR-13960, OR-13961.

### DR-661 · A scene is played and not reported; whoever is suffering is there, and whoever can mend it may · 2026-12-30 · active

The owner, 30 December: "existing situations are frequently represented without being dramatized", with a commission for a few
exemplary scenes, and "nothing to break sequence over". The lead's distilling, which can be taken back:

- **Scenes first, then machinery.** Five plays are written as we would like to hear them (OR-13919). What they need and the engine
  has not is then built, and nothing is built for scenes nobody has written.
- **Whoever a scene is about is in it,** a person in a place, and not spoken of by another somewhere else.
- **The author gives the predicament and never the way out.** Whoever can end it at once may, by the rules any act has (OR-13963).
- **A plain human trouble is enough.** No conspiracy or twist is added to make a scene weigh more.
- **It is judged by listening,** apart from whether it could be finished. A lint may refuse a line, and never passes a scene.

Trade-off: the sickroom is chosen over a new story, so the first proof is an errand made again and not something nobody has seen.

[The commission, and where each part of it is](architecture/mission-22/beta/asks/2026-12-30-scenes-dramatized.md). Adds to: DR-638,
DR-045. Rows: OR-13962 to OR-13964, OR-13918, OR-13919.

### DR-662 · An arm goes behind a neighbour's face; pairs that look well are kept by eye; the title is a group and not a row · 2026-12-30 · active

The owner, 30 December, of the sittings: "we should maybe consider either forbidding certain combinations or forcing a certain
layering, and possibly encouraging certain ones that look nice", and of the title, "somehow not quite there". The lead's calls,
which can be taken back:

- **Layering is a rule and no list.** Whoever reaches out at the height of a head stands behind the one they reach toward, in
  every company the game shows. Nobody is forbidden another but at the title, where a pair with no clean join is passed over.
- **What looks well is a list and no rule.** data/paintings/pairs.json names two, the left one first, and who stands before. A
  pair is added by somebody who has looked at it. A story they share is a reason, and heads that come close are a better one.
- **A pair comes in one title of two** where glances or a theme draw it, and less where few are of the theme, so that nobody
  leads it every time. Hue is left to its colours.
- **Depth is shown:** behind is higher, smaller and dimmer, to the second place back, on the title alone.
- **The page takes the paintings' dark,** near to black and warm. It is no light behind them (DR-047).
- **The ways in have no box,** even considered: full ink against dim, and one width as they had.

Trade-off: the name stands a little under the screen's middle, where it stood on it (DR-484).

[The ask](architecture/mission-22/beta/asks/2026-12-30-who-stands-by-whom.md). Adds to: DR-610, DR-537, DR-484. Rows: OR-13965 to
OR-13967.

### DR-663 · A plan is painted as a place with light and height, in layers; its dressing is not worth a mention · 2026-12-30 · active

The owner, 30 December: "they still look a bit rough to me"; and "even a single room should look rich and deep". The lead's
calls, which can be taken back:

- **The layers have an order, and none is ever broken:** the rock; the floor; what lies on the floor; the light; the walls;
  what stands about, from the back to the front; then names and marks. A room is shown to be the company's by light on its
  floor and by no line, so that nothing is drawn across a pillar.
- **Everything has a height, and the drawing comes from it.** Walls behind stand and show their courses. Those in front are
  cut low, and one slopes down to the other. Pillars, tables and tombs stand. Shadows and the dark at the foot of a wall
  are worked out from the same heights. A drawing seen flat from above was tried, and had lost its depth.
- **Light comes from what burns there** and is stopped by walls: a hearth, a brazier, candles, the company's lantern. Where
  there is none a floor is dim and can still be read.
- **A room is composed by its theme:** an inlay, a runner, a border of darker stones, straw, papers, candles, webs, what is on
  the table. The drawing may add these for itself. None can be pressed, and none looks like a find, a way or a foe (DR-010,
  DR-632). A chest is still drawn where there is a cache and nowhere else.
- **Such things may be told to the narration as not worth a mention:** it may name one in passing, and must never lead a
  player to it (OR-13970).
- **Nothing is a smear.** Where flags are gone their bed is seen, with its lip, its pebbles and the broken pieces.
- **Joins are clean:** a stair or a way meets the whole width of its mouth, and no wall or jamb stands out past the one it
  meets.

Trade-off: it is a picture of points and no longer of lines, so it is dearer to draw and must be drawn once and kept. The marks,
names and presses stay lines and text over it.

[The ask, and the trial](architecture/mission-22/beta/asks/2026-12-30-maps-with-depth.md). Changes: DR-632 (its look). Rows:
OR-13968 to OR-13970, OR-13974.

### DR-664 · A large place is laid out by its parts, and its rooms are of very different sizes · 2026-12-30 · active

The owner, 30 December: "none of these maps seem deep"; "it would be nice to have an example of a very large dungeon"; "there
should even be huge/cavernous rooms with a ton of things in them sometimes". The lead's calls, which can be taken back:

- **A place written as parts within parts is laid out so:** the innermost first, each part one block, which is then turned and
  set down whole. A quarter is therefore seen as a quarter. The number of rooms is the author's to say.
- **Four sizes:** a closet, a room, a great room, a vast one. Most are rooms, and a floor has one to three that are vast: its
  heart, a hall come to by many ways, a cavern. A shape's author may say which; else its use, its ways and its key do.
- **A great room takes several cells,** and is filled as a place of parts: an aisle, ranks, bays, and in each bay what the room
  is for.
- **One very large dungeon is made to be walked,** beside being an example, and by any player (DR-234). It has a hundred rooms
  or more. It is not to be asked of the first dungeon, whose floors stay as they are planned (DR-628).

Trade-off: many rooms are more to walk through, so a large floor has more to come to and quicker ways round, or it is only long.

[The ask, and the trial](architecture/mission-22/beta/asks/2026-12-30-maps-with-depth.md). Adds to: DR-632, DR-627, DR-628.
Rows: OR-13971 to OR-13973, OR-13975, OR-13782.

### DR-665 · A structure is told by its principle, the land changes the building, and great places are put together from great parts · 2026-12-30 · active

The owner, 30 December, of five kinds on five lands: "These mostly just read as the exact same dungeon type against slightly
varying backgrounds?"; and of a garden: "just one 'macro-cell' that the temple assembler could pick". The lead's calls, which
can be taken back:

- **Every kind of structure has one principle:** an axis, rays, rings, a comb, a line of state rooms, a process, a run, a
  stack, a mass, islands, accretion, or quarters. Seen in grey, with nothing in it, its kind can still be told.
- **The land changes the building itself.** A temple in a desert is a stepped mass, and on a shore it is islands half drowned.
  Another colour of ground is no variation, and counts for none.
- **A macro-cell is a part of a great place with a life of its own.** It fills whatever ground it is given, and says nothing
  of its neighbours. An assembler has a principle, the parts it must have and those it may, and joins them.
- **Three paragons,** and one of each at the most in a country: a palace, which is good; a necromancer's tower, which is evil;
  a temple garden, which is neither.
- **A building stands on its ground.** Its outer walls are seen from outside, and what grows or lies about it is the land's.
- **One record gives the plan and the rooms walked,** so that they cannot differ. That record is in the building's own frame,
  as a drawing is; no table says where in the world a building is (DR-315, DR-380).
- **They are in the world** as each is ready, come to by any player (DR-234): the stately home first.

The five kinds came of the Atlas's colours, and only there: no colour of the Atlas is a sign on a plan (DR-031).

Trade-off: a building drawn by hand is the same building every time it is met. So few are, and what is drawn by hand is by
preference a part.

[The ask](architecture/mission-22/beta/asks/2026-12-30-structures-by-principle.md); [the
design](design/2026-12-30-structures-by-principle.md). Adds to: DR-632, DR-663, DR-664. Rows: OR-13976 to OR-13980,
OR-13984.

### DR-666 · The plan is an instrument: point at a place to see the way there, press it to go · 2026-12-30 · active

The owner, 30 December: "we should be able to hover over a room or stairway and, show a path there and it ticks us through
just like world travel, revealing the spaces but continuing on unless there's an interruption". The lead's calls, which can
be taken back:

- **Pointing shows the way,** dotted along the floor from the company to a ring where it ends. On a phone a first press shows
  it and a second goes. The way is worked out by the engine, over what the company knows, and both clients draw it (DR-005).
- **Pressing goes there room by room,** each a turn like any other, as a road is travelled leg by leg (DR-010). Each room
  is shown as it is entered. Whatever would stop a company on a road stops it here: somebody met, a sound, a door that will not
  open, a light burning low, a thing seen for the first time.
- **It says before it is pressed** what is known of it: how long, and what is known to be in the way. A room not yet
  seen can be gone toward only as far as the door to it.
- **The room the company is in is lit,** by their own light upon its floor (DR-663).
- **People stand on the plan as small standing figures,** cloaked in a colour of their own, with a height and a shadow like
  anything else there. Those the company can see are shown, and nobody else.

Trade-off: a floor can be crossed in a press, and what lay in its rooms passed by. So whatever is worth stopping for has to
stop it.

[The ask](architecture/mission-22/beta/asks/2026-12-30-a-plan-to-press-and-a-friday-game.md). Adds to: DR-632, DR-663, DR-010.
Rows: OR-13981, OR-13982.

### DR-667 · A survival game of the rules alone, behind a sword on the title page, begun on a Friday · 2026-12-30 · active

The owner, 30 December: "a single level infinite autobattler mostly focused on evaluating the SRD spells and equipment and
seeing what actually works"; "it can definitely wait until Friday". The lead's calls, which can be taken back:

- **It is an outlet and an instrument.** It is played for pleasure, and the same game played by itself a thousand times says
  which spells, gear and builds carry a wizard to the twentieth level, and which never do.
- **The rules are the game's own, and none is bent for it.** Where one makes a dull fight, that is a finding about the rule or
  about how it is shown.
- **The first slice:** one wizard, magic missile cast by itself at the nearest, one large hall, foes without end, gold and
  gear to be run over and picked up, a level now and then. Prisoners who become companions come after.
- **Its way in is a small sword beside the hammer** on the title page. Any player may press it, and it touches no life that
  is being lived.
- **It waits.** Begun no sooner than Friday, 1 January 2027, an afternoon at a time, and nothing waits for it.

Trade-off: it asks for figures of every monster and a look for every spell. Those are the greater part of the work, and the
main game wants them too, so they are made for both.

[The ask](architecture/mission-22/beta/asks/2026-12-30-a-plan-to-press-and-a-friday-game.md). Adds to: DR-032. Takes over
OR-13901. Rows: OR-13983.

### DR-668 · What is drawn is what is there, both ways, and it is proved before it is played · 2026-12-30 · active

The owner, 30 December: "I'd want to establish early that these attractive maps really are faithful realizations". The lead's
calls, which can be taken back:

- **A plan is true both ways.** Every opening drawn is a way that can be gone, and every way that can be gone is drawn, but
  for one that is hidden and not yet found. Rooms that share a wall and no door cannot be gone between.
- **What happens to the place happens to the plan:** a bridge that falls, a door unlocked, a hidden way found, a wall broken.
- **It is proved by walking the drawing.** What is open on the drawn floor is worked out from the drawing itself, room by room,
  and compared with the ways the place has. It is never enough that both were made from one record.
- **This is a gate:** no structure goes into the world that fails it.

[The ask](architecture/mission-22/beta/asks/2026-12-30-structures-by-principle.md). Adds to: DR-005, DR-010, DR-665. Rows:
OR-13988.

### DR-669 · A tradition of building is a grammar, a ruin is a history, and a great place is made of places · 2026-12-30 · active

The owner, 30 December: "I'd like architectural traditions to become as interesting a design dimension as spell traditions";
"A ruin should ideally be the result of an architectural transformation, not simply an arrangement of broken walls". The
lead's calls, which can be taken back:

- **A tradition says what is always so, what goes by means, and what is left to chance.** Its houses are kin and are not alike.
  It has a country, a time and makers, and somebody who knows it can say where a thing must be.
- **A ruin is a building made whole, to which things then happened, in order.** Each event changes the rooms and the ways, and
  leaves something by which it can be told. Broken walls that no event broke are not drawn.
- **Its history can be found out** by comparing what is there with what the place was for, and finding it out gives something
  that can be used: a stair, a room, a name.
- **Great places are places made of places,** with a principle at each size: a monastery, a castle, an academy, and a dungeon's
  first level (DR-664).
- **The lands are the world's own eleven.** The temple is worked out for all of them first, and other kinds as they are wanted.

Trade-off: a history costs a whole building before it costs a ruin. The whole one is then to be had as well, elsewhere, or as it
was.

[The ask](architecture/mission-22/beta/asks/2026-12-30-structures-by-principle.md); [the
design](design/2026-12-30-structures-by-principle.md). Adds to: DR-664, DR-665. Rows: OR-13985 to OR-13987.

### DR-670 · A pattern of building is a Deem template that says what it gives, what it wants and how it stands · 2026-12-30 · active

The owner, 30 December: "I'd like you to try to design a pattern language for architectural forms". The lead's calls, which can
be taken back:

- **No language apart from Deem.** A pattern is a template like another, and calls the smaller ones that complete it. Six words
  are added to the place forms: `realm`, `port`, `join`, `up`, `built` and `after`.
- **Parts are joined by named ports,** and keep their insides to themselves.
- **Realms lie within realms, each with those who may be there,** and what a player is offered goes by them: the ways of the realm
  they stand in, and Back to the realm about it.
- **A kind has several ground plans, and slots that may be left empty.** Other rooms in one plan are not another place.
- **A pattern says how its parts stand,** as well as what they are joined to: open ground with ranges about it, one wall about a
  castle, a corridor the last resort.

[The ask](architecture/mission-22/beta/asks/2026-12-30-a-pattern-language-for-architecture.md); [the
design](design/2026-12-30-a-pattern-language-for-architecture.md). Adds to: DR-267, DR-665, DR-669. Rows: OR-13990, OR-13991,
OR-13993.

[Within a room](architecture/mission-22/beta/asks/2027-01-01-room-forms.md), the role can give a few forms in
`stands.json`. A form sets out a walk, a floor or a pair of supports from the head of the room. The builder fits
them together before it sets the furniture. Each pair must leave a way through. The plan that goes to the players
has the same marks and fixtures as a plan laid out by hand.

[A joint at three scales](architecture/mission-22/beta/asks/2027-01-01-sockets.md) has two sockets, each with a
middle, an outward direction, a width and the distance it takes into the part. Where both parts stand, measure
the span between. Where one stands, offer up the other by its named opening. A group of rooms keeps the doors
left free for the next group. The joints belong to the drawing. The ways between places remain the template's.

### DR-671 · What a room gives and wants is written down, and a place can be read by it · 2026-12-30 · active

The owner's paste, 30 December: "the player has learned something about the generative architectural logic of the world". The
lead's calls, which can be taken back:

- **One table, by tradition, says what each room gives, what it cannot do without, and how far off that may be.** A place that
  breaks it when it is made is refused.
- **What is missing from a ruin is therefore somewhere,** or was. Nothing is hidden that a tradition gives no reason for, but where
  a person hid it and can be found to have done so.
- **The game does not say it for the player.** Somebody in the world may teach a tradition; the plan never marks the gap.

[The design](design/2026-12-30-a-pattern-language-for-architecture.md). Adds to: DR-009, DR-669. Rows: OR-13992.

### DR-672 · What befalls a building changes its plan, and every room keeps its name through it · 2026-12-30 · active

The owner's paste, 30 December: "Transformations should alter architecture, traversal, use and relevant world state, not merely
apply visual effects. Preserve the identities of surviving structures." The lead's calls, which can be taken back:

- **An event is a change to the plan:** rooms lost, ways shut or opened, uses put on over the first. The picture follows from it.
- **A lost room is kept, behind a way that must be made.** So it can be found, and it is the same room.
- **The player's own acts are the same events:** to dig, open, hold, flood or mend. The world keeps them (DR-045).
- **A place is laid out once for every room it ever had,** so that nothing moves when time passes.

[The design](design/2026-12-30-a-pattern-language-for-architecture.md). Adds to: DR-045, DR-668, DR-669. Rows: OR-13994, OR-13995.

### DR-673 · Somebody is hired for a week, and then asks for a share or goes · 2026-12-30 · active

The owner, 30 December: "maybe you can hire someone for a week for 6 gold, but not indefinitely. After a few days they should
ask for a share or say they're going to walk"; "We don't need to obsess over party administration". The lead's calls, which can
be taken back:

- **Six gold buys a week.** A few days in, at a rest, they raise it themselves, once: a share, or they go when the week is out.
- **A share is an equal one of what is found,** taken as it is gathered or sold and said in one line. A fight's experience is
  parted so already, and the two are told as one bargain.
- **A share may be offered at the first meeting.** Whoever is on one is let go only by paying what they are owed: a week's six
  gold. Whoever was paid by the week goes for nothing when it is out.
- **Whoever came for a reason of their own is never on wages,** and does not ask: a friend, kin, somebody owed or owing.
- **One question from one person at a time,** and no page of accounts. Where two are due, the second waits a day.
- **They go as people do:** with a word, by a road, and to a place they can be found at again.

Trade-off: help is cheap in the first week and dear after it, so a company of one is no longer simply the worse choice. The perk
Good Company, which makes a hire free, comes to mean the first week free and nothing owed at parting.

[The ask](architecture/mission-22/beta/asks/2026-12-30-hands-and-helpers.md); [on paper](design/2026-12-30-why-coin-poses-no-choice.md).
Adds to: DR-487. Rows: OR-13996, OR-13997.

### DR-674 · A life may begin with a companion, as a perk, and gear says what it changes before it is taken up · 2026-12-30 · active

The owner, 30 December: "maybe this is a perk -- to be able to specify that members of an entourage will join the hero"; "you
should really clearly see how different loadouts impact your stats". The lead's calls, which can be taken back:

- **A perk of creation, beside the loadout:** a warrior, a thief, a mage or a cleric is with the new life from its first page.
  They are one of the painted sitters, with a name, a reason for being there, and no wage.
- **It is a perk and so has its price:** the gift that would have stood in its place. Nobody is given one who does not choose it.
- **The opening is the same opening,** with one more in it. They do not lead, and do not say what the page says.
- **A row that changes a figure says so before it is pressed:** the blow, the armour class, and whatever else moves, old and new,
  and nothing about the figures that stay. Where two things are weighed, both are said in the same order.
- **The whole flow is walked before it is built:** found, agreed with, dressed, fought beside, kept or let go.

[The ask](architecture/mission-22/beta/asks/2026-12-30-hands-and-helpers.md). Adds to: DR-419, DR-487, DR-592. Rows: OR-8141,
OR-13636, OR-13998, OR-13999.

### DR-675 · A narrator studies, plans and shapes a world before play, and can hand things across the table · 2026-12-30 · active

The owner, 30 December: "We should tell it to get ready, to try to plan a story, and see how amenable we can be to _preflight_
customization"; "they shouldn't be able to run one-shot campaigns really". The lead's calls, which can be taken back:

- **Five short books to study,** each read when it is wanted: The World, The Kingdom, How to Narrate, The Table (a DM's general
  guidance) and Mercy. They are made from the sources the game reads, so that none can go stale.
- **Then a plan, before the first word of play:** the story hoped for, its people, its turn, and the world asked for to hold it.
  It is the narrator's private note. What the world cannot give is said, with the nearest thing it can.
- **A table begins one life in one drawn country.** Campaigns by name, a company nobody made, and the tools that serve one
  campaign alone are no longer a narrator's to call. The files stay: an adventure is written and tried in them.
- **A sheet, a map or a picture goes by a link** to a store of files, unguessable, and gone after a while; and as a picture in the
  answer as well, where a client shows one. A map shows what the company knows, and the narrator may write on it.
- **The store is a private bucket of Backblaze's, spoken to by its own protocol** (the owner's account, 30 December; OR-14003):
  by S3's, which was the plan, a file deleted is only hidden and goes on taking room. A link lasts a week, its longest. Past
  eight of the ten free gigabytes the oldest go, down to six.
- **`countries.json` stays:** it is where the adventures lie in a country. It is renamed for that when countries are written.

[The ask](architecture/mission-22/beta/asks/2026-12-30-a-narrator-made-ready.md). Adds to: DR-468. Rows: OR-14000 to OR-14005.

### DR-676 · The stories that are here reach the player before more are made, and nothing more is held back until it is shown safe · 2026-12-31 · active

The owner, 31 December: "Here's some arch feedback if it's helpful for sequencing", with a review that finds the engine
growing faster than the experience of living in its world. The lead's calls, which can be taken back:

- **The hired companion, played whole, comes first in the game** (OR-13999): found, bargained with, equipped, come through
  something together, wanting what the aim would cost them, and kept or parted with. Then their share against armour (OR-13781).
- **Of the stories a life passes near and never hears of, each is told why** (OR-13850), and the three commonest causes are
  mended. No new adventure, and no new kind of building, goes before that; those begun are finished.
- **A journey leads the same however it is reckoned** (OR-13908, now P1): what guidance the player was in fact given is one
  record, written at one point, whether a leg was drawn as a page or only gone through.
- **No more of the world is held back** until a spec can say, for each placement that waits, that nothing asking for none, how
  many or all would be answered otherwise (OR-13906, now P1). Where it cannot be shown, it is not held back.
- **Then a country is composed as a value,** with no game begun in it (OR-13898, now P1), for the story graph and the campaign
  both. Whether it is a package waits until the two of them read it.
- **The first four presses are measured as they are pressed** (OR-14009), beside the older reading, which cannot see the gain.
- **The defects open are to come below 350.** It is a target for planning and gates nothing.

Trade-off: towns laid out as plans (OR-13991), the academy's story (OR-13863) and further great structures wait behind these.

[The review](architecture/mission-22/beta/asks/2026-12-31-a-path-from-what-is-measured.md). Adds to: DR-637, DR-638, DR-639.

### DR-677 · Tension is read from what the world holds, and is never a number an author raises · 2026-12-31 · active

The owner, 31 December: "There's an interesting idea about dramaturgy we should explore before much longer", with a piece on
tension, set pieces and hooks. The lead's calls, which can be taken back:

- **Derived, and not stored** (the owner, agreeing: "read _from_ the built dramatic environment rather than authors
  specifying values literally"). A threat that is near, a promise falling due, a hurt, a light burning down, a companion
  crossed: the world has these already. Tension is a reading of them, so that it rises and falls by what happened and can
  say why.
- **Tried before it is used** (OR-14090). It is read over lives already played, turn by turn, beside what a reader who does not
  know the number found tense. Only if the two agree does it help choose which story comes in, and whether now or later.
- **It chooses among what could happen, and makes nothing happen.** No foe comes and no secret is told because a number is high.
- **An end gives what was waited for and leaves something to look into** (OR-14091): something known, wanted or feared that was
  not before. It is counted first and refuses nothing. An end may also be a rest, where its author says so.
- **What is left untold is left out of the words only.** What the company did is always kept by the world.

Trade-off: it waits for OR-13850. While a life hears of so few of the stories near it, choosing better among them gains little.

[The ask, and where each part is held](architecture/mission-22/beta/asks/2026-12-31-tension-turns-and-hooks.md). Adds to: DR-638,
DR-650, DR-661. Rows: OR-14090, OR-14091.

### DR-678 · The register is read again: a row is closed on what proves it, and beta keeps only what bears on the loop · 2026-12-31 · active

The owner, 31 December: "Maybe good to do another audit of the register at some point and mark things
done/superseded/fixed". The lead's calls, which can be taken back:

- **Four ends, and each says why.** Done or fixed: the spec that proves it is named and was run. Superseded: the ruling or the
  row that took its place is named. A duplicate names the other. No longer wanted: the reason is given, in a line.
- **Nothing is closed by its age or by its look.** A defect is played again as it was found; where it cannot be, it says so and
  stays open. A sign that something was done (a spec by that name, a commit that names the row) is where to look first.
- **Beta keeps what bears on the loop:** a world entered, a dungeon found, a town that is of use, and a next trip that the last
  one made possible, with what stops or misleads a player on the way. The rest goes to gamma, and none of it is lost.
- **The order:** the rows of the first priority; then those with a sign that they were done; then the rest, by what they touch.

Trade-off: a wanted row moved to gamma is not less wanted, but nobody will come to it soon.

[The ask](architecture/mission-22/beta/asks/2026-12-31-the-register-read-again.md). Adds to: DR-002, DR-639. Rows: OR-13948.

### DR-679 · Readings are short, haystack keeps the numbers it can, and a spec needs less before it moves · 2026-12-31 · active

The owner, 31 December: "make sure we're using `hs` and other tools for literal compact readings of things", "model our gadgets
like ratchets and measures and boundaries in haystack", "moving packages towards extraction and colocating docs/tests with
packages", and "make sure our CLAUDE.md is under 200 lines". The lead's calls, which can be taken back:

- **The instructions stay under 200 lines,** AGENTS.md with CLAUDE.md, held by test/small/doc-links. A new line there
  takes the place of an old one.
- **A row, a ruling or a file is asked for by its name,** and answered in some lines. Nobody prints a whole page to find one
  entry of it. A helper reports what was found, what was run and what is left, in some 150 words.
- **Haystack takes over a number when both have agreed on it for a week.** Kyrie's own gate decides until then (DR-421). The
  layers come first, being judged there already; then the numbers that are cheap to read; the night's last.
- **A package keeps its own specs and pages beside it.** The language's and the cartographer's go now. The runtime is the next
  package, and only once nothing in it looks back (DR-012, DR-247). A repository apart comes after that, if at all.
- **What makes a change dear is how much each spec needs,** not the folder it is in: nine in ten reach the player or more. So a
  spec that is touched is asked whether a smaller world would do.

Trade-off: two keepers of one number for a week is more to run, and a disagreement has to be looked into.

[The ask](architecture/mission-22/beta/asks/2026-12-31-short-readings-and-packages.md). Adds to: DR-012, DR-247, DR-421,
DR-641. Rows: OR-14095, OR-14096, OR-14097, OR-14098.

### DR-680 · A weekly run: one page of what changed in the week, and the longest walks · 2026-12-31 · active

The owner, 31 December: "having a _weekly_ run that we can shift _very_ long journeys etc to, but which mostly just tracks
things it would be interesting to know week over week". The lead's calls, which can be taken back:

- **It is a page before it is a run.** On Sunday, after the night's run, one page gives each number for this week, the last, and
  four weeks ago. It gates nothing.
- **A week's number is the median of its nights,** with the least and the most beside it. One night proves little: the first
  frame was read at 4,429 ms on one night and at 3,248 the next day.
- **What it follows:** how fast the game is (a start, the first frame, the first presses, a turn, its heap); what the tests cost
  (minutes, the longest, how many need the player or more); the register (opened, closed, left); the world (towns with a use,
  what a trip earns); and size (code, documents, the largest knot of imports).
- **A long walk moves to the week** only where something cheaper holds the same promise every night, and the page names both.
  What guards against a dead end or a lost game stays with the night until it has that.
- **A red week is a red main,** read on Monday and mended first, as a red night is.

Trade-off: a fault that only a moved walk would find may be a week old when it is found.

[The ask](architecture/mission-22/beta/asks/2026-12-31-a-weekly-run.md). Adds to: DR-521, DR-286. Rows: OR-14099, OR-14100.

### DR-681 · The state of things is one screen that answers five questions in order · 2026-12-31 · active

The owner, 31 December, of haystack's page and our own: "we don't have to distort our process around it! However, I really could
use some clear signalling." The lead's calls, which can be taken back:

- **Five questions, in this order:** is anything broken now (main, the last night, the play server); how near is beta; what got
  better or worse this week; what is being built; and what waits on the owner. Some twenty lines in all.
- **Each line begins with its answer,** in a word: OK, RED, or NOT YET, with colour in a terminal beside the word and never in
  place of it. Then what it means for somebody playing, and the one number that says it.
- **A condition is said in plain words,** "Fast enough", and not by its number. Three better and three worse are enough.
- **The rest is a name away:** `health speed`, `health night`; and `health --all` is the old page.
- **Haystack is told the whole of what is proved** before its reading is judged. What is wished for past beta is not counted
  against beta, if haystack can hold the two apart; where it cannot, our own screen is the one to read.

Trade-off: a screen this short leaves things out, so what it leaves out has to be found by the names it prints.

[The ask](architecture/mission-22/beta/asks/2026-12-31-clear-signalling.md). Adds to: DR-421, DR-400, DR-679. Rows: OR-14102,
OR-14103.

### DR-682 · The menu's row is looked at as a thing of its own, and a classical look is tried in the lookbook · 2026-12-31 · active

The owner, 31 December: "a _tiny_ pass over the menu action item as a component"; "a more compact layout"; "world log as a thin
horizontal layer along the bottom where choices live, more or less inline with text and not differentiable from it; and
conversation as a vertical aside". The lead's calls, which can be taken back:

- **Both are tried in the lookbook,** on the engine's own rows, and nothing in play changes until the owner has seen them.
- **The row:** today's and two closer ones, side by side, in every state it has (lit, shut, with an aside, with a cost), at 1280
  and at 390. What is measured is how many lines a page's four rows take, and whether a thumb still finds one.
- **The classical look is drawn twice:** once with a choice in the same face, size and ink as the telling, and nothing to tell it
  until it is lit; and once the same with its small mark (DR-031). The owner chooses with both before them.
- **It is a look and no second player.** The engine's rows, their order and the four at most (DR-267) are the same under it.
- **Its first use is the survival game** (DR-683), whose hall needs the screen. A life has it only if it proves itself there.

**Amended the same day.** The owner, before the sheet: "Currently a fan of the most compact but please do murderboard".
The most compact was drawn over real pages and looked at hard, and this is what of it goes into play:

- **By a mouse alone, on a place's page and a conversation's,** a row is 32 px high and touches the next, its corners 6 px: four
  take 4.6 lines of the telling, for 7.4. A row whose words wrap, or that has opened, keeps 9 px over and under its words.
- **No ground at rest;** under the hand and lit as before; and the keys' own row has a pale outline of 1.5 px, a shape and no
  colour.
- **The marks are stronger, on every row there is:** a colour at 80% of its strength for 55, the grey at 40% for some 15. The
  red had been 2.8 to 1 on the pane. A shut row's mark stays faint.
- **Under a finger, in a window as narrow as a phone, and in a fight,** a row is as high as it was.
- **The room gained is the painting's,** never more prose's.

**The classical look is drawn** (OR-14112; the lookbook's classical.html), and the owner has not chosen yet. In it:

- **A place's band** stands along the foot of a desk's screen, the telling at its left and the choices at its right, line beside
  line. The painting stands on it. On a phone the band has one column, the choices under the telling; on a phone on its side
  the words and the choices are beside the painting, as a talk's are beside the likeness.
- **A talk's panel** is upright at the right, from the head down; what may be said back goes on from what was said. A phone has no
  room for a side, so there it is under the likeness.
- **With no marks the first line is lit as the page opens,** so that it is seen to be a choice. With marks nothing is lit until a
  key or the hand lights it, so that no light is taken for the page's lead: a lead is a gold mark, a light is a ground.
- **A long telling grows the band,** and the painting keeps a third of the window at the least, at every size (the lead, the
  same day). What is more is told after it at a press, and is broken between two sentences, never inside one. Once the
  reader turns to the choices, which stand still at the band's foot, the telling settles to three lines. A band held at three
  was drawn too and is let go: the drove's opening took three presses there, and is read at once here.
- **A choice whose words wrap goes on further in;** one that is shut is dimmer, its reason after it.
- **In a talk what was said goes by in its own lines,** and what may be said back stays in view.
- **The lead's builder would keep the mark:** in a talk without it, only the light tells what was said from what may be said.

Trade-off: a choice that looks like the telling is quiet and handsome, and may not be seen for a choice. A blind player says
which.

[The ask](architecture/mission-22/beta/asks/2026-12-31-a-row-a-classical-look-and-four-slots.md). Adds to: DR-031, DR-267, DR-035.
Rows: OR-14111, OR-14112.

### DR-683 · The survival game's wizard has four slots, and charms that change what is in them · 2026-12-31 · active

The owner, 31 December: a wizard with a projectile, an area, an aura and a signature, "each of these slots … configurable by
'charms'"; "keep the first implementation narrow". The lead's calls, which can be taken back:

- **Three slots cast by themselves,** the projectile often, the area now and then, the aura all the while. The signature is the
  player's own press, once its power has filled again.
- **A charm belongs to the slot,** and stays when the spell in it is changed. It lasts as long as the run. The first four are
  fork, echo, chain and mirror; a second of the same kind changes what is done, and does not only add to a number.
- **What a spell does is the rules' own;** where it lands is the hall's. The game is resolved with no page, by the same fight
  code, and leaves the same receipts, so that a thousand runs can be read as one can be played.
- **One rule is bent, and said:** a spell in a slot is cast again without being spent. A round goes by in about a second. Nothing
  else of the books is changed for it, and that narrows what DR-667 said of no rule being bent.
- **The first slice, for the owner to play:** one hall, one wizard, eight spells or so, those four charms, five kinds of foe that
  want different answers, a level or a find often enough to choose by, and gear worn or sold. It is done when three builds
  (many bolts, a burning ground, and doubles of oneself) play unlike each other, and each can win.
- **The first cut comes before that slice** (the owner, 31 December: "huge arena with single mage and practice dummy, just to
  get the basics of motion and targeting down"): one very large hall, one mage, one dummy that takes blows, never dies and never
  strikes. It has walking, the view that follows, one bolt cast by itself, its range and its walls. It has no foe, level, charm
  or score. The second thing to stand in the hall comes when walking and hitting the dummy are a pleasure in themselves.
- **The hall is a sandbox before it is a game** (the owner, 31 December, evening). E uses the one thing that is faced, or says a few
  words of it; a passage leads on, by E or by walking into it; Space strikes. Loose things have the rules' own hit points for
  what they are made of, and slide, spin, break and lie where they fell. What E does is said by the hall's own engine as a
  plain value, so that a real scene of Kyrie's can answer it later. All of it is on fixed ticks, and ends the same twice.
- **It stays small.** One builder, begun on Friday, 1 January. Beta's first hour goes before it wherever both want the same hands.

Trade-off: a wizard who never runs out is not the books' wizard, so what the game finds of a spell's worth is its worth by the
blow, and not by the day.

[The ask](architecture/mission-22/beta/asks/2026-12-31-a-row-a-classical-look-and-four-slots.md). Adds to: DR-667 (its
first slice is widened, and one rule is bent). Rows: OR-13983, OR-14113, OR-14115.

### DR-684 · Fights in the game are thought over again from a fight that is watched, on the clock they already have · 2026-12-31 · active

The owner, 31 December: "normal combat really needs a rethink"; "The normal condition of combat should be forward progression".
The lead's calls, which can be taken back:

- **First it is said what a fight is now:** ten fights of a first evening, watched press by press: how many presses each took, how
  many of them were a choice between things that differ, how long nothing happened, and what was seen of each blow.
- **There is one clock.** Fights have run on a clock since 23 December (DR-378), where each fills a bar and acts. By hand, on the
  clock, held, and left to itself are four ways of playing the one fight, and never four fights.
- **The change that is looked for:** the fight goes on unless the player holds it. The company does what it is set to do, and the
  player has the signature, the one order to all, and the hold.
- **The time of a fight is not the time of a page.** A fight can be resolved at once with no page, or told slowly; the same
  choices give the same end. Whoever plays by voice goes from one moment that matters to the next.
- **It is tried on one fight** and played by the owner before it is every fight's.

Trade-off: a fight that goes on by itself asks less, so what the player set beforehand must be seen to matter in it.

[The ask](architecture/mission-22/beta/asks/2026-12-31-a-row-a-classical-look-and-four-slots.md). Adds to: DR-378,
DR-131, DR-482. Rows: OR-14114, OR-10930, OR-8489.

### DR-685 · The map drawer is told what things are, and is stretched by arenas and by a metropolis · 2026-12-31 · active

The owner, 31 December: "design a metropolis with lots of different kinds of buildings (museums, cathedrals, palaces etc) as a
stretch of our mapmaking"; "invert-control on kyr-cartogapher a bit further"; "a bunch of huge arena levels of different kinds".
The lead's calls, which can be taken back:

- **The drawer knows squares, walls, light and ink, and no buildings.** What a chapel or a palace is, how large, what stands in it
  and how, is a catalogue handed to it. The game hands it the game's own, and another setting another; the package keeps a small
  plain one for its tests.
- **It gives back plain values:** where one can stand, what blocks a step or a sight, where the doors are, and the picture in
  layers. Whoever asks may lay out a place and never draw it, or draw a part of it. Nothing is asked of a screen or a clock.
- **It is turned round by its uses,** and not in the abstract: the game's floors, the arenas and the metropolis are three callers,
  and a door is opened in the package when the second of them wants it. What is drawn today is drawn the same after.
- **The arenas come first,** since the survival game wants them on Friday: a dozen, of a hundred squares across or more, that
  play unlike each other for a reason that can be said (cover, a narrow way, water, open ground, a height, rooms in a ring).
- **The metropolis is a long work, seen in stages:** its ground, walls, river and streets; its wards; then its great buildings by
  kind, a museum, a cathedral, a palace, a library, an exchange, baths, a theatre, an arsenal and more, each entered and gone
  through. Two buildings of a kind differ, and two kinds are told apart from above with their names covered.
- **It is made as a drawing first.** It becomes the capital of a country when it is worth a life's going there, and the first hour
  never waits for it, nor loads it (DR-590).

Trade-off: a city drawn before anybody lives in it may have to be drawn again when they do. It is a stretch, and it is meant to be.

[The ask](architecture/mission-22/beta/asks/2026-12-31-a-metropolis-and-arenas.md). Adds to: DR-632, DR-665, DR-669,
DR-670, DR-683. Rows: OR-14116, OR-14117, OR-14118.

### DR-686 · The sword opens the arenas to be looked over; a drawn thing can be asked about, and the world answers · 2026-12-31 · active

The owner, 31 December: "go ahead and add a sword icon, and just make it an arena selector/inspector for now"; "pass _back_ to
Deem/world assembler and _ask_ for the generation of a collection of books"; "the world engine can choose whether or not to
integrate those items in any deeper way". The lead's calls, which can be taken back:

- **The sword is on the title now,** and opens a page of its own: choose an arena, look over it, point at a room or a thing to
  see its outline and a card. It zooms smoothly from the whole floor to a few squares, and a commoner with nothing to do walks
  about in it, so that moving and pointing are settled first. The mage and the dummy (DR-683) come after. Its script is loaded
  when it is pressed, or, over the web at a desk, once the title has stood a little (from 1 January, DR-744).
- **The hall's passages open into a castle, a wing at a time** (the owner, the same evening). It is one floor, walked through with no
  page between and seen whole from far off. The library is first, since its shelves are what is asked about. A new wing moves
  nothing that is there already, and a door can be shut where a fight wants the hall alone.
- **Every thing drawn has a name that stays its own,** from its room, its kind and its place there. The drawer gives its name and its
  outline, and what it was set there for. It writes no words of its own.
- **The drawer asks, and the world answers.** It hands over a plain value: which thing, in what room, of what use, age and
  theme. The world draws the answer by that name from Deem's tables, so the same shelf always holds the same books. Nothing is
  drawn or kept until somebody looks. The arenas have no world, and are answered from the tables alone, by the same door.
- **There are three depths, and only the world moves a thing from one to the next.** Described: a card, worked out again each
  time and kept nowhere. Told: once a life has been shown it, it holds, and nothing later may gainsay it. Taken up: it is a thing
  of the world, which can be carried off, read or sought by somebody.
- **A thing taken up stays where it was drawn,** and moves nothing about it.
- **Pointing is looking, and is never an act.** In a life, only what the company can see answers. A card promises no find and
  leads nobody to it (DR-010, DR-663); what can be done with a thing taken up is a row of the menu like any other (DR-007).

Trade-off: a player may look over a whole library and find that no book in it matters. So a card is short, and says plainly
what is there.

[The ask](architecture/mission-22/beta/asks/2026-12-31-the-map-asks-the-world.md). Adds to: DR-663, DR-666, DR-685. Changes:
DR-667 (the sword no longer waits for the game). Rows: OR-14119, OR-14140, OR-14141.

### DR-687 · The tools on a plan tell the work of the room · 2026-12-31 · active

The owner, 31 December, asked for more depth in the library of map props. The mill has a runner stone with its furrows,
the press a sheet under the screw, the observatory a telescope. A room asks for its own equipment first and then for
the stores it has space for. These are furnishings. A find, a way or a person still needs a witness in the world.

The trade is fewer places for common stores. The order and the choice are the room's in `data/generation/stands.json`
and can be changed there.

[The ask](architecture/mission-22/beta/asks/2026-12-31-map-props.md). Adds to DR-632 and DR-665.

The owner also asked for [cycles and composition](architecture/mission-22/beta/asks/2026-12-31-prop-cycles.md).
In a great place each profession has its bench and each ancestry a piece of carving. They are examples of work.
They tell nothing of the people in the room. The great instruments, trees, shrines and statues are built up of parts,
as the moon wheel of the orrery can stand alone. The whole takes one place on the floor. A loose thing needs its
own row in sight and the world must still have it there. In a full room the row alone tells of it.

Following the owner's [review of the profiles](architecture/mission-22/beta/asks/2026-12-31-prop-outlines.md),
a solid fitting is built to the scale of a floor square. The same faces give its outline from the room and the
heights that cast its shadow. The floor shows between the legs of a press. A book keeps its size even on a
larger table. Only the monuments grow with their plinths. This costs a depth buffer for one fitting at a time
and a record of its visible points for the room to light again as the company moves.

The owner asked for [the great instruments and cathedral glass](architecture/mission-22/beta/asks/2026-12-31-prop-windows.md).
The wheels, rings and planets of one instrument are seen through one another where the construction leaves
air. On a long outer wall of a fair chapel, the rose or the lancets and the light on the floor are drawn
from one pattern. Only a wall behind the room rises to the full height of the glass, to keep the floor in sight.
The light through the windows takes the direction that casts the shadows. The glass on the shaded sides
remains visible and throws no light across the room.
The glass is judged in the room. The twelve petals and the three lights of moon, sun and star are the
drawing on its wall. Only the fine seams fall away on a small plan.

In the [gardens](architecture/mission-22/beta/asks/2026-12-31-vegetation.md), the forks of a tree carry its leaves.
The ground shows between the limbs. A crown casts its own shadow along the same ray as the walls. The finer
sprays cost more faces at close range, so they fall away on a small map while the limbs keep their places.

In the [town courts](architecture/mission-22/beta/asks/2027-01-01-town-courts.md), keep the crossing clear.
A mark of wealth is the length of the walk to a private seat. A mark of want is the sharing of a pump,
a drying line and a bench. The wares, even at a distance, distinguish one seller from the next.

For [choosing a group](architecture/mission-22/beta/asks/2027-01-01-composition.md), a fitting has a suggested
visual role and a surface in the builder’s inventory. Keep these apart from its primary use. Count the
[room studies](design/2027-01-01-prop-inventory.md#choosing-a-composition) separately so an example never
fills a gap in the places under review.

For the [street and its small compositions](architecture/mission-22/beta/asks/2027-01-01-frontages.md),
keep the paving and the fittings together when the frontage turns. Leave the last row free for someone
to pass behind a rider or a worshipper. Each fitting can still be placed on its own.

In the [back lane](architecture/mission-22/beta/asks/2027-01-01-street-fabric.md) the wicket on its hinges
stands clear of a real passage. A rain barrel and its channel meet at the edge of their squares.

Carry the [regional building tradition](architecture/mission-22/beta/asks/2027-01-01-traditions.md)
from the chair to the door and into a civic hall. Repeat a joint or a cut in the work at both sizes.
Only the posts of a portal stand on the ground. Leave the two squares between them open.

Join a [recess](architecture/mission-22/beta/asks/2027-01-01-recesses.md) to a room by a socket.
The opening goes through the wall and a square into each floor. A shop needs room beside its
counter to bring stock in. Test the approach in each orientation.

In the [catalogue pass](architecture/mission-22/beta/asks/2027-01-01-catalogue.md) look first for the
part that gives away the use. Logs show the cut grain. A landing board leads into a hive. The lines
of a dial meet at the foot of the gnomon. The water sits below the rim of the font. A grander font
takes more space underfoot, even with the floor turned.

The [library review](architecture/mission-22/beta/asks/2027-01-01-library-review.md) keeps the whole
silhouette in each sample. A finial belongs to the foot of its own post. A carp belongs in water.
The card shows the piece up close and the room gives its scale. Keep the collection when copying
a list, since a drawing and a whole fitting can have the same name.

The [traces of a day’s work](architecture/mission-22/beta/asks/2027-01-01-traces.md) are drawings on the
floor. Ink on a cat’s paws fades across the boards. The drawing turns with the floor and leaves its wear,
footing and cover alone. The cat and the printer need no place in the cast.

The [smith’s hood](architecture/mission-22/beta/asks/2027-01-01-forge-hood.md) rests on four iron beams.
Each corner sits on a capped post and the front has two diagonal braces. Leave the ends open so that the
supports can be seen from the side as well as across the fire.

At the [harbour](architecture/mission-22/beta/asks/2027-01-01-harbour-fittings.md), the empty and laden barge
have the same hull. A line joins the bow to a post within reach. The auction has a scale between the sellers.
The lamp and the sign on a wall leave the paving open. The two feet of a drying line stand clear of the way.

The [four places](architecture/mission-22/beta/asks/2027-01-01-four-places.md) are to be known by the use of their
rooms. The awning leaves the wares in sight and the buyer a place to stand. The household works close to the
oven. A guest can wash and sleep on dry ground. The seats for an audience leave a way up to the throne.

[On open ground](architecture/mission-22/beta/asks/2027-01-01-landforms.md) the land supplies the rock and the
plants at its foot. Standing stone breaks a shot, and low planting can be walked through. A brook cuts the floor.
The boards across it give the way back, and its rails fit the same way the rails of a table do.

The [review of the fittings](architecture/mission-22/beta/asks/2026-12-31-prop-review.md) starts with their
outlines in a furnished room. The vessels of a shrine stand on their own feet or hang from a support.
A loose object keeps its form on a worktable. A carving may flatten the same device into an inlay.

In the [review of the shelves](architecture/mission-22/beta/asks/2027-01-01-prop-joinery.md), the owner asked
for the structure of the small things too. Posts and boards leave openings of a known size. A book stands
inside one, a roll rests in another, and a bird can enter a third. A loose case costs a fresh projection for
each turn of its sheet, so the spaces stay open when it moves. The little vocabulary belongs to the model
builder and adds nothing to the language of a room.

The [cycles of room fittings](architecture/mission-22/beta/asks/2027-01-01-room-cycles.md) give the land
a pair of objects and a dye. A hanging takes a clear span of wall between openings. Its devices come
from a craft tradition or a calling and make no claim about the occupants. In the library, set the reading
table before the cases. There must be room to sit at it.

The [parts of a loose thing](architecture/mission-22/beta/asks/2027-01-01-loose-parts.md) keep their own
edges. A hand pointing between candles reaches the floor. A shove carries the group along, a blow scatters
the wax. A case can shed books while its frame holds. Each book leaves a gap on the shelf it came from
and falls from that height. In the arena the fallen books lie like the other pieces underfoot.

Judge [the fittings](architecture/mission-22/beta/asks/2027-01-01-prop-finishes.md) at the scale of
the room. Let their construction distinguish them there. Poles project from a bier, the lid of a tomb
rests on stone, the strings of a bow span open air. A tool can be worked in the round on the bench
and in low relief on a panel.

In the [inventory](architecture/mission-22/beta/asks/2027-01-01-prop-inventory.md), a builder chooses
by use and subject. Count kinds and placements separately in [the comparison](design/2027-01-01-prop-inventory.md).
A whole profession's worth of tools can dress a single bench. The inventory gives no new power to a fitting.

For the [next cycles](architecture/mission-22/beta/asks/2027-01-01-stalls-and-baths.md) a room can
ask for any one of several whole fittings that take the same space. The chosen kind goes on the plan.
At a wall the builder may leave the front clear. A market counter costs the room an extra row of floor.

### DR-688 · An effect is a substance in a shape through its moments, and the braziers burn first · 2026-12-31 · active

The owner, 31 December: "take what we have of the embers and start designing a simple pattern language for expressing different
elements and conditions"; "a minimal test might just be 'we can animate the flames in the braziers'". The lead's calls, which
can be taken back:

- **Three short lists make every effect.** A substance says its colours, its grain, how it moves, what light it casts and what it
  leaves: fire, smoke, embers, frost. A shape says where it is: a ball, a disc, a lance, a cone, a ring. Its moments say when: it
  gathers, goes, lands, lingers and fades. Any of one list goes with any of the others.
- **It is written as plain values,** in a line or two, and a new substance is a new line and no new code. Whoever wants a thing no line can
  say adds one word to the language, and says why.
- **It is drawn from a key and a time** and nothing else, so any moment of it can be drawn alone, and a run looks the same twice.
- **The proof is small:** the braziers of the first hall burn, smoke a little and light the floor about them. No attack is drawn
  before that is good.
- **Nothing flashes.** Fire wavers slowly, lightning is a shape that fades, and for whoever asks for less motion each is a still
  picture that is good by itself. No effect wears a colour of the menu's marks as a sign (DR-031).
- **It costs what is seen:** what is out of view is not worked out, and a hall of sixteen fires keeps its frames.

Trade-off: a language of three lists will not make the one effect that a painter would, and a great spell may want its own hand.

[The ask](architecture/mission-22/beta/asks/2026-12-31-a-language-for-effects.md). Adds to: DR-663, DR-683. Rows: OR-14142,
OR-14113.

### DR-689 · The king's messenger walks out from the throne, and the country opens as it is drawn · 2026-12-31 · active

The owner, 31 December: "a simple messenger game could be fun to let me explore and review the props and layouts/designs"; "you
start at the king's throne and then the wings of the castle, then the main fortress and gate; then the surrounding city … and
finally the countryside". The lead's calls, which can be taken back:

- **A letter at a time.** The king gives a letter, or whoever had the last one gives an answer to be carried. It says in words who it
  is for and where they are found: "to whoever keeps the bees, behind the scholars' house". It is given by hand, with E.
- **It is found by looking.** No arrow stands on the floor. A way is asked of anybody, and those who live there say which door.
  There is no clock, and nobody is late.
- **Each letter goes a little further than the last,** and is for a place that is new. What is drawn next is where the next letter
  goes, so the game is as long as the country is, and is never waited for. It ends each time where the drawing ends, with a door
  that is barred, and says so.
- **It is one ground** from the throne to the fields, walked with no page between: the castle, its gate, the city's quarters round
  about it, then roads and farms. What is far off is not held, nor fetched before one is near it.
- **It is a way of reviewing what is drawn.** A key keeps a note of the thing or the room that is faced, with a word of the player's
  own, on their own machine; the notes are read out as one list, each with its name, so that it can be mended.
- **It is the hall's own engine still.** Those met say a line or two from plain values. When one of them is first spoken to through
  Kyr (DR-683), a letter may change something.

Trade-off: a game of errands is thin, and it is meant to be. If a walk with a letter is dull, the place is dull, and that is the
finding.

[The ask](architecture/mission-22/beta/asks/2026-12-31-the-kings-messenger.md). Adds to: DR-685, DR-686. Rows: OR-14146, OR-14143,
OR-14118.

### DR-690 · Whoever walks in a place is lit by it, shadowed by it and leaves a mark on it · 2026-12-31 · active

The owner, 31 December: "It might be nice to think about shadows and fog; and really anything that could add verisimilitude". The
lead's calls, which can be taken back:

- **What moves belongs to the ground before the ground gets more on it.** A figure that keeps one brightness from the fireside to a
  dark aisle looks pasted on. So the first work is the light that falls on whoever walks, and the shadow they throw.
- **One sun, and every fire.** The sun's shadows are painted, all one way, as long as the thing is tall, darkest at its foot and
  softer further off. A fire's are drawn as it burns: a pillar stands in its light, whoever passes throws a shadow away from it, and
  both waver with the flame.
- **What stops light stops sight.** The outlines that cut a fire's light are those that hide what is behind a wall, so one piece of
  work serves both. Out of sight is dim and still, and never black: the floor is known, and who is there is not.
- **Fog is a thing in the place,** drawn as a substance (DR-688). It lies low in a cold court at dawn or over water, drifts, thins by
  a fire, and parts about whoever walks through it. What lies far below, as under a bridge, is paler and bluer with its depth.
- **Then small answers to being there,** each a line of plain values: dust in a window's light, the glass's colours passing over a
  shoulder, footprints in dust and wet, leaves that stir, a banner that moves as one goes by, water that rings, a moth at a flame.
- **The walker is always found at a glance,** and so is a foe. No shadow or fog hides what a rule says is seen, and none is a trick
  that the rules do not know. For whoever asks for less motion, all of it stands still.
- **It costs what is seen** (DR-688), and is measured with the fires in the great hall, all at once.

Trade-off: light worked out as one walks costs frames that a painted floor does not, and a phone may get the painted shadows alone.

[The ask](architecture/mission-22/beta/asks/2026-12-31-shadows-and-fog.md). Adds to: DR-663, DR-688. Rows: OR-14148, OR-14142.

### DR-691 · A crystal at each point of the star makes whoever touches it somebody · 2026-12-31 · active

The owner, 31 December: "maybe there's a colored crystal at each point of the star in the throne room and it lets you choose a
class?" The lead's calls, which can be taken back:

- **He starts as nobody in particular,** a commoner in the middle of the star, and walks to the one he wants. No page of classes is
  drawn before the hall is.
- **Faced, a crystal says whose it is** in a line, with the slots that class would have. E takes it: the light goes out of the crystal
  and into whoever stands there, who is dressed and armed so from then on. Another touched later changes them again, between runs
  and not within one.
- **A crystal is dark until its class can be played,** and says so when it is faced. So the star shows how far the game has come, and
  no choice on it is empty. The mage's wakes first (DR-683), then a warrior's, whose slots are strokes and not spells.
- **The star has a point for each class** that the rules hold, and the floor is laid to their number, not the classes cut to the
  floor's. It is the old star of the last king's hall, eight plain points in two greys: a floor's pattern is few large shapes, with
  nothing jagged in it (the owner, the same evening).
- **Its colour is its own,** and is a lit stone's: it glows on the floor about it and is told by shape and word as well, for whoever
  does not see the difference. It is none of the menu's marks (DR-031).

**Amended the same evening: a calling is tried before it is taken.** The owner: "it lights up, levitates a bit, and then the circle is
illuminated and you can't leave and a small group of enemies is summoned … you can try out your signature … and then it asks 'Be a
[profession]?'"

- **The crystal touched** lights, lifts a hand's breadth and turns. Whoever touched it is dressed and armed as that calling. The ring of
  the floor lights round them, and its edge turns back a step as a wall does.
- **Three shades rise within it,** of dust and the crystal's own light, and not people: they wander, run into one another, and hurt nobody.
  For a cleric they are of the dead, and for each calling they stand as its signature likes them best, in a knot, in a line, or about one.
- **Only the signature is given,** with its key beside it, full from the start and full again at once. It makes an end of all three when it
  lands, with its whole weight of light and sound. Missed, it is pressed again, and the shades do not tire.
- **Then it is asked: "Be a mage?"** *Yes* puts the other crystals low and opens the ring; *Not yet* lets the crystal down and gives back
  the commoner's coat. To touch the crystal again at any time, or Esc, is *Not yet*. So nobody is kept who wants to go.
- **All of it is under half a minute,** and every one may be tried in turn. Whoever has played before is asked at once, and may try it still.

Trade-off: a class is chosen by walking, which is slower than a list, and is the better way in for a first time than for a fiftieth.
Whoever has played before may be dressed already as they last were.

[The ask](architecture/mission-22/beta/asks/2026-12-31-a-crystal-for-each-class.md). Adds to: DR-683, DR-686, DR-690. Rows: OR-14149,
OR-14199, OR-13983.

### DR-692 · The hall is one engine, and whatever is tried is tried in it · 2026-12-31 · active

The owner, 31 December: "Let's try to make sure we're not doing too many separate MWEs also; all this should just be the one engine
if we can". The lead's calls, which can be taken back:

- **One page, one eye, one walker, one clock.** The arena's page (OR-14119) holds the view, its zoom, whoever walks, what is pointed
  at and the loop that draws. Fires, shadows, mist and water are layers handed to it, each told the view, the time, what stands
  there and who walks. None has a page, a camera or a figure of its own.
- **A thing is tried in the hall,** by a choice in the page's own list of arenas, or a key in its address while it is being made. A
  page built to show one thing is not kept past the day, and is never what the owner is asked to look at.
- **The lookbook draws with the same modules,** in a frame, and has none of its own.
- **The game's own floors come to it, not it to them.** A dungeon's floor is given in the arena's form (OR-14147), so that what burns
  and reflects in the hall does so below. When the hall is good, the game's own maps are drawn by it, and the older drawing goes.
- **The first pool is the moon's.** The sun court has its crystals, the middle has its tree, and the moon court's round floor is still
  water: it holds the pillars, the fires and whoever stands at the edge, upside down and a little darker, and rings go out from
  a step in it. It is water by the words of DR-688.

Trade-off: a trial in the one engine waits on it when it is broken, and a small page would not. So its main branch is kept working,
and a layer that fails is left out and not the page.

[The ask](architecture/mission-22/beta/asks/2026-12-31-one-engine-and-a-pool.md). Adds to: DR-686, DR-688, DR-690. Rows: OR-14180,
OR-14181, OR-14142, OR-14147, OR-14148.
### DR-693 · The explorer is another player of the same world, and goes up and down as well as out · 2026-12-31 · active

The owner, 31 December, of the hall and where it may go: "let us walk through the architecture that Deem generates, inspect its
contents, and progressively discover the larger world"; "Do not make these experiments new prerequisites for closing Beta". The
lead's calls, which can be taken back:

- **It is a player like the others.** It reads the rows that the page reads and presses them by their ids, and keeps nothing of a
  life but where in a room somebody stands. The storybook, the voice and the explorer can take up the same life in turn.
- **A step is free, a threshold is an act.** To walk about a room costs no time and asks nothing of the world. To go through a door, to
  speak or to take does, and only when it is pressed: to come near shows what can be done, and does none of it.
- **Every way says both its ends, and how high each is.** To be in a place, beside it, able to go there and able to see it are four
  things, each told apart: a bridge overhead is seen from the street and not reached from it.
- **The first building with height is the castle's own gatehouse:** two towers
  and a bridge over the road between them, with a court, a walk along the wall and a small cellar. So one
  piece of work serves the messenger, the stairs and the wings. The storey overhead fades as one goes under it, as the tree's crown
  does; the court is seen from the wall, paler. A city of towers comes after that is good.
- **The four slots are every calling's** (DR-683): a stroke, a sweep, a guard and a great blow for a warrior, and as much for a ranger
  and a monk. The crystals choose between them (DR-691).
- **No second language of templates.** Deem's tables and places make the buildings as they make the rooms.
- **A story and a build are both pieces,** put together again in other company. A story's piece exists, as a situation. A build's is a
  charm or a calling's trait that says what it needs and what it goes with, and begins with the first four charms.

Trade-off: two ways of playing one world can drift apart. What holds them together is that neither has rules of its own.

[The ask](architecture/mission-22/beta/asks/2026-12-31-the-westernesse-explorer.md). Adds to: DR-683, DR-685, DR-686, DR-689, DR-691,
DR-692. Rows: OR-14183 to OR-14187.

### DR-694 · A church is dark, and its windows are what it is lit by · 2026-12-31 · active

The owner, 31 December, of the nave: "it's maybe the nicest building we've designed and the light is very important". The lead's calls,
which can be taken back:

- **Dark first.** The stone stands in a dim, cool light, and the glass is the brightest thing of any colour. The bare floor is at no more than
  a quarter of white; a pool on it is two to four times as bright as the stone beside it.
- **Light adds to light,** and takes none away. The sun is broad, so a pool is clear near its wall and melts as it goes: past the first
  square or two no lead is seen in it, only colour passing into colour.
- **Glass is deep and broken small.** Most of it is blue and ruby, with little white and gold, and those small. Pieces of one colour differ
  from each other in tone. The leads are thin, and straight iron bars cross them. It is lighter at the head, and its light spreads a
  little over the leads.
- **A figure is built of pieces,** and has no line about it: the moon is four or five cuts of pale glass in a field of blue ones. One
  window has one subject, told down its whole height, and no two along a wall are the same.
- **A window is a hole in a thick wall.** It stands deep, and the stone at its sides takes its colour.
- **By day the glass is dark from without,** and by night it shines there and throws nothing within.
- **The window's light is a layer of its own,** as a fire's is (DR-690, DR-692): pillars cut it, it passes over whoever walks, dust hangs in
  it, and it dims and comes back as a cloud goes by. The candles are warm against it. A picture that stands alone is made by the same
  sums.

Trade-off: a dark room hides what stands in it. What can be used is found by candle, by pool and by the card, and not by a lit floor.

[The ask](architecture/mission-22/beta/asks/2026-12-31-the-church-and-its-glass.md). Adds to: DR-663, DR-690, DR-692. Rows: OR-14188.

In [the other rooms](architecture/mission-22/beta/asks/2027-01-01-window-treatments.md), a glazing belongs
to the use of the room. Its openings, bars and colours give the light on the floor its shape. Let more of
the ordinary light remain over a writing desk than in the nave. When the ranks of shelves would cover
every regular opening, try a single window between them.

### DR-695 · There is one wind in a place, and all that is light enough goes with it · 2026-12-31 · active

The owner, 31 December: "brush the leaves and cause them to flutter around as you run"; "even simple wind system could prove really
useful later for blowing things back". The lead's calls, which can be taken back:

- **The wind is a coarse field over what is in view,** a strength and a way for each square. Whatever moves the air adds to it, and it dies
  away by itself: somebody running, a blow, a door thrown open, a fire's heat, a slow breath through the court.
- **Nothing makes its own wind.** Leaves, mist, smoke, flames, banners and water read the one field. So mist parting about a walker and
  leaves stirred by them are one piece of work.
- **What is heavy reads it too, when it is strong enough.** A gust that throws a crate back is the field with a greater source, and what is
  hurt by it is the rules' affair. That is the down payment.
- **A leaf at rest costs nothing.** It lies till the wind about it is strong enough, flutters, turns, and lies again where it came down.
- **It steps by the page's own clock,** in even steps, with its chances from a key, so that the same walk stirs the same leaves.
- **It has a budget,** a half of a thousandth of a second in a frame, and what goes over is fewer leaves and not a slower hall. At less
  motion no wind blows.

Trade-off: a coarse wind has no eddies, and a leaf goes round a pillar only by being turned aside from it.

[The ask](architecture/mission-22/beta/asks/2026-12-31-shadows-and-fog.md). Adds to: DR-688, DR-690, DR-692. Rows: OR-14189, OR-14148,
OR-14145.

### DR-696 · The hall keeps secrets, and each is found by doing what its calling would do · 2026-12-31 · active

The owner, 31 December: "you unlock Mathematician prestige class by walking the circle of moon phases in counter-clockwise order (ie
'going back in time')"; "we could hide other prestige classes in the throne room in different ways". The lead's calls, which can be
taken back:

- **The act is the calling in small.** Who walks the moon backward round its floor has begun to think as a mathematician does. No
  secret is a wall pressed by chance or a number typed.
- **The place answers as one goes right.** Each phase trodden in its turn is lit a little under the foot, and all go dark at a wrong one.
  So whoever stumbles on two in a row knows that there is something there, and may find the rest by thought.
- **Somewhere it is told,** slantwise: in the margin of a book on a shelf, in the words on a tomb, by somebody old. Nothing counts the
  secrets, or says that one is near.
- **It opens a door that has another.** A ninth stone rises by the pool, and is the calling's from then on. In a life the same calling is
  taught by somebody (DR-538), so nobody is shut out who never looked.
- **Each leans on what the hall already does,** and none on a rule of its own. The first six to try:
  - the mathematician: the moon's floor walked backward, from the full moon round to the full;
  - the shadow-walker: from the door to the throne, and never once in the light of a fire;
  - the dancer: the star's eight points trodden, no step like the last, without standing still;
  - the mystic (the books' psion): to stand still, in the moon's pool or at its rim. The water settles, and the stars in it come out one by
    one; a step puts them out. Their stone on the star is there from the first, and dark, and this is what wakes it;
  - the keeper of the grove: to be under the tree when a leaf falls, and let it light on them;
  - the keeper of the flame: every brazier tended in one visit, the coldest first.
- **The mathematician's is made first,** for it needs only the floor and the feet.

**Amended the same evening: the common callings are woken by deeds too, and easily.** The owner: "Maybe mage crystal is always lit, but
lighting up warrior crystal is _really_ easy (just destroy any of the objects in the room)".

- **The mage's is lit from the first,** so that there is always one to begin with. The warrior's wakes at the first thing broken.
- **The others wake as lightly,** each by a small deed of its calling that a curious player does unasked, in the hall as it stands: the
  thief's, to come up behind a rat and touch it before it turns; the cleric's, to visit the king's chapel (below); the ranger's, to
  follow the rats to their hole; the bard's, to ring three crystals by a touch; the monk's, to go all round the tree on its roots and
  not step down; the noble's, to sit on the throne; the mystic's, to stand still by the pool.
- **The cleric's is a place and not an act.** The owner: "Maybe there's a chapel off the main throne area (or behind it, a private space) and
  you have to visit to become priest". Behind the throne a low door leads to the king's own chapel: small, dark, for one to kneel in, lit
  by one window of coloured glass as the church is (DR-694). To come as far as the altar is enough. Its lamp, long out, takes light by
  itself, and far off in the hall the crystal answers. It is the first room behind the hall, and its quiet is the point of it: nothing is
  fought there, and the hall's noise stops at the door.
- **A deed is answered at once:** the crystal flares where it stands, a thread of its light runs over the floor to whoever did it, and a
  low note sounds. Nothing is said of a deed before it is done, but that a dark crystal, faced, says one line of its calling's life.
- **Woken is woken,** from then on, for that player. A calling that cannot be played yet has an empty socket and no crystal, so that
  nobody looks for a way to wake what is not there. This takes the place of "dark until its class can be played" (DR-691).
- **The callings beyond them stay secret,** the mathematician's first, and are hard to come by where these are easy.

Trade-off: most who play will never find them, and that is their worth. They are few and cheap, and no great work hangs on one.

[The ask](architecture/mission-22/beta/asks/2026-12-31-secrets-of-the-throne-room.md). Adds to: DR-234, DR-538, DR-691, DR-693. Rows:
OR-14190, OR-14149, OR-14181.

### DR-697 · A figure is a whole person, looked at closely, and is made small only when it is drawn · 2026-12-31 · active

The owner, 31 December: "a full-page MWE for reviewing a single character model … swap their gear at least and see their movements";
"we're going to leave a lot on the table if we continue thinking of them as "small"". The lead's calls, which can be taken back:

- **One page, and no second engine.** It is a view of the arenas (DR-692): one figure, large, on a floor under the hall's own light. What
  draws it there draws it in the hall, so that a cloak mended on the page is mended in play.
- **The body is a few joints in space:** hips, chest, neck and head; shoulder, elbow and hand; thigh, knee and foot. A movement is the
  angles of the joints over time. Nothing is drawn for one facing by hand.
- **Clothing hangs on the joints,** in layers: what is next the skin, the coat or robe, the armour, the belt, the cloak, what is on the
  head, what is in the hands and what goes about them. A heavy thing follows a little late.
- **What they wear is the game's own.** The page puts on things of the catalogue, in the places of the sheet. What has no drawing says so.
- **Each calling is told by its outline first,** filled with black and as small as it is played; then by how it stands; and only then by
  its colours.
- **Drawn once and kept.** A figure's pictures are made for what it wears and are then only laid down, so that a closer drawing costs the
  hall nothing in a frame.

Trade-off: a body of joints is stiffer at first than a picture made by hand, and every calling gains by each joint mended.

**Amended the same evening.** The owner: "we probably do need _some_ simplicity of form here and let's say <500 triangles? We should
benchmark I guess what it's like with 100 characters onscreen". It takes the place of pictures drawn once and kept:

- **The body is one mesh of fewer than 500 triangles,** its head and hair among them, moved by the joints and drawn by the card as it is
  seen. About a third of them are the head's and the hair's, for that is where somebody is looked at.
- **What is worn is meshes on the same joints,** and a whole figure dressed has fewer than 1,500. A robe takes the place of the legs it
  hides, and does not lie over them.
- **Why it is better:** a hundred people in a hundred coats, turned any way and at any moment of a step, would need kept pictures past
  counting, and a mesh needs none. Depth, the fires' light and the pillars then hold for people as they do for stone.
- **A hundred on the screen is the measure,** each dressed otherwise and at another moment of a step, and the hall keeps its frames.
- **Where there is no WebGL,** the same mesh is drawn to a few kept pictures, which is enough to walk about by.

[The ask](architecture/mission-22/beta/asks/2026-12-31-one-figure-looked-at-closely.md). Adds to: DR-692, DR-688. Rows: OR-14191, OR-14192, OR-14197.

### DR-698 · The mystic is the most terrible to fight, and wears their stones about the head · 2026-12-31 · active

The owner, 31 December: "we should be able to equip Power stones around their head (a specialized mode of equipping a charm that only the
mystic and certain monks can do which amplifies all modes at once?)"; "psionic should easily be the nastiest specimen we can imagine
combat wise". The lead's calls, which can be taken back:

- **A stone is a charm, worn another way.** In the hand or about the neck it is an ordinary charm, and changes the one slot it is given
  to. Set going about the head it changes all four, each in that slot's own manner.
- **It is a skill of theirs,** the mystic's and that of the monks whose discipline is the mind. The others may carry the same stone as a
  charm, so that no find is dead in the hand.
- **The stones are seen.** They go round the head slowly at rest, hold still when the mystic does, and close in before a blow. That is the
  warning a foe is given, and the figure's outline.
- **Their arts go to the mind and pass by armour.** A lance kills outright whoever fails against it, and whoever holds is badly hurt all the
  same. A wave of madness over a room turns foes on one another. An aura puts out life about them.
- **The aura does not spare the mystic.** It takes from them while it stands, and from their friends. The strongest thing in the game to
  have beside one is also the worst to stand beside.
- **Told as dread** (DR-589). A head burst by a thought is as final as was asked, and is told by the silence, the helm that rings on the
  floor, the light gone. The page does not dwell on the wound.
- **What cannot be reached has no mind:** the made, the mindless dead, a shut door. That is where the others are wanted.

Trade-off: foes that save or die make short fights. The price is in the aura, in few castings, and in foes that have mystics of their own.

[The ask](architecture/mission-22/beta/asks/2026-12-31-one-figure-looked-at-closely.md). Adds to: DR-683, DR-696, DR-629. Rows: OR-14193, OR-14194.

### DR-699 · The mathematician has no power of their own, and every impossible thing they do can be written out · 2026-12-31 · active

The owner, 31 December: their tricks "should outclass just about everyone and seem "impossible" except they're largely just
using/chaining effects and metamagic in unusual ways (contingency+blink+echo+time step to create ten temporal clones and all of them fire
an energy weapon for 10x radiant damage etc)". The lead's calls, which can be taken back:

- **There is no spell named for a trick.** A trick is a chain of effects that others have, each by the rules, and the rules do the rest.
  If a chain is not worth what it should be, the fault is in the rules and is mended there.
- **The first chain is the living echo.** It is a spell any mage may learn: Mirror Image, but the images cast what their maker casts. It is
  laid in a time step, held by a contingency till the first shot, and the metamagic goes on that one shot and so on all of them.
- **An echo copies the casting and not the harm.** Each shot has its own mark and is resolved by itself. Whatever breaks a mirror image
  breaks an echo, and that is a foe's answer to it. Mirror Image stops at eight; to have more is a thing for a player to find.
- **So effects must compose.** One waits on another, one is done again by an echo, one is done in time that is not counted. They are values
  that go into one another, and no list of permitted pairs is kept.
- **It is set out beforehand.** The mathematician's work is in the quiet before, when a chain is laid and its condition named. In the fight
  it is one press.
- **The proof can be read.** What was done is written out line by line for whoever asks, each step with the effect it was. A player may take
  the lines and make their own.
- **The price is the sum of its steps,** in castings and in the time to lay it, and a chain that is broken stops at the break.
- **The same chain is open to a foe,** and to any mage who finds it out. The mathematician only does it sooner and longer.

Trade-off: chains nobody foresaw will be found, and some will be too strong. That is the calling's whole delight. What is bounded is how
many steps a chain may have, and never which.

[The ask](architecture/mission-22/beta/asks/2026-12-31-one-figure-looked-at-closely.md). Adds to: DR-683, DR-696. Rows: OR-14195.

### DR-700 · Whoever takes hold of a thing goes with it, and what moves stays where it was left · 2026-12-31 · active

The owner, 31 December: "there needs to be some command to 'latch' an object so you're pulling it or pushing it". The lead's calls, which
can be taken back:

- **One key, the one that is used for whatever is nearest.** At a thing that can be moved it takes hold, and again lets go. Held down, it
  lets go when the key comes up, so that either habit works. A step away from the key's reach, a blow taken or a jump lets go as well.
- **While they hold, they face it.** To go toward it is to push and away from it is to pull, and to go across swings it round. Their hands
  are on it and their back bends: a movement of the body (DR-697), and no sign over a head is wanted.
- **Strength says what moves, and how fast,** by the books: five times what somebody can lift is what they can drag. What is too heavy
  rocks and does not go, which is the answer. A friend who takes hold of the same thing adds their strength.
- **A thing in motion is a thing in the world.** It stops a bolt, stands in a doorway, hides whoever is behind it, throws its shadow, and
  lies on what it is pushed on to. Nothing is made for one puzzle.
- **What was moved stays moved,** for as long as the place lasts (DR-045).
- **In a life told in words** it is a choice of the same kind: the chest is set against the door, and the door holds by the same weight.

Trade-off: a hall whose things can be moved can be shut against its own maker. So nobody can be walled in: who is in a corner can always
pull.

[The ask](architecture/mission-22/beta/asks/2026-12-31-taking-hold.md). Adds to: DR-692, DR-697, DR-045. Rows: OR-14196.

### DR-701 · What stands in water is cut by it, and what moves in it is told by the water · 2026-12-31 · active

The owner, 31 December: "objects need to interact with water (at least appear partially submerged and cause ripples when moving?)". The
lead's calls, which can be taken back:

- **Water has a height and a bed.** What is above its face is drawn as it is. What is under is seen through it, dimmer and greener the
  deeper it is, a little bent, and lost where the water is deep or dark. Where the two meet there is a thin bright line.
- **There is one sheet of ripples in a place,** as there is one wind (DR-695). Whatever moves in the water pushes it: a leg, a crate, a
  stone thrown, a drop from the roof. Rings go out, turn back from a wall, go round a pillar and die away. Nothing has rings of its own.
- **The ripples are what breaks the light.** The reflection, the fires' streaks and the stars in the moon's pool all read the one sheet. So
  the mystic's stillness (DR-696) is a true one: a friend who wades past puts out the stars.
- **Light things float and heavy ones sink,** by the weight they already have for taking hold of (DR-700). A crate pushed in rides low, can
  be towed, and bears somebody over. A stone goes to the bottom and is something to step on.
- **Water is felt by whoever goes in.** To the knee it slows them, by the books' price for a shallow bog; deeper, they swim. They come out
  wet, and leave wet prints for a while.
- **Still water costs nothing.** The sheet is worked out only where something moves, coarse, and within a half of a thousandth of a second.

Trade-off: a coarse sheet has broad rings and no spray. A splash is a substance of the effects' own, laid over it.

[The ask](architecture/mission-22/beta/asks/2026-12-31-things-in-water.md). Adds to: DR-692, DR-695, DR-696, DR-700. Rows: OR-14198,
OR-14181.

### DR-702 · One way leads out of the hall, and every other door leads further in · 2026-12-31 · active

The owner, 31 December: "a long arcade leading south from the arena towards the main gate out into the fortress/city/world? The existing
doors can lead into parts of the castle". The lead's calls, which can be taken back:

- **South is out.** The carpet goes on through the south apse, which opens as a great arch, and becomes the arcade's road. Whoever is lost in
  the castle has only to find the tree and go down the carpet. The doors on the other sides are the castle's own: the library, the chapel,
  the kitchens, the lodgings, the way under.
- **The arcade is long,** some sixty squares, a quarter of a minute at a run, with two rows of arches open to a court on either hand. It is the
  first place under the sky: wind, leaves, rain or a moon on the stones, and the hall's firelight falling away behind.
- **It is one straight sight.** From the gate the tree is seen at the far end through every arch, small and lit; from the tree, the gate. Half
  way the road widens into a round forecourt, and the old plain star is its floor (DR-691).
- **The gatehouse stands across its end,** and is the bridge that is asked for already (DR-693): the road goes under it, and a stair in either
  tower goes up and over. From the top the city is seen on one side and the arcade on the other.
- **The gate is shut at first,** and knows why. Beyond it lie the fortress's yard, the city and the world, each when it is built; until then
  what is seen through its bars is painted, and says that it is far.
- **It is a place to fight in as well,** and unlike the hall: one long line for a bolt, and a pillar every few steps to stand behind.
- **No page comes between.** The floor is fetched piece by piece ahead of whoever walks, so that hall, arcade and gate are one place.

Trade-off: a long straight walk is dull the tenth time. So each arch has something of its own in it, a bench, a name cut, a bird's nest, and
whoever has reached the gatehouse once finds a quicker way back along the wall.

[The ask](architecture/mission-22/beta/asks/2026-12-31-a-long-arcade-south.md). Adds to: DR-686, DR-691, DR-693. Rows: OR-14201, OR-14183,
OR-14143.

### DR-703 · The mouse alone is enough, and a stair is walked and not pressed · 2026-12-31 · active

The owner, 31 December: "primary click = interact with an object; secondary click = move; tertiary click = signature", and "you shouldn't have
to click to descend a stairwell, you should just autowalk to the next level". The buttons are the owner's; the rest is the lead's, and can be
taken back:

- **Primary: use it.** A door, a chest, a crystal, a person, a foe to be struck. Out of reach, they walk up to it and then do it. On bare floor
  it does nothing, so that a press that misses never sends anybody walking.
- **Primary held on a thing that moves takes hold of it** (DR-700), and it is let go as the button is.
- **Secondary: go there.** Pressed once, they walk to the spot, round whatever is between. Held, they go toward the pointer wherever it is led,
  which is how a fight is moved about in. The browser's own menu does not open over the hall.
- **Tertiary: the signature, toward the pointer.** Many a hand has no third button, a trackpad's among them, so Q does the same.
- **The wheel is nearer and further,** as now. The view follows whoever walks, so nothing has to be dragged in a game.
- **The keys stay, whole.** W, A, S and D walk, E uses, Space strikes, Q is the signature. A key and a button of one meaning are one act, and
  either hand can take over from the other in the middle of a step.
- **On glass** a touch on a thing uses it, a touch on the floor goes there, and the signature has a button of its own.
- **Whatever is walked through is walked.** A stair, a ramp, an arch or a door standing open is never pressed. Whoever steps on to a stair goes
  on down it, and comes off it a pace clear at the foot, at the same spot of the plan, the clock and the fight not stopped. Turned back half
  way, they come up again. What is shut is an object, and is opened first.
- **The floors over and under are always part of the picture.** What is under is seen down the stair and through every gap, and beyond the edge of
  the floor, where there is black now: smaller in contrast, darker, and only so much of it as has been seen. What is over fades above
  whoever goes under it.
- **Nothing is waited for on a stair.** The floor over and the floor under are laid out as soon as somebody comes on to this one.

Trade-off: the floors about it take some of the eye and some of the card. They are flat and still, one picture to a floor, and are held to the
same measure as any other effect (OR-14205); what fails it is left to the stair and the gaps alone.

[The ask](architecture/mission-22/beta/asks/2026-12-31-by-the-mouse-alone.md). Adds to: DR-692, DR-693, DR-700. Rows: OR-14206, OR-14207.

### DR-704 · What leads on is worked out from what the world allows, and a page's parts are handed to it · 2026-12-31 · active

The owner, 31 December: "massively refactoring whatever is going in these logic centers that change all the time and are defect magnets ...
Ideally each of them becomes a simple integration point with whatever components are being composed there injected". What was measured is in
the ask. DR-429 made Glance half its size, and the changing went next door: the fifty files that say how an aim goes on have more than
doubled in a fortnight. AimLeading.step is some fifteen cases in an order, and a new shape of story has meant a new case. The lead's calls,
which can be taken back:

- **The aim first, and by another shape, not by more files.** One search back from what the aim wants, through the acts that the company knows
  of, to one that can be done now. What is dark, dear, guarded, shut, far or already walked is a fact of an act or its price, and never a
  case of its own. AimChain does this already, for a part of it; the cases beside it are taken in by it one at a time.
- **It runs beside the old one first, and leads nobody.** Both answer on every page that the specs and the led lives come to, and every
  difference is read and sorted: the old one right, the new one right, or either would do. A case is handed over when its differences
  are gone or are better, and its old code goes out in the same landing. The specs of the 324 commits are what holds it.
- **There are two centres in it, and the search is the answer to one** (amended the same night, on a count of what 101 changes were for). Some
  four in seven of those that a player meets, 42 of 78, a search would have had. The rest are words, care and attention. So the search
  replaces AimLeading.step and no more, and it says what stopped it, which is most of what the words have to tell.
- **What a way costs is an order and not a sum:** deadly, then risky, then minutes. Weights would be the next place that always changes.
- **Attention and care are ruled on after it,** as what is left is seen: a short list of reasons, each a file, where the hurt and the friend come
  before the aim. It is not begun until the search leads.
- **Then the page's parts are handed in.** A part says what it reads and what it gives, and Glance goes down the list: a new one is a file and a
  line of the list. The rows that affordances.ts makes come by kinds in the same way.
- **Campaign last.** It is small and 184 files read it. Each is to ask for the view it needs and not for the whole, as CampaignView begins.
- **No case is added meanwhile without saying why the search could not have had it.** That reason is what the search learns next.

- **No fix is lost.** Before a centre is taken apart, each defect mended in it has a spec that fails when its mend is taken out, tried and not
  supposed. Where there is none it is written first, against the old code.
- **The longer list is three shapes** (the owner, the same night). Things of one kind, each a branch: a list of sources, each in its own file
  (creature-facts.ts, and the likenesses of sittings.ts as an order of named reasons). One concern kept in three places: one owner (what is
  made ahead and when it is taken up, which play-session.ts, pending-placements.ts and campaign.ts share). A walk that knows the game by
  heart: one that asks the page what it offers and goes by what a row is for (the two censuses).
- **Whether it worked is counted:** a centre's share of all the commits to the sources, four weeks before and four after. A file made small whose
  neighbours now change as much has not been mended, as Glance had not.

It is done when a new shape of story needs no change to the files of the aim. Trade-off: some weeks with two answers kept, and a search that can
be wrong everywhere at once where a case was wrong in one place; so the old one is not taken away until the led lives are as good.

[The ask](architecture/mission-22/beta/asks/2026-12-31-logic-centres.md). Adds to: DR-387, DR-429. Rows: OR-14208 to OR-14213.

### DR-705 · One net of light is baked, and water, leaves and heat all read it · 2026-12-31 · active

The owner, 31 December: "use procedural voronoi to add caustics to the water", "maybe we could bake it (and possibly more things ...)", "and try
to think about other ways to give character/verisimilitude". The lead's calls, which can be taken back:

- **One small picture, made once.** The edges between the cells of a voronoi, bent a little, joining at its sides and coming round again in time. It
  is made by the site's build and kept. A frame reads it twice, at two sizes going two ways, and keeps the darker of the two, which is a net
  that never seems to repeat. Nothing is worked out cell by cell as it is drawn.
- **On the bed of the water** it is bright where the water is shallow and soft where it is deep, of the colour of what lights it: silver under
  the moon, amber by a fire. **In still water it hardly stirs.** Somebody wading breaks it, by the one sheet of ripples (DR-701).
- **Thrown back up as well.** Near water the same net goes faint and slow over the pillar, the wall and whoever stands at the edge. It is this that
  says there is water there before it is seen.
- **The same net is the light through leaves,** larger and softer, moved by the one wind (DR-695), under the great tree by day or moon. And it is
  the shiver of the air over a fire.
- **What can be baked is baked:** the dark where a wall meets the floor and under whatever stands; each fire's light on the floor with its
  shadows, as long as nothing there has moved; grain and damp. What is left to the frame is what moves.
- **A place is made true by what has been done in it,** more than by light. The stones are worn from the door to the throne; there is soot over a
  brazier and wax under a candle; moss goes along the joints toward the roots and the pool; stone by the water is dark and shines. Whoever comes
  out of the water leaves wet prints that dry, and whoever runs through dust leaves theirs.
- **Each has its price in the ledger** (OR-14214), and comes in by it. None is in the survival game's first cuts.

Trade-off: baked light is wrong as soon as a thing it was baked with is moved. So what can be moved is never baked in, and keeps its own shadow.

[The ask](architecture/mission-22/beta/asks/2026-12-31-light-through-water.md). Adds to: DR-688, DR-695, DR-701. Rows: OR-14215, OR-14216, OR-14214.

### DR-706 · A push is checked for what its data names as well, in a fourth job beside the three · 2027-01-01 · active
Batch 71 gave every spell its range and landed green, and thirty specs that hold a spell's facts whole were red on main for three hours. The
three jobs leave them out, and so did the specs nearest to the change, which were asked of the same landings afterwards and would have caught
none. What catches them is the name: the specs that say an id the changed data says.

So a fourth job runs beside the three (scripts/near-lane.ts): the specs changed, then those that name what the data changed, then the small
ones near it that the push's budget left out, about two minutes of them. A spec that fails is run again alone, one red before the change is
named and not counted, and what was left out for time is said. Played over batch 71 it catches 27 of the 31.

A changed spec of over a minute is named and not run: one of 447 seconds had been all that six landings' jobs had time for, five to eight
minutes each (1 January). Whoever changed it runs it, by its name on demand, and the night runs every one. Half the time at least is the
others'.

What it costs: a push's check is as long as its longest job, and that may now be two minutes and not one. The owner asked for three jobs and
about a minute (DR-521), so this is the lead's call, reported, and taken back by deleting the job.

Source: the landings of 31 December 2026 (OR-14222). Amends: DR-521. Adds to: DR-412.

### DR-707 · A search for an aim may know only what the company has been told of it · 2027-01-01 · active
An automated company that looks for a way to an aim may use the giver's warning only where it was said aloud, and only at a place that the aim
itself names. Its reason for going there must have stood on a page it has read. A search that knows more finds ways that no player could look
for, and its number then says the world is fairer than it is.

And a giver warns a company of two or more as they warn one who comes alone: what is too strong for the company is said before they set out.

Nor does the gold shun a room in silence: a company led round it with no reason told has been told something false. Where a way leads to a fight
beyond the company and nothing says so, the world gives the sign at the door, by a sound, a smell or a track that the foe has already; then the
search may know of it, and say it. The sign is the world's, and never a spec's alone.

Source: the led lives of 31 December 2026 and 1 January 2027, the lead. Adds to: DR-016.

### DR-708 · A landing leaves the next one two seconds of the quick specs' time · 2027-01-01 · active
At each landing the ceiling on the small specs' whole time came down to the sum itself, so what one landing saved was gone at once, and a mend
that brought a spec of its own stood over it. A landing now lowers the ceiling to the sum and two seconds more, and never raises it: what is
held already is held.

Source: batch 81 and the batch after it (OR-14223), the lead. Adds to: DR-412.

### DR-709 · In the hall, a card changes what one already has, and the special is filled by what one does · 2027-01-01 · active
The owner, 1 January, after playing it: "this all needs to be way more exciting"; "some of the advancements don't seem to compose well with the
abilities". The lead's calls, which can be taken back:

- **A card changes everything it has sense for, at once,** and is seen in the attack that goes by itself. One more, goes on through, springs,
  wider, quicker and heavier belong to a shot and not to a slot, and each spell reads them in its own way. They multiply, and the hall is
  held by the number of its foes, never by duller cards.
- **The special has a meter,** filled by felling and by gold and never by waiting alone; it is a ring at the mage's feet and nowhere else.
- **The foes are nearly as quick as the mage,** and many. What is measured is how many fall in a minute and how long nobody is near, beside
  how long a hand lasts.
- **Every effect is on by itself** once it can be drawn, and gives way where frames fall behind. X turns them off.
- **One key stops the run and shows its numbers,** each with what raised it, and the slots to put spells and charms in.

[The ask](architecture/mission-22/beta/asks/2027-01-01-the-hall-played-on-friday.md). Adds to: DR-683, DR-703. Rows: OR-14292 to OR-14297. Its first point
is told again by DR-710: what changes a shot is a thing, and not a card.

### DR-710 · Whatever the player is offered is a thing, and does the same wherever Kyrie is played · 2027-01-01 · active
The owner, 1 January: "we really shouldn't be choosing abstract 'upgrades' but specific things"; "everything we offer to the player should be
_concrete_ and ideally adding value to the entire engine". The lead's calls, which can be taken back:

- **The hall has no upgrades.** A level is a level of the books: hit points, slots, spells, one missile more. All else is a thing that lies
  there, is picked up, and is worn, drunk or set in a slot.
- **A thing is defined once,** in the engine's catalogue, and the hall reads its effect from the same creature that the rest of the game would.
  Where the engine lacks something the hall wants, the engine is given it.
- **A shield is a shield:** it is worn on the arm, turns blows by its armour class, and wears out as the books have things break, by hardness
  and hit points. What takes a count of blows is a ward, and a spell. A suit of wood that takes one blow and flies apart is a thing too.
- **A charm is set into a spell's slot,** and changes whatever spell stands there, in a fight by turns as in the hall.
- **There is one page to put things in their places:** the numbers with what raised each, the body's slots, the pack, the spell slots and their
  sockets. It is made by itself first, and opens over the hall by a key.

[The ask](architecture/mission-22/beta/asks/2027-01-01-the-hall-played-on-friday.md). Adds to: DR-683, DR-693, DR-709. Rows: OR-14294, OR-14297.

### DR-711 · The virtues are tried next by a company that goes down and does not come back up between fights · 2027-01-01 · active
The owner, 1 January: "an actual deep dungeon dive/gauntlet maybe but giving us a chance to experiment with the virtues and seeing how they
interact with combat behavior". The lead's calls, which can be taken back:

- **It is an experiment by itself,** beside the hall, the messenger and the Explorer, and begins once the hall and the page of things are played.
- **The company fights by its leanings,** and the player gives few orders, so that what a virtue does can be seen at all.
- **The same descent, one virtue changed,** is the whole of the reading: from one seed, told by what was done and not by a score alone.
- **The fights are the engine's own,** by turns, and what is worn and carried down is the engine's too (DR-710). Nothing of it reaches the game
  by a hidden way (DR-234), and a virtue still has no colour (DR-592).

[The ask](architecture/mission-22/beta/asks/2027-01-01-a-party-goes-down.md). Adds to: DR-438, DR-592, DR-710. Rows: OR-14300.

### DR-712 · A level adds a hundredth to one's speed, things worn add the rest, and spells are plugged into one another · 2027-01-01 · active
The owner, 1 January, of the hall's card that made one a tenth faster: "this is an _insane_ bump, that should be gradual -- ie just flat 1% per
level and possibly improved by certain items". The lead's calls, which can be taken back:

- **Pace is the creature's,** read in one place, a hundredth more a level, added and not multiplied. What is worn adds to it by the catalogue.
- **The ladder of speed:** Boots of Speed 5 in the hundred, beside the haste they have by the books; the Greater 10; the Cloak of Swiftness 20,
  and its wearer harder to hit, as armour class counts down here.
- **It is for the hall and the Explorer first.** A fight by turns reads nothing of it until it has a movement for it to change.
- **A version of a thing differs in kind and not only in number:** a greater one has something besides.
- **What changes a spell, and what sets it off, are both put in sockets** on the page of things (DR-710). A contingency is a slot whose
  socket takes a spell; no joining has code of its own.

[The ask](architecture/mission-22/beta/asks/2027-01-01-one-in-a-hundred-and-spells-plugged-together.md). Adds to: DR-699, DR-709, DR-710. Rows: OR-14301
to OR-14303, and OR-14305.

### DR-713 · The castle stands in its city, seen from outside and from above, and the messenger goes out into it · 2027-01-01 · active
The owner, 1 January, after a messenger's round that ended at a barred gate: "The point was to send you out into the world, really just to open up
the system entirely"; "We should shoot for 'astonishing'". The lead had read the game of letters as an errand indoors, and read it wrongly.
The lead's calls now, which can be taken back:

- **The gate stands open.** The king's first letter is for somebody in the city. Nothing is barred that is drawn, and where the drawing ends
  the country goes on in fog, and no door says so. This replaces the barred door of DR-689.
- **A building is its outside first.** Walls, storeys, roofs, towers and spires have their heights, and are seen standing from the street and
  from far over it; a roof thins as somebody goes in beneath it, as the tree's crown does. The castle that is drawn already is given its
  outside from its own plan.
- **The city is a plan of plain values,** made from a key: its river and bridges, walls and gates, streets and squares, quarters, plots and
  buildings. Each thing in it names the pattern that made it. What draws it makes up nothing, and the same plan can be drawn otherwise.
- **A quarter differs in its grain,** and not by a colour or a sign: how wide its streets are, how its plots are cut, how high and of what its
  houses are, how it is roofed, what smokes and what grows there. The palace's quarter comes first.
- **The gatehouse is a great work out of doors:** two towers and a bridge between them over the road, a wall walked on both ways from it, a
  ditch or the river before it, and the city seen from its top.
- **There is a table to see the city on.** The whole of it, zoomed smoothly down to one street and walked in at a press. What the plan is made
  of is shown and hidden a layer at a time; whatever is pointed at says which pattern made it, and from what; another key makes another city.
- **The air belongs to the place:** smoke from hearths and forges, ash by the forges, fog on the river, leaves in the gardens.

Trade-off: the whole is drawn before anybody lives in it. What the city's people want and do is the world's, and comes after (DR-685).

[The ask](architecture/mission-22/beta/asks/2027-01-01-out-through-the-gate.md). Adds to: DR-685, DR-686. Replaces the end of DR-689. Rows: OR-14312 to
OR-14316, OR-14118, OR-14146.

### DR-714 · A spell is drawn from what it is by the books, and a beast is made from its kind of body · 2027-01-01 · active
The owner, 1 January: "I'd rather we developed a coherent visual grammar for effects so that we can model almost all spells quickly (and then refine)
rather than just add juice to random things"; "simple 3-space models for most beasts and enemy types". The lead's calls, which can be taken back:

- **Four parts make every effect.** Its shape (a bolt, a ray, a burst, a cone, a line, a spread on the ground, a wall, an aura, a touch, a calling);
  what it is of (fire, cold, force, lightning, acid, light, shadow, mind, death, earth, air, water, growth); its moments (gathered, gone, struck,
  left behind, over); and its measure, which is the spell's own range, width, length of time and harm.
- **The parts are read from the spell,** from its school, descriptors, range, targets and harm. Nothing is drawn by a spell's name until the rule has
  drawn it, and then a hand entry changes only what it names.
- **The parts say what they mean,** and say it everywhere alike: what a foe is about to do is told by the same shapes, in danger's red; harm,
  help and hindrance are told apart; how strong a thing is shows by its size and its light, and not by more of everything.
- **No effect is made by itself any more.** What the hall has now is put into the grammar or goes.
- **A beast is a kind of body with its measures:** on two legs, on four, a bird, a bat, a serpent, a swimmer, an insect or spider, a many-armed thing,
  a shapeless one, a dragon. Each has its bones, its ways of standing, going, striking and falling, and a dozen numbers; the kind and the
  measures are read from the creature's type and size, with a line of its own where that is not enough.
- **A page for each:** every spell in a book, played at a press, and every beast, turned about; each with the count of how many the rule draws and how
  many want a hand.

Trade-off: a rule draws many things passably before it draws one finely. The refining is by what is met most.

[The ask](architecture/mission-22/beta/asks/2027-01-01-a-grammar-of-effects-and-beasts-in-the-round.md). Adds to: DR-692, DR-697. Rows: OR-14319, OR-14320.

### DR-715 · The city is a theme of the one grid, built upward in levels, and the large grid makes its wards · 2027-01-01 · active
The owner, 1 January, of the free-form city: "I was expecting a city theme for the existing grid"; "we need to iterate/evolve/improve the single
engine"; "very clear architectural structure of multiple overlapping z-levels of bridges and overpasses, rectilinear grid space but occupying volume
vertically". The lead's calls now, which can be taken back:

- **One engine.** A city's ward is a building's record like any other, walked by the same walker and drawn by the same hand as the hall. The
  free-form city's own drawing program does not land.
- **What it found is kept,** and goes into the theme: its roofs, timbered fronts, lamps, quays, water, spires and lit windows by night.
- **A ward is rectilinear and stands in levels:** water, quay, street, raised walk, high bridge, roof. Ways cross over one another and each is
  walked. Whatever is overhead is held up by something, and every level is reached on foot from every other.
- **All the levels are seen.** What is below is smaller, dimmer and deeper in fog, and shifts as one walks; what is above thins for whoever
  goes in beneath it.
- **The large grid makes the neighbourhoods.** Each of its cells has plain properties (what it is for, wealth, height, water, age), read from its
  place and its neighbours, and the ward's blocks, levels and air follow from them. Two cells that meet agree on their shared edge first.
- **The table is the same page seen from far off:** the large grid, its cells and their properties, zoomed down into a street.

Trade-off: streets that wind with the land are given up for levels that are plainly read.

[The ask](architecture/mission-22/beta/asks/2027-01-01-a-city-on-the-grid.md). Adds to: DR-685, DR-703. Changes DR-713: its city plan and its table;
the open gate, the gatehouse and the air stand. Rows: OR-14312 to OR-14316, OR-14321.

### DR-716 · The free-form drawing is kept as the map of a place from far over it · 2027-01-01 · active
The owner, 1 January: "I do kind of like the freeform map as a city overview (ie equivalent of terrain/area map for the city-as-POI and could be
useful for nav"; "I'd like to see city walls, simpler structures, and ideally whether it could generate maps of other kinds of POIs like the
stately manor with rolling hills and vast estates". The lead's calls now, which can be taken back:

- **Two scales, one record.** The map is drawn from the same large grid and its cells that the wards are made from. It shows no street, wall or
  bridge that cannot be walked to, and nothing is walked in it: a press on a part of it goes down into that part.
- **It is a map and not a model.** A house is a plain block with its roof, grouped in rows; walls and gates, the water, bridges, great roofs and
  spires are what one finds the way by, and are drawn larger than the rest.
- **It is for any place with land about it.** A city is the first. A stately house is the second: its park, drives, lake, farms and woods over
  rolling hills.
- **After the levels.** A ward that can be walked comes first, since the map is a map of that.

Trade-off: two ways of drawing are kept, for two things seen from two distances. They share their roofs, stuffs, light and air.

[The ask](architecture/mission-22/beta/asks/2027-01-01-a-city-on-the-grid.md). Changes DR-715, where the free-form drawing was not to land. Rows:
OR-14314, OR-14322.

### DR-717 · Six spells are made truly good before a rule draws the rest · 2027-01-01 · active
The owner, 1 January, of a book in which a rule drew 594 spells of 605: "needs a _lot_ of work -- it seems very rough to me". The lead had praised it
by its count, which its maker had marked. The lead's calls, which can be taken back:

- **Depth first.** Fireball, Cone of Cold, Lightning Bolt, Magic Missile, Web and Cure Light Wounds are made as good as we can make them, by hand
  where need be. What makes them good then goes back into the shapes and substances, and the rest rise with them.
- **On a true stage:** the hall's floor and dark, with people and beasts in the round who cast, are struck, are moved and are helped.
- **An effect is quick to come and slow to leave.** It is gathered, goes, meets, and leaves something behind; it has height, throws its light
  on all that is near, and is never one even swell.
- **Judged by film, and not by its maker.** A strip of frames is looked at beside the last one; no count of "well" is told that whoever made the
  rule has marked alone.
- **Nothing goes over to it before then,** and the book does not land.

Trade-off: the hall keeps its present effects for longer.

[The ask](architecture/mission-22/beta/asks/2027-01-01-the-book-of-spells-is-rough.md). Changes the order of DR-714. Rows: OR-14319.

### DR-718 · One piece of the city is designed by hand until it is worth walking in, before a rule makes another · 2027-01-01 · active
The owner, 1 January, of the first ward: "pretty disappointing, I was expecting a much more structured and interesting city-space"; "it doesn't feel
rich or city-like in depth or design". It had levels that could be reached, and no design. The lead's calls, which can be taken back:

- **One place, and every hand on it:** the great gate, its forecourt, the market and the basin under it. No other ward, no map from above and no
  further rule until the owner likes walking there. What made it good is then read back into the rule.
- **It has a figure.** One great street leads to the gate, and the gate is seen from its far end. A square is a room out of doors with a front on
  every side. Lanes are narrow and dark, and open suddenly on something: the water, the square, a long view down.
- **A level belongs to the buildings,** and is no corridor laid over them: arcades with shops under the high street, a terrace that is the roof of
  the houses below, a bridge that is a building, stairs that are part of a square.
- **Fronts stand shoulder to shoulder,** and there is no bare pavement wider than it has a use for. Within any six squares there is something made
  for somebody: an awning, a sign, a well, a boat, washing, a doorstep with a cat.
- **People live in it:** they go from a door to a stall, stand and talk, keep the gate, row.
- **Height is where one stands, and is not a number of floors.** On a stair one is as high as the step, and the eye with them. Whoever is played is
  seen under any number of floors, by where those are drawn.

Trade-off: a day for one place. The large grid's record, which is done, waits for it.

[The ask](architecture/mission-22/beta/asks/2027-01-01-a-city-on-the-grid.md). Changes the order of DR-715 and DR-716. Rows: OR-14312, OR-14313,
OR-14315, OR-14321, OR-14324, OR-14325.

### DR-719 · The town at the gate is a seed: what works in it is read out as patterns, at every scale from land to lamp · 2027-01-01 · active
The owner, 1 January, of its plan: "okay -- it depends on how it renders out"; "a stub/seed of a cityscape"; "slowly start building up a
_pattern language_ of forms at different scales, systems for generating temple complexes and palace economies, wards and quarters, road systems,
landforms". The lead's calls, which can be taken back:

- **A place is judged as it is drawn in play.** After the heights stand, one view is dressed whole in the real walls, roofs, lamps and people and
  shown, before the rest is built. A plan or grey shapes are never what the owner is asked to like.
- **The city makes sense as a whole.** The town at the gate is a lower ward, and its water a basin for barges, far from any harbour. Its gate opens
  on the upper town; the palace stands beyond that, with wards between.
- **Six scales:** the land (river, hill, shore); the city (walls, gates, roads, which ward lies by which); the ward; the street and the square;
  the building; the thing in the street. A pattern of one scale asks for some of the scale below and has its place in one above.
- **A great house is a working whole.** A temple precinct or a palace is its stores, kitchens, workshops, lodgings and those who bring and carry
  between them, and its plan follows from that work.
- **Patterns are found before they are written.** A form goes in when it has been built by hand and liked, with its needs and its gifts, in the
  one shape DR-670 gives a pattern. A few at a time, and none made up ahead to fill a scale.

Trade-off: the language grows slowly, and the rules that build whole cities wait for it.

[The ask](architecture/mission-22/beta/asks/2027-01-01-a-city-on-the-grid.md). Adds to: DR-670, DR-715, DR-718. Rows: OR-14326, OR-14313.

### DR-720 · Most of what is seen is made with the care Fireball had, one thing at a time, the most seen first · 2027-01-01 · active
The owner, 1 January, of Fireball made again alone: "does seem _okay_"; "we should have a similarly careful treatment of _most_ elements". The
lead's calls, which can be taken back:

- **The way of working.** One thing alone, on the stage it is played on and in its light, filmed beside the last one. Its maker names its faults
  before anybody else does, and mends them; the lead looks; the owner sees it. Okay is where a thing may land, and is not where it is finished.
- **The order is by how long a thing is looked at.** In the hall: the magic missile; a foe struck and a foe's death; the rat; the walk and the
  blow; the floor and its dark; what is picked up; then the other spells. In the town: a wall and its windows, a roof, paving, water, a stair,
  a lamp, and a person going by.
- **What two things share is kept** as a shape or a substance, and both are drawn by it. So care given to one is given to the next.
- **Force before finish.** What the owner found powerful in Fireball was its dynamics, so care goes there first: a drawing-in, a launch the body
  answers, a blow that pushes and holds, things flung, light that leaps and dies slowly. It goes by what was done: a graze is small, a kill is
  large, and the many stay quiet so that the one is strong. Nothing flickers, and no hold delays the player's own walking.
- **Fewer things at once.** No element is added in the rough while one that is looked at more is still rough.

Trade-off: fewer new things in a day, and the count of things made says nothing of how near we are.

[The ask](architecture/mission-22/beta/asks/2027-01-01-the-book-of-spells-is-rough.md). Adds to: DR-717, DR-718, DR-719. Rows: OR-14327.

### DR-721 · People in a town have work that something waits on, and the work moves things one can see · 2027-01-01 · active
The owner, 1 January, of twelve people in a market: "pretty wander-y and not really that interesting behaviorally"; "give them useful things to
do". The lead's calls, which can be taken back:

- **Nobody walks for the sake of walking.** Whoever crosses a square goes to fetch, bring, mend, sell, ask, meet or watch, and one can see which.
- **Work is offered by things and places.** A stall that runs low wants fish, a well gives water, a lamp wants lighting at dusk. Whoever does that
  work takes the nearest that waits. What a room gives and wants (DR-671) is the same list, so a city made by rule has its work made with it.
- **The goods are real.** A barge empties as baskets go up the stair, the stall fills and is sold down, and the cook's basket goes in at a door.
  One who watches can follow a fish from the water to the kitchen.
- **One person's work meets another's.** They wait for each other, give way on a stair, haggle, quarrel, help with a load, and stop to talk.
- **It can be broken, and somebody minds.** Stand in the way, take the basket, put out the lamp, or carry the load oneself: the work halts or goes
  on by that, and whoever waited for it says so or comes to see.
- **Few, and whole.** One chain of five or six people before a second; no crowd to fill a square.

Trade-off: a square looks emptier at first than one with twenty walkers in it.

[The ask](architecture/mission-22/beta/asks/2027-01-01-a-city-on-the-grid.md). Adds to: DR-045, DR-671, DR-718. Rows: OR-14328.

### DR-722 · A ward is laid out by the work that goes through it, and its work is open to the eye · 2027-01-01 · active
The owner, 1 January, of the town at the gate in our real walls and roofs: "this isn't reading as a rich city area to me at all yet, much less a
real harbor or palace economy". The lead had called it a city. The lead's calls, which can be taken back:

- **Begin with the flow.** What comes in, who handles it, where it is kept, what is made of it and where it goes. Every step gets the place that its
  work needs, and that is the plan. Streets, levels and houses come after.
- **Open to the eye.** One looks from above, so work is done on quays, in yards and courts, under arcades and in sheds without a front.
- **A building is known by its work,** with its people gone.
- **A harbour first, then the stores and receipt of a palace,** joined by the road that the king's tenth is carted up. One length of quay before the rest.
- **The town at the gate stops where it is.** Its evening light, its water and the mending of stairs and of floors overhead go on, since a harbour
  needs them all. Its fronts are not polished.

Trade-off: the second plan in a day is set aside, and with it the work on its fronts.

[The design](design/2027-01-01-a-harbour-and-a-palace-at-work.md). [The ask](architecture/mission-22/beta/asks/2027-01-01-a-city-on-the-grid.md).
Changes DR-718 and DR-719, where the gate came first. Adds to: DR-671, DR-721. Rows: OR-14329.

### DR-723 · Height is constructed from layers, each a place laid out for itself, and never pulled up from a footprint · 2027-01-01 · active
The owner, 1 January: "the higher z-levels don't feel like a designed _layer_ but just a vertical extension"; "the idea was to _construct_ the
vertical space using layers not just draw big vertical planes and call them tall buildings". The lead's calls, which can be taken back:

- **Every level is a plan,** drawn with the ground's care before any wall is: its own floor, use, people, things, and a way through it that goes
  somewhere.
- **No two levels have one shape.** What is above is set back and leaves a terrace, or comes out as a gallery or a balcony, or goes across as a
  bridge, or is cut open by a court or a hoist. No wall goes up more than one storey without one of these.
- **Each has its own character:** the water's edge wet and loud, the galleries timber and work, the roofs washing, gardens and sleep, the top few
  and quiet. One knows by looking which level one is on.
- **They meet where one can see it:** a stair in the open, a hoist, a plank, a voice from a balcony, something let down on a rope.
- **The far side steps back as it rises** and the near side is low, so that from above all the floors are seen together.
- **A window belongs to a room,** and is not a pattern for filling a wall.

Trade-off: a building costs as many plans as it has floors, so there are fewer of them, and each is one to go into or on to.

[The design](design/2027-01-01-a-harbour-and-a-palace-at-work.md). [The ask](architecture/mission-22/beta/asks/2027-01-01-a-city-on-the-grid.md).
Adds to: DR-715, DR-718, DR-722. Rows: OR-14331.

### DR-724 · A place can be read at a glance before anything is added to it · 2027-01-01 · active
The owner, 1 January, of the first quay: "too much of a mess to process that image"; "I feel like I'm seeing objects that 'should' be behind others
in front". It had been filled with work, and the filling hid it. The lead's calls, which can be taken back:

- **Calm first.** Floors with clean edges, each of one plain stuff and lightness, in one light. Then things, a few, grouped by their work, with
  room about them. More is added only while it can still be read.
- **In front is in front.** What is drawn over what is proved with plain boxes at known heights, for every kind of drawing against every other.
- **Nothing thin or tall stands between the eye and a floor one walks on:** no rigging, no arm of a crane, no mast.
- **A large thing is made alone before it is put in a place,** as Fireball was: thought out in plan and from the side, few parts, one clear outline,
  shown by itself. The ship is out of the quay until then.

- **One bay is finished before the quay is made of it.** After walking there: "things still looks _very_ rough overall". Fourteen squares by twelve, with
  water, paving, a store's mouth, a gallery, a stair and a lamp, go through rounds of stills until they are no longer rough.

Trade-off: there is no harbour to walk in until then, and no ship.

[The ask](architecture/mission-22/beta/asks/2027-01-01-a-city-on-the-grid.md). Adds to: DR-720, DR-722, DR-723. Rows: OR-14329, OR-14331.

### DR-725 · The hall's fight comes first: what it has is made good and plain, and a choice changes how one plays · 2027-01-01 · active
The owner, 1 January, after playing: "Everything looks very cheap and rough"; "10x more engaging and clear"; "the choices need to be much more
meaningful". The lead's calls, which can be taken back:

- **Most hands go to the hall** until the owner finds its fight engaging. No new foe, spell or thing comes in before those it has are good.
- **Plain foes do plain things.** An arrow is an arrow: shaft, head, fletching, a shadow, and it sticks where it lands. A sling throws a stone. Light
  in a shot belongs to whoever casts spells, so that light means magic.
- **A thing is known by its shape.** The Shield spell is a shield of force held off on the side that danger comes from, and rings, cracks and
  bursts. A wooden shield, worn and broken, is another thing (DR-710).
- **No mark is laid on.** The ring with its ticks goes; a blow is seen on the body it struck.
- **A spell starts small and plain.** The sphere is one ball that rolls and is gone.
- **A choice after that changes how one plays, never by how much.** It is a charm and where it is grafted (DR-726), and a few pairs do together what
  neither does alone. Players who differ by one choice stand, move and dare differently in the next minute, and no choice is best in most runs.

Trade-off: the harbour's bay goes on with one pair of hands, and the party's dive rests.

[The ask](architecture/mission-22/beta/asks/2027-01-01-the-hall-played-on-friday.md). Adds to: DR-710, DR-712, DR-720. Rows: OR-14334, OR-14335, OR-14336.

### DR-726 · A charm is generic and is grafted on a spell for good, and what it does there goes by the spell's family · 2027-01-01 · active
The owner, 1 January: steps "shouldn't be customized _per ability_"; charms "can be grafted onto a spell to permanently enhance it"; the effect of one
"can be designed to be unique/singular per family"; "we want an extensible system, and ideally most wizard spells available soon even if the
animations are rough". The lead's calls, which can be taken back:

- **Families.** A spell is a missile, ball, ray, cone, field, ward, servant, touch or change, read from its own entry in the books and not written
  for each. One list serves the rules and the drawing.
- **Charms.** Fork, echo, chain and mirror first (DR-683), then return, linger, widen and delay; real metamagic by its own name where it is that.
- **One table, family by charm.** Every cell has a default worked out from what the family is made of: how many, by which path, when, where, and what
  stays. A cell made by hand goes over the default. So a new charm works on every spell, and a new spell takes every charm.
- **Where to graft it is the choice.** A level offers a spell or a charm. A spell has few places for charms, and a graft stays; two on one spell
  compose in order.
- **Breadth in the rough, and depth by hand.** Most wizard spells come into the hall soon, drawn by their family's rule; the few most used are made
  well over it, in DR-720's order.

Trade-off: many spells will look alike for a while, and some pairs of charm and family will be dull until their cell is made by hand.

[The ask](architecture/mission-22/beta/asks/2027-01-01-the-hall-played-on-friday.md). Changes DR-683, where a charm belonged to the slot; DR-717, where
the rule that draws was held back; and DR-725, where no spell was to come in. Rows: OR-14336, OR-14338, OR-14339.

### DR-727 · Five slots say when, a charm fills any of them or is grafted on any thing, and nothing it starts goes on for ever · 2027-01-01 · active
The owner, 1 January: "there should be five slots: primary (frequent effect)/area (timered effect)/aura (continuous effect)/reaction (when certain
conditions hit)/signature (deliberate)"; charms "could fit into _any_ of them, _or_ graft onto an ability/item/equipment"; "These five slots are
orthogonal to the colors". The lead's calls, which can be taken back:

- **A slot says when, and nothing else.** Reaction is the fifth, with a condition, and the Shield spell goes there.
- **A charm is an operation on a subject.** Grafted, on the spell or thing that it is grafted on. Alone in a slot, on that slot's own: one's plain shot,
  the ground about one, oneself, what is coming at one, all that one has going. So fork in the aura is mirror images.
- **Copies share the force of what they copy,** every effect knows its parent, and nothing answers its own descendants.
- **The same in a fight by turns,** where a spell is spent as the books have it. The hall alone casts again without spending.
- **First, of the owner's catalogue:** slots and charms; then a substance that is laid, stirred, spread and set off; three crossings of effects; and
  something given back that has an answer. The rest is named in the design and waits.

Trade-off: thirty cells to be made dull or good, and some that read well will play badly.

[The design](design/2027-01-01-slots-charms-and-what-they-do.md). [The
ask](architecture/mission-22/beta/asks/2027-01-01-five-slots-and-an-algebra-of-combat.md). Adds to: DR-438, DR-710, DR-726. Changes DR-683, where there were
four slots. Rows: OR-14338, OR-14340, OR-14341, OR-14342.

### DR-728 · Fire is held, catches and spreads; what runs over the floor has height; and a late run is as smooth as an early one · 2027-01-01 · active
The owner, 1 January: "The fireball is fun; most of the other effects need work"; "very laggy" by level 16; flame hands "doesn't read as continuous
jets"; "a chance to catch enemies on fire, for fire to spread"; the nova "had a very flat perspective". The lead's calls, which can be taken back:

- **Burning Hands is two jets, held** for a second and a half or more, which sweep as one turns.
- **Fire is a state of whoever it catches.** They burn, run wild, and may set light to whoever they touch. It is bounded and goes out by itself. It is
  the first substance of DR-727, and the same in a fight by turns.
- **One tilt for all.** Whatever lies or runs on the floor is drawn as the eye sees the floor, and what has height shows a near side and a far one.
- **Lag is measured late,** at the sixteenth level with all that lies about by then, and held there as a measure.
- **A rat's eyes do not glow.** Its pale body is what makes it seen.

Trade-off: fire that spreads makes big crowds easier, and the foes are weighed again after it.

[The ask](architecture/mission-22/beta/asks/2027-01-01-the-hall-played-on-friday.md). Adds to: DR-720, DR-725, DR-727. Rows: OR-14327, OR-14343, OR-14344.

### DR-729 · A run rises to a frenzy, and what one becomes is a path · 2027-01-01 · active
The owner, 1 January: "more frantic -- way more juice (at least by level 16), more effective use of ragdoll physics, faster enemies, more danger; but
better upgrades, real development paths, way more build options". The lead's calls, which can be taken back:

- **The run has a slope.** Its first minute teaches; from there foes come quicker, closer and from more sides, and by the sixteenth level whoever
  stands still is caught. Danger comes from pace and from foes that work together, before it comes from more hit points.
- **What is seen rises with it.** The sixteenth level looks and feels unlike the first, in the size of a blow and in how many fall to it at once.
- **Force moves bodies.** A blow throws by its strength and side; who is thrown strikes walls, things and other foes, hurts them, and lies as they fell.
- **A path is a few choices that feed one another.** A level offers something that deepens the path one is on, something that opens another, and
  something that crosses two. Now and then a turning is offered that changes how the whole is played. No offer is a bare number.
- **Smooth first.** None of it lands while a late run lags (DR-728).

Trade-off: a faster hall is harder for the hand that is new to it; the first minute stays kind, and the rest does not.

[The ask](architecture/mission-22/beta/asks/2027-01-01-more-frantic-and-joined-up.md). Adds to: DR-725, DR-727, DR-728. Rows: OR-14346, OR-14347, OR-14348.

### DR-730 · One walk joins what has been made: the hall, a calling, the cellars or the city, and the country · 2027-01-01 · active
The owner, 1 January: "start stitching things together ie make sure we enter into the main hall, try a profession in the circle, confirm it; we can go to
the basement for survivor or down south to explore the palace quarter, then the surrounding wards and harbors; and then the countryside". The lead's
calls, which can be taken back:

- **One begins in the great hall, as nobody in particular.** A crystal of the circle lends its calling to be tried, and is then asked for or given back.
- **Two ways lead on.** A stair goes down to the cellars, where the run is; the arcade goes south to the palace quarter. Each is walked, with no menu
  between, and whoever walks is the same person on both sides.
- **The join comes before the finish.** Each place beyond the hall is joined on as soon as it can be walked, rough and small, and made better where it
  stands. The palace quarter is first, then a ward, the harbour, and the gate to the country.
- **The run keeps its own door** on the title, for whoever wants only that.

Trade-off: places will be seen before they are finished.

[The ask](architecture/mission-22/beta/asks/2027-01-01-more-frantic-and-joined-up.md). Adds to: DR-719, DR-722, DR-724. Rows: OR-14349, OR-14351; also OR-14199, OR-14201.

### DR-731 · One wanders in Dun Rierdan: the explorer plays a life by small calls, and is to become the first way in · 2027-01-01 · active
The owner, 1 January: "a _simple_ integration with Kyrie, even if lightweight"; "relatively simple callbacks"; "start you in Dun Rierdan and just let
you wander"; in time "the explorer as the primary instrument". The lead's calls, which can be taken back:

- **Three calls are enough to begin with:** what is here, by its name and its place on the floor; press this row; what came of it. The explorer keeps
  nothing of a life but where somebody stands (DR-693).
- **A talk waits for a press.** To come near somebody shows that they can be spoken with. Interact lays their portrait over the place, with the rows
  the game has for that talk; at its end one stands where one stood.
- **Dun Rierdan is first.** It is written already, with its people, and what is being drawn is found in it: the bay is at the Salt Quay, the court
  is the King's Court, the gate town lies inside the River Gate. A place not drawn yet is the storybook's page, and its way out leads on.
- **A fight met there is fought where one stands,** in the hall's fight, by the one set of rules: the same creatures, things, hit points and spells go
  in, and what is left of them comes out into the life.
- **The default turns over later.** When a life can begin anywhere in it, the explorer is what opens, and the storybook is a mode without the map.
  Until then the page stays as it is.

Trade-off: for a while one goes between a place walked in and a page read, in one city.

[The ask](architecture/mission-22/beta/asks/2027-01-01-the-explorer-joined-to-kyrie.md). Adds to: DR-686, DR-693, DR-730. Rows: OR-14352, OR-14353, OR-14354.

### DR-732 · The fight by turns takes back what the hall has learned · 2027-01-01 · active
The owner, 1 January: "separate your party into three big rows, not have them clustered together"; "use some of the animations we've designed to express
effects"; "use continuous combat time properly there unless you've opted out". The lead's calls, which can be taken back:

- **Each of the company has a row of their own,** large, one under another: who they are, how they fare, and when their turn comes.
- **An effect is seen where it happens,** drawn by what draws it in the hall, from the one record of a blow. Nothing flashes, and words take no hue.
- **Time runs by default,** and waits while whoever plays is choosing. A setting turns it off for good, and a fight by rounds is then as it was.

Trade-off: three large rows leave less room for the foes, who are the picture of a fight; the rows give way first on a small screen.

[The ask](architecture/mission-22/beta/asks/2027-01-01-the-explorer-joined-to-kyrie.md). Adds to: DR-225, DR-378, DR-720. Rows: OR-14355, OR-14356, OR-14357.

### DR-733 · A fight overshoots for a while: it has a register of its own, and a range that is kept for what one becomes · 2027-01-01 · active
The owner, 1 January: the effects of flame hands and web "don't seem right"; and the thoughts sent with it: "deliberately overshooting for a while";
"preserving a meaningful dynamic range"; "increasing power should be _visibly intelligible_". The lead's calls, which can be taken back:

- **The restraint of the page stays the page's.** In a fight a blow may stop time for a moment, shake the view by its weight, whiten whoever it
  strikes, and throw pieces. This changes "nothing flashes" for whoever is struck in a fight, and for nothing else: never the whole screen, never a mark
  or a word, never more than three times in a second on one spot, and not at all for whoever asks for less motion.
- **The range is kept.** A first spell is small and quick. Fire has a ladder: an ember, a ray, a ball, a column, a falling star, and a field that burns.
  Fireball begins lower than it does now, and grows. The names are the SRD's wherever it has one.
- **Thirty seconds are enough to see what somebody has become,** by its colours, its shapes and how the ground is left.
- **A web is a thing with height:** thick ropes from wall to floor and from one body to another, which sag, hold, tear and burn. It is no
  drawing laid on the floor.
- **Whoever plays is found at once,** however much goes on.
- **It is tried by contrast:** three builds at the fifteenth level beside one another, one spell at several strengths, two that feed each other.
  Balance and polish come after.

Trade-off: it will be too much at times, and is cut back from there.

[The ask](architecture/mission-22/beta/asks/2027-01-01-overdoing-the-juice.md). Adds to: DR-720, DR-728, DR-729, DR-732. Changes: DR-035 (for whoever is struck in a fight).
Rows: OR-14358, OR-14359, OR-14360.

### DR-734 · The city has a form, and each place drawn is a part of it: two centres, three ways kept apart, and water that goes down · 2027-01-01 · active
The owner, 1 January: "gardens and a grand fountain immediately before the house of the king"; "a whole market and districts between the king's castle and
the wharf"; "think a little more structurally/topologically about urbanism and the city form". The lead's calls, which can be taken back:

- **The plan comes before the next place.** [The form of the city](design/2027-01-01-the-form-of-the-city.md) says which ward lies by which, by what ways, and
  why. It is Dun Rierdan's, with the streets that the story has.
- **Two centres:** the Concourse is the city's, and the King's Court the king's; the Law Steps stand between them.
- **Three ways kept apart:** ceremony up the front, goods up the back, and everybody's streets between.
- **Water tells who is favoured.** The king's fountain plays above, and the Concourse's is dry.
- **Its loops, its single ways and its crossings are counted** from the streets alone, before anything is drawn.
- **Next are the King's Court with gardens and fountain, then the Great Market,** and then the Concourse.

Trade-off: the plan binds what is drawn after it, and is changed when a place that has been walked shows it wrong.

[The ask](architecture/mission-22/beta/asks/2027-01-01-the-form-of-the-city-asked-for.md). Adds to: DR-718, DR-719, DR-722, DR-730, DR-731. Rows: OR-14361, OR-14362.

### DR-735 · What protects is one family, known by how it stands in the way; each of it has a shape of its own · 2027-01-01 · active
The owner, 1 January, of the shield: "looks great, we should try to retain that pattern for other protective effects". The lead's calls, which can be taken back:

- **What they share:** clear panes with a bright edge, seen when something is kept out and hardly seen between. A blow rings in them where it lands. Cracks tell how much is left, and an
  end is a breaking.
- **What sets each apart is its shape, which says what it keeps out.** Shield, one pane toward the blow. Mage Armor, small plates close to the body, of which the one that is struck
  lights. Protection from Arrows, shafts that stop in the air, hang and drop. Globe of Invulnerability, a great ball of leaded panes that people walk through and spells die on, each
  leaving its colour in the pane it struck. Resilient Sphere, a whole ball that nothing passes. Wall of Force, a row of panes that is not seen until it is struck. A ward on a place, a
  ring on the floor whose panes rise when it is crossed.
- **The rules are the SRD's** for what each stops. The colour says who set it up and never an Atlas mark.

Trade-off: many clear things at once are hard to tell apart, so only the last two struck are bright.

[The ask](architecture/mission-22/beta/asks/2027-01-01-radiant-gardens-and-wards-of-glass.md). Adds to: DR-717, DR-727, DR-733. Row: OR-14363.

### DR-736 · The palace is built properly: five gardens on one water, one wind and light through leaves, and a house with a back to it · 2027-01-01 · active
The owner, 1 January: "make the king's gardens radiant"; "fog/steam/clouds from the waterfalls and fountains; leaves dancing and rustling"; "enormous trees and light filtering through
leaves; flower gardens and hedge mazes; statuary gardens"; "build a palace properly". The lead's calls, which can be taken back:

- **The plan is** [the palace and its gardens](design/2027-01-01-the-palace-and-its-gardens.md): the falls and the grove, the statues, the flowers and the maze, in a ring round the court of the
  fountain; the house of state at the front and the house of work behind.
- **Mist, wind and light have causes.** Mist comes from falling water, all that moves answers one wind, and patches of light are those of the crown above.
- **One corner first:** a great tree, a fall, mist, light through leaves and one gust, judged as film.
- **The sluice that dries the city's fountain is at the heart of the maze.**

Trade-off: it is the largest place so far. The Great Market waits until the corner and the court are right.

[The ask](architecture/mission-22/beta/asks/2027-01-01-radiant-gardens-and-wards-of-glass.md). Adds to: DR-721, DR-723, DR-734. Rows: OR-14362, OR-14364, OR-14365.

### DR-737 · The hall is played by several strategies of magic and of arms that are played unlike, over thirty levels · 2027-01-01 · active
The owner, 1 January: "It should go at least to 30"; "start developing the configuration/buildlet side of things and let you select more spells (and maybe get more combat classes online?)"; "make multiple
magical and martial strategies materially different". The lead's calls, which can be taken back:

- **Five words** (the plan is [ways to win in the hall](design/2027-01-01-ways-to-win-in-the-hall.md)): a mechanism is an operation that the rules know; a charm lays one on a slot, a spell or a thing; a virtue is a leaning of the
  whole person, two in a run at the most; a buildlet is two or three pieces of which one makes what another uses; a strategy is those together, and is never named beforehand.
- **Thirty levels.** Past the books' twentieth the body stays as it is, and each level gives a mastery, which takes away a limit. Thirty is an end that can be won.
- **The warrior is the second calling and the mystic the third.** Arms are played by where one stands, and are not spells with other pictures.
- **Spells come in by families, twenty before any more is polished,** and none that only repeats another in a new colour.
- **Two strategies differ when their hands cannot be exchanged** without doing clearly worse.

Trade-off: many rough things at once, and the three rows of a company (DR-732) wait behind the warrior.

[The ask](architecture/mission-22/beta/asks/2027-01-01-two-goals-and-thirty-levels.md). Adds to: DR-592, DR-726, DR-727, DR-729. Rows: OR-14348, OR-14366 to OR-14371.

### DR-738 · A place that is walked is composed from its section: each storey is a place of its own, and they are joined in loops · 2027-01-01 · active
The owner, 1 January: "Deepen architectural composition and verticality"; and of the first wards, "construct the vertical space using layers not just draw big vertical planes". The lead's calls, which can be taken back:

- **The section comes before the plan** ([building upward](design/2027-01-01-building-upward.md)). A layer has a use, somebody of its own, its light and a view of another, or it is left out.
- **Five things are counted from the plan alone,** before anything is drawn: a thing of its own on each layer, two ways of different kinds between neighbours, a loop through the height, a view between layers, and something under
  whatever stands above.
- **Three places are made by it first:** the Salt Quay in four layers, the king's grove in three terraces, and a gallery round the great hall.

Trade-off: fewer new places for a while, and deeper ones.

[The ask](architecture/mission-22/beta/asks/2027-01-01-two-goals-and-thirty-levels.md). Adds to: DR-721, DR-723, DR-734, DR-736. Rows: OR-14372 to OR-14374.

### DR-739 · All that is done in a fight is one sentence of seven parts, and a source can be sent like any load; the ranger is the exercise for it · 2027-01-01 · active
The owner, 1 January: "_really_ start layout out a much broader combat algebra"; "tiny boxes that become turrets, which themselves could shoot _ray of frost_"; "Auras should be very powerful and variable"; "use the ranger as a design
exercise for projectiles". The lead's calls, which can be taken back:

- **When, source, carrier, way, load, whom, leaves** ([the algebra, mapped](design/2027-01-01-the-algebra-mapped.md)). A new word in one of these is good for everything that is there already.
- **A load can be a source, and a source has a sentence of its own.** Turrets, mines, likenesses and servants are one rule. A source shares its maker's force, and does not make another, to begin with.
- **An aura is strong and costs something.** Push, pull and lay bare come first. The simplest reaction is thorns.
- **The ranger comes before the mystic.** An arrow has a head, a shaft and feathers; the shot is fast and straight, and the volley goes up in an arc and is seen by its shadows.

Trade-off: the map is far larger than what will be built this month; it says which word comes next, and is no promise of every cell.

[The ask](architecture/mission-22/beta/asks/2027-01-01-the-ranger-and-a-broader-algebra.md). Adds to: DR-726, DR-727, DR-737. Rows: OR-14375, OR-14376, OR-14377, OR-14381.

### DR-740 · Whatever makes a difference in the hall is shown: as it happens, on the card or on the sheet · 2027-01-01 · active
The owner, 1 January: "if it makes a difference in the game it should be reflected in the UI would be a good baseline principle of transparency". The lead's calls, which can be taken back:

- **Three places, and no more:** in the hall as it happens, on the card where it is chosen, and on a sheet that is opened when the run is stopped. The hall itself gets no new words or meters.
- **The sheet shows a build as its sentences,** a charm upon the part it changes, and a thread from whatever makes a thing to whatever uses it; under each slot is its work of the last minute, from the record of blows.
- **A word of the rules without a picture, a name and a place on the sheet fails a spec.**

Trade-off: a rule costs more to add, since it has to be drawn.

[The ask](architecture/mission-22/beta/asks/2027-01-01-the-ranger-and-a-broader-algebra.md). Adds to: DR-714, DR-727. Row: OR-14378.

### DR-741 · A signature is a spell of the second or third level that grows as one chooses; greater spells are let go by the same key, held · 2027-01-01 · active
The owner, 1 January: "use lvl 2/3 spells as signatures and build them up in different ways; but then let you drop higher-level spells as you level up (as mage/priest anyway, although bard should cast spells too)". The lead's calls,
which can be taken back:

- **A signature is kept from the fifth level on,** and grows by choices that exclude one another.
- **The meter fills a second ring.** Tapped, the key gives the signature; held, with the second ring full, the greatest spell one has. No key is added.
- **Great spells come at the levels the books give them,** to mages, priests and bards, each from their own list. Each changes the floor for a while.

"Drop" is read as let go upon them. Trade-off: a great spell that is an event is dear to draw, and two come first.

[The ask](architecture/mission-22/beta/asks/2027-01-01-the-ranger-and-a-broader-algebra.md). Adds to: DR-726, DR-737. Row: OR-14379.

### DR-742 · The palace has a vast theatre with a very small stage: to have come there wakes the bard, and its players change how one looks · 2027-01-01 · active
The owner, 1 January: "a vast amphitheater you can go to in the palace, with a little proscenium stage and curtains, and just visiting is enough to unlock bard"; "several actors on the stage and they can change your costume, gender, maybe
other cosmetic things". The lead's calls, which can be taken back:

- **It is made in layers from its section:** the rim, the upper seats, a covered ring beneath them, the lower seats, the floor, the stage, and the tiring-house behind ([the king's theatre](design/2027-01-01-the-kings-theatre.md)).
- **The bard's crystal wakes** when the curtain goes up, which it does for whoever comes in sight of it. Nothing is asked.
- **Five players, one thing each:** costume; man, woman or neither; face and hair; a mask; how one stands. It is free, can be changed back, lasts everywhere, and alters no rule.
- **The sign of a calling stays** on whatever is worn.

Trade-off: looks that last are one more thing that every figure must draw, so only the walker and their own likenesses have them. It comes after the Salt Quay and the King's Court.

[The ask](architecture/mission-22/beta/asks/2027-01-01-a-theatre-in-the-palace.md). Adds to: DR-721, DR-736, DR-738. Rows: OR-14384, OR-14385, OR-14386.

### DR-743 · Foes choose among the images by chance; each missile of the nova has somebody; and what one has can be read · 2027-01-01 · active
The owner, 1 January: mirror images "should actually mess with their pathing (ie only one in n chance to pick the right target)"; the missiles after the nova "don't seem to hit anyone or do anything"; "a magic missile with 36 bolts [...] I
don't see those in inventory". The lead's calls, which can be taken back:

- **Each foe takes one of them for the real one,** by a draw of its own: with three images, one in four goes for whoever plays. It goes to that one and strikes at it. An image that is struck bursts, and whoever believed in it chooses again
  among those that are left. Nobody is excepted, until an exception can be seen.
- **The images stand apart** and do as whoever plays does, so that a crowd parts among them.
- **The nova is its ring,** which harms and throws whoever it passes. What follows is no fan of thirty-six: as many missiles rise as there are foes in reach, up to a limit by level, and each goes to one of them.
- **What one has is read where one's things are:** each slot, its spell, how many go off at once, and each charm on it. It is the first piece of the sheet (DR-740).

Trade-off: a nova with nobody near is only a ring. That is right, as it is let go by hand.

[The ask](architecture/mission-22/beta/asks/2027-01-01-images-that-deceive-and-a-nova-that-hits.md). Adds to: DR-727, DR-733, DR-740. Rows: OR-14387, OR-14388, OR-14389.

### DR-744 · From the hand to the eye, and each frame, has a budget of which half is kept free · 2027-01-01 · active
The owner, 1 January: "We should really put the whole turn under a budget so we have headroom to do the expressive things we care about"; the castle "feels very soupy" beside the basement. The lead's calls, which can be taken back:

- **From the hand to the eye.** What a key does is seen in the next frame that is drawn, and in no case later than 50 ms: one walks, turns, strikes. The view goes with whoever walks, and is never behind them. Whatever is asked with `e`, or chosen
  on a card, is answered within 100 ms, if only by a first sign of it. An ease is for what the page does by itself, never for what a hand does.
- **Each frame,** at 1622 by 1138, in the worst minute there is (level 16 or later, the crowd at its most): on the page's thread 8 ms in the middle and 12 at nine in ten; on the card 8 ms; the rules' tick half of the time between two.
- **Half is for what is new.** An effect comes in with its price in the ledger. Where the sum is over, something is made cheaper first, and nothing that costs next to nothing is taken from the player instead.
- **One command measures all of it,** with the machine to itself, and says which part is over. Its numbers go down by ratchet.
- The story's turn keeps the targets that it has (DR-286).

Trade-off: today the late hall is over it, at 14 to 16 ms on the page's thread, of which the painter has ten. Until that is mended, new effects wait on it, and the ones that are made already come in.

[The ask](architecture/mission-22/beta/asks/2027-01-01-the-whole-turn-under-a-budget.md). Adds to: DR-015, DR-286. Rows: OR-14392, OR-14393.

### DR-745 · Foes come in waves that each ask one thing, with a breath between; and one of them is a captain with a spear, who fights · 2027-01-01 · active
The owner, 1 January: "a really fast/aggressive adversary, who jumps into combat, deals area damage to you and starts doing spear attacks (he backs into defensive posture and throws if you aggress.)"; "more variety in the enemy waves and to
get some proper prep time between them". The lead's calls, which can be taken back:

- **The captain** leaps, thrusts, gives ground, throws, and runs for the spear, by what whoever plays does; each is seen before it comes, and leaves an opening ([the spear, and the waves](design/2027-01-01-the-spear-and-the-waves.md)).
- **Eight waves,** each with a face and a question. No two alike follow one another.
- **A breath of twenty seconds,** later eight: gold comes in, levels are chosen, things are put on and set down, and the hall tells what comes next. Whoever is ready knocks at a door.
- **Levels are chosen in the breath,** and no longer stop the fight, but for the first two.

Trade-off: a breath can take the frenzy out of a run (DR-729). So as many foes come in the same time as before, and the slope is measured again with it.

[The ask](architecture/mission-22/beta/asks/2027-01-01-the-spear-and-the-breath-between-waves.md). Adds to: DR-729, DR-737. Rows: OR-14394, OR-14396.

### DR-746 · The city is furnished from whole plans, by who lives there, and its districts differ by how they build · 2027-01-01 · active
The owner, 1 January, of the branch rooms-city-0101: "it supports what we need to make the cityscape plausible but should hopefully also improve feel broadly if we integrate carefully". The lead's calls, which can be taken back:

- **The branch comes in whole** and by itself, before whatever is built on it.
- **Whole plans are used, and not single props:** a frontage, a recess, a court, a civic hall, turned together with the space that it keeps free.
- **Each district builds in one tradition,** and a stranger's house in it is seen to be a stranger's: river merchants about the market, the coastal poor on the Row, the imperial in the King's Court.
- **The Salt Quay is the first to use it,** then the market basin, then the rooms under the palace.

Trade-off: what Cities has drawn for the quay already is set against these plans piece by piece, and the better one stays.

[The ask](architecture/mission-22/beta/asks/2027-01-01-the-spear-and-the-breath-between-waves.md). Adds to: DR-734, DR-738. Row: OR-14397.

### DR-747 · The king has a menagerie: six small countries without bars, and an aviary one climbs · 2027-01-01 · active
The owner, 1 January: "a menagerie off the palace garden where we can show off all the animals and terrains in little microhabitats". The lead's calls, which can be taken back:

- **Each terrain is a small country** with its own ground, plants, light and weather: wood, sand, snow, ash, shore, and a dark house. Ditch, water, ledge and glass divide them, never bars.
- **Its beasts live there:** each has wants, and the country has a place for each, so that where a beast is depends on the hour, on its keeper and on who is near.
- **Standing still is the way to be approached,** and is how the ranger or the druid is found.
- **It is where our beasts and terrains are judged,** at play's size. It comes after the grove and the quay; the wood and the shore are first.

[The ask](architecture/mission-22/beta/asks/2027-01-01-a-menagerie-off-the-garden.md); [the design](design/2027-01-01-the-kings-menagerie.md). Adds to: DR-736, DR-742. Row: OR-14398.

### DR-748 · Study each figure in the round and count every face · 2027-01-01 · active

The owner, 1 January, asked for a female human, a review of the animals and a place to compare poses and details.
The builder's calls, open to revision under DR-359.

- The two human builds use the same bones, movements and garments. The cut of a garment follows the body.
  Both stay under 500 triangles with head and hair, including the shoulders a cloak can hide.
- Look at the actual mesh, its silhouette through a movement and the face and hands close up.
  The workshop uses its own orthographic camera so joints can be inspected from any angle.
  The arena remains the place to judge the game light, perspective and frame cost.
- Give triangles to the outline first. An elephant has a curling trunk, for example, and pays for it
  with a simpler cross section through the body. Its trunk moves with its head.

[The ask](architecture/mission-22/beta/asks/2027-01-01-figure-studies.md). Adds to DR-697 and DR-714. Row OR-14320.

### DR-749 · Few things finished: each spell has a beginning, a crossing and an end that is seen, and is judged by what it does in play · 2027-01-01 · active
The owner, 1 January, after playing: "in general it still feels underbaked somehow"; the flaming sphere "doesn't seem to catch enemies on fire ... or even deal damage, it just kind of disappears". The lead's calls,
which can be taken back:

- **Nothing new is begun in the hall** until what is there is finished: no ranger, no aura, turret, thorn or great spell. The captain and the waves go on, since who comes on is half of it.
- **Every spell has four beats:** it gathers, it goes, it meets somebody and that shows on them, and it leaves something behind. One that stops with no end is a defect.
- **What a spell does is counted in runs,** not only proved by a spec that calls its rule: of its castings, how many met anybody, how many of those were harmed, fell, or were left burning, held, cold or
  thrown. A table of every spell is printed by one tool, and a floor is held for each.
- **Fire catches.** Whoever a fire of the hall touches and does not fell burns, if their save does not keep it off; the mark in the catalogue that says otherwise is for a fight by turns.
- **The Flaming Sphere is a thing that stays:** a ball as high as one's waist, which goes for the thickest of them for some seconds, rolls over the small and shoves the large, lights whom it touches, leaves a line of
  fire on the stones, and bursts at the end. Whoever saves takes half.
- **One fire is drawn well, and is then every fire:** in a brazier, a torch and a hearth, on a body, on the floor, in the sphere.

[The ask](architecture/mission-22/beta/asks/2027-01-01-still-underbaked.md). Adds to: DR-728, DR-737, DR-739. Rows: OR-14410, OR-14411, OR-14412, OR-14413.

### DR-750 · The nova is one thing: a sphere of force that grows out of whoever lets it go, and what is stacked is stacked on the sphere · 2027-01-01 · active
The owner, 1 January: "Nova really needs to be _one thing_ (radical expanding sphere of energy "spheres" or similar) with different effects you can stack on it". Takes back the second half of DR-743's nova:

- **One sphere,** seen as a sphere with a near side and a far, grows from the caster through everybody and the walls of the room stop it. It harms and throws as its skin passes. No missiles follow it.
- **A level makes it larger and heavier; a charm or a school changes its skin:** fire lights whom it passes, cold slows and then freezes, lightning leaps on from its edge, a second sphere follows the first, it draws
  them in before it goes out, or it stands for a moment as a wall. Each is seen in the sphere itself, and two are seen together.
- **A card says it in one sentence** of that kind: a sphere goes out, and then what its skin does.

[The ask](architecture/mission-22/beta/asks/2027-01-01-still-underbaked.md). Supersedes in part: DR-743. Adds to: DR-741. Row: OR-14414.

### DR-751 · The king's gardens are one walk, composed whole before any part of it is finished · 2027-01-01 · active
The owner, 1 January: "integration with the menagerie, a labyrinth, a statuary etc ... make this a really striking environment". The lead's calls, which can be taken back:

- **The whole stands rough first:** grove, statues, flowers, labyrinth, menagerie and the fountain's court, in plain masses at their true size and height, on one water and under one sun. It is walked and filmed so, and
  moved about until the walk is good. Then each is finished, one at a time.
- **Four great moments,** each prepared by a narrow or a dark place before it: out of the grove's shade to the fountain; round the last yew to the kings; up to the Rose Terrace, from which the labyrinth's figure is seen
  whole before one is lost in it; and out of the labyrinth's far door to the aviary.
- **From each place the next is seen,** and is never told of by a sign: a statue's arm, a fall heard, the top of the aviary over the hedge.
- **It comes before the harbour,** and after the stairs, whose faults are seen here first.

[The ask](architecture/mission-22/beta/asks/2027-01-01-the-gardens-made-striking.md); [the design](design/2027-01-01-the-palace-and-its-gardens.md). Adds to: DR-736, DR-747, DR-738. Rows: OR-14365, OR-14417, OR-14418.

### DR-752 · A life begins in a village that is walked, companions are met there, and one plays whoever's portrait is pressed · 2027-01-01 · active
The owner, 1 January: "starts in a village, you wander the map, you gain companions, you can control them/switch to them by their portraits ... and -- that's sort of it. We just see how well the map can sustain the
actual game". The lead's calls, which can be taken back:

- **The village is Wending Cross.** It is written already, in one world with the city: a green by a brook, a stone bridge, a pump, the Wheatsheaf, a chapel and Cobbet's shop, with players on the green whose wagon is
  chained to a post. Its west road goes over the march to Pentrice and Dun Rierdan, and is walked too.
- **The company stands down the right side,** a portrait for each. A press on one, or its number, and one is that person: the view goes over to them, and the rest follow, or stay where they were told to.
- **Each is somebody in the life,** with their own things, skills and opinions: what one asks or tries is asked and tried by whoever is played. The explorer keeps nothing of it but where each stands.
- **Nothing else is added to the page.** What one then finds missing on the map is what is built next, and is written down as it is found.
- **Whoever one was decides where one begins:** the highborn in Dun Rierdan, most others at Wending Cross.

Trade-off: Dun Rierdan was to be walked first (DR-731). It stays open by its door, and the village comes first because it is small enough to be finished.

[The ask](architecture/mission-22/beta/asks/2027-01-01-a-village-walked-with-companions.md). Adds to: DR-731, DR-693. Rows: OR-14420, OR-14421, OR-14422.

### DR-753 · A walked place is great or it is a part of a great one; each has a budget, and only the one that is stood in is awake · 2027-01-01 · active
The owner, 1 January: "we need more areas as large as the main ones, not these little tiny side rooms"; "overall budgets for spaces and how to bake things"; "the 'deactivated' zones could go half-transparent".
Measured that day: the hall of the tree has some 27,800 squares to walk on, the King's Court 201 and its terrace 80. The lead's calls, which can be taken back:

- **No place of its own under some 4,000 squares.** What is smaller is a room within a greater place, come to without a load. The castle is planned again as five or six great places, and the King's Court is the first.
- **Each place has a budget before it is drawn:** what it weighs to fetch, what is drawn in a frame, how many people, fires and waters are alive in sight, and how soon it stands there when one comes in.
- **What does not move is baked:** light, shade, far walls, leaves and the like are painted into the ground or the stone once. What moves is paid for in the frame, and is where the eye goes.
- **A place sleeps when one leaves it.** Its people stop, its fires and water hold still, and it is drawn from a picture, half clear, until one is over the threshold again. Its neighbour is fetched as one nears the door.
- **The room that is won is kept:** the page's share of a frame is 8 ms (DR-744), and a place that is over it is not finished.

[The ask](architecture/mission-22/beta/asks/2027-01-01-a-village-walked-with-companions.md). Adds to: DR-738, DR-744, DR-736. Rows: OR-14393, OR-14423, OR-14424, OR-14425.

### DR-754 · The same places are seen from behind the shoulder and from the eye, as an experiment · 2027-01-01 · active
The owner, 1 January: "a simple attempt at a 3-d explorer point of view". The lead's calls, which can be taken back:

- **One record, seen by another eye:** the same solids and lights, with no second world made for it. It is tried where the whole place is solid already, and the village is built solid from the start.
- **One key goes into it and out again.** What is found wanting from there is listed: ceilings, far walls, the sky.
- **It is kept if it makes one want to stay,** and is dropped otherwise.

[The ask](architecture/mission-22/beta/asks/2027-01-01-a-village-walked-with-companions.md). Adds to: DR-724, DR-692. Row: OR-14337.

### DR-755 · The castle can be explored first and grows after; the hall of the tree is three rooms · 2027-01-01 · active
The owner, 1 January: "none of this seems _urgent_ and I would like to go ahead and be able to explore it"; "breaking apart the hall of the tree ... it could become three rooms". The lead's calls, which can be taken back:

- **To explore comes first.** A place is opened to be walked as soon as its rough form stands, one after the other, and nothing on the sheet of the castle is waited for.
- **The hall of the tree is three rooms,** each about a third of it: the crystals, the tree, and the far square. A great arch stands between each two, through which the next is seen; only the one that is stood in is awake.
  It is measured before and after.
- **Gardens lie on both sides of the King's Court.** The west has the walk as composed (DR-751). The east is another thing: open, ordered and sunny, for fruit, herbs and bees, and it feeds the kitchens.
- **Beyond the hall three great buildings are sketched, and built later:** a cathedral chapel a little smaller than the hall; the archives, stacks on stacks; and the kitchens, a small city with streets of its own.

Trade-off: the way of goods, which ran on the east, goes round or under the east garden.

[The ask](architecture/mission-22/beta/asks/2027-01-01-gardens-on-both-sides-and-the-hall-in-three.md). Adds to: DR-753, DR-751. Rows: OR-14423, OR-14426, OR-14427.

### DR-756 · One engine: a thing that is drawn is in the record of its place, and every way of seeing it has all that the others have · 2027-01-01 · active
The owner, 1 January: "I could clip through pots and other objects; and I couldn't highlight objects etc (let's make sure we're not building 15 distinct engines if we can!)". Found that day: of a place of solids the record
of its things was let go (ArenaSheets), so that they were drawn and were nothing else. The lead's calls, which can be taken back:

- **The record comes first, and the drawing is made from it.** Each thing has its name, its foot and its height there; by that it stands in one's way, is lit when pointed at, is told of, moved and used, in tiles and in solids alike.
  A drawer may add moss and pegs, and never a pot.
- **A place is not shown to the owner without it:** nobody walks through what stands, and whatever could be used is lit.
- **From one's own eyes it is the same place,** with its people, its loose things and its light on what is pointed at. The wheel goes there: nearer and nearer, and then behind one's own eyes, and out again by the same wheel.
- **No new way of drawing, walking or pointing is begun** where there is one. What an old one lacks is added to it.

[The ask](architecture/mission-22/beta/asks/2027-01-01-one-engine-and-the-village-walked.md). Adds to: DR-692, DR-754, DR-752. Rows: OR-14337, OR-14428.

### DR-757 · A road is walked between the village and the city, through a great forest, over ground that rises and falls · 2027-01-01 · active
The owner, 1 January: "I'd love to be able to travel on a road between the city and the town, maybe through a big forest -- itself probably a good design exercise, roots and some terrain height/biome changes etc".
The lead's calls, which can be taken back:

- **It is one long walk in five countries,** each known by its ground, its trees and its light: the hedged fields that the village's east road goes out by; a beech wood, where the road is sunk between banks and roots cross it; a ravine
  with a brook, and a way over and a way through; pines on the height, and there, between the trunks, the city seen for the first time; and open heath, going down to the King's Road and the gate.
- **The day goes by along it.** One leaves the village in the morning and comes to the gate at dusk: how far one has walked is how late it is. No clock and no map is added.
- **Ground that rises and falls is one thing of the engine,** a height asked for at any place. Feet, eyes, things, shadows and water read it, and a stair is a case of it; it serves the village's rise and the gardens afterwards.
- **It is composed whole and rough first** (DR-751), as a great place with its budget (DR-753); what moves is the near leaf and the water, and the rest is baked. A forest is read by its trunks, its roots and the light between them, and not by how many leaves it has.
- **A few things are met and no more:** one to speak with, one to find off the road, one that is only seen. There is no fight on it that one cannot walk round.

[The ask](architecture/mission-22/beta/asks/2027-01-01-a-road-through-the-forest.md). Adds to: DR-752, DR-753, DR-756. Row: OR-14429.

### DR-758 · A build is one figure, always drawn the same: five places that say when, one thing in each, and its charms upon that thing · 2027-01-01 · active
The owner, 1 January: "It's completely unclear where charms go once they're attached (to the spell? the slot?) -- and how do you tell the slots apart?"; "clear development of your build is the whole thing here"; "Spells should tell you the
effect of putting them in different slots". The lead's calls, which can be taken back:

- **A charm is set in a thing, and stays upon it.** It goes wherever that thing goes. Put in an empty place, a charm makes a thing with a name of its own, as Mirror Images in the aura, which takes charms as a spell does. So there is one rule.
- **A place says when, in plain words:** as you go; every few seconds; always about you; when you are struck; when you let it go. Each has its own spot and its own shape, on every page and at every choice, and none is told by its colour.
- **The same figure is the page of the build and the choice at a level.** What is offered is seen in the place it would take, with what is there now, and the whole build round it.
- **A spell is offered with the places it can go,** three at the most, and says in a few words what it would be in each. Fireball bursts in the thickest of them; or, about you, sets alight whoever strikes you; or, when you are hurt, bursts from you.
  This is worked out from the spell's kind and the place, with the few that matter most made by hand over it. A spell moved to another place keeps its charms.
- **Steps are small, and each is seen.** A level changes one part of one thing: how many, how large, how fast, whether it goes through, parts, bursts, seeks or stays. The part that changes is the part that is drawn.
- **The missile begins as a plain glowing ball that bursts on whoever it meets.** Its shape is read from what it does: going through makes it a lens; faster, longer; heavier, larger; parting, a cleft; a burst, a brighter heart.

Trade-off: a choice of a thing and then of a place is two presses where it was one, so it is made in the breath between waves (DR-745). Fewer things are made to differ in this way at first: fireball, the missile, and four charms.

[The ask](architecture/mission-22/beta/asks/2027-01-01-the-build-is-the-whole-thing.md). Supersedes in part: DR-727. Adds to: DR-726, DR-745, DR-749. Rows: OR-14432, OR-14433, OR-14434.

### DR-759 · What one has and how one fights are one page, and a thing goes into a place as a spell does · 2027-01-01 · active
The owner, 1 January, of the page of the build: "it's very busy"; and then: "it really needs to be on the same page as gear/inventory. You should be able to put certain items into slots (rope could go in primary to grab and throw an opponent; in
area to lasso a big group and hurl them etc)". The lead's calls, which can be taken back:

- **One page.** On one side the five places, a line each; on the other what one has, a line each: spells that stand nowhere, tools, and what is worn. Only the line one is on has words. There is no second page of spells in the hall, and none of the build by itself.
- **A thing goes into a place as a spell does,** by the same press and the same rule, takes charms the same way, and says what it does there. The rope: as you go, it catches the nearest and throws them; every few seconds, it goes round the thickest of them and hurls
  them together; when you are struck, it binds whoever struck.
- **What a thing does in a place comes from what it is:** a line, a vessel, a light, a blade, a board, a cord with a hook. One table by that kind and the place, as for spells; a thing with no kind in it is carried and worn as it was. Nothing is made for one thing alone.
- **Its harm is the rules' own:** a throw, a fall, a fire, a grapple, as they are settled already. A thing that is used up is used up: a flask is spent, and a rope can be cut or burned.
- **What is worn stays worn.** A cloak or a ring has no place to go off from, unless its own power answers to one.
- **First: the rope, the flask of oil and the lantern,** one well made before the next.

Trade-off: things compete with spells for five places, so a place has to be worth giving to a rope at every level, or none will keep it past the third.

[The ask](architecture/mission-22/beta/asks/2027-01-01-the-build-is-the-whole-thing.md). Adds to: DR-727, DR-758. Rows: OR-14432, OR-14435.

### DR-760 · Count the whole dressed human within ~~a thousand triangles~~ 1,200 triangles (DR-762) · 2027-01-01 · active

- Spend the room in a plain outfit on the head, the turn of the hand around a haft, the bend of
  the knee and the sole of the boot. A heavy outfit can keep the simpler hands or shoes.
  Count the clothes and gear with the wearer. The common bare body stays under five hundred.
- Inspect the chest and feet as closely as the face and hands, in motion too.

[The ask](architecture/mission-22/beta/asks/2027-01-01-human-body.md). Adds to DR-748 and DR-770. Row OR-14320.

### DR-761 · Draw the standing adult close to eight heads tall · 2027-01-01 · active

- Measure from the sole to the crown of the skull, leaving hair, boots and headgear out.
  Keep the small differences in the chins of the sitters. Study the figure from the front and side,
  plain and dressed, on a grid of eighths.
- Narrow the adult across the shoulders and through the chest. Keep the stride, the grip and
  the shape of a shield. Other peoples keep their own proportions.

[The ask](architecture/mission-22/beta/asks/2027-01-01-human-proportions.md). Adds to DR-760. Row OR-14320.

### DR-762 · Give the dressed human up to 1,200 triangles · 2027-01-01 · active

- Follow the turn of the shoulder, the gathering at the waist, the weight of the cloth on the hip
  and the instep of the boot. A thumb opposes four fingers that close around a haft.
- Count the whole outfit. Keep simpler parts under heavy gear and keep the existing limits for
  the bare rig and the other peoples.

[The ask](architecture/mission-22/beta/asks/2027-01-01-human-cut.md). Revises DR-760. Row OR-14320.

### DR-763 · Join the thumb to the palm and close the fingers around the haft · 2027-01-01 · active

The human thumb grows from the palm. A hand holding a weapon turns with its socket through the stroke.
The fingers cross the haft, leaving a clear passage for it between palm and fingertips. The guard and pommel
sit outside the hand. Preserve the grip when the load calls for simpler clothing.

[The ask](architecture/mission-22/beta/asks/2027-01-01-grip.md). Adds to DR-762. Row OR-14320.

### DR-764 · Fit facial hair to the moving face · 2027-01-01 · active

Every cut of beard meets the lip, cheek, jaw and throat on the same edges, including their movements
with the measurements. The eyes have a shared rim with their lids. Judge the face in profile, from
under the chin and at the arena's angle as well as beside the painting.

[The ask](architecture/mission-22/beta/asks/2027-01-01-faces.md). Adds to DR-769 and DR-770. Row OR-14320.

### DR-765 · Carry the weapon from the wrist through a stroke · 2027-01-01 · active

The guard winds up from the carrying stance and returns to it. The elbow and forearm guide the
knuckles, with the shaft turning in the same hand. The wrist stays at its joint even between
sampled poses, and the weapon keeps its length.

[The ask](architecture/mission-22/beta/asks/2027-01-01-wrist.md). Adds to DR-763. Row OR-14320.

### DR-766 · Let the far eye meet the field at three quarters · 2027-01-01 · active

At either 45° turn the outline recedes under the brow to the far eye, then comes forward
at the cheek. The brow shares the ridge on both cuts of the head.

[The ask](architecture/mission-22/beta/asks/2027-01-01-orbits.md). Adds to DR-764. Row OR-14320.

### DR-767 · Round the shoulder and fit the clothes to the moving body · 2027-01-01 · active

The collarbone leads into the round of the deltoid. Follow the upper arm, forearm, thigh and calf
through a stride. A shirt under armour meets its edge and the neckline and facings follow the
chest. The dressed figure keeps the same budget.

[The ask](architecture/mission-22/beta/asks/2027-01-01-shoulders.md). Adds to DR-762 and DR-765. Row OR-14320.

### DR-768 · Judge the figures in motion and in profile · 2027-01-01 · active

Turn each figure to see the line of the face, the shoulder and the back. Watch the cloth through
a step, especially the heel coming up under a robe. Judge the animals by their outlines as well
as their colours. Keep the budgets.

[The ask](architecture/mission-22/beta/asks/2027-01-01-figure-review.md). Adds to DR-748 and DR-767. Row OR-14320.

### DR-769 · Study the head beside the sitting and keep its painting id · 2027-01-01 · active

- Keep a likeness by the id of the sitting. A human drawn from it carries the same face, build, colours
  and personal details into the round. A name or a trade alone is no evidence for a particular sitting.
- Judge the profile, the front and the turns between at one scale. Make the measurements visible and
  try them on the shared mesh. A single painting leaves the other views to the sculptor's judgement.
- Spend the extra faces of a likeness only on the figure wearing it.

[The ask](architecture/mission-22/beta/asks/2027-01-01-head-studies.md). Adds to DR-748. Row OR-14320.

### DR-770 · Give a sitting more planes where the face turns · 2027-01-01 · active

- Spend the extra triangles on the rim of the eye, the nose in profile, the meeting of the lips and
  the fold of the ear. The portrait replaces the common head. Keep the common body under five hundred.
- Give temple width, forehead, nose width and lip fullness their own measurements. They cost one more
  pixel per look. The stride of a vertex and the two displacements it can take stay the same.

[The ask](architecture/mission-22/beta/asks/2027-01-01-more-sitters.md). Adds to DR-769. Row OR-14320.

### DR-771 · Whoever is met in a place and whoever speaks from the painting are one person, by one painting's id · 2027-01-01 · active
The owner, 1 January, of the figures modelled from their sittings: "so they could be easily linked to conversation/portrait and hopefully feel continuous". The lead's calls, which can be taken back:

- **A person has one painting, and the world says which.** The page that shows them, the row of the company and the figure on the floor all read that one id, and none has a list of its own.
- **Those who matter in the village are given sitters that are modelled,** before anybody else is: whoever can be won, and whoever has most to say. Others keep the common dress, and nobody is given a likeness by chance.
- **To speak with somebody is a passage and not a cut:** the figure turns to whoever plays, the view comes near on the side that the painting is seen from, and the painting comes up in its place. It goes back the same way.
- **Dress is the same in both,** in colour and in kind.

Trade-off: nine are modelled and the village has ten people, so the casting follows the nine at first.

[The ask](architecture/mission-22/beta/asks/2027-01-01-sitters-who-speak.md). Adds to: DR-756, DR-769. Row: OR-14436.

### DR-772 · A fight can be had in any place that can be walked, and a place is an arena by what its ground does · 2027-01-01 · active
The owner, 1 January: "make sure we're building one engine, that combat is possible anywhere"; "We should design another few arenas because this one is a little tired to me already"; "increase the variety and interest of enemies"; "make sure basically all
wizard combat spells do something here". The lead's calls, which can be taken back:

- **The same fight, in the same place, by the same walk.** No arena is made for fighting only: a place of the world is fought in as it stands, with its doors, water and heights, and is the same place afterwards.
- **Three first, which differ by what their ground does to a fight.** The quay: an edge, and whoever is thrown over it is gone. The gardens' terraces: heights and stairs, which are held or lost. The village green: doors to shut, a trough, a wagon to go round, and
  people to keep alive. The forest's bridge is the fourth, when its road is done.
- **Foes come in by the question they ask,** and each place has its own: the captain with the spear first, who is made already; then one that charges in a line, one that flies over what is laid on the floor, one that raises the fallen, one that hides and seizes, and one that
  many others keep alive. Six well made, before more.
- **Every spell of the wizard's that is for a fight does something,** by its family and its place (DR-758), in the rough and true to its words; whatever does nothing in ten runs is not offered. The great ones are made by hand, a few at a time.
- **A menu for commands, and a designer of scenes in it, are wanted later:** walls, floors and furniture laid by hand, in the same record that every place is made from (DR-756). Whoever plays can reach it, as anything else (DR-234).

Trade-off: places made for walking were not made for a hundred foes, so each is measured before it is opened to a fight.

[The ask](architecture/mission-22/beta/asks/2027-01-01-fights-anywhere-and-a-scene-designer.md). Adds to: DR-745, DR-749, DR-756, DR-758. Rows: OR-14437, OR-14438, OR-14439, OR-14440.

### DR-773 · A signature is a spell of the mage's in that place: it begins as small spheres of Magic Missile, and a great sphere is earned · 2027-01-01 · active
The owner, 1 January: "that nova _looks_ way too powerful now for a starting spell ... I would have preferred tiny energy spheres or something -- but even in that case it should actually be some mage spell in the signature slot"; "on many upgrade
screens we've lost the preview". The lead's calls, which can be taken back:

- **The signature has no spell of its own.** It is a place, and what stands there is a spell by its own name (DR-758). "Nova" and "the Sphere" are no longer names of anything.
- **It begins as Magic Missile, let go all at once:** a few small glowing spheres go out from whoever plays, one to each who is near. A level makes them more, and charms do to them as they do to any missile.
- **The great sphere is what a ball does in that place:** Fireball there goes out from whoever plays as one sphere of fire; cold and lightning have theirs. So it comes when such a spell is had and put there, at its own level of the books and not before.
- **What is seen is as strong as it is.** A spell of the first level is small at the first level. If the first minutes are then too hard, what comes at whoever plays is changed, or how many spheres there are, and never the size of the picture.
- **Every choice shows its change, and it moves.** The same fight as it is and as it would be, played on a loop; one that cannot be shown is a fault, and a spec counts them.

Trade-off: the signature is weaker for some levels than it was this evening, and the slope has to be found again with its bounds untouched.

[The ask](architecture/mission-22/beta/asks/2027-01-01-a-signature-begins-small.md). Supersedes in part: DR-750. Adds to: DR-741, DR-758. Rows: OR-14441, OR-14442.

### DR-774 · A building says how it was built and used, and one waterside street is made first, judged from the board and from the eyes · 2027-01-01 · active
A reviewer's advice, passed on by the owner, 1 January ("Some interesting feedback maybe for the city builder?"). The lead's calls, which can be taken back:

- **One street of Iscoed first:** wet ground that falls to the water, a ditch that drains it, three buildings that belong together, one yard where somebody works, a few things and one person. Nothing of it is used elsewhere until it has been looked at from the board and from the eyes.
- **A house stands where it does for a reason:** its front to the road, its garden behind, its trade by the traffic, its floor above the wet. The reason is kept in the record of the place, so that a house without one is a fault that a spec can find.
- **The silhouette says what it is.** A house is long and low under a ridge; a hall, a granary and a shrine differ in mass. On the board too, a house has a gable.
- **One person is the measure** of doors, steps, furniture and tools: the owner's figure, at the height that DR-761 gives.
- **What differs has a cause:** age, trade, weather. Nothing is varied by chance alone.

Trade-off: it waits behind the build and the fights of tonight, and the forest road's end at the city is made before it.

[The ask](architecture/mission-22/beta/asks/2027-01-01-how-a-place-was-built.md). Adds to: DR-734, DR-746, DR-753, DR-756. Row: OR-14443.

### DR-775 · One blow never fells whoever plays from full health · 2027-01-02 · active
The owner, 1 January: "I'm going down _really_ easily compared to before". The lead's call, which can be taken back:

- **In the hall's fights, a blow that would fell whoever plays, when nothing was lost before it, leaves one point.** The next blow fells as it always did. The harm is told as what was lost.
- **It is for whoever plays alone.** A foe struck hard enough still falls at once.

Of 40 runs by a plain hand 37 ended in a death, and 4 of those were one club of an ogre at the fourth or fifth level, from fifteen points of fifteen: nobody can answer that. By a careful hand there were none, and the count of its deaths has not changed.

Trade-off: it is not the books' rule, and is the hall's alone.

Adds to: DR-772. Row: OR-14444.

### DR-776 · Once every place is taken, a build grows before it changes · 2027-01-02 · active
The owner, 1 January: "clear development of your build is the whole thing here". The lead's calls, from runs played, which can be taken back:

- **Two of the three that a level offers are charms on what there is, and one is a new spell,** from the level at which every place is taken. Before, a level from the eleventh on offered spells alone at most times, and each would have put out the one of the level before.
- **A new spell goes first to where least has been built:** the place whose spell has the fewest charms on it, and of those alike the one that it is made for. Whoever plays can still point it to any other.

Counted in twelve runs: from the eleventh level on, all of the 178 spells offered would have gone to the one place, "when you are struck", whatever stood in it. In six runs after it, 29 of 65 do, and 44 of every hundred things offered are charms, where it had been 29.

It does not last: from about the fifteenth level most charms have no room left, and a level offers spells again.

Trade-off: a great spell offered at the eleventh level may put out the spell of the same place, where nothing has been put upon that.

Adds to: DR-758, DR-773. Row: OR-14445.

### DR-777 · From the fifteenth level every spell has room for one charm more · 2027-01-02 · active
The owner, 1 January: "clear development of your build is the whole thing here"; "It should go at least to 30". The lead asked how a build goes on growing from the fifteenth level to the twentieth; the call, which can be taken back:

- **Every spell has room for a third charm from the fifteenth level,** and by the mastery for a fourth. It was chosen over a charm taken a step deeper, since a second of the same is only more of it (DR-773), while another one is another way to play that has its words and its film already.
- **The room is seen on the page:** beside the full dots of a spell is a ring for each charm that would yet do something there. A spell that nothing more can be put on has none.

Counted in 24 careful runs, before and after: at the fifteenth level 36 of 54 things offered are charms, where it was 19 of 54. From the seventeenth on, half of them are, as before.

Trade-off: most wards take no charm, or two, and most other spells two or three; so from the seventeenth level a build may be full of all that would do anything in it, and no more room would help that. New charms for those kinds would.

Adds to: DR-773, DR-776. Rows: OR-14447, OR-14433.

### DR-778 · What is there is joined before more is made: one village, the same by every way it is played · 2027-01-02 · active
The owner, 2 January, with a review of the whole ("if it helps order our work at all"). Its claims on the code that were acted on were read again on main and hold. The lead's calls, which can be taken back:

- **The order.** First what measures us is made true: the nightly's red, the Atlas census, and a budget of the hall that can fail. Beside that, the mill's wheel at Wending Cross, as the one proof of a thing that is the same in the explorer, the storybook and a save. Then the
  hall late in a run, judged by the frames that come late; then whoever joins, played; then one fight met in a life.
- **No new kinds of foe after the one that charges,** and no new great places, until the wheel, the late hall and a played companion are in. DR-772's other foes keep their places in the line.
- **Three judgments of speed, never one for another:** dearer than it was; within its budget or not; and how many frames come late.
- **What a survival run forgives is the run's own.** That no one blow fells whoever plays from full health (DR-775), and spells cast for nothing, are rules of the hall. A fight met in a life goes by the life's rules, and the two are told apart in the code before the first
  such fight is joined.
- **Old defects are counted apart** from those made and mended within the week.

Trade-off: the hall has fewer new things in it for some days, which is what the owner has asked for most; it is taken because what is joined is played in both.

### DR-779 · One pace on every floor, the pure pieces of the places in two packages, and a recipe drawn out of places made by hand · 2027-01-02 · active
The owner, 2 January: "The rats tail you so closely? I think we need more speed"; "one engine"; "hand-crafting several locations and then abstracting/refactoring them into a _recipe_ for building similar locations with variations". The lead's calls, which can be taken back:

- **Whoever is walked by the hand goes eight squares in a second,** in the hall and on every other floor, by one number of the rules (Pace.foot). On a floor that is walked they run with Shift held, or when sent a long way.
- **The pure pieces go to two packages:** what has a grid, as plans, stops, ways and heights, to `kyr-cartographer`; how a place is made, its ground, its parts and what joins them, to `kyr-world`, which draws nothing and knows nothing of a page.
  What draws stays with the page. Each piece moves when a second place uses it, behind the gate that DR-247 has; nothing is moved in r6.
- **A recipe is drawn out of places, and not written before them.** Two or three of a kind are made by hand; what they share becomes the recipe, and what differs its choices; and the recipe is proved by making those same places again, and then one more that nobody drew.
  Roads are the first kind, for the forest road is already told by its countries, its line and its heights.

[The ask](architecture/mission-22/beta/asks/2027-01-02-single-file.md). Adds to: DR-247, DR-756, DR-757. Rows: OR-14449, OR-14450, OR-14451.

### DR-780 · What is found in the hall is a chest, opened at the end of a round for one thing of three; and most gear does something where it is placed, or by being carried · 2027-01-02 · active
The owner, 2 January: "we need to pick up _both_ XP _and_ 'items' or random boxes ... at the end of a round we get to open the items we found"; "There should be a bonus effect of _most_ gear". The lead's calls, which can be taken back:

- **Two things are picked up:** gold light, which is a level and its charm, at once as now; and chests, which are only counted until the round is over. No thing lies on the floor as its picture.
- **A round ends when its captain falls.** The hall is still, the chests come open one after another, and of each three things are offered and one is kept. Nothing is found out of a chest in the midst of a fight.
- **A chest is a solid,** of the same making as the floors' own chests, and is lit as it is come near to.
- **Each thing says what it does, in one line, before it is chosen:** in which places of the build it goes, and what it does there; or what it does by being carried. One that does neither is not offered.

[The ask](architecture/mission-22/beta/asks/2027-01-02-chests-and-what-gear-does.md). Adds to: DR-758, DR-759. Rows: OR-14452, OR-14453.

### DR-781 · The page of the build is an inventory: things are carried by hand into places, a charmed thing wears its charms wherever it is seen, and all is told in figures · 2027-01-02 · active
The owner, 2 January: "The illegibility and vagueness is the key issue"; "the most important thing here is _reassembly_"; "every instance of that thing should be marked with the charm"; "I'd much rather crunch here". The lead's calls, which can be taken back:

- **Two halves, both of tiles.** On one side the five places and the body, on the other all that one has: spells, tools, gear and charms that were found, each a tile with its picture. A tile is carried by the hand, or by a press and then a press, or by the keys.
- **While a tile is held, every place that would take it is lit,** and over one the figures change there and then, each as it is and as it would be. What would be put out is seen to go. Let go, and it is done; nothing asks whether it was meant, for a tile can be carried back.
- **A charm is put on for good,** and is the one thing that cannot be carried back: so the place says "for good" before it is let go.
- **A charmed thing wears its charms,** each by its own drawn token and never by a dot: on the page, among one's things, on the strip in the fight, and on the cards of a level. It is one drawing, used at each.
- **Figures first:** how often, how many, how much, how far, how long, and the harm of it all in a second; and beside each figure that a charm has changed, the token of that charm. What it did in the last minute stands by what it says it does.

Trade-off: it has more on it than the page that it takes the place of, which was made bare when an earlier one was found busy. Tiles and figures in columns are what keep it quiet, and not the leaving out of what one came to see.

[The ask](architecture/mission-22/beta/asks/2027-01-02-the-page-of-the-build-again.md). Supersedes in part: DR-758, DR-759, DR-777. Adds to: DR-726, DR-780. Rows: OR-14454, OR-14455, OR-14456.

### DR-782 · No file of source or of a guide is over 24 KB, and those that are may only shrink · 2027-01-02 · active
The owner, 2 January: "There should be global limits in lint on source file length". Eslint counts a TypeScript file's lines, its comments left out, and looks at no stylesheet, Kyr or guide. So scripts/file-lengths.ts, a part of check:fast and of every push, counts the bytes of every kind: TypeScript, stylesheets, scripts, Kyr and pages. The 287 files over the limit that day are kept in scripts/file-lengths.json at the size they had; none may pass it, and `--write` lowers the list and never raises it. Left out is what is looked up by name and only added to: this page, the news, the buglist, the record, the feature files and the asks. Eslint's own limits stand.

[The ask](architecture/mission-22/beta/asks/2027-01-02-how-long-a-file-may-be.md). Adds to: DR-521.

### DR-783 · One experience, from the castle to the town, with a fight anywhere and gauntlets that do not end; and one scenery engine, in which a plan makes its own solids · 2027-01-02 · active
The owner, 2 January: "one engine that can go from castle to city to wilderness to town, with combat in any location, but also with several infinite arena gauntlet locations starting with the hall"; and of the hall, "the objects there don't all look right to me". They are not of the same engine: the city, the harbour, the village, the forest and the groves are made in solids, and nine floors of the castle, the hall of the tree among them, are flat pictures, with jars of the hall's own drawing. So one maker lays any floor's plan in solids, its walls, pillars, floors and things, each kind of thing modelled once for every place; the nine floors go over to it, the hall first; and the flat way is then taken out. A fight begins where whoever plays stands, with who they are, and leaves them there. A gauntlet is a place that is walked into from the world. It goes before the page of the build (DR-781) and the chests (DR-780), which stand.

[The ask](architecture/mission-22/beta/asks/2027-01-02-one-experience.md). Adds to: DR-757, DR-772, DR-779. Rows: OR-14353, OR-14449, OR-14457, OR-14458, OR-14459.

### DR-784 · One app: no address of its own for a trial, and every page that is apart is in the lookbook · 2027-01-02 · active
The owner, 2 January: "We should try to have a single engine, not a bunch of separate entrypoints -- there can still be MWEs ofc but ideally they are all registered in a single lookbook/designer notebook environment of some kind? We should just try to improve the app itself, I'm the only consumer and it is fine if we ship something strange for now". So what is built lands in the app and is looked at there, unfinished where it must be; no served copy is given out. web/lookbook/workshop.ts tells every page that is not the game's own and every way straight into a part of it, the lookbook shows them first, and test/small/workshop refuses a page that is not told of there.

[The ask](architecture/mission-22/beta/asks/2027-01-02-one-app-one-lookbook.md). Adds to: DR-240, DR-783. Rows: OR-14463.

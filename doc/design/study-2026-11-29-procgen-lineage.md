# Procgen's lineage: Verdigris, Orsino, and what the rising tide made easy (study)

The owner, 29 November, late: "It might be interesting to look at `~/work/games/verdigris/app/generates/` for an earlier
idea about procgen templates; we could also look back at how Orsino used Deem templates and think about whether there's
things we still want to bring over, or that would be easier now. We could look at the register and see if the rising tide
has made certain things certain."

## Verdigris: generators as a pipeline, balanced by simulation

`app/generates/` holds ten Aura scripts (378 lines):
- identity, faction and moiety;
- archetype and body;
- creature, rare creature and creature set;
- cardset and duel.

Each is a small imperative generator. Its parameters come from the one before it: an identity and a body make a creature;
a body table times a rank makes a card set (attack = 2·rank + power, and so on); two creatures make a duel, played to a
log.

The scripting is weaker than Deem: imperative, if-chains, YAML as strings. What it has that we lack is the shape:
- **Generators compose as a pipeline.** Each names its inputs from the one before.
- **A generated set is checked by simulated play.** The duel is the balance check of the card set.

For the arcana (OR-2531, OR-155), that is the lesson. The minor cards and charms can be generated from tables (a body or
suit times a rank, by a formula), and a headless table game, played many times, says whether a card is too strong.

## Orsino: a whole module from 25 templates and 87 tables

`settings/fantasy/templates.json` is a module generator in Deem:
- a module is one town and five dungeons;
- a town is a hamlet, a deity, a tavern (with 2d4 hirelings), a town hall and shops;
- a dungeon is rooms, closing on a boss room;
- a room has its bias by building type, its narrative, its size, and its chances of an encounter, a riddle, a trap, a
  wonder, a shrine or treasure;
- an encounter is NPCs and monsters within a level budget (`distribute` the budget over roles: tank, support,
  controller, skirmisher);
- loot comes by rank.

Its `*` and `^` keys merge an overlay into the thing generated: a creature's template overlay, a plane's modifiers, a
special room's.

What Kyrie already has: data/generation holds the deep, the town, the wild and the works as Kyr templates (.kyrt), with
tables for creatures, places, treasure, peoples, faith, trade and weather. Since 29 November (lang-9, OR-2155), the
deep's rooms and sites are authored templates filled as values.

**Worth bringing over, now easier:**
1. **Encounters by budget.** A level's danger is budgeted and distributed over roles, not placed by hand. The flagship's
   first dungeon wants "at least two levels of serious resistance, each with a boss", and danger that is genuine
   (AGENTS.md). A budget makes the levels' rise legible and tunable, and the world gate can hold it.
2. **The room grammar of a deep level:** a bias by building type, sequences (approach, guard, heart, boss), special
   rooms and auras. It gives the "progressively deeper" dungeon the rhythm Orsino's had, with the deep's .kyrt rooms
   as its parts.
3. **Creature overlays,** which are OR-158 itself (a skeletal dog is a canid with the skeletal overlay). Orsino's
   overlay merge is the model, and Deem now compiles its own expressions (OR-1745).
4. **Shrines with a deity's blessing** (domain, alignment, blessing as an effect). It is the bones of the bonds work: an
   offering at the shrine and the keeper's temple raised (brief-bonds), the boon under the rules.
5. **Traps** (trigger, punishment, effects, DC) **and wonders** (type, effect, a legendary 2%) **as tables,** where the
   deep's are still hand-listed.
6. **The tavern's hirelings:** the inn as where a companion may be found, generated people with a calling and a price.

**Not to bring:** Orsino's names by language table where Kyrie's Markov names now serve; its module-of-five-dungeons
scale, which compactification rules out (one place, depth within it).

## The rising tide: rows made easy by what landed

| Row | What it asks | Why it is easier now |
|---|---|---|
| OR-158 | Creatures composed at generation | Deem owns its expressions. Orsino's overlay merge is the model. The catalog already resolves 30 compound names (aliases.json). |
| OR-2162 | The Ash's Count written forty times | Stage and the kits library landed (kits-1128). The count is one kit, staged forty times. |
| OR-2134 | A template beside a deep place can't name its rooms | The deep's writers are templates filled as values (lang-9: KyrTemplates.group, ModuleSource.filled). A section can now be "if barrow". |
| OR-155 / OR-2531 | Cards and a collectible game | The forbidden cards are drawn; the arcana builder is briefed. |
| OR-405, OR-421, OR-671, OR-673 | The adventures' Kyr proposals: a Chorus, fates as an ending's conditions, `hold until` | The Mercy direction's macros (lang-8: hygienic, traced) are the home for each. The Chorus is a natural second macro proving case. |
| OR-1960 | What a fresh world still parses | Values-filled templates (lang-9) and lazy placements by default (horizons2) both cut it. Re-measure before more work. |
| OR-2056 | Optional instruments not subtractable | The lookbook's census of the frame can hold the three properties. |

## Recommendation

1. **One builder for the deep, after the arcana and the lookbook:** encounter budgets, the level's room grammar, and
   creature overlays (OR-158), ported from Orsino's tables into Deem and Kyr templates. Held by the world gate's density
   and fairness bands, in the reference game's first dungeon.
2. **The language lane** takes OR-2134 (an if-section on a filled value) and the Chorus as Mercy's second macro.
3. **The kits** take OR-2162 (the Ash's Count as one kit).
4. **The arcana** take Verdigris's lesson: generated cards balanced by simulated tables.

Rows: OR-2532 (the deep's budget and grammar from Orsino) and OR-2533 (a generated set balanced by simulated play).

## Addendum: Verdigris's design, the arcadia music, the Oryx megapack (29 November, later)

**Verdigris's design** (`games/verdigris/design`, 2,468 lines of YAML):
- **archetypes.yml:** its `legendary` archetypes are the major arcana by name (magician, hierophant, emperor, empress,
  hermit, fool, star, moon, sun, world, tower, death, wheel, judgment, fortuna) beside seer, lich, sphinx and oracle.
  The arcana builder should take them as the twenty-two's names and aspects.
- **modifiers.yml:** overlays (`starving`: power +2, toughness −2, agility −1; aspects hunger and decay). That is OR-158's
  model exactly, an overlay of stats and aspects on a base body.
- **microtypes.yml:** abilities as `target`/`condition`/`effect`/`trigger` (zealot: `spot.damage(my.faith + 1)` on the
  closest enemy when its hp ≤ faith). It is close to Effect Kyr's shape, and a reference for Kyr's targeting words.
- **moieties.yml:** named groups by template with fills (`"${region} ${animal} Clan"`), as Deem's templates do.
- **bodies.yml:** bodies with power, toughness, ability rarity counts and aspects, the base of the card set.

**The arcadia music** (`arcadia/packages/game/content/sound`): 28 MP3s of 4–9 MB, with no ID3 tags and Ableton analysis
files beside them (likely the owner's own). They are the owner's own (29 November), whose ruling is procgen first: "let's see how far we can go with procgen music before bloating the startup any further". Nothing recorded is checked in; 200 MB would
also want the image-lane treatment. A first assignment by title, for the owner to rate:

| Track | Moment |
|---|---|
| Eclipsed | the dark opening |
| Daybreak | the release onto the explorable place |
| Exploring the Ruins | the barrow |
| Short Rest | a rest |
| Lounge Lizard | the inn and the card table |
| Empress | the arcana |
| Starfold | the sky's instrument |
| Dreamvault | a wonder |

"how high the moon.mid" is a 1940 standard, still under copyright, and is not used. The Spectrum's own music stays the
AY chip's (the tracker, spectrum2).

**The Oryx megapack** (`arcadia/.../sources/oryx_megapack`, Oryx Design Lab, licence online at
oryxdesignlab.com/license):
- **lofi_1bit_obj.png:** 96×216, 8×8 one-bit object glyphs (weapons, potions, keys, rings, doors, chests, runes), native
  to the Spectrum.
- **tiny_dungeon_items.png:** 256×96, 16×16 colour icons for nearly every item category: books, keys, scrolls, hearts,
  potions, gems, armour, hats, weapons, bows, shields, rings.
- **oryx_8-bit_sounds:** 128 WAVs (attacks, spells, heal, telepathy, teleport, interface, creatures, status).

The repository is public, and the Oryx licence (as commonly granted) allows the assets in a game but not
redistribution as files. So the sheets are not checked in until the owner decides. The ways open:
1. a git-ignored local path the build reads when present, the page falling back to our own glyphs;
2. the owner's confirmation that the licence allows them in a public repository;
3. our own icon-scale glyphs drawn in their spirit, one per item category, 8×8 one-bit (the Spectrum's) and 16×16
   (the painted page's).

The icon language itself (OR-2534) is wanted either way: a glyph per item category, used in the pack, the shops, the
cards and the encyclopedia.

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

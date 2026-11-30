# The start's seam: the country, and the company's own (OR-4543, OR-4544)

perf7-1130, 30 November. Research for splitting a new life's assembly so that the country is made once a seed and
only the company's own part is made per life. No code changed by this document.

## What a built character waits on

Three lives started one after another in one process, on the golden walk's seed (iscoed, warm parse store, load
about 3; `PlayTool.start` and the runner's first frame, Costs stages):

| Life | Start | First frame | world | campaign (installs) |
|---|---|---|---|---|
| human warrior (the first) | 4,228 ms | 4,521 | 1,166 | 2,460 (1,014, 36) |
| human mage (the same seed again) | 3,330 | 3,485 | 858 | 2,207 (971, 36) |
| dwarf cleric (again) | 3,207 | 3,344 | 841 | 2,145 (925, 36) |

The caches a process already keeps (the country drawn, WorldDrawings; the compiled modules, 36 kept) take about 0.9 s
off a second life. What is left is written and installed for the company. A world made ahead (StartSnapshots) restores
the whole session in about 350 ms to the first frame, but only for the life it was made with. Joining a country to a
running game costs about 300 ms (a journey's `expand`, two installs: Frontier). So a country made ahead without a
company, with the company's module installed into it, would put a built character at about 0.7 to 0.9 s. That is
reckoned from those two measures, not measured.

## Where the company crosses into the country

These are the places in `WorldAssembler.built` where what the country holds is written from who comes. Each one is
in a module the country installs, or decides one:

1. **The region module's `company.kyr`** (`RegionWriter.company`): the company's declaration, its size and where it
   starts; its contacts' ties; the approach and a stock opening's lines; and the home town's practitioners. It also
   holds content placed in the country by the start: the undertown under the home town and the outskirts
   (`RegionUndertown.lines(region, home, company.size)`, sized by the company), a room in the home town, the notice of
   its troubles, and its workings. It is written into the region's own module, so its entities are the region's
   (`region__…`) and draw on the region's random identity.
2. **`region.letter` and `region.origin`** are set on the drawn region by `Origins.protagonist` (`RegionLetters.give`),
   and read when the region is written.
3. **The family**, passed to `spread`. The protagonist's own name is put among the names a placement's people may not
   take (`StoryPeople.folk`: `taken`). For a kin origin, the drover's household is of the protagonist's people. So
   names drawn in the scenarios' modules turn on the protagonist's name and race.
4. **Contacts**, for a company with no origin: drawn from the party (`WorldAssembler.contacts`), and read by each
   placement's word (`ScenarioWord.of`, `contacts`).
5. **What the inn's count says** (`RegionHeld.of`): it reads the modules, the start's included, and writes
   `region.told`. Where it says anything, the region module is written again.
6. **The protagonist's name** for a kin origin is the drover household's (`FamilyNames.household`, keyed by the town
   and the name given).
7. **The campaign file** lists the country's modules and then the start's (origin, opening, career, first aims,
   standing, arrival), and the party.

Already apart: the origin, opening, career, first aims, standing and arrival are modules of their own, installed
after the country's (`WorldStart.begun`). The calendar is keyed by the seed alone.

## Why the first step cannot be proved equal as it stands

Moving item 1 out of the region module renames every entity declared there (`region__…` to the new module's
namespace) and moves its draws to another random identity. Items 3 and 4 change the names the scenarios draw. Each
changes the first frame's digest and every golden walk's ids. So "the split equals the whole" holds only after the
whole assembly is itself split the same way, with the moved draws re-keyed by stable identity. The order that keeps
each step provable:

1. Re-key the draws that items 3 and 4 move: names drawn apart from the protagonist's name by a check at the draw,
   not a different input to it. Prove it by digests equal on lives whose name collides with none, and file the
   collisions found.
2. Write item 1's company content as a module of its own, installed with the region's namespace and random identity
   (the way `beyond` imports `region.party`), so its ids and draws are unchanged. Prove it by the first frame's
   digest and the golden walk's equal for each origin on s0 and s4 and for a custom build.
3. Move items 2, 5 and 6 into the company's module, each read through it.
4. Then the cache: the country made ahead once a seed (StartSnapshots, with no company), the company's module
   installed into it at Play. Prove the save and its replay equal to a whole assembly.

## Step 1, first finding (perf8-1130, 30 November)

The protagonist's name taken out of what a placement's people are drawn apart from (`StoryPeople.folk`'s `taken`,
for any origin but kin): the golden walk is unchanged in everything compared. Its 72 step digests, 630 rules fired,
60 turns said (the first frame among them) and 59 screens' marks are identical. So Deem's `taken` only refuses a
name that collides. It does not shift the draws, and the draws are already keyed by identity, not by sequence.

What the name in `taken` buys is a rule about the company: no one in a story is called by the protagonist's own name
(the fresh playtests of 7 November: a dwarf Rangrim met a Rangrim). Kept in the country, it makes the country
depend on the company. Moved, it must become the company module's: where a person of the country shares the
protagonist's name, they are known by another name for this life (an alias the company's module declares). That
needs one decision before code: whether an alias may rename a country's person for one life, or whether the
protagonist's chosen name is refused in creation when the country already holds it.
The second needs no change to the country and is the cheaper one.

Not yet changed in code: dropped alone, the check is lost for the lives whose name collides.

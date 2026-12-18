# What a fight costs (OR-8129)

The owner, 9 December: "Combat is quite trivial so we should make sure things are accurate, and maybe increase the CR
for the existing combats." This note reads what each fight of the reference game (s0) costs a company of the first to
the third level, before and after the reference fights were made SRD-faithful. The reference company is the one who
plays and Lambert, the companion waiting on the ledge above the barrow (a first-level warrior), raised together.

## How it is read

`bun scripts/fight-budget.ts [--callings warrior,thief,mage] [--levels 1,2,3] [--trials 12]` starts s0 with the
oubliette's opening. For each calling and level it raises the company (Advancement.train) and fights each band to its
end, 12 seeded trials a band. Both sides use the game's own tactics, and the fight is set up as the game sets one up
(NoviceFights, Environment.encounter, NoviceMeeting). Per band it gives:

- the reckoning said before the fight (DangerSense);
- the median rounds, and the median hits the company took;
- the median share of the company's hit points lost;
- in how many trials anyone fell, and in how many the company won.

The bands are the oubliette's race rats and Captain Morrow, the woods' wolves of the hollow and the old boar, and the
barrow's three levels. The DMG's budget is the yardstick: a fight at the company's level costs about a quarter of what
it has for the day. Below, "trivial" means a band that costs under a tenth.

## Before

The measure on main, 24 December. Each cell is the median share lost by the company of each calling and Lambert at
the first level.

| fight | warrior | thief | mage |
| --- | --- | --- | --- |
| oubliette: the race rats (two rats of 2 hit points) | 0% (1 round) | 0% | 0% |
| oubliette: Captain Morrow | 45% | 27% | 74% |
| woods: the wolves of the hollow (two wolves of 6 and 7) | 0% (1 round) | 9% | 0% |
| woods: the old boar (10 hit points) | 0% (1 round) | 9% | 0% |
| barrow 1: the rats (five) | 7% | 9% | 11% |
| barrow 1: the bats (four) | 0% | 0% | 11% |
| barrow 1: the beetles (three, wary) | 0% | 0% | 5% |
| barrow 1: the dead of the mound (three) | 10% | 23% | 58% |
| barrow 1: the robbers' captain (the level's boss) | 41% | 59% | 100% |

Each depth and level, the median over its bands and callings, with the trivial bands counted:

| level | oubliette | woods | barrow 1 | barrow 2 | barrow 3 |
| --- | --- | --- | --- | --- | --- |
| 1 | 27% (3 of 6 trivial) | 0% (6 of 6) | 11% (11 of 24) | 26% (6 of 36) | 100% |
| 2 | 0% (4 of 6) | 0% (6 of 6) | 7% (15 of 24) | 11% (16 of 36) | 23% |
| 3 | 0% (4 of 6) | 0% (6 of 6) | 5% (18 of 24) | 7% (23 of 36) | 9% |

The woods were nothing: a wolf of 6 hit points dies to one blow of a warrior's. The barrow's first level was mostly
beasts that ran at the first loss (rats and bats of a hit point or two, beetles the size of a hand). The bestiary's
numbers were Orsino's, not the SRD's. The fidelity census graded rat, wolf, beetle and zombie as failing structure and
resolution: hit points, armour, the chance to hit, damage and saves.

## What changed (part 1, combat-a-1224)

The woods' fights now use the SRD's own stat blocks, each a breed of the catalog's kind that passes the fidelity census
in structure and resolution (CreatureFidelity.row). They are placed by hand, as rat/midden and boar/wild already were
(data/catalog/variations.json, data/sources/srd35/concordance.json):

- **wolf/grey**, the SRD wolf (new): 13 hit points, AC 14, a bite at +3 for 1d6+1, saves +5/+5/+1. Trip is omitted.
  It is the wolves of the hollow (data/generation/town/uneasy.kyrt).
- **boar/wild**, the SRD boar (existing): 25 hit points. It is now the old boar of the woods
  (data/generation/town/woods.kyrt).

Two more breeds are named but not yet placed: **beetle/fire**, the SRD giant fire beetle (4 hit points, AC 16, a bite
at +1 for 2d4), and **zombie/mound**, the SRD human commoner zombie (16 hit points, one slam a turn at +2 for 1d6+1,
damage reduction 5/slashing). The scene dialect now reads a breed before its kind (`two midden rats` lowers to
`Species rat. Variant midden.`: packages/kyr-lang/src/scene-cast.ts). The new kinds are measured into
data/catalog/challenge.json (`bin/kyrie bestiary challenge`).

## After part 1

Each cell is the median share lost at the first level.

| fight | warrior | thief | mage |
| --- | --- | --- | --- |
| woods: the wolves of the hollow (two SRD wolves) | 10% (5 rounds) | 50% | 21% |
| woods: the old boar (the SRD boar) | 0% (4 rounds) | 32% | 11% |

| level | oubliette | woods | barrow 1 | barrow 2 | barrow 3 |
| --- | --- | --- | --- | --- | --- |
| 1 | 27% (3 of 6 trivial) | 21% (1 of 6) | 11% (11 of 24) | 26% (6 of 36) | 100% |
| 2 | 0% (4 of 6) | 7% (6 of 6) | 7% (15 of 24) | 11% (16 of 36) | 23% |
| 3 | 0% (4 of 6) | 2% (6 of 6) | 5% (18 of 24) | 7% (23 of 36) | 9% |

## Part 2, tried on combat-1224 and held back

The barrow's first level was tried with three dire rats (rat/midden) for five rats, two fire beetles placed territorial
and two mound zombies. The oubliette's race rats were tried as `two midden rats`. On that branch the first level cost a
median 16% at the first level, against 11% before, with 9 of 24 bands under a tenth. Six of the nine were the
phylactery and the bats. A fragment of the barrow's first band (32 trials a band) gave these mean shares lost, for two
warriors and then for a warrior and a thief:

| band | before | tried |
| --- | --- | --- |
| the rats | 14%, 17% | 18%, 22% |
| the beetles | 8%, 10% | 13%, 22% |
| the dead of the mound | 16%, 35% | 15%, 47% (the thief's dagger turned by the dead's reduction) |

It moved 16 of CI's world walks: the gold's leads below, two loops, the first hours, the economy, and the reads and
repetition censuses. The oubliette is being rewritten as a situation (OR-8322), and its fights are recast there. The
barrow's first level comes in a later round, with each moved walk studied and the censuses mended rather than raised.

## Reading it

- **The woods now cost something.** At the first level the woods cost a median 21% a fight, where they had cost
  nothing. The barrow's first level is still at 11%, with half its bands under a tenth, until part 2. The bosses
  (Morrow, the robbers' captain, Old Pendle) stay grave or deadly, and say so before they are joined.
- **The warrior's company is the outlier.** Two warriors in mail face the SRD's numbers with ease: wolves at +3 need a
  15 against them. That is the SRD's arithmetic, not a bestiary error. The thief's and the mage's companies pay the
  budget or more.
- **Past the first level the fights fall away again.** At the second and third levels, the barrow's halls cost a
  median 11% and 7%, with 16 and 23 bands of 36 trivial. The restless dead run on for 8 to 21 rounds at no cost. The
  halls' kinds (spirit, banshee, wisp, the bone hounds, the ghouls) are still Orsino's, and the census fails them.
  This is a later row, once part 2 has landed.

## The trade-offs and calls

- **Breeds, not the base kinds.** The base wolf, rat, beetle and zombie are drawn into dens across every country. Moving
  them would move the world gate everywhere at once, so the SRD's blocks are breeds placed by hand in the reference
  game, as the proof slices before them were. Promoting a breed to its kind's base is a later row, once its envelope is
  measured.
- **Counts by the fragment's budget (part 2).** Three fire beetles beat a warrior and thief pair in 13 of 48 trials,
  and three mound zombies in 29. Two of each come near a quarter for the strong pair, so part 2's counts follow the
  budget rather than the old numbers. The robbers (three human thieves) were never trivial, and stay as they are.

## Part 2 (combat-1226)

The barrow's first level, its halls' ghouls, the old workings' first levels and the oubliette's race rats were tried
by the SRD's breeds on 26 December, the counts set by the DMG's encounter levels, and held back on CI's reading of the
world walks (OR-10327); the audit and its numbers are combat-audit-2026-12-26.md, and the quantity gate now holds what
the reference bands cost (scripts/quantity/budget.ts).

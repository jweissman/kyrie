# The reference slice's fights against the SRD (OR-8129)

The owner, 9 December: "Combat is quite trivial so we should make sure things are accurate, and maybe increase the CR
for the existing combats." The round's close (asks/2026-12-26-close-r4.md) names OR-8129 one of BRIEF §11.4's three
criteria for played quality. This audit continues the fight budget's note (fight-budget.md: the woods by the SRD,
combat-a-1224) through the first dungeons. For each fight of the reference slice it gives the stat block against its
Revised 3.5 SRD source, what the engine's creature data made of it, and what the fights come to: as the fight budget
measures them, and as the walks fight them.

## How it was read

- **The stat blocks.** CreatureFidelity (src/cli/srd-creature-fidelity.ts, the SRD fidelity census) reads each kind
  against its SRD block (data/sources/srd35/monsters.json, by the concordance) field by field. The fields: Hit Dice,
  armour class (Westernesse's is 21 less the SRD's), the routine, each blow's chance against SRD AC 15, its damage,
  defences and saves. A kind is faithful when it passes in structure and resolution.
- **The fight budget.** scripts/fight-budget.ts starts s0 with the oubliette. A company of each calling with Lambert,
  the first dungeon's hire, fights each band to its end by the game's own tactics, 24 seeded trials a band. It reads
  the median share of the company's hit points lost. The DMG's yardstick: a fight at the company's level costs about a
  quarter of what it has for the day. Under a tenth is trivial.
- **The walks.** Lives walked by the page's leads (HonestPlayer, 250 steps) on s0 and s4, as a warrior and as a mage,
  with and without the oubliette, and the careful player's first three expeditions on each. Every fight an act began
  was caught as it was made and fought again 100 times from where everyone stood (ForecastCalibration, the forecast's
  own instrument; a scratch harness beside scripts/forecast-calibration.ts). It reads how often the company won,
  how often one of the company was down at a win's end, and how often the one who plays fell.

## The stat blocks

The slice's kinds of beast and monster, as the data had them on main (26 December) and as this change leaves them.
`grows` is Orsino's: no SRD Hit Dice taken, hit points that grow with a level. A cell shows ours → the SRD's, or ✓.

| kind | SRD source | Hit Dice | AC | to hit | damage | saves | faithful |
| --- | --- | --- | --- | --- | --- | --- | --- |
| rat | Rat (CR 1/8) | grows → 1/4d8 | 10 → 7 | 40% → 50% | 1d3 → 1d3-4 | -1/+1/+1 → +2/+4/+1 | no |
| rat/midden | Dire Rat (CR 1/3) | ✓ | ✓ | ✓ | ✓ | ✓ | yes |
| wolf | Wolf (CR 1) | grows → 2d8+4 | 12 → 7 | 35% → 45% | 1d6 → 1d6+1 | +2/-1/+1 → +5/+5/+1 | no |
| wolf/grey | Wolf (CR 1) | ✓ | ✓ | ✓ | ✓ | ✓ | yes |
| boar | Boar (CR 2) | grows → 3d8+12 | 7 → 5 | 60% → 50% | 1d8+4 → 1d8+3 | +1/+3/+3 → +6/+3/+2 | no |
| boar/wild | Boar (CR 2) | ✓ | ✓ | ✓ | ✓ | ✓ | yes |
| bear | Black Bear (CR 2) | grows → 3d8+6 | 9 → 8 | 45% → 60%/60%/35% | 1d4 → 1d4+4/1d4+4/1d6+2 | +0/+2/+3 → +5/+4/+2 | no |
| beetle | Giant Fire Beetle (CR 1/3) | grows → 1d8 | 10 → 5 | 30% → 35% | 1d6 → 2d4 | -1/-1/-1 → +2/+0/+0 | no |
| beetle/fire | Giant Fire Beetle (CR 1/3) | ✓ | ✓ | ✓ | ✓ | ✓ | yes |
| zombie | Human Commoner Zombie (CR 1/2) | grows → 2d12+3 | ✓ | 50% → 40% | 1d4+2 → 1d6+1 | +2/+1/+1 → +0/-1/+3 | no |
| zombie/mound | Human Commoner Zombie (CR 1/2) | ✓ | ✓ | ✓ | ✓ | ✓ | yes |
| ghoul | Ghoul (CR 1) | grows → 2d12 | 9 → 7 | 45% → 40%/30%/30% | 1d4+1 → 1d6+1/1d3/1d3 | +1/+2/+1 → +0/+2/+5 | no |
| ghoul/barrow | Ghoul (CR 1) | ✓ | ✓ | ✓ | ✓ | ✓ | yes |
| bat | Bat (CR 1/10) | grows → 1/4d8 | 12 → 5 | (no SRD attack) | (none) | -2/-1/-1 → +2/+4/+2 | no |
| spider/great/cave | Medium Monstrous Spider (CR 1) | grows → 2d8+2 | 8 → 7 | 45% → 50% | 1d6+1 → 1d6 | +5/+1/+2 → +4/+3/+0 | no |
| hound/skeletal | Wolf Skeleton (CR 1) | grows → 2d12 | 8 → 6 | 55% → 40% | 1d6+3 → 1d6+1 | ✓ | no |
| hound/cave | Riding Dog (CR 1) | grows → 2d8+4 | 9 → 5 | ✓ | 1d6 → 1d6+3 | +0/+2/+1 → +5/+5/+1 | no |
| wraith | Wraith (CR 5) | grows → 5d12 | 8 → 6 | 50% → 55% | ✓ | -1/+3/+3 → +1/+4/+6 | no |
| spirit, wisp, banshee, revenant, slump, hollow_stalker, mephit, automaton, the jewel and mud elementals | none | | | | | | n/a |

The faithful breeds were already in the catalog (data/catalog/variations.json; srd-b-1224 made them exact under the
SRD's arithmetic). wolf/grey and boar/wild were placed in the woods by part 1 (combat-a-1224). The others were named
and never placed. The people of the slice (the robbers and their captain, the goblins and their chief, the gnolls,
Morrow and his riders) are statted by ancestry and calling, as the Player's Handbook makes them. They are outside a
bestiary audit. The bosses (Morrow, the robbers' captain, Old Pendle, the king under the mound) are reckoned grave or
deadly and say so before they are joined.

**The discrepancy at the root.** Every base kind of the slice is Orsino's: hit points that grow with a level, Orsino's
armour and its rolled scores. Against the SRD, that made the rat a tenth of a dire rat, the beetle a hand-sized thing
of two or three hit points, and the zombie a 1d4 clawer of eight. The SRD's blocks exist as breeds. Promoting a breed
to its kind's base moves every country at once (fight-budget.md's call), so the slice's own tables name the breeds.

## What was tried, and held back (OR-10327)

This was the change tried on combat-1226. Measured locally it read as below. CI's own run (50383632932) then read 44
specs red across 13 of 16 suites, because the barrow's and the mine's tables are the first dungeon of every country
that draws them. The owner wanted r4 closed the same day, so the placement was held back whole, as OR-10327. What
landed is the audit and the two instruments that hold it (below). The first walk read, the contested opening, moves
as a fight met by the SRD's numbers should: the dire rats' bites leave the lead hurt, so Wenna speaks to Morrow in
her place ("Wenna tries it").

- **The oubliette's race rats** are two midden rats, the SRD's dire rats (1d8+1, AC 15, a bite at +4 for 1d4). They
  are still a bout: a life that loses comes round (data/openings/oubliette/opening.scene).
- **The barrow's first level** (data/generation/deep/barrow.json):
  - its rats are three dire rats, territorial, where there had been five rats of 2 hit points that ran at the first
    loss;
  - its beetles are three giant fire beetles (1d8, AC 16, 2d4 at +1), territorial: mindless vermin do not lose heart;
  - its dead are two SRD zombies (2d12+3, a slam at +2 for 1d6+1, damage reduction 5/slashing).
- **The barrow's second level:** the ghouls are two SRD ghouls (ghoul/barrow: 2d12, a bite and two claws, the bite
  and claws paralysing), where three Orsino ghouls of 1d4 had been.
- **The old workings** (data/generation/deep/deep.json):
  - three dire rats for four rats;
  - one SRD wolf for two Orsino wolves;
  - two SRD ghouls on the second level for three Orsino ghouls.

  Two SRD wolves at the adit's mouth were tried first. They felled a first-level mage three times in four when they fell
  on her (Ilse, 4 hit points, and Lambert). The DMG's budget for a company of two at the first level is one CR 1
  creature, and the adit's mouth is the first room of the first dungeon: the first fight must be survivable.

Counts follow the DMG's encounter levels, not the old numbers. A company of two first-level characters meets an
average fight at about EL 1. Three dire rats (CR 1/3), three fire beetles (CR 1/3), two zombies (CR 1/2), one wolf
(CR 1) and the old boar (CR 2, a hard fight, warned) all sit there or a step above. Two ghouls (CR 1, paralysing) on
the second level are hard for the first level and average for the second, as a deeper level should be.

## What the fights came to, as tried

### The fight budget (s0, the first level, 24 trials a band)

The median share of the company's hit points lost: before → after.

| band | warrior | thief | mage |
| --- | --- | --- | --- |
| oubliette: the race rats | 0% → 7% | 0% → 9% | 0% → 0% |
| woods: the wolves of the hollow (unchanged) | 10% | 32% | 16% |
| woods: the old boar (unchanged) | 7% | 36% | 21% |
| barrow 1: the rats | 3% → 10% | 9% → 14% | 11% → 47% |
| barrow 1: the beetles | 0% → 0% | 0% → 9% | 5% → 21% |
| barrow 1: the bats (unchanged; OR-10320) | 0% | 0% | 11% |
| barrow 2: the ghouls | 14% → 10% | 45% → 41% | 100% → 32% |

Over the oubliette, the woods and the barrow's first two levels at the first level (72 bands):

- trivial bands, those under a tenth: 22 → 19 (31% → 26%; the quantity gate's 12 trials a band read 24%);
- the median cost: 16% → 18%;
- by calling: the warrior 10% → 10%, the thief 32% → 36%, the mage 21% → 21%.

The barrow's first level alone: a median of 11% → 17%, its trivial bands 11 → 8 of 24. The seeded layout of s0's
barrow moved with the tables: the dead of the mound are no longer placed on s0's first level, and the grave-robbers
(three human thieves) are, at 17% to 73%. Three Orsino ghouls had cost the mage's company everything (100%); two SRD
ghouls cost it a third. The warrior's company stays at a tenth: two warriors in mail meet the SRD's numbers with ease (OR-10326).

### The walks

Every fight the walks began, before (84 fights over 33 bands) and after (69 fights over 34 bands), each fought again
100 times from where everyone stood:

| | before | after |
| --- | --- | --- |
| mean chance the company won | 98% | 99% |
| mean chance the one who plays fell | 3% | 3% |
| mean chance one of the company was down at a win | 5% | 4% |
| fights won under 90% of the time | 3 | 1 |
| fights downing one of the company one time in ten or more | 9 | 10 |

The new SRD bands as walked:

| band | foes | won | down at a win | the lead fell |
| --- | --- | --- | --- | --- |
| the race rats | rat/midden ×2, 5 hp | 99% | 0% | 0% |
| the barrow's back-stone | beetle/fire ×3, 4 hp | 100% | 4% | 1% |
| the halls' newcomers | ghoul/barrow ×2, 13 hp | 98% | 8% | 2% |
| the adit's mouth | wolf/grey, 13 hp | 99% | 9% | 9% |
| the adit's stope | rat/midden ×3, 5 hp | 100% | 3% | 3% |

The adit's mouth was won 99% of the time before too, against two Orsino wolves of 6 and 7 hit points. Now one in ten
of its fights downs one of the company, and the lead fell in 9%. The first fights of test/first-fights all leave a
trace: on s4 both players' first fight at the adit's mouth now draws blood.

**The walks' outcome distribution hardly moves, and that is a finding of its own.** The page's player fights only what
the page reckons fair and goes round the rest. On s4, with two SRD wolves at the adit's mouth, the gold-follower went
to the woods' boar first. The walks therefore measure the forecast's choosing more than the fights. A measure of the
walks' outcomes held as a band would hold the forecast, not the danger (OR-10324). The quantity gate holds the fight
budget instead (below).

## How it is held

- **test/small/slice-stat-blocks** (push lane, half a second). It reads from the data alone every kind the slice
  fields at its first fights: the oubliette's race rats, the woods' wolves and old boar, and the dwellers and elites of
  the first two levels of both first dungeons. Each must pass its SRD block in structure and resolution, or be owed by
  a row. A faithful kind gone wrong fails it, and so does an owed kind made faithful but left on the list.
- **The quantity gate's budget group** (scripts/quantity/budget.ts, `bun run quantity -- --only budget`, about a
  minute, in the nightly's quantity job). It runs the fight budget at the first level, 12 trials a band, over the
  oubliette, the woods and the barrow's first two levels.
  - `trivial`, the share of bands under a tenth: a ratchet that may only fall, read 29% on the data as it stands (24%
    with the placement tried).
  - `costs`, the median share lost: a band of 15% to 60%, read 21% (the warrior 10%, the thief 32%, the mage 26%).

The data's own base kinds in the slice (rat, beetle, zombie, ghoul, the workings' wolf) are owed in
test/small/slice-stat-blocks by OR-10327.

## What is left (filed)

- **OR-10327** the placement tried here, each moved walk to be read and mended, one place at a time;
- **OR-10320** the bats, no fight by the SRD or by Orsino;
- **OR-10321** the workings' cave spiders and cave hounds, the halls' bone hounds, the wraith and the mephits;
- **OR-10322** the woods' old bear of the crag and the young boar after the old one;
- **OR-10323** the composed levels' base kinds, which want the breeds promoted world-wide;
- **OR-10324** the walks' fights chosen by their forecast;
- **OR-10325** the halls' Orsino undead;
- **OR-10326** the warrior's company in mail.

These stay as they were: OR-9343, a device broken for experience alone, which is still s0's first walked fight; and
OR-9341, a Second Wind back every fight.

## The trade-offs and calls

- **Breeds in the slice's tables, not new base kinds.** This is the same call as part 1. The world gate's walks over
  other countries move only where those tables are drawn (the barrow and the mine are the first dungeons of many
  countries). The composed levels and the dens keep Orsino's base kinds until OR-10323.
- **Fewer, stronger foes.** Three dire rats for five rats and two zombies for three: the counts are set by the
  encounter level, since an SRD-faithful band at the old counts is a boss on the first level.
- **The first room survivable.** One wolf at the mine's mouth, not two: a first-level mage with Lambert met two and
  fell three times in four.
- **No measure of the walks' outcomes.** It would hold the forecast's choosing. The budget measures the fights.

## r5 · The millrace alone

The two race rats now use the midden breed. Both the objective and the warning
give their size. The fight is still a bout. The first dungeon tables are unchanged.

| World gate | Reference bands costing under 10% | Oubliette alone | Median cost across all bands |
| --- | ---: | ---: | ---: |
| Main, job 156626036888 | 29% | 50% | 21% |
| Millrace, job 156725553701 | 26% | 17% | 21% |

The calling medians stayed at 10% for warriors, 32% for thieves and 26% for mages.
The gate samples each fight with a hire. The first-hour walk instead meets the
rats with Aled. On s0, Odo fell from 5 HP to 1 and Aled from 16 to 12. Gold led
the mage to the shrine and then back out without the bed, repeatedly (OR-10347).
After the fix Odo asked Samwise for the pallet and reached the stair on move
12. Both runs kept the same combat and route limits. The gate now holds 26%.
The result leaves the barrow's first level at 46% under a tenth and its second
at 17%. OR-8129 remains open.

I reviewed the 70 captures in run 50790371468 at 1280 and 390, including the
millrace fight, escape and collecting the heap through More. Geometry and
contrast checks passed, with no missed frames.

After the lodging and arrival fixes, full branch CI 50793707908 and world gate
50793712706 passed together. Job 156750116790 repeated the 26% result and
the 21% median, including the 17% reading in the oubliette.

### The passage-grave in isolation (r5, OR-10327)

The millrace result above is the control. The forecourt and passage-grave
changes remain off main. All readings use the same limits.

| Trial | Evidence | What changed |
| --- | --- | --- |
| Three territorial fire beetles and two mound zombies | CI 50796833224 and the paired world reading | Trivial fights fell to 24%, but the swarm median reached nine rounds against a ceiling of three. |
| Hawise's recorded choices, each change separately | 50798859016, job 156767535886 | Searching the forecourt on move 29 provoked the territorial beetles. Move 30 could no longer draw from the robbers' camp. With the zombies alone Hawise still reached moves 124, 125, 235, 246 and 251. |
| Keep the beetles wary | 50800806357, job 156774166272 | On nine focused checks, the beetle change alone passed eight and lost the start. Both changes together passed five. The monk's route moved and coin reached 553 against 315. The zombies alone passed all nine. |
| Two mound zombies alone | CI 50803741297 and quantity 50803746390, job 156784126045 | The full walks found 64 empty turns against 62. Wren's first checksum moved. The mage fell on expedition five. Trivial bands rose from 26% to 28% overall and from 46% to 50% on the first level. The median cost held at 21% and swarms at three rounds. |

The forecourt interruption is a change of behaviour on search. The empty
turns and the mage's loss persist with that change removed. A new replay
checksum alone cannot clear the latter trial. Follow the mage's fifth trip
and compare the first-level bands by room before retuning the grave.

### The mage at the cavern (r5, OR-10354)

On 73597fb0a, job 156885458088 played the same s0 mage with Lambert. Each
first-level cost uses twelve trials. The percentages are median hit points lost
against the dead of the mound alone. The last column counts all first-level
encounters below a tenth across the three callings.

| Passage-grave | Warrior | Thief | Mage | Mage victories | Below a tenth |
| --- | ---: | ---: | ---: | ---: | ---: |
| Three original zombies | 10% | 23% | 58% | 9/12 | 11/24 |
| Two mound zombies | 10% | 9% | 26% | 9/12 | 12/24 |
| Three mound zombies | 10% | 18% | 100% | 1/12 | 11/24 |

With three mound zombies the mage fell on trip four. With two, the extra
trivial encounter was the thief's. The mage reached the third depth on trip
five. Job 156888402027 shows the mouther arriving from the pool on watch 320.
The company still had 8/8 and 22/25 hit points. A second listen spent the next
watch. The mouther used psychic damage, acid and a final blow against Lambert.

The careful player recreated the decision context each turn. Replacing its
arrival record lost the memory of the room before the mouther came. The branch test
passes a new wrapper each time, as the walk does. Keep both experimental
bands off main. The cost and the mage's ability to survive are separate checks.

### Arrival memory on a fresh decision (OR-10354)

With the existing encounters, hosted quantity run 50835041579 passed. All
three callings survived their five trips. The mage returned with 62, 64,
41, 37 and 39 coins. The median fifth haul was 50 across the expedition
seeds. Easy bands stayed at the ceiling of 26%.

In the separate two-zombie trial (job 156892410607) the mage returned with
62, 55, 42, 45 and 38 coins. Maximum depths were 0, 0, 1, 1 and 0.
Remembering arrivals changed the route. That walk never repeated the
third-depth encounter, so it cannot establish that the mage survives it.

The seven-trip control in test/worth-saving-for found a regression in the
same batch (job 156910082098). With a veteran and without one the company
fought six times after the hire. The pile reached 582 against 315. Keep
the player change on its experimental branch pending a comparison. The
five-trip world gate alone could not detect this.

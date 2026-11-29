# Anchors: a quest-giver, an institution, the deep as the place to return to (29 November)

The owner, 29 November, evening, after playing:

> "It still feels woolly and unfocused. I found myself craving some kind of normal RPG elements once I had enough
> money to buy things — not sure what this really 'means' but some kind of reliable quest-giver in town, some kind of
> institutions you can get involved with, a clearer idea of where you can go exploring indefinitely."

This note says what is built for it and why. It revises one standing ruling. AGENTS.md's starting world says the first
town's jobs are uncovered by investigation and not handed out. Now a town has a **reliable quest-giver**: it is the
floor, never the ceiling. Investigation still uncovers the better and stranger hooks (the shrine's bell, the uneasy
ring, the brothers' letter).

## Words

- **The deep** is a *structure*: found, then returned to, level by level. It is never called "exploration".
- **Exploration** (the owner's word) is an open region within a hex, with an encounter table and an action point a
  day. It is one of the ways a structure is found. Nothing here touches it.

## 1. The quest-giver: the tally-board

Every first town that has a deep under it or beside it gets a **tally-board**. In the reference town it hangs in
Trader 2's house, where "whoever comes out of the woods comes here first". Trader 2 keeps it, because she already hears
everything said of the woods. Elsewhere it hangs where the innkeeper stands. The board is the keeper's, not a thing to
look at: asking them what work there is always answers. There is always a posted job, or the standing bounty. The
reference opening's "Work?" now says so: "Hiring on pays coppers. The tally-board pays better, and all of it is under
the woods." The first sentence is the standing builder's. It had said "Nobody in Oakhythe pays for work".

- **Jobs are drawn**, never placed: a repertoire of kinds (data/generation/town/notice.kyrt's tally groups, written by
  src/world/town-tally.ts), drawn in order by the town's key and filled with the deep's own levels, rooms and bands.
  - The kinds: a band put down or driven off, the Company's mark chalked at a depth, the ledge's lamp lit (the ledge
    lit from then on), a lost tally-hand's stick found, and the warden of the bottom.
  - The order: three on the first level, each a different kind; two on the second; one on the third; then the warden.
  - What varies today is the kind, the room, the band and the pay. Varying the words by the town's cares is wanted
    (OR-4041).
- **Each job connects forward:**
  - into the deep: every job is somewhere in it, a level further on than the last;
  - into the Company: every job paid is a deed the Company records;
  - to a person met again: the lost tally-hand's kin, the keeper who pays.
- **Rewards the economy feels:** 6 to 12 coin on the first level, 20 to 30 on the second, 40 to 60 on the third, 150
  for the warden. Measured against the store's dearer shelf (30 to 100) and Trader 2's chest (100 to 2,500).
- **Never empty:** once the drawn jobs are done, the **standing bounty** stays. The Company pays for each band of the
  deep put down, by its depth.
- **A station gates it** (data/rules/station.kyr, the standing builder's): taking a job asks the town's may query, its
  rank (`jobTier`) and its station.
  - The heroic jobs (a band, a mark chalked deep, the warden) and the standing bounty are not a commoner's
    (`not lowly`).
  - The ledge's lamp is a servant's errand, beneath a house (`not genteel`).
  - The lost tally-hand's stick is anyone's.
  - The Company takes a commoner, who rises no further than tally-hand.
- **Facts only:** the keeper says what the job is, where it is and what it pays (one or two sentences: the page
  economy's ruling).

## 2. The institution: the Company

One institution built deep before three shallow: **the Company**, the town's delvers, named by the town's draw (the
Company of the Stones, the Lantern Company, the Ropewardens…).

- **A way in:** a fee (10 coin), or the shrine-keeper's word for one she is warm to (a vouching).
- **Ranks earned by deeds the world records:**
  - `rankIn(group, institution)` and `deedsFor(group, institution)` are measures of the world (data/rules/bonds.kyr),
    not flags of prose.
  - Rank 1, tally-hand: joined.
  - Rank 2, delver: three deeds, and the first level reached.
  - Rank 3, warden: six deeds, and the third level reached.
- **Privileges:**
  - rank 1: a bed in the Company's loft (`keepsRoom`, slept in free), a coin off every ware at the store (`grateful`),
    and the members' jobs;
  - rank 2: the delvers' jobs;
  - rank 3: the warden's job, and the standing bounty paid double.
  - The old hand's lesson and a delver to go down with are wanted (OR-4042); a second institution too (OR-4043).
- **Duties:** a delver is called on when a party of the Company is overdue below. A duty left past its time is a
  shirking the Company records: no members' job is posted until it is made good.

## 3. The deep as the place to return to

- **Unmistakable from the town:** the keeper names it at the first "Work?", in every job, and in the Company's talk.
- **Its depth reads as progress:** the Company's tally keeps the deepest level the company has reached
  (`{t}_deepest`, a measure set by rules as each level is entered). Asked, the keeper says what the old hands say lies
  below it.
- **The farm:** the first level's newcomers (DeepTime) and the standing bounty make the deep's first level the obvious
  place to fight again and be paid for it.

## 4. Money with something to buy toward

The Company's fee, the old hand's lesson, the dearer shelf and the chest, named by the Company's members ("plate at the
store, a hundred coin: the wardens wear it"). A horse, and a share in something, wait for a hex that needs them.

## 5. The Spectrum's foe card

Four cells by four and a half where it was four by three (OR-3301): the plate is cut to a taller box, and a standing
creature keeps its head and feet. Looked at in the fight's frames at 1280, 1024, 820 and 390.

## Proof

- Fragment pins (test/small/tally-board, a Tiny world on the bonds, services and belongings horizon):
  - the quest-giver is never empty;
  - rank is a world fact;
  - the way in, by fee or by vouching;
  - the duty and its shirking.
- Job variety over twenty draws: a pure draw.
- The deep named from the town: in the drawn country's source (test/small/reference-start).
- The foe card's box at four sizes (test/features/interface/spectrum-foe-card).
- A headless walk on s0: a level-1 warrior with money in hand finds the quest-giver, takes three jobs in a row, joins,
  rises a rank and is pointed at the deep (CI's suite).

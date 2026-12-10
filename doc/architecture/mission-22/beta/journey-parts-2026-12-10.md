# The journey's cost measured apart (OR-8443), 10 December

The owner asked (asks/2026-12-13-contact-sheets-review-journey.md) for the simulation's economy to be measured apart
from the player's leg: elementary transactions on a microsecond scale, a pure and local evaluation, an inexpensive
authoritative commit. This is what the instruments show, and the targets they hold.

The instruments:

- `bun scripts/performance/journey-parts.ts [--methods]` prints every table below.
- The nightly's quality step (`scripts/quality/journey-timings.ts`) holds eight of the numbers by ratchet:
  `legMove`, `legRules`, `legSchedule`, `legWorld`, `legDerived`, `headless`, `move` and `commitment`.
- A leg is taken apart by `scripts/performance/journey-ledger.ts`. It charges each method its own time, and a method
  called inside another is charged to itself, so the parts add up to the leg. `test/small/journey-ledger` holds that.

The numbers are from one machine (WSL, load about 3). They varied by up to 1.5 times across three runs. The local
baseline is the lowest run. CI's baseline is taken from a night (`--update --from=<run id>`).

## 1. The golden walk's legs, by the owner's five parts

There are 23 legs (`Travel.step` whole), with a median of 17 to 21 ms. The figures below are each part's mean over
the middle half of the legs.

| Part | ms a leg | share | target |
|---|---|---|---|
| 1. The move and its transaction: the act grounded, departed and arrived, its changes, the checkpoint, 42 commits | 1.5 | 6% | 0.1 |
| 2. The rules it wakes (`CampaignTick.rules`, 6.8 passes a leg, about one a watch) | 7.5 to 8.5 | 31% | 1 |
| 3. Scheduling and interruption: the way still open, the company's condition, foes, halts | 0.8 | 3% | 0.1 |
| 4. Other world processes: the people's plans (16 a leg), a watch begun and settled, progress, the country drawn | 3.2 | 13% | 0.5 |
| 5. Derived reads and the player-facing: the projection (26 refreshes a leg), perceptions, the attention, the way's rows, the telling | 8.3 to 9.9 | 35% | 3 |
| The glue: the session and the journey, no part named | 2.4 to 2.8 | 10% | |

The leg the gate measured (OR-8432, budget 5 ms) is mostly the world's own work: parts 2 and 4 together are about 11
ms. The player-facing part alone (part 5, with the glue) is about 12 ms. Its largest pieces are the attention where
the company comes (3 ms), perceptions settled (2.5 ms), the projection (2.5 ms) and the way's rows (2.3 ms).

## 2. The elementary move, against the warm world

The world as the walk ends holds 31,222 facts, 1,614 of them `at`, and 1,345 rules.

| Operation | median | target |
|---|---|---|
| The company's place written (`at` retracted and asserted, one `World.apply`) | 32 µs | 5 |
| The act's journey reckoned (`Journey.of`) | 375 µs before, 1.2 µs now | |
| The company departed and arrived (`Journey.depart`, `Journey.arrived`) | 37 to 39 µs | 5 |
| The act's own changes made (`HostTransitions.apply`) | 41 to 62 µs | |
| The act grounded for its id (`Campaign.action`) | 22 to 38 µs | |

`Journey.of` had walked every one of the module's 12,000 entities for each of the act's bindings to find its way. It
now reads the module's entity index, and the leg's move part fell from 1.9 to 1.5 ms.

The rest of the move's tens of microseconds is one cost: **a world copies the whole map of a relation the first time a
fork writes it** (`World.named`). Moving one party copies all 1,614 places of `at`.

## 3. The move against the world's size

| facts added | `at` grown | another relation grown (`treatable`) |
|---|---|---|
| 0 | 33 µs | 32 µs |
| 3,000 | 67 µs | 33 µs |
| 30,000 | 633 µs | 67 µs |
| 300,000 | 3.9 ms | 53 µs |

The move scales with the size of the relation it writes, not with the world's size. A world of many placed things
(parties, armies, institutions) pays for all of them on every move: about 2 µs for each 100 things placed.

## 4. A headless party

Here the company is advanced by the campaign alone: `Campaign.execute` of each way's act, with no session, frame,
attention or telling. It ran 40 legs between the well and Holgar's shop.

| Part | ms a leg (the middle half) |
|---|---|
| The move | 1.8 to 2.0 |
| The rules | 6.3 to 10 |
| Scheduling | 0.5 to 0.7 |
| The world's processes | 3.0 to 4.5 |
| Derived reads (the projection, perceptions, the receipt's consequences) | 4.0 to 6.0 |
| The glue (execute's own: the event's copies, checkpoints) | 1.5 to 2.5 |

The median is 15 to 24 ms, the same as the player's leg. An autonomous party can already be advanced without the
interaction machinery, but that saves it almost nothing: a leg's cost is the campaign's act, its watches and its
derived reads. The target is 1 ms.

## 5. Many journey commitments at once

N parties were placed on the walk's ways and each moved one leg.

| N | each in its own transaction | all in one transaction | the rules' pass after (before) |
|---|---|---|---|
| 1 | 26 µs | 26 µs | 0.6 ms (0.4) |
| 100 | 49 µs | 5.9 µs | 0.5 ms (0.6) |
| 1,000 | 112 µs | 2.8 µs | 0.5 ms (0.5) |
| 10,000 | 448 µs | 3.6 µs | 0.9 ms (0.6) |

- **Batched,** a commitment costs 3 to 7 µs, flat in N. The target is 1 µs.
- **One at a time,** each pays the copy of `at` again, which grows with N.
- **The rules are not woken** by parties they do not read (`RuleWakes`): unrelated machinery is not run.

The bench's parties are bare facts. A party the world's rules read (an actor with plans) would wake its own rules, and
that is not measured here.

## What follows

- **OR-8432 redefined.** "A journey leg under 5 ms" was a composite. It stays the player's turn measure (leg and
  leg95). The simulation's economy is held by the five parts and the three elementary readings, each with its target
  above.
- **OR-8437.** A write copies one relation's whole map; the move should be flat in the world's size (the first lever:
  2 to 3 times on every move, and the condition for many parties).
- **OR-8438.** The rules a watch wakes are about 1.2 ms a watch; this is the headless leg's largest part. The lever
  is the wakes' own precision, and one pass for a leg's watches where nothing between them is read (OR-8432's note).

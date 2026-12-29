# Mission 22-beta: what closes it

**Written 28 December 2026** round the loop, on the owner's word ([DR-508](../../../DECISIONS.md)), its readings taken
again on the 29th, when a life had begun in a village for a day ([DR-510](../../../DECISIONS.md)). Beta is not
closed on a calendar day. It is closed when the readings below are met, all of one revision of main, or when this page
says plainly which are not and the owner takes that as enough. r5 was closed that day without it ([its
retro](retro-2026-12-29.md), DR-588). The first draft, of 26 December, asked whether a sprint
had ended; this one asks whether a player gets round.

## The bar

**Enter a world, find a dungeon, come home, use the town, set out again for something of one's own choosing**, wherever
the life begins. Three ways of reading it, each harder than the one before:

| Read by | What must hold | On 29 December | Row |
|---|---|---|---|
| The page alone, its lit row pressed each time (nightly, `scripts/census/loop.ts`) | Nine lives in ten go down a second time, and none is led nowhere, in the site's four countries and four others | Holds: 16 lives of 16, in 22 presses at the middle (32 the day before, 70 in the town). From home to going down again is six or seven, where it was 13 | OR-13280, OR-13283 |
| A scripted reader who turns each new place's pages and speaks to everybody met once (the same census) | All eight lives go down a second time within 100 presses, and home costs eight | Holds but for home: 8 of 8, in 62 presses at the middle (73 the day before), the longest 78. But from home to going down again is 31 presses at the middle (21 to 52), and 31 in 100 only turn a page | OR-13281, OR-13283, OR-13284, OR-13285 |
| A blind player with the page and no help | Three plays in a row go down, come home, use the town and set out again by their own choosing, and pass the [rubric](../../../cold-play/rubric.md) above 60 | Of the first 17: down 11, home 7, a service 3, down again 2. Of those since the village all went down and came home, and failed two to five basics; one more passed at 66, by a player who had seen the builders' rules, and is not counted | OR-9867 |

The opening is held to the owner's five numbers as well, in presses from the first page (DR-510):

| To | At most | Led by the page | Looking about |
|---|---|---|---|
| Somebody hired | 10 | 2 | 8 |
| A dungeon | 20 | 3 | 9 |
| A fight | 30 | 5 | 14 |
| A reward worth going on for | 50 | 9 | 22 |
| A load too heavy to carry | 70 | 12 | 24 |

These are the middle of sixteen lives led and eight that look about (On demand 52490762015, 29 December). Four of the
sixteen begin in other countries than the village's: they come to each later, kite's warrior to a fight in 64, and none
of them carries a load too heavy in the time read.

What stands between the first reading and the third is no longer how far a player gets. All three who played the village
got round or nearly, and each would go on; what failed them is the page's word: somebody said to be what they are not, a
row that does not do as it says, a thing done and not told. So the order of work is those, one rule at a time.

## The seven conditions, read by it

[BRIEF.md](BRIEF.md) §11's conditions stand. Three answers are kept apart (DR-467): what the structure proves, what was
measured, and what independent play has shown. No person has accepted any condition, and none is said to have.

| Condition | What it asks of the loop | Now |
|---|---|---|
| 1. Defects | None at P0 or P1 on the way round | None is live that a blind play named. **Not read as met** until a whole nightly of main is green: the last, of 29 December, was red in 27 tests, most of them mended since |
| 2. Trust | The page's word is kept: the gold goes somewhere, an aim says how it ended | Structure holds; the last blind plays each found a breach (OR-13384 to OR-13388 mended and live; the third play's on their way) |
| 3. Speed | An act, a turn and a leg quick enough that the town is not tedious | **Not met.** See below |
| 4. Played quality | A blind player gets round and would go again | **Not met** |
| 5. Authors | A story is reached from the loop and told of at home | Holds in structure; each adventure's way there and home is walked as it comes in (DR-480) |
| 6. Another setting | Tethys begins, plays, is kept and taken up again with none of the first setting's canon | Holds |
| 7. Independent acceptance | Blind plays judged by how far round they came as well as passed or failed | **Not met** |

Condition 4 also asks that conversation and combat be distinctly stronger than alpha. No instrument reads either.

## Speed

Read from nightly 52478282678 of main, 29 December, headless unless another place is named, with the night before's
beside it. A runner's speed varies.

| Measure | Target | Read | The night before | |
|---|---|---|---|---|
| A prepared world, to its first way ahead, headless | 1.5 s | not read again | 1.06 s | met |
| A new life to its first frame | 1 s | 3.1 s | 4.5 s | unmet |
| A new life to its first act | 1.5 s | 3.3 s; 4.2 pressed at once | 4.6 s; 5.7 | unmet |
| A decision, median | 15 ms | 17 ms | 20 ms | unmet |
| A turn with no journey, median | 30 ms | 73 ms; p95 159 | 87 ms; p95 226 | unmet |
| One leg of a journey, median | 5 ms | 14 ms | 15 ms | unmet |

What is drawn before a new life is a village and its deepworks now, the town later (DR-510), and the start fell with it.
The site hands a new life a country made ahead, so what a player waits for first is the prepared world, not the drawn
one. A drawn start under a second is not reached by trimming: the turn's profile is flat (OR-12624), and only work done
once and kept changes it (OR-7850).

**One act in one place is slower than when r5 opened** (29 December, two builds timed by turns): an hour's waiting takes
about two fifths more, and a start with the files the site ships about a third more, for a world that holds 70% more.
The night's walk had changed with the world and did not show it (OR-13589).

A turn is read with every fight it foresees played beforehand. A reader's pause of two seconds a page takes 100 ms off
the p95 and nothing off the median (450 ms to 349, and 120 to 116, on the owner's machine under load, 29 December):
only six of the walk's 52 turns with no journey play a trial fight at all.

## What gamma takes over, and why

**Carried because beta did not meet it.** These come first.

- Speed: the start (OR-7850), a world drawn in the page (OR-10800), the way into a country (OR-10801), a journey's leg
  (OR-10802).
- Blind play: three runs in a row above 60 (OR-9867).
- The second outing: a thing seen on one, earned, and used on the next (OR-11670); and a giver who answers what was
  done at the ruin (OR-12078). In the last reading 69 lives in a hundred could buy something new at their second
  return, and 75 are asked.
- The platform's debt: 21 files on the player's side still read the campaign itself (OR-10785); the clients do not all
  speak one runtime contract (OR-8471); the page groups some rows by itself (OR-8714); and the terminal's fight reads
  the battle, not the rows every client is given (OR-2801).

**Held back so that beta's order stood.**

- Rehearsal, exercise, roles, and a company that learns (DR-431; OR-11600 to OR-11610, OR-7955). They grow from the
  fight there is, so the fight had to be good first.
- A lens for the surroundings, attention and contemplation (DR-432; OR-11635 to OR-11639).
- Two rooms joined by one proposal (OR-11006), then whether `kyr-world` is a package (DR-437). Only one caller would
  have used the boundary in beta. One country opened as two rooms is done (OR-11960).
- Virtues in five colours stay in the laboratory (DR-438; OR-11941 to OR-11944). The first ring of five was read there
  (OR-11940).
- A change with a name of its own (OR-11271), if two stories repeat one.
- One or two helpers stay on the maturity path throughout (DR-439).

Gamma's own purpose, creative expansion, is in [its commission](../gamma/COMMISSION.md). DR-467 asks for three answers
at this close: whether three blind runs clear the bar, whether a consequence is recognised over two outings, and which
speeds the deployed build meets. Today the first two are no, and the third is the table above.

## What was tried and let go

- **One opening for every life.** The oubliette is kept for the perk that means it. Other lives begin at their origin
  (DR-376).
- **Leaving out adventures that did not work.** The owner wants every adventure installed, and it was withdrawn.
- **Coordinates written by authors.** A place now says what it is within, and which ways join it (DR-426).
- **The count of pages with an aim, as a goal.** It is only an instrument. The engine makes up no aim (DR-470).
- **A package cut for the world in beta** (DR-437).
- **The experiments that never landed.** They were not better than what was there (DR-349).

## To finish this page

1. Done, 28 December: the loop's measure, kept by ratchet.
2. Done, 29 December: coming home, the town's page and the talk.
3. Done once, 28 and 29 December: the careful reader, the impatient presser and a second outing, blind, on the deployed
   village. None passed. Each is played again once what it named is live.
4. Read one whole nightly of main with main still. `bun scripts/health/last-night.ts <nightly> <push run>` takes it in,
   and `bun scripts/planning-instruments.ts exit --write` says each condition by it.
5. Write the three readings and the seven verdicts again from those alone.

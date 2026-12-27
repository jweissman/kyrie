# Mission 22-beta: the close

**A draft, written 26 December 2026** on main at 5512079211. It is finished on the 30th. Where it says *to be read on
the last revision*, the figure comes from the last whole nightly of main and the last blind runs, all of one revision.
`bun scripts/health/last-night.ts <nightly> <push run>` takes those runs in, and
`bun scripts/planning-instruments.ts exit --write` then says each condition by them. The conditions are
[BRIEF.md](BRIEF.md) §11's. The sprint is [sprint-2026-12-28-beta.md](sprint-2026-12-28-beta.md).

## What is said at the close

**The sprint is closed. Mission 22-beta is not called closed.** Two conditions hold (5 and 6). Two hold more narrowly
than they are worded (1 and 2). Three are not met (3, 4 and 7).

The sprint set its own rule. Beta closes when three blind runs in a row pass and score above 60, with conditions 1 and
3 met or said plainly to be unmet (OR-9867). On version 3 of the [rubric](../../../cold-play/rubric.md), 21 runs have
been played, and none has passed.

If three runs in a row pass before the 30th, this section and conditions 4 and 7 are written again. Runs played by the
close: *to be read on the last revision*.

## The seven conditions

Three answers are kept apart (DR-467): what the structure proves, what was measured, and what independent play has
shown. No person has accepted any condition, and none is said to have.

| Condition | Structure | Measured | Independent play | At the draft |
|---|---|---|---|---|
| 1. Defects | No P0 or P1 is live among the 340 rows declared. | Two of the closed P1 rows, OR-7614 and OR-1138, have a proving spec that failed on main's last browser run. | The last two blind runs met 2 and 9 basic failures. All they filed at P0 or P1 is closed. | Holds for known rows only |
| 2. Trust | A command that fails at any phase changes nothing (test/command-faults, test/command-atomicity). The clients agree on focus and on what they decide. The gold and the kept walks are followed from two seeds. | The Atlas census finds no colour without a ground in the first act. It does not read later acts. | Both last runs failed on trust: an aim that ended with no word, and gold that circled. The rows filed for both are closed. Neither run has been played again. | Holds in structure; not yet shown in play |
| 3. Speed | Each budget has a reading. | Three targets are met of twelve. See below. | A world drawn in the page took about 6 s to appear. | **Not met** |
| 4. Played quality | One scripted warrior on one seed trades, descends, retreats, recovers, sells and descends again. | The world gate read 39 of its 48 numbers in band. | 0 of 21 runs passed. | **Not met** |
| 5. Authors | The oubliette is its script alone. Mercy's forms have 134 uses. Deem's output was sampled and judged once, over fifty settlements. | A timed favour was written in Tethys with no native file changed (OR-11669). | Not asked. | Holds. The corpus review covers 27 works; there are 63 adventures |
| 6. Another setting | Tethys begins, plays, is kept and is taken up again with none of the first setting's canon. | No import goes the wrong way between layers, and no leak is known. | Not asked. | Holds. Its debt is named below |
| 7. Independent acceptance | Blind runs are kept, and what they find is filed. | 135 rows filed, 128 closed. | 0 of 21 runs passed. | The brief's words are met: blind runs are repeated, and what they find becomes tests. The bar set for them, three passes above 60, is **not met** |

Condition 4 also asks that conversation and combat be distinctly stronger than alpha, and that the world gesture beyond
its valley. No instrument reads either. One conversation was judged by play and by reading aloud (OR-149). No
comparison with alpha was made.

Beside the gate for condition 1 stand 53 live P1 rows of the same slice. They are wanted, not broken.

## Speed

The readings are from nightly 51989231327, at 79405209ad, on 26 December, but where another is named. A runner's speed
varies. The browser's two failing figures are already corrected for it.

| Measure | Target | At the draft | | At the close |
|---|---|---|---|---|
| A press acknowledged in the browser, p95 | 100 ms | 22 ms at 1280, 20 at 390 | met | *to be read on the last revision* |
| A prepared world, to its first frame | 1.5 s | 0.17 s | met | *to be read on the last revision* |
| An ordinary act settled, p95, at 1280 | 300 ms | 320 as read; inside the bound once corrected | met | *to be read on the last revision* |
| An ordinary act settled, p95, at 390 | 300 ms | 322 | unmet | *to be read on the last revision* |
| The first press on a prepared world | 1.5 s | 1.66 s | unmet | *to be read on the last revision* |
| A world drawn in the page | 1.5 s | 5.3 to 5.6 s | unmet | *to be read on the last revision* |
| Coming back to a local file | 1.5 s | 8.1 to 8.3 s (nightly 51919295452, a slow runner) | unmet | *to be read on the last revision* |
| A new life to its first frame, headless | 1 s | 3.72 s | unmet | *to be read on the last revision* |
| A new life to its first act, headless | 1.5 s | 3.87 s; 4.84 pressed at once | unmet | *to be read on the last revision* |
| A decision, median | 15 ms | 21 ms | unmet | *to be read on the last revision* |
| A turn with no journey, median | 30 ms | 89 ms; p95 280 | unmet | *to be read on the last revision* |
| One leg of a journey, median | 5 ms | 21 ms | unmet | *to be read on the last revision* |

The turn is slower than it was: its kept p95 is 119 ms, and the last reading is 280.

## What independent play has shown

- **Version 3, the rendered page:** 21 runs, 21 failed. One basic failure fails a run, and a failed run has no score.
  For five of them the judge said what they would have scored: 46, 46, 52, 54 and 55.
- **Version 2, the terminal without a page:** 27 rounds, from 29 to 48, the median 39. They are of older builds, and
  they are not evidence for the page.
- **The last careful reader** (26 December, at 79405209ad) met its two failures within its first 50 presses. It gave
  clarity 6 of 10 and its wish to go on 7. It met no fight, and it never came back from an expedition.
- **The last impatient presser** met nine basic failures. The first was gold that circled.
- **The owner's last verdict** is of 29 November: fun 2 of 10, and no fifth expedition.
- **The last three runs at the close:** *to be read on the last revision*.

## What main's checks say

- Each push runs the push lane: 2,157 of 2,948 spec files. It is green.
- The whole suite, the gates and the browser specs run at night. All thirty scheduled nights from 27 November to 26
  December ended red, each with at least one job failing.
- At the last reading the world gate had nine numbers out of band. Among them: 12 of 20 lives that wander do not come
  to the first dungeon in their first hour, and one led life of three met no fight at the places made for fighting.
- The last whole nightly before the close: *to be read on the last revision*.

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

1. Read one whole nightly of main, with main still while it runs. Its page must reach main.
2. Play the careful reader and the impatient presser again on the deployed build of that revision.
3. Fill the blanks from those alone. Then read the seven verdicts again, and change any that moved.

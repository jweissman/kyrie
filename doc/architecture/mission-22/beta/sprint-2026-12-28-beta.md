# Sprint of 23 – 30 December: beta closed out

Opened 23 December by the clock (dated the 28th as it was written: [calendar.md](../../calendar.md)) by the lead, on
the owner's word ("fill up a sprint, get several workstreams going, do our best to close out beta cleanly"; DR-374). It
closes on **30 December** whatever its state, with its close-out below. `scripts/support status` counts its rows.

## What closes beta

BRIEF.md §11 has seven conditions. Three hold (2, trust; 5, authorial leverage; 6, a portable platform). This sprint is
the other four, and nothing else:

| Condition | What is short of it at the open |
|---|---|
| 1. No P0, and no P1 that blocks trust or play, in the first fifteen minutes | six rows: four of speed and the start, the adventures no led life enters, the iPad's hang |
| 3. Responsive play, each budget measured and an unmet one said to be | an act settles in time on a usual runner and not on a slow one; a world not made ahead takes 6 s against 1.5 |
| 4. Played quality | no blind run above 60 of 100; conversation has moved least since alpha |
| 7. Independent acceptance | the last ten blind runs all failed; none played since 26 December |

**Beta closes** when 1 and 3 are met or say honestly what is unmet and why, and three blind runs in a row pass and score
above 60 (OR-9867; `scripts/health/exit.ts`). If the 30th comes and they have not, the close-out says so, and beta is not
called closed.

## The rules

- **Fixed intake.** A row is here because an unmet condition waits on it. Anything else is filed.
- **Done means landed,** on main with its proving spec.
- **Helpers build on branches of their own; the lead alone lands** (DR-352), in batches where several are ready.
- **A failed blind run is mended by the cause its failures share** (DR-353), and the same run is played again.

## The rows

| Row | Condition | Stream | Acceptance | State |
|---|---|---|---|---|
| OR-7614 | 1, 3 | speed | An ordinary act's settled p95 under 300 ms at both sizes, asserted on CI | met: 214 to 268 ms over three browser runs at two sizes, scaled to the usual runner, asserted by test/input-answered-browser |
| OR-5350 | 1, 3 | speed | The first and second ways of a new life each settle under 300 ms at both sizes | met: the slowest of the first three ways 236 to 270 ms, asserted there |
| OR-23 | 1, 3 | speed | From Play to a first frame with no machinery between, for a life made as for one at once | met; the wait that is left is OR-10800 |
| OR-1138 | 1, 3 | speed | The two largest parts of a world drawn in the page cut; what is left said against 1.5 s | met: the world drawn in the page about 5.8 s, from 6.5; a world made ahead answers a first press inside 1.5 s; what is left is OR-10800 |
| OR-9665 | 1 | the lead | The engine's held heap under a budget, or its largest holders named | closed (25 Dec): its holders named, none a leak; holding less on a small device is OR-11314 |
| OR-8125 | 1 | adventures | A life that follows the page enters an adventure by its second or third expedition, on three seeds | building (enter-1228): twelve led lives of twelve enter one within a hundred moves there; not landed |
| OR-149 | 4 | conversation | One excellent conversation in the first town, by play and by reading aloud | met: closed 28 December clause by clause, played on s0, a1 and talirawe; what the blind runs say of it next is theirs |
| OR-9867 | 4, 7 | blind play | Three runs in a row pass on version 3, each above 60 | open |
| The 16 P0 and P1 defects no stream held (of 23 live) | 1, 4 | defects 10, speed 4, ways 2 | Each played first, then mended with its spec or closed as gone with the spec that says so | three P0 or P1 live on main of the supported hour: OR-9660, OR-9665, OR-8125. OR-5320 and OR-4881 left the count by being split (OR-10801, OR-10802), not by being met |
| OR-10895 | 1, 4 | the lead | A new life begins at its origin, clear in its first five minutes; the oubliette for the perk that means it | landed: a new life begins on the way into its town; the oubliette is for the perk that means it |
| OR-8633, OR-9686, OR-1977 in part | 4 | the lead | The hero's page (DR-377): one component in creation's last page and the Book, looked at in both sizes | landed (DR-377): OR-8633 closed; OR-9686's sheet and company of three, and the owner's eye on OR-1977, left |
| OR-9660 | 1 | the lead, with the owner's record | The hang's boundary read from the owner's iPad, and mended there | closed for now on the owner's word (25 Dec), who looks again later; opened again if it comes back |

Whatever a blind run finds at P0 or P1 comes in as a row of the blind-play stream, named here.

**Landed beside them:** Explore as a draw into the unknown (OR-8560); a fight's threshold of two rows, its page turned
across (OR-10899, DR-378); whoever plays is "you" in everything told and on every row (OR-10936, OR-10997, DR-383).
A second set the same day: the aside answers over a fight's report (OR-11070, OR-11071, DR-389); what is read back from
the parse store is what was made (OR-11010); painted sitters in conversations, and Westernesse as a programme, from the
title page and on the set at Tethys; the floors below the makers' works drawn by shape (OR-10951, OR-10952); a heavy blow
that is gathered and can be answered, and a fight easily won told in a line (OR-3304, DR-386).

**The next:** the content push (DR-395): what a led life meets is read first, spells answer what is asked (OR-11101),
the deep has an aim for whoever goes down (OR-11099), and what stands on the way is multiplied from tables (OR-11103);
and the adventures distilled into story bricks, written as scenes (DR-396, OR-11104, of DR-344's OR-9211).

**Held:** the five colours as an economy (OR-7715), fatigue as a budget (OR-8737), a shape drawn by Deem (OR-10896), a fight in active time (OR-10930);
the architecture no unmet condition waits on (OR-10602, OR-10785, OR-2801, OR-8714, the planner's building);
the Atlas's remainders (OR-10743, OR-10745, OR-10747); the first hex's ideas (DR-372).

## What the blind runs of 28 December found

Two runs on version 3, world talirawe, main c44f3b41e, both failed: the careful reader at a desk
([v3-8](cold/results/2026-12-28-careful-reader-v3-8/judge.md); would have scored 46) and the impatient presser on a phone
([v3-4](cold/results/2026-12-28-impatient-presser-v3-4/judge.md)). Mended by the cause their failures share, then the
same two runs are played again:

| Cause | Runs | Stream | State |
|---|---|---|---|
| The way the story asks for is not on the page: open ways that are no row until the compass is pressed, gold that circles or stops, an aim with no road | both; it ended the careful reader's | ways-1228 (OR-10860 on) | landed; gold the page did not mark as the way on (OR-10910) is on defects-pages-1228 |
| What an act did is not told, or what never happened is: a companion gone without a word, a turn spent untold, gear kept after a capture, tags and pronouns not drawn from the one record | both | tell-1228 (OR-10870 on) | landed |
| The story read through a slot, a risk's question cut on its own row | both | phone-1228 (OR-10890, OR-10891, OR-10892) | landed |
| A press for every swing of a long fight | both | phone-1228 (OR-10893, DR-375) | landed |

## Readings at the open

Those at the close of [the sprint before](sprint-2026-12-28.md), with these: 59 of 59 adventures in the first hex and
findable, and none entered by a led life on s0, s4 or s7 (ratchets.json, adventure-census); of the 27 scored blind runs
in the window the median 39, none above 60 (exit.md).

## The close-out

Written on 29 December, a day early, with the revision's own close (DR-588).

| Condition | Met | On what evidence |
|---|---|---|
| 1. No P0 or blocking P1 in the first fifteen minutes | as far as is known | none is live in the supported hour (11 at the open); no scheduled nightly has been green, so it is not read as proved |
| 3. Responsive play | no, and said to be | the budgets met are a press's answer, an ordinary act's settling and a life made ahead; a drawn start, a turn and a leg are two to three times theirs ([CLOSE.md](CLOSE.md)) |
| 4. Played quality | no | no blind run that counts has passed; failures of the basics fell from about eight a play to between none and five |
| 7. Independent acceptance | no | the same |

**So beta is not called closed.** Of the rows, two never came in: OR-9867 (three blind runs in a row) and OR-8125, whose
adventures a led life enters less often than it did.

**Why:** the sprint's second half went to the village (DR-510), to coming home (DR-508) and to what the world holds
(DR-580), each on the owner's word and each nearer to the question than the rows it displaced.

**Gamma's scope** is as [CLOSE.md](CLOSE.md) says: beta's unmet readings first.

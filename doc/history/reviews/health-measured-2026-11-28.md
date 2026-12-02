# Project health, measured carefully (28 November)

At the owner's request, the meter read once with each of its inputs checked rather than taken on trust. The reading is
on main at dc2010e54, through `scripts/support health`: **26.2**.

## The arithmetic

The headline is cold play ÷ 2 + features ÷ 2 − P1 age − ratchet debt, clamped:

```text
78.33 / 2 + 42.06 / 2 − 18 − 16 = 39.17 + 21.03 − 34 = 26.2
```

| Component | Reading | Checked | Verdict |
|---|---|---|---|
| Cold play | 78.33 | three rounds of 28 November (A1 75, B2 80, C3 80), each audited against its transcript | **True, with a caveat.** A1 to C3 were partly scored down by the runner's failure (OR-1850, mended). The later rounds D4, E5 and F6 (80, 75, 80) are kept in the calibration note, not the meter, because the format holds one round per kind per day. |
| Features | 42.06 | the formula in scripts/health/read.ts: a capability is due when a row placed on it (closed rows included) is a week old, met when it has pins and every one is met | **True to its definition.** Pin states are declared in the pin files and run by CI's whole suite, so a declared "met" passes (except for specs set away or quarantined). All 134 pins are placed on a capability. |
| P1 age | −18 | the 18 rows over a week old, read one by one (below) | **Partly stale.** Most are a week or more past their last re-check, and several are held in code but unpinned. |
| Ratchet debt | −16 | eight zero-target ratchets above zero, at 2 each | **True, but some are slow-moving architecture counts** (562 cycle edges, 417 closure-lint findings) that no week of ordinary work moves. |

## The aspects

| Aspect | Value | Met / due | What it says |
|---|---|---|---|
| I Play | 57.14 | 4 / 7 | Seven play capabilities asked for, four with their pins met. |
| II World | 28.57 | 2 / 7 | |
| III Simulation | 100 | 0 / 0 | Nothing asked for, so nothing due: the 100 is vacuous. |
| IV Experience | 16.67 | 1 / 6 | |
| V Language | 0 | 0 / 2 | Both asks unmet. |
| VI Platform | 50 | 1 / 2 | |

**Simulation's 100 is the meter's weakest point.** An aspect with no requests scores full. The owner's simulation list
(222 capabilities added to the feature map today, without pins or rows) makes that visible as negative space without
moving the number.

## The 18 aging P1s

| Row | Days | Its last state | Reading |
|---|---|---|---|
| AR-05 | 17 | page-side text inference, partly typed by the engine | Live. It is the frame tree's work (TB-09, tree-1128). |
| R11-02 | 11 | conversation cannot be steered | Live. The conversation page (OR-149, OR-165). |
| FH-07, AP-07, CL-31, FM-03 | 8–9 | the landing's column; key acts a menu deep; a telling never led; roadside vignettes | Likely moved by the one-menu work (onemenu3, 27 November) and compactification. **Needs a re-check, and a pin to close.** |
| OR-37, OR-71 | 8 | the studio mark's white flash; raw unfolds in the telling | Held in code but unpinned (the 20 November tribunal). **Each needs one small browser pin or census rule to close.** |
| OR-23, OR-145, OR-127, OR-96 | 8–9 | setting out, a long press's answer, creation's wait, the sky's lag | Live performance in the browser. The start fell 6.0 → 3.9 s today, but nobody has measured the browser numbers since. |
| CL-01 | 8 | cold round 1's findings, as one row | **A record, not a defect.** Its findings were split into their own rows (CL-07 and others). It is held open by its unpinned remainder. |
| NP-19, OA-14, CO-19 | 8 | words in Iscoed's and the drove's content | Content outside the reference country. The slice is never narrowed after a problem is found, so they stay. |
| BL-12, OB-21 | 8 | creation's trade step asked after the origin answered it; the start chosen only from the terminal | Live. Creation (touch-1128's area) and origins. |

**The P1 age cost is owed mostly to rows that need a re-check and a small pin, not new engineering.** A burn-down
builder can take FH-07, AP-07, CL-31, FM-03, OR-37, OR-71 and CL-01: re-check each on main, then close it on a pin or
split it. That is up to −7 of the −18.

## Rows for the new capabilities: a choice

A capability counts as "due" a week after any row is placed on it, and is "met" only by passing pins. Filing a row for
each of the 222 new capabilities, today, would read next week as about:
- Simulation 100 → about 0;
- World 29 → about 5;
- Play 57 → about 21;
- features 42 → about 15.

The headline would go from 26 to about 13. True, but it would then measure the owner's whole vision rather than what
the project has committed to.

**The lead's recommendation:** file a row on a capability when it is taken up (in the sprint, or as a named next
step), so the meter reads commitments kept. Leave the rest of the map as visible negative space. Also, an aspect with
nothing asked for should read "nothing asked", not 100. Both are the owner's call.

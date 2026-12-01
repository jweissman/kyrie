# A new life's first ways (OR-5260, 1 December)

The question, from doc/architecture/perf/browser-settle-1201.md: a new life's first way (a1's first town, into the
landing) is ~380–500 ms of host work in every client, against 300 ms for an act settled. Its parts there: the first
watch (a first `wait` 132 ms of engine against 38) and the first visit to a place.

## The instrument

`scripts/machine/heavy.sh bun scripts/performance/first-ways.ts [--stages] [--wait] [--ways n] [--json]`: the
worker's host (EngineGuard, with the worker's installs), a1's life set out as the page sets it out, n ways each to a
place not yet come to (a way across the hex asked as a journey, as the page asks it), the same ways back in the same
life, and the walk again in a second life of the same process. Per act: the host's handling and the frame's engine,
screen and narrative, cold (a place first come to in this life) or warm; with `--stages` its stages (Costs).

## What was found

**The first watch: its cause was the copy, and main has retired it.** On settle-1201 as first cut (2b2ff5e01) a
campaign loaded was a fork of the one assembled (`LoadCache`, `Campaign.fork`) under a module of its own, and what its
rules were asked as the game began (`CampaignTick.prime`) is held by rule and module: the copy's first watch found all
1,190 rules unasked and solved each afresh. Priming the copy while the first page is read cut the first wait's rules
60 → 25 ms and its engine 147–151 → 114–121 ms, the world after it the same (hashed, and the full evaluator holding
2,161 rules). But main's 524aacc64 (OR-23, OR-4544: a player's start handed its campaign as assembled, not copied)
already makes the first watch the assembled, primed campaign's: on settle-1201's current head the first wait is
88–91 ms of engine (rules 25, the 81 that hold firing), and priming ahead finds every module primed, measuring the
same (88–91 against 93–96 ms). That change was written, measured against the new base and deleted: it bought nothing
there. What the first watch still spends is the world's own consequences: 81 rules that hold as the game begins (each
lock's lockwork, the circus's people leaving the stage, the roads' tolls) and the projection that follows (6 ms).

**The first visit: the landing is the cost, not first visits in general.** On the current base, a1's walk (first-ways,
life 1, loaded machine):

| | handled | engine | screen | narrative |
|---|---|---|---|---|
| the first way, into the landing (life 1) | 382 ms | 169 | 86 | 125 |
| the same, in a second life of the process | 298 ms | 130 | 75 | 91 |
| the way into the country beyond (the crossing) | 800–900 ms | 620–644 | 106–147 | 54–79 |
| a place first come to after (the gate, the bailey, the hall, the solar) | 91–158 ms | 34–66 | 21–42 | 29–48 |
| a place come to again | 68–92 ms | 24–36 | 15–25 | 20–38 |

A place first come to after the first way costs little more than a place again. What is cold in the first way is the
landing itself, the town's busiest place, met for the first time: its people greet the company, and the greeting asks
what is owed them (`Owed`, reading `Campaign.offered` whole: `tell` 42–50 ms), and its readings are cold (`observe`
29–35, `glance` 37–44, `leaf` 45–53 ms against 9–13, 13–23, 16–27 for places after).

**DangerAhead's first step** after a new life's first frame is 66 ms (the first fight reckoned of a band a step on),
the rest 2–21 ms: an act pressed while it runs waits up to that.

## The FEEL line (OR-5261)

test/input-answered-browser's FEEL line stopped after the first way: the landing draws no way among its four. It now
turns the pages (Something else…) where the rows shown hold no way, as a player does, and takes the first way drawn;
the measure is the same, each way's settling. Local runs, served, 1280×800 with a mouse:

| | acts | settled p50 | settled p95 | acknowledged p95 |
|---|---|---|---|---|
| before (settle-1201) | 2 | 415 ms | 415 ms | 12.9 ms |
| after, on settle-1201 as first cut | 11 | 264 ms | 373 ms | 13.6 ms |
| after, on settle-1201's head (over newer main) | 11 | 251 ms | 544 ms | 14.7 ms |

On the newer base the walk from the landing goes on into the country beyond (its first way drawn), so the line now
reads the crossing (891 ms, OR-5000's, beyond-1201's) beside the two first ways (544, 416 ms): its p95 is the
crossing's and the first ways'. Over 300 ms: the remainder is OR-5350.

**At 390×844 with touch**, on settle-1201 and this branch, the line fails before its journey: `No Travel to at
390x844; travel rows here: none` (the map earned, M pressed, no place on it to travel to); and in its FEEL the row
"Heave the portcullis up and wedge it" (an `exit:` row at the bailey) is pressed six times with no acknowledgement and
nothing performed. On main at 09a783642 the same case passes, the portcullis heaved in 190 ms. Filed as OR-5351.

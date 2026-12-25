# The owner, 16 December (r4, night): a first click took 2.5 s, unaccounted

Verbatim:

> Okay, there's like some mystery slowness. This one was perceptual and one of the first clicks in the game, it took 2.5s! But we couldn't account for it?

The crystal ball they pasted, as given:

```
commit a061b45b · engine 4d27c0878652f94b
seed talirawe · scenario world-talirawe.campaign.json
installed canon, region, regions1grows, fever, word7, circus, word8, raidersHold, raidersFolk, raidersWord1Lead, raidersWord1Name, tollKeepers, pricePatron, oubliette, origin, arrival
life Tam, human, warrior 1 · origin lost
at the oubliette under the mill (region__s1_oubliette_pit) · region region__region · hex 107
time Day 1, 8:01 a.m. (tick 0) · turn 1
last Turn your back to the draught · oubliette__turn_your_back_to_the_draught · engine 74 ms, screen 26 ms, telling 39 ms · page 17 ms · total 2641 ms
last 2 acts: take-up:circus,raiders,toll,price | oubliette__turn_your_back_to_the_draught
census collided 0 · twinned 0 · pruned 0 · caught 0
timings start 201 ms · 1 decisions, median 142 ms, p90 142 ms, slowest 142 ms
slowest acts: 142 ms oubliette__turn_your_back_to_the_draught (engine 74, screen 26, narrative 39)
earned (nothing yet) · ?earned earns every one
save checkpoint v1 · kept v2
viewport 1438×954 @1x
agent Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36
```

## Read by the lead

- **Where the time went.** The act's own parts came to about 156 ms. Before it, as one step, the page took up the four
  units the world had held only through the first frame (`take-up:circus,raiders,toll,price`: PendingPlacements.soon,
  EngineTakeUp.soon). That step is never given up for a click, so the click was queued behind it in the worker.
  - The page measured the request's crossing (sent, queued, handled: Timings.crossing), but the ball never said it.
  - `waited` counts only a wait inside the host (yieldTo), not a request still queued in the worker, so it read 0.
- **What it costs.** Headless on talirawe's lost warrior, as one step: 560 to 573 ms at a quiet load (circus 321,
  raiders 136, toll 52, price 52). In the browser's worker, about four times that, the page-against-headless factor of
  OR-1138 and OR-7110: the 2.5 s.
- **Why those four.** Each is a near, lazy unit with no due day, so each is held only through the first frame and taken
  up before any command.
  - The circus's first timed rules fire at dawn: day 2.
  - The toll-road and bounty kits have no timed rules, only rules that fire where the company is.
  - The raider-hold's outlaws tithe the market at noon on day 1.
  - Only kit units cannot carry a due day (only a scenario manifest's `due` is read).
- **Done** (wait-1221):
  - the circus held to day 2 (`"due": { "day": 2 }`), the held step falling 560 → 256 ms headless;
  - the ball says the wait and the crossing to the engine and back (OR-9512).
- **Left** (OR-9513):
  - kits carry their due day, so the toll-road and bounty units wait until neared;
  - the browser's factor of four (OR-1138).

# Where an act's settling goes in the browser (OR-5001, 1 December)

The question: an act settled in the browser is 579–614 ms at p95 against beta's 300 ms, and OR-5001 read the
worker as "several times slower than the headless engine (a decision about 22 ms there)". Measured here, on a1's
first town at 1280×800, the life begun as test/input-answered-browser begins it.

## How it was measured

- **Headless**, the worker's own path: `EngineGuard` with the worker's installs (`setting-install`,
  `presentation-install`) and the player's cache budgets; `world a1`, `creation`, `set-out`, then the first way and
  ten more, each the frame's first `exit:` row, as the page takes it. Per act: the host's `handle`, the frame's
  timing (engine, screen, narrative), its JSON size and `structuredClone` time, the keep that follows it
  (`checkpoint`, `KeptGame.keyed`, `split`, `SaveCodec.pack`) and what the host does ahead (`Frontier.prepare`,
  `DangerAhead`). CPU profiles (`bun --cpu-prof`) sliced to one act by marker spins either side, diffed against a
  later act's.
- **In the browser**, Chromium served as the page is played, with a probe build: the worker stamps each reply with
  how long the request waited in its queue (the page's send to the worker's receipt, on the shared clock), the host's
  handling, and the reply's passage (posted to received on the page, deserialised). The page's own marks
  (`page:perform`, `page:answered`, `page:drawn`) as the FEEL line reads them.

## What was found

**The worker is not slower than the headless engine.** The same act costs the host the same in both:

| a new life's first way (shop → the landing) | waited in the worker | host's handling | passage of the frame | page drawing | settled |
|---|---|---|---|---|---|
| browser, life 1 | 156 ms | 546 ms | 6 ms | 29 ms | 762 ms |
| browser, life 2 | 29 ms | 436 ms | 7 ms | 25 ms | 514 ms |
| browser, life 3 | 183 ms | 415 ms | 5 ms | 26 ms | 651 ms |
| headless, three lives | – | 377–498 ms | – | – | – |

OR-5001's "decision about 22 ms" is the experience gate's *decision* (Costs' act and the legal actions after it,
`decision` 24 ms locally), not what the host does for an act: the act, the screen built and the narration told and
the question asked (the gate's *turn*, 81 ms median). Compared like for like there is no worker penalty. The frame
crosses to the page in 5–7 ms for 575 KB (`structuredClone` of a frame headless: 1.6–5 ms for 120–590 KB): not a
cause.

**A new life's first way pays three things a later way does not:**

1. **The world's first keep** (worker only): the first frame posted, the host keys the world the game is kept in,
   a new life's sixteen megabytes of module and facts written to JSON and hashed whole (`KeptGame.keyed`: 0.5 s
   the first time headless, 0.13 s warm), then packed. A way pressed within that time waits behind it: 29–183 ms of
   the first way's settling in the browser, the only part of the act the worker adds. **Fixed here** (below).
2. **The first watch** (every client): rules primed at the start (`CampaignTick.prime`) but holding then fire at the
   first watch, with the first projections of the company's creatures. A `wait` as the first act: 132 ms of engine
   against 38 ms the second time (rules fired 43 ms, held 12, `refresh` 15, creature facts 18). The world's own
   consequences, not a warm-up; moving them before the first frame would change what the first act tells.
3. **The first visit to a place** (every client, every new place): the readings of the place come to are cold
   (`KeptReading`, `ScreenModel.build`, the narrator's leaf). Shop → landing the first time: engine 101, screen 88,
   narrative 103 ms; the same way again after going back: 46, 41, 58 ms. Not a first-act cost: every place first come
   to pays it (the cellar 185 ms, the warren 244 ms headless).

**After the first way**, the frontier is drawn ahead while the player reads (`Frontier.prepare`: 1.4 s after the
first way, 0.26 s after the second), in slices (the next timer fired 29 ms later), so a way pressed meanwhile waits
at most a slice. The way into the country beyond (1.5–1.8 s) is the crossing, OR-5000's.

**Why p95 is what it is.** The FEEL line's eleven acts are the play life's first way, then ten ways in a second life
whose first is again a first way; its p95 is the second slowest. Two first ways (~460–480 ms) and the crossing
(1.5–1.8 s) are three acts over 300 ms: p95 is a first way's. Under 300 ms needs a first way under 300 ms.

## The fix: the world's first keep a slice at a time

`WorldKeying` (web/engine/world-keying.ts) writes the world's text a part at a time (the top four levels of the part
by their members, an array 128 entries a run) and folds its key a slice at a time (`KeptGame.fold`), a turn of the
worker's loop after each quarter megabyte: an act pressed meanwhile is answered between two slices, not after the
whole. The text is JSON.stringify's character for character and the key KeptGame.key's (test/small/world-keying), so
a world kept so opens as one kept whole. The game is then taken as it stands; a module grown meanwhile is keyed again
(KeptGame.still, on the shape read as the keying began). One keying at a time: a keep asked meanwhile waits for it,
then finds nothing left to keep. The packed world's base64 is written a run at a time too, and its text read into the
compression in a turn of its own (`SaveCodec`, test/save-codec). Deleted: the host's own world, its acknowledgement
and `worldOf` (now WorldKeying's, with the keying), and KeptGame.key's loop (now its fold).

The longest block the worker holds after a new life's first frame, headless (a 1 ms timer's longest gap):

| | before | after |
|---|---|---|
| the world written and keyed | one block, 130–500 ms | slices of ~12 ms |
| the packed world's base64 | 54 ms | ~9 ms a turn |
| the state taken and split once the world is keyed | – | ~45 ms (a second checkpoint and the split) |

And in the browser, a new life's first way, five lives each:

| | waited in the worker | host's handling | settled |
|---|---|---|---|
| before | 29–183 ms | 415–546 ms | 514–762 ms |
| after | 0–51 ms | 355–384 ms | 399–486 ms |

What it still waits on, when it waits: the first fight reckoned ahead (`DangerAhead`, its first step 60 ms cold) and
the state taken after the keying.

test/input-answered-browser's FEEL line on this branch (one local run): settled p50 415 ms, p95 415 ms, acknowledged
12.9 ms, over two acts only: after the first way no way is drawn as an `exit:` row among the landing's rows (the aim,
Talk to Hand, the well-post's notice, Gosse, More), so the ten ways after it are never taken and the line's p95 is a
first way's (OR-5261). Its two acts are both first ways, each 415–421 ms.

## What remains (OR-5260)

The first watch and the first visit to a place are the engine's, in every client: a first way is ~380–500 ms of
host work in the browser and headless alike. Below 300 ms needs them cheaper where they are computed (the cold
readings of a place first come to, the first watch's firings and projections), incrementally; filed as OR-5260.

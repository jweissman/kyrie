# Where a way's settling goes, layer by layer (OR-127, 2 December)

The question: an ordinary act settled in the browser is over 300 ms at p95 (test/input-answered-browser's FEEL line,
eleven ways at 1280×800 with a mouse and at 390×844 by touch). Which layer holds it: the engine's decision, the
reply's passage, the page's drawing, or the worker's thread busy with something else when the press arrives?

## The instrument

The FEEL line now reads each way by layer and logs a `LAYERS <size>` line beside `FEEL` (median and p95 of each):

- **press**: from the hand's event to the request sent (the page's handling of the press);
- **queued**: from the request sent to the worker taking it up (the worker's own stamp, on the shared clock:
  `performance.timeOrigin + performance.now()`, carried on the reply as `at`), that is, the worker's thread busy with
  what it does between frames;
- **waited**: the host's wait for what it was taking up between frames to be given up (`frame.timing.waited`,
  EngineTakeUp.yieldTo);
- **act**, **screen**, **narrative**: the frame's own timing (the command, the screen built, the telling);
- **host**: the rest of the host's handling;
- **back** and **decode**: the reply's passage to the page and its reading there (the structured clone);
- **drawn**: from the answer to the frame drawn (React's commit), as before.

The worker was profiled in Chromium too (V8's sampling profiler over a dedicated worker, attached through the page's
CDP session with `Target.setAutoAttach`), which differs from Bun's: Sittings, 12% of the first way headless in Bun,
does not show in V8.

## What was found

The page's half is small, and the engine's is the act. At both sizes, before:

| layer | p50 | p95 |
|---|---|---|
| press | 2–3 ms | 2–5 ms |
| queued | 1–11 ms | 26–109 ms |
| act / screen / narrative | 35–43 / 23–29 / 30–40 ms | 146–194 / 70–74 / 100–120 ms |
| back + decode | 1.3 ms | 2–3 ms |
| drawn | 8–15 ms | 25–30 ms |

- **The reply's passage is not a cause**: under 2 ms back and 2 ms read, at every act. Nothing is gained by sending
  less.
- **The page's drawing is not a cause**: 8–30 ms, the busiest place's frame the slowest.
- **The worker's thread was** (queued, up to 110 ms): a new life's world, sixteen megabytes of text, was read into its
  packing at once (`new Blob([text])` in `SaveCodec.pack`), one block of 70–80 ms in the worker after the first way,
  and the next way pressed waited behind it.
- **The engine is the rest**, three acts over 300 ms in eleven, the p95 being the second slowest:
  - the two first ways into a1's green (one in each life): host ~300–350 ms, flat (the frame 160–180: its screen 75,
    the telling 45, the map's journeys 25, the question 14; the act 70, its watch's rules 34; what the company
    perceives after it 58, Campaign.offered 31);
  - the way to s1_s4 (a journey): act 430–470 ms, of which taking up what the world held back within reach, seven
    modules installed (expand 314 ms), because a rapid hand presses before the take-up's grace (OR-6681's);
  - the gate of w6 (the first come to): narrative 135–185 ms, the band a step on reckoned for the gate's glance,
    and whether its module waits on its fall walked whole (FallAwaited, 37–46 ms).

## What changed

- **The text read in a slice at a time** (`SaveCodec.read`): 256 K characters a slice, each in a turn of the loop of
  its own where there is more than one, a slice ending short of a pair of surrogates; the bytes are the whole text's
  UTF-8 (test/save-codec).
- **FallAwaited carried across a module joined** (ModuleLine, as DeclaredJoined and RuleWakes are): a join appends to
  the lists it waits in and has a goal of its own (a plain false), so the bands it names are those of the module it
  was joined from with those its appended entries name (test/small/fall-awaited-joined: the same as read whole, and
  not read whole again). The start reads it once as it is made (EngineStarts.read), so that every module joined after
  carries it: the gate of w6 254 ms in the worker, from 314.

## After

| FEEL (this machine) | settled p50 | settled p95 | queued p95 | acknowledged p95 |
|---|---|---|---|---|
| before, 1280×800 | 229 ms | 543 ms | 94–109 ms | 13.4 ms |
| before, 390×844 | 246 ms | 507 ms | 26–27 ms | 21 ms |
| after, 1280×800 | 208–220 ms | 431 ms | 8 ms | 13–14 ms |
| after, 390×844 | 208–242 ms | 411–432 ms | 8–11 ms | 19–21 ms |

Held by the FEEL line: no way waits for the worker's thread longer than the acknowledgement's budget (queued p95
under 100 ms), beside the acknowledgement itself.

## What remains

The p95 is a first way's host time, ~300 ms of engine in the worker, flat across the frame's parts: under 300 ms
settled needs that cheaper where it is computed (the busiest place's cold readings), or the take-up's work done before
the rapid hand's press (OR-6681). The page and the passage have nothing left to give.

## The first way's engine, part by part (feel2-1202, on main with maturity4)

FEEL on main with maturity4 and the cuts above: settled p95 450 / 436 ms, the green's first way host 155 + 73 + 88
(act, screen, telling) at 1280. The worker profiled in Chromium with the engine built unminified (V8's names), the
green come to first (cold) and again by way of the herb-seller's (warm):

| part (V8, profiled) | cold | warm | what it is |
|---|---|---|---|
| the act's watch (rules fired, perceptions settled) | 43 | 10 | the world's own: the first watch fires what has held since the start; a step about the green passes no time |
| the narrator's leaf (glance) | 45 | 20 | hundreds of readings of 1–4 ms, none above 4 |
| Campaign.offered (legal) | 35 | 26 | SchemaAsks and KeptGroundings, already incremental (OR-1600); Owed's topics share its groundings |
| what the company perceives (perceive) | 28 | 14 | its rows, presences, labels |
| the map's journeys (charted) | 26 | 1 | one cold search of the known ways (KnownWays.tree), every plan after it kept |
| the question (MenuTree) | 19 | 10 | |
| the screen's rows, exits, grouping, plan | 15 / 15 / 10 / 7 | 7 / 4 / 5 / 3 | |

Nothing is computed twice in an act (counted headless: one screen, one leaf, one question, one perceive; 101 plans
on one tree). The page's own share is 12–28 ms from the answer to the frame drawn and 7–14 ms to idle, with no long
task. So the remaining ~300 ms is a flat sum of cold first readings, the largest single part under 45 ms: no one cut
brings it under 300 ms, and none of the widest parts is a recomputation an incremental read could carry from the
previous frame (each is cold because the place or the watch is new). What would: the first watch's firings moved out
of the first act (the start's, OR-1138/OR-23's builder), the take-up's modules taken before the rapid hand's press
(OR-6681), or the incremental execution spine of the architecture review (OR-5412 → 2070 → 5410 → 5411).

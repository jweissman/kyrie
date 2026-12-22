# A new world in the page, the night of 2 December (start-1202)

OR-1138 and OR-23: the press of Play to the first frame of play in the built page, against the headless start. Measured
on this WSL laptop (16 cores shared with two other builders, load 4–6), headless Chromium without a GPU, the site
served as Pages serves it, Play pressed the moment the title shows and A new life, at once the moment it is asked. A
scratch probe timed every message between the page and its worker and read Chromium traces of the worker (its CPU
profile). Branch `start-1202`, not landed by its builder.

## Where the time went, by layer (main at aeff09a8a)

**A world made ahead** (the deployed default: the title names a seed whose world the site made ahead):

| layer | ms after the page is asked for |
|---|---|
| the worker begun (the page's first words, SiteBuild.early) | 30 |
| its 22 MB script fetched and compiled (15.6 MB of it the data's texts, one object literal) | 190–480 |
| the script's body run: the bundle's own wrapping function parsed whole again when called, then the modules' top level (Content.abilities parsing the fantasy rules' verbs, 0.17 s, the Deem grammar, the catalogs) | to 1.4–2.1 s |
| the title shown (the page's own script: 0.2 s of it the same rules' verbs parsed on the page's thread, for Content.abilities) | 0.9–1.2 s |
| the first question answered (the catalog, 0.24 s computed in the worker) | after the body |
| the warmed rules' verbs (0.18 s, synchronous, before the title's seed was answered) | |
| the world and the life (the setting fetched) | 30–110 |
| set-out: the snapshot taken (12 MB fetched, parsed 50 ms, resumed), the first screen built (0.29 s, cold), the opening told (0.13–0.17 s) | 600–700 |
| the page's drawing of the first frame | 45–70 |

Play to the first act 1.56–1.97 s; the page asked to the first act 2.65–3.1 s. Headless the same start is 0.42 s
(scripts/quality `ahead`).

**A world drawn in the page** (a life made in creation, or a site without the seed made ahead): 11.7–12.4 s served
(19.6–20.9 s from a file on 1 December at load 10). Of it: the country drawn for the title 0.7 s; its texts read
5.0–6.7 s, of which the shared rules, kits, situations and the shapes of their templates parsed afresh (in a worker
begun cold, with nothing kept: a first visit), each parse's key hashed three times over (TextHash in JS, 0.3 s), each
parse put to IndexedDB as it was made (its structured clone, 0.2 s); its people placed 1.7–2.4 s (each kept parse
copied whole as handed out, compose, validate); the first screen and the telling 0.4–0.6 s. Headless with the parses
other worlds asked kept (fresh-start's measure) the same start is 4.7 s; with nothing kept 8.7 s.

## The changes

1. **The engine's script compiled once** (SiteBuild.worker): its body in parentheses and the bundle's own `(() => {
   … })()` taken off inside it. A function not in parentheses is only looked over as the script is read and parsed
   whole when called, and the bundle's own, within, was parsed whole again: the 22 MB read three times. The worker's
   body done 1.41–1.42 s → 1.05–1.07 s after the page is asked for (instrumented A/B of the three wrappings, two runs
   each).
2. **The catalog computed as the site is built** (KYRIE_CATALOG, Creation.computed): what there is to choose from is
   the engine's content alone. 0.15–0.24 s of the worker's before the title's first question.
3. **The fantasy rules' verbs and Content.abilities made when first asked** (FantasyVerbs, Content): the page no
   longer parses them on its own thread as its script loads (the title 0.9–1.2 s → 0.76–0.84 s), and the worker reads
   them when the rules are warmed.
4. **The parses every world asks, made as the site is built** (ParsePack; scripts/site-snapshots.ts): each of the
   build's processes records what it parsed (ParseRecord), and what two or more parsed alike (the shared rules, the
   kits and situations, the shapes of their templates: 466 of 1 545, 7.9 MB) is kept under the content hash beside the
   worlds made ahead. The worker fetches it as it starts and reads it only where a world is drawn or the rules warmed;
   asked after the browser's own IndexedDB. The content hash now covers packages/kyr-lang (a grammar changed alone had
   kept the parses, and the worlds, of the one before).
5. **The rules warmed from the pack**, not parsed afresh before the title's first answer (EngineStarts.warmRules).
6. **A long text hashed once** (TextHash keeps the last 256 long texts' hashes; ModuleBundle keeps what was declared
   for a file by its identity, as KeptParses does), and **IndexedDB written after the start** (ParseKeep: 1.5 s after
   the last parse, one put a turn of the worker's loop).

Nothing of the engine's behaviour changed: the parses are the same parses (the pack's are the build's own, written out
and read back whole: every one of 1 874 parses of three worlds JSON round-tripped deep-equal), the catalog is the one
computed, and a start drawn or taken up is the one it was. No drawing changed (no page code touched but the engine's
script's wrapping).

## Measured after (interleaved with main, three rounds each, the probe)

| | main | start-1202 |
|---|---|---|
| made ahead: Play to the first act | 1.63–1.97 s | 1.23–1.59 s |
| made ahead: the page asked for to the first act | 2.65–3.06 s | 2.05–2.45 s |
| made ahead: the title shown | 1.00–1.20 s | 0.78–0.84 s |
| made ahead: the worker's first answer | 1.80–2.13 s | 1.10–1.36 s |
| drawn, no pack (a site built without one) | 11.7–12.4 s | 10.6–12.0 s |
| drawn, the pack served | | 6.7–8.5 s (texts 1.5–1.7 s, placed 1.4–2.1 s) |

The browser lane's new spec (test/world-in-the-page-browser, the ratchet test/world-in-the-page.json), its first run
on this machine: made ahead median 1 597 ms (world answered at 441, creation 631, set-out 1 526, the page 73), drawn
median 8 497 ms (world 1 205, creation 4 088, set-out 8 428).

## Against the aim (twice the headless measure)

- Drawn: 6.7–8.5 s against 8.4 s (twice the quality gate's 4.2 s start on this machine): at the aim on a quiet run,
  over it on a loaded one. Not closed on one machine's band; CI's lane decides (its baseline set from its first run).
- Made ahead: 1.2–1.6 s against 0.84 s. What is left: the worker's start (its body done 0.3 s after the title is shown,
  so a press at once waits for it), and the set-out's first look at the world (0.29 s cold) and its telling (0.15 s).
  Split as OR-7110.

## start2-1202: the made-ahead remainder (OR-7110)

**Where the worker's body went.** A marker before each module of the unminified engine (a scratch build, timed in the
worker) found the body's 0.5–0.6 s not spread over the modules' top level but in one place: whichever came first of
an error made as a module was loaded (DangerSense's `pending`) and the first fetch (the index of the worlds made
ahead), each made on the script's own stack. Where a debugger is attached to the worker, as Playwright attaches one in
the browser lane, Chromium takes the stack of either for the inspector, and the places of a frame of the engine's one
22 MB function are worked out by parsing it again: 0.45–0.5 s, once (the traces' CollectSourcePositions, 285 + 220 ms).
Without a debugger nothing is taken: the same builds' worker, timed in a headless Chromium run with no driver, answered
its first question 0.70–0.88 s after it was begun, before and after alike. So this share was the lane's alone: the
browser lane had over-read the made-ahead start by about 0.45 s, and the earlier tables' "worker's first answer" with
it.

**Changes.**
1. `node:crypto` given to the browser's scripts as the browser has it (web/node-crypto.ts, SiteBuild.webCrypto): Deem's
   command line names `randomUUID`, and the bundler's stand-in was the whole of crypto-browserify (0.53 MB in each of
   the engine and the page), begun as each script ran. The page's title 0.78–0.82 → 0.66–0.72 s under the probe, the worker's
   first answer 1.12–1.17 → 0.99–1.05 s under it; without a debugger within the noise (medians 0.82 → 0.80 s).
2. The worker's first fetches asked from a turn of their own (queueMicrotask), and DangerSense's error made when first
   thrown: nothing of the start is done on the script's own stack. Under the probe's driver, the worker's first answer
   0.99–1.10 → 0.55–0.69 s and Play to the first act 1.14–1.20 → 0.70–0.77 s (interleaved, three rounds); for a player
   with no debugger, nothing (see above): the lane had over-read their start, and now reads it.

Contact sheet (title → creation → the first place, 1280×800 and 390×844, painted, reduced motion) against main at
aeff09a8a: 37 of 42 pages byte-identical; the Options page differs by its build stamp; three pages by antialiasing of
one or two levels in 255 (7 to 21 749 pixels), no row or word moved. The hour's town walk was not reached on either.

**The lane's spec** (test/world-in-the-page-browser, this machine, after both): made ahead median 1 227 ms (from 1 597 on
start-1202's first run; world 361, creation 424, set-out 1 158, the page 69), drawn 8 429 ms (from 8 497). The ratchet's
local baselines lowered to 1 230 and 8 430. The scratch probe, a Playwright driver of the same kind, reads the made-ahead
start lower, 0.70–0.80 s from Play (its title 0.65–0.76 s, the spec's 0.49 s): the two harnesses differ by about 0.4 s
on the same build for a reason not found tonight, both moving alike (start-1202 → start2: −0.37 s in the spec, −0.45 to
−0.8 s in the probe). The target is read in the spec: 1.23 s against 0.84 s, not met.

Gates: check:fast, test:small, the browser specs changed and FEEL (p95 463/430 ms against 471/465). The nightly's
browser lane on start-1202 (run 46871393096) was red on specs red on main too (folio, menu-still, rest, hold: run
locally on main at aeff09a8a, the same eight failures); test/world-in-the-page-browser fell in a shard cancelled, so
CI's baselines stay unset.

### r5 startup experiment on 73597fb0a

In hosted job 156884164704 the same worker loaded ordinary and compressed
adventure sources in A/B/B/A order. Made ahead measured 2194, 2170, 2022,
2189 ms against 1849.5 ms. Drawn measured 13251, 12843, 12803, 12894 ms
against 10176 ms. Neither build met either budget.

Deflating groups of up to 192 Ki characters preserved all 2122 paths, order
and text. It cut the raw bundle from 18,244,177 to 10,620,511 bytes but grew
the gzipped transfer from 4,755,837 to 4,834,428 bytes. The slowest local
first read took 47 ms. Keep this off main. Preparing a reusable world would
target work that still runs after the sources become available.

### Keep the opening lines with the prepared country (r5, OR-7110)

Trace job 156913857282 showed the setting arriving hundreds of milliseconds
before the world reply. The default start still lowered the opening script
to recover the stock lines before creation. Build those lines with the seed,
under the same content key. The character's own first beat still comes from
their origin. A different opening, missing lines or a different edition
takes the original source path.

Job 156918085317 ran test/world-in-the-page-browser four times on one
Chromium runner in A/B/B/A order, four fresh contexts per case each time.
A was eddbc95af. B added the prepared lines (68a4282a1).

| Time in ms | A | B | B | A |
|---|---:|---:|---:|---:|
| Prepared world reply | 632 | 399 | 424 | 651 |
| Prepared first page | 1316 | 1111 | 1114 | 1347 |
| Drawn first page | 7983 | 8088 | 8046 | 8002 |

The prepared first page was about 16% quicker on that runner and still
over one second. No improvement measured for a drawn country. Other
runners have been slower. Neither baseline changes on this comparison.

## A custom life in a prepared country (r5, OR-7110)

The engine can keep a complete start for the default character and the country's
data for other characters. On pufopude, Ottilie used to start drawing before
the country's asynchronous preload. Six synchronous reads during preparation
missed. With the preload awaited, all four reads hit. A complete matching start
can skip that country request altogether (test/small/start-snapshots).

[One runner, before and after](https://github.com/jweissman/kyrie/actions/runs/50872464182)
built the same seed at 156c50a28 and 067dad9b4. Each run used a fresh engine
host and the same custom character. The store read the built site's JSON files
asynchronously and exposed preloaded entries to synchronous reads. The
headless clock started with the world request. Begin followed idle preparation.

| Elapsed ms | Before | After | After | Before |
| --- | ---: | ---: | ---: | ---: |
| Preparation | 2032 | 1339 | 798 | 1534 |
| Begin to frame | 955 | 881 | 882 | 928 |
| Total | 2987 | 2220 | 1679 | 2462 |

The first frame had the same digest in all four runs. The result measures
engine preparation for a custom life. Browser startup and iPad memory still
need their own readings.

[The served Chromium comparison](https://github.com/jweissman/kyrie/actions/runs/50873489024)
played the same hero thief through presentation, birth sign, standing and
calling in each fresh browser context. The final Set out press reached play in
4378 and 3612 ms on the control, 3142 and 3174 ms with the preload fixed
(before, after, after, before). From Play through all the automated choices the
four runs took 10089, 8827, 8680 and 8781 ms respectively. Each page answered
again after its first frame. The custom life still takes over three seconds
from the final press. The default immediate start and iPad were outside this run.

## The first frame kept (start-1228, 28 December, OR-10400)

The site keeps, beside each start made ahead, the engine's answers to Set out now: the country, the life, and the first
frame with its opening apart or not (FirstKept). The page names the seed from the site's index, fetches its answers
while the title is up, and draws them at the press. The worker is asked the same three questions behind them
(EngineClient.start), and what the page asks meanwhile goes after them. The engine's frame then comes and is compared
whole but for its timing; the page keeps what it has drawn, or draws the engine's should they differ.

test/world-in-the-page-browser, four fresh contexts a case, the two ways on one runner within each run (medians in ms):

| From Play | 50968350840 kept | without | 50969574770 kept | without | 50971203141 kept | without |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| The first frame drawn | 122 | 1308 | 179 | 1943 | 145 | 1349 |
| A press made at once, answered | 1907 | 2071 | 2877 | 3190 | 2300 | 2180 |
| The worker's first answer | 203 | 195 | 306 | 378 | 246 | 210 |
| The country answered | 452 | 509 | 689 | 708 | 468 | 516 |
| The life answered | 480 | 546 | 733 | 757 | 496 | 546 |
| The set-out answered | 1079 | 1209 | 1580 | 1767 | 1243 | 1264 |
| of it in the worker | 591 | 671 | 852 | 971 | 723 | 697 |
| The opening's first words | 38 | 492 | 51 | 791 | 57 | 589 |
| The opening gone on from | 1678 | 1737 | 2477 | 2600 | 1963 | 2051 |

The frame comes 1.2 to 1.8 s sooner. The press is answered no sooner than before within the noise: it is the engine's to
answer, and about a second of its wait comes after the set-out is answered (OR-7110). In the first run the opening's
way on was still held for its reading time; from the second it stands with its words and is taken at once.

Sheets from run 50969574770 at 1280x800 and 390x844, painted and Spectrum, less motion asked for: the frame drawn with
the engine's script held back six seconds, the same once the engine had begun, and the way without a kept frame are the
same pixels in all eight pairs. A press held dims its row on the painted page and shows nothing on the Spectrum
(OR-10401).

A world drawn in the page, run 50971203141: 9442 ms, of it 5574 in the set-out (texts waited for 2988, people placed
2245, the first screen 240, the telling 104), after the country's reply at 1202 and the life's at 3798. The texts' reading
and the people's placing are its two largest levers.

## The first press before the work that can wait (press-1228, 28 December, OR-7110)

The worker's own marks, eight runs on the ways before (run 50982813121), from the start's answer to the press heard:

| What ran | ms |
| --- | ---: |
| What the world held through its first frame taken up (take-up:raiders) | 302 to 472 |
| What the next frame would read of it, worked out ahead | 140 to 178 |
| The game written out for the first time (PlaySession.checkpoint) | 143 to 208 |

None of it let a message in, so a press made on the first frame waited for all three; its act then took 60 ms.

1. The site's build takes up what was held before it keeps the start (SiteSnapshots.making), by the step every client
   takes before a first command. The first frame, the digest after the step and the saved state are the same.
2. In the worker the press is heard after a take-up and before the other two, which wait until it is done
   (EngineTakeUp.clear, warmed). A game never kept nor pressed waits 50 ms for a press on its way across from the page.

The specs of the page, four contexts a case, before, after, after, before on one runner (run 50984646863, medians in ms):

| From Play | Before | After | After | Before |
| --- | ---: | ---: | ---: | ---: |
| The first frame drawn | 141 | 127 | 114 | 121 |
| A press made at once, answered | 2254 | 1351 | 1335 | 2046 |
| The same, no first frame kept | 2252 | 1717 | 1693 | 2191 |
| The opening gone on from | 1910 | 1233 | 1223 | 1956 |
| The set-out answered | 1281 | 1201 | 1191 | 1182 |

Every reading of a press made at once, each a median of four on a runner of its own unless said:

| Run | Before | After |
| --- | ---: | ---: |
| 50982813121 (a first version; one runner) | 1702, 1719 | 1121, 1295 |
| 50984646863 (the next; one runner) | 2254, 2046 | 1351, 1335 |
| 50990879630 (the final code; a runner each) | 2977 | 1053 |
| 50990896359 (the same) | 1784 | 1113 |
| 50990911225 (the same) | 2405 | 1373 |

Runners differ by half as much again, so the band keeps the slowest of the final code's three, 1373 (from 2877).

test/kept-at-receipt holds the game the same, step for step and digest for digest, whenever the press is made.
## The texts of what a drawn world holds back (texts-1228, 28 December, OR-1138)

The texts read while a life is made (Creation.warm) were those of every module the world's manifest names, 33 on
pufopude, and a set-out waited for them all. A start holds back most of its placements (PendingPlacements), and never
read theirs: the largest was a circus's, 1243 ms here. Only the seven it installs are read now (252 to 276 ms here,
from 3104); the others are read as each is taken up, as a world made ahead already has them.

A world drawn in the page, medians of four in ms, before, after, after, before on one runner (run 50988021962):

| From Play | Before | After | After | Before |
| --- | ---: | ---: | ---: | ---: |
| The first frame drawn | 9628 | 6841 | 6759 | 9276 |
| A press made at once, answered | 10279 | 7382 | 7406 | 9848 |
| Of it, the set-out in the worker | 5606 | 2943 | 2853 | 5427 |

On three runners more the first frame was drawn at 8896 (run 50990879630), 5712 (50990896359) and 8090 (50990911225),
where other runners of the same runs read 7634, 7751 and 9640 without it. The runners differ by more than the gain,
which only the pairs on one runner show, and the band stays at 6784.

Its people placed is the largest part left of the set-out, 2.1 to 2.3 s there. Profiled here (2505 ms, one start): the
modules loaded 939 ms, the country's campaign made 559, and copies made of parses and compiled modules as they are kept
and handed out (structuredClone) 416 over all of it, 339 of them in ModuleBundle.compiled and parsed. Proposed, not
built:

1. A parse handed out frozen, and copied only where its module is changed after: up to 0.3 s. The risk is a hidden
   write to a shared parse, which would carry one world's change into another; frozen objects in the specs would find it.
2. The start made ready while the opening is chosen, which the engine does already for a life left standing
   (EngineStarts.prepare), begun without its wait of 300 ms: all of the placing for a player who reads creation, nothing
   for Play pressed at once. The risk is work thrown away at each change of the life.

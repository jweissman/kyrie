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

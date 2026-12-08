# A unified caching layer: the spike, 7 December 2026

The lead's spike, prompted by OR-7963 (a spec worker's memory) and the owner's question: can one cache layer, under a
global limit, give back the headroom the client needs (motion, spatial interaction, experiment)? Findings, a
prototype behind a spec, and a recommendation. Nothing in play changes: the budget is unbounded by default.

## What the engine keeps now

- **327 caches made at module load** (counted by a probe that records every `Map` and `WeakMap` made while the engine
  imports): 245 found by source search, 191 of them `WeakMap`s.
- **Each has its own policy:** 256 entries, 96, 60 000, four per country, or none. None weighs what it holds.
- **The weak ones cannot be measured or capped.** A weak cache lives as long as its key; when the key is a world or
  campaign, everything derived from it stays while the world does, unseen.
- **After two gold-led lives** (the oubliette on s0 and pufopude; heap 351 MB), the largest strong caches were all
  kyr-lang's, keyed by whole texts:

  | Cache | Entries | Held | Hits |
  |---|---|---|---|
  | `ModuleSource.parses` (declared files) | 78 | 49 MB | 66 of 144 |
  | `TextHash.kept` (text hashes) | 256 | 42 MB | 1372 of 1739 |
  | `ModuleSource.lately` (declared lines) | 12 326 | 40 MB | 79 662 of 79 662 |

  The largest weak ones hang off a world: rule wakes (≈43 MB), the known country (≈43 MB), the country's writings
  and region reads (≈31 MB each), relation views (≈30 MB). These are rough: a weak entry whose value reaches a world
  counts the world.
- **No leak.** Each life is collected (checked by finalization), and the heap holds at about 350 MB from the second
  world on.

## The prototype

`Caches` and `Cache` in kyr-lang (packages/kyr-lang/src/caches.ts, its spec packages/kyr-lang/test/caches.test.ts):

- a cache is made by name and layer, with a weight per entry in bytes, and keeps its own limit of entries besides;
- all caches share one budget (`Caches.budget`); past it, the entry used longest ago among all caches goes first;
- each reports entries, bytes, hits, misses and evictions (`Caches.report()`).

The three caches above were moved onto it, with their old limits, and the same walk measured under budgets (warm
runs, one at a time through heavy.sh):

| Budget | Walk | Heap after | Peak RSS |
|---|---|---|---|
| none (132 MB held) | 17.1–17.3 s | 351 MB | 1106 MB |
| 64 MB | 17.0 s | 294 MB | 1103 MB |
| 16 MB | 17.3 s | 274 MB | 1052 MB |
| 4 MB | 17.5 s | 266 MB | 1124 MB |

## What it shows

1. **Most of what these memos hold buys nothing measurable.** At 4 MB the declared lines missed 62 000 times and the
   walk was no slower: parsing a line again costs less than keeping it. The declared files were never hit at all under
   64 MB. These are memos that once sped something up (a cold worker, a country written twice), still kept after the
   path they served changed.
2. **A budget takes a fifth off the heap at no cost in time** (351 → 274 MB at 16 MB).
3. **Peak RSS is not the caches.** It barely moves (≈1.1 GB) under any budget. The peak comes while a world is built:
   module texts written as JSON, read back and parsed. That churn is the next target, by passing values instead of
   text from the region writer through `ModuleSource` to the bundle.
4. **The weak caches are the larger unknown.** They need the same registry (weighed, reported) with the world's
   lifetime as their scope, so that a client can see what a world costs and drop derived views under pressure.

## Recommendation

- **Adopt the registry** as the one way to keep a memo, by layer: kyr-lang, runtime, player, setting.
  - It owns the budget: a small one for a spec worker, a larger one for the page, set by the host.
  - Each cache names its scope (process, world, life) and its weight.
  - A ratchet counts the caches not yet registered, and it only falls.
- **Ask every memo to earn its place.** With hits, misses and bytes reported per cache, a cache that saves no time is
  deleted, not tuned. The three measured here are the first candidates: `lately` and the declared files to delete or
  cap small, the text hashes to keep by the text's identity rather than its words.
- **Weak caches next:** world-scoped caches made through the registry, weighed, reported and droppable by budget.
- **Then the world's build churn** (finding 3), measured by layer against the start budget (OR-7850).
- **`smol` stays** for spec workers until a budget replaces it, then is measured again.

## The first slice on main, 14 December (OR-7971)

The registry landed in kyr-lang (`Caches` in packages/kyr-lang/src/caches.ts, `Cache` in cache.ts): each cache made
by name, layer and scope (process, world, life), each entry weighed, one budget over all of them that the host sets
(`Caches.player`, 24 MB, left alone; `Caches.lean`, 6 MB, for a spec worker through test/support/lean-caches.ts).
A parse is weighed at seven times its text's own weight (`Caches.parseScale`: on a cold walk ModuleBundle's file
parses weighed 45.2 MB so and gave back 47.5 MB when cleared).

- **What the strong memos hold now.** `scripts/performance/memo-weights.ts` counts every Map and WeakMap made while
  the engine imports (207, 171 of them weak) and peels the strong ones after the experience gate's walk. With the
  parse store warm, they hold about 3 MB together: the three dead memos the spike found are gone from main, and what
  remains is small. With the store cold (a new edition, a first start), `ModuleBundle.parses` held 47.5 MB (230
  parses) and nothing else held more than 1 MB.
- **Moved onto the registry:** ParseCache's parses (its own budget of text replaced by the one budget), and
  ModuleBundle's file parses, shared rules joined and situations drawn.
- **Deleted: none.** Each saves time: under a budget of none, ModuleBundle's parses cost the s0 start's composing
  about 300 ms (2186 → 2504 ms); the situations drawn are drawn once ahead and taken up again as they install.
- **Measured.** On the cold walk and the page's journeys after it, the heap at the end fell 449 → 410 MB at 24 MB
  (399 MB at 8 MB), the walk 36.4 → 34.8 s. The gate's warm walk is unchanged (after the start 156 MB, its plateau
  208 MB): what it holds is the world and the code (world-memory: 125 MB left once every named cache is let go), not
  the memos made at load.
- **The ratchet:** `scripts/memo-census.ts` counts the Maps and WeakMaps made as a module loads outside the registry,
  by layer (lang 47, runtime 57, player 98, setting 30, client 3), held in ratchets.json by test/small/memo-census.

Left: the weak caches keyed by a world, made through the registry with a world's scope and weighed; CompiledModules
onto the registry (its count limit, `keptMost`, still its own); the rest of the census, each memo earning its place.

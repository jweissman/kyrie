# The maturity path: one semantic pipeline

**The owner, 7 December (night)**, verbatim, handed to the lead of r3 "with respect to the architecture/maturity work":

````text
Kyrie has already built many of the mechanisms needed for maturity—stable world versions, read tracking, stamps, compiler phases, symbol tables, immutable campaign readings—but they do not yet form one continuous architecture.

The real critical path is to connect them.

Today the path is roughly:

```text
source text
  → Module-shaped parse
  → Module mutated by lowering
  → separate symbol table
  → Module cloned/renamed/validated again during installation
  → string-named runtime facts
  → whole campaign reading
  → whole screen and frame
```

The mature path should be:

```text
bronze source
  → bound semantic identities
  → immutable conformed silver module
  → installed gold state + precise change set
  → dependency-indexed projection
  → engine page rows
```

That is not a package-reorganization project. It is a sequence of representation and invalidation contracts.

# 1. The deepest architectural discontinuity: “bound” does not yet mean bound

The compiler now exposes `ParsedUnit`, `BoundUnit`, and `ConformedModule`, but these are primarily nominal boundaries.

In [module-phases.ts](/home/jweissman/work/kyrie/packages/kyr-lang/src/module-phases.ts:9):

- `BoundUnit` contains an ordinary `Module`;
- `ConformedModule` is a branded ordinary `Module`;
- `conformed()` simply returns `bound.module`;
- `cached()` can brand any `Module` as conformed.

Meanwhile, [ModuleMade.bind](/home/jweissman/work/kyrie/packages/kyr-lang/src/module-made.ts:33) constructs a module from declarations, but does not resolve its installation-level references. Conformance then mutates that same module in place:

- adds generated discovery entities;
- adds searches and escorts;
- lowers endings, records, and legacy forms;
- rewrites `done(...)`;
- attaches source-site metadata.

The real symbol binding happens later in the separate [SymbolTable](/home/jweissman/work/kyrie/packages/kyr-lang/src/symbol-table.ts:92). It correctly understands installation scope, imports, shared declarations, catalog kinds, ambiguity, and exact spans. But its binding results remain a side table. Runtime calls still contain string names.

That produces several problems at once:

- “conformed” modules can still contain unresolved semantic names;
- compilation and installation cannot reuse a genuinely closed artifact;
- downstream code repeatedly interprets names and namespaces;
- generators can bypass the same semantic path;
- identity/provenance exists for tooling but is not authoritative for execution;
- text and naming heuristics remain tempting because the runtime object does not carry the semantic identity.

## Expressivity critical path

The next language milestone should not be another grammar form. It should be:

> One declaration family whose references are resolved into the silver artifact and consumed by the runtime without looking the name up again.

Actions are the best first family because the infrastructure is already present and they connect authoring, receipts, offers, replay, and presentation.

A bounded implementation should produce something like:

```ts
type ActionId = {
  installation: string;
  declaration: string;
};

type BoundActionReference = {
  id: ActionId;
  source: SourceSpan;
};
```

The serialized form can remain stable strings. The important change is that silver and runtime code no longer treat a bare spelling as identity.

Acceptance should prove:

- every Action and Topic declaration has one installation-qualified identity;
- every reference is bound or rejected before installation;
- Scene and Mercy lowering retain the authored span;
- installation renaming changes presentation/storage names without changing declaration identity;
- runtime receipts, offers, and tracing use that identity;
- no consumer reparses source or searches prose;
- compile and bind budgets remain held.

Then repeat the pattern for relations, measures, observations, rules, routes, and promises. Do not generalize them all before the Action slice proves the representation.

# 2. `Action once` exposes the missing causal model

`Action once` looks mature at the language surface but still lowers into the legacy mechanism it was supposed to replace.

[world-receipts.ts](/home/jweissman/work/kyrie/packages/kyr-lang/src/world-receipts.ts:26) currently:

1. creates a private relation named `done_<action>`;
2. adds `not done_<action>` to the action’s requirement;
3. asserts that relation on success.

And a reference to `done(mend_roof)` is rewritten in place to `done_mend_roof()`.

So the feature is currently syntax sugar for a private latch. OR-7634 correctly identifies the problem.

This matters beyond implementation elegance. A relation says only that some fact is now true. A committed-action receipt should say:

- which semantic action was committed;
- in which installation;
- at which campaign revision or event;
- with which bindings, where relevant;
- whether it succeeded;
- what durable changes resulted;
- its causal predecessor or triggering choice.

That record can answer `done(action)` without inventing a relation declaration, support replay diagnostics, and explain why something is no longer offered.

## Maturity critical path

Make a receipt a first-class part of the committed event or gold state, keyed by bound `ActionId`. Then:

- `once` consults the receipt index;
- `done(action)` compiles to a receipt predicate;
- save/resume serializes receipts directly;
- replay compares them;
- narration and journals can cite the same causal record;
- Deem and tracing can follow authored action → committed event → consequences.

Acceptance should include:

- failed or interrupted actions create no receipt;
- a successful action creates exactly one;
- save/resume and replay preserve it;
- installation namespaces prevent collisions;
- the action’s source span is reachable from it;
- the corresponding `done_<id>` relation disappears;
- a migrated reference-loop latch is deleted.

This is a high-leverage maturity item because it joins expressivity, causal integrity, debugging, and authorial leverage.

# 3. The incremental architecture exists—but stops below presentation

The runtime already contains good incremental foundations.

[World](/home/jweissman/work/kyrie/packages/kyr-lang/src/world.ts:28) has:

- immutable world versions;
- copy-on-write maps by relation name;
- per-relation and argument-sensitive stamps;
- world lineage;
- read tracking;
- cached relation views;
- cheap content fingerprints.

[CampaignTick](/home/jweissman/work/kyrie/src/campaign/campaign-tick.ts:319) uses read sets and stamps to wake only rules whose dependencies changed.

[CampaignReading](/home/jweissman/work/kyrie/src/presentation/campaign-reading.ts:14) also attempts to provide one immutable reading shared by all projections.

But the incremental chain becomes coarse above the world.

`CampaignReading.parts()` invalidates the entire reading on changes to:

- installation count;
- elapsed time;
- minutes;
- running state;
- followed aim;
- log length and last event;
- the entire creature store version.

When invalidated, it recomputes `campaign.offered()` and throws away all derived readings. This does not exploit the finer-grained world stamps already available.

Then [ScreenModel.build](/home/jweissman/work/kyrie/src/ui/screen-model.ts:53) derives an extremely wide object:

- perception;
- offers and grouping;
- people and portraits;
- prices and trade;
- danger;
- map and chart;
- itineraries;
- knowledge;
- weather;
- objectives;
- companion state;
- services;
- combat help;
- expedition state.

Even worse, `ScreenModel.marks()` calls `campaign.offered()` again for each presented person at [screen-model.ts](/home/jweissman/work/kyrie/src/ui/screen-model.ts:123), instead of using the offer already held by `PlayerFrame`/`CampaignReading`.

Finally, [EngineHost.framing](/home/jweissman/work/kyrie/web/engine/engine-host.ts:384) unconditionally asks for the screen and then builds the rest of the frame. `frame()` applies itinerary charting even where the compactified game has no available map.

This explains the profiling result:

- simulation alone is comparatively cheap;
- the screen/frame is the ordinary act’s floor;
- routes, perception, offer grounding, forecasts, and narration dominate;
- speeding up `World.solve` would not solve the experience budget.

## Performance critical path

The actual performance program is to carry the world’s precise invalidation upward.

A good incremental projection boundary would look like:

```text
world changes
  → changed relation/measure stamps
  → invalidated player-reading nodes
  → invalidated screen sections
  → changed page rows
```

Not every screen needs a new architectural framework immediately. Prove it through three concrete cuts:

### Cut A: one authoritative offer

- compute `campaign.offered()` once per revision;
- pass that exact collection through `PlayerFrame`, `ScreenModel`, marks, prices, forecasts, and narration;
- prohibit presentation code from calling `campaign.offered()` independently;
- measure grounding count and decision time.

This advances integrity as well: every mark and every visible choice literally derives from the same rows.

### Cut B: subtract absent instruments

If no map is earned and no cross-hex route is in play:

- do not build the chart;
- do not plan itineraries;
- do not compute map rows;
- do not include their dependencies in the current reading.

This is better than memoizing map work that the player cannot see. It realizes the standing “optional instruments must be subtractable” direction.

### Cut C: dependency-indexed screen sections

Start with one expensive section—probably people/danger or map/routes—and retain it when none of its declared relation reads changed.

The oracle is simple:

- build the screen fully;
- build it incrementally;
- require exact equality;
- expose the number of rebuilt sections;
- require an ordinary local act to rebuild only the sections touched by its changes.

Only after these cuts should the project attempt a general projection graph.

# 4. Startup has two critical paths, not one

The current reporting often groups all startup latency together, but the code and measurements show two different problems.

## A. Kept-country start

The kept-country path has already improved from roughly 3.3 seconds to 2.0 seconds. Its remaining work is predominantly:

- installing the new company into an existing country;
- joining its module;
- populating creatures and ownership;
- validating/instantiating shared declarations;
- settling and projecting the result.

Relevant open defects include:

- OR-1363: population work repeatedly scans existing actors/outcomes during each install;
- OR-5411: every installation instantiates and validates shared material again;
- repeated first projection and settling work.

The critical path to OR-7850 is therefore:

1. measure the kept-country stages separately;
2. make `populate` proportional to newcomers;
3. retain validated shared-rule identity across instantiations;
4. join an installation as one batch rather than repeatedly joining/checking;
5. settle once;
6. project only the installed company and affected relationships.

This should be optimized independently of parsing.

## B. Fresh-process start

The disk [ParseStore](/home/jweissman/work/kyrie/src/campaign/parse-store.ts:18) persists ordinary `Module` objects. Its version is invalidated by a wide set of language, catalog, and campaign implementation sources. It also declares `copies = true`, so downstream compiled-module handling treats restored values as caller-owned copies.

The current measurements say a fresh process still spends around 1.4–2.25 seconds restoring or reparsing generated declarations despite a warm store.

The phase problem contributes directly: because “conformed” is still just an ordinary `Module`, the store cannot clearly say:

- this is parsed source;
- this is bound under vocabulary version X;
- this is conformed silver under compiler version Y;
- this is instantiated for seed Z;
- these are the dependencies that invalidate it.

The critical path here is a persistent silver artifact with a narrow key:

```text
source/declared-value hash
+ grammar/compiler version
+ vocabulary edition
+ imported declaration identities
= conformed module artifact
```

It should not be invalidated by unrelated catalog or application code.

## Direct generated values are the shared solution

Generators currently produce a large amount of Kyr text, which is then parsed back into structures the generator could have supplied directly. The owner’s new gate—generators hand bundle values, never text—is therefore correctly placed.

But the transition should be vertical:

1. count generated declarations travelling as text;
2. choose one reference-country writer;
3. emit parsed/bound input values with source-generator provenance;
4. run them through the same binder and conformer as authored source;
5. require eager text and direct-value outputs to be semantically identical;
6. delete that text writer and its cache;
7. ratchet the count down.

Do not let direct values bypass binding. That would make startup faster while making the language less authoritative.

# 5. The fact-key issue is real, but not the strategic bottleneck

[World.key](/home/jweissman/work/kyrie/packages/kyr-lang/src/world.ts:127) uses:

```ts
JSON.stringify([call.name, ...call.args])
```

The profile now reports roughly 330,000 calls during a start. The older profile found this a modest share of an ordinary walk, but its importance grows during bulk installation.

This should be fixed, but carefully. The JSON representation is also used by:

- `World.nameOf`;
- read-set tracking;
- counts and displacement;
- external scripts;
- deterministic comparisons.

A safe replacement is a canonical internal key with escaping or length-prefixing, plus a single compatibility conversion at persistence/debug boundaries. Better still, conformed relation identities could be interned for in-process keys while retaining stable serialized names.

I would place this after the large algorithmic startup cuts. It is a useful multiplier, not the primary architecture.

# 6. Platform separation is blocked by ambient setting knowledge

Although behavioral portability is proved, the generic player is not yet structurally generic.

For example, [ScreenModel](/home/jweissman/work/kyrie/src/ui/screen-model.ts:1) directly imports both generic mechanisms and setting/domain authorities:

- `Canon`;
- `Content`;
- `BackgroundCatalog`;
- fantasy-specific portraits and abilities;
- setting-wide item and ancestry knowledge.

This is a more important platform problem than the remaining directory layout. A generic player cannot be extracted cleanly while its projection asks global Westernesse/SRD authorities what an entity means.

There are two related problems:

1. domain information is not fully carried in the conformed module or campaign installation;
2. several ports are process-global rather than campaign-scoped.

The critical path is not to move `ScreenModel` into `kyrie-player`. It is to make one screen slice consume only:

- installed module vocabulary;
- campaign-scoped presentation resources;
- runtime facts;
- explicit player contracts.

A useful first cut would be people/portraits or item presentation:

- define the semantic data needed by that row;
- provide it through the campaign installation;
- remove the direct `Canon`/`Content` lookup;
- prove two campaigns with different domains in one process;
- then enforce the dependency boundary.

Once enough slices work this way, package extraction becomes mechanical.

# 7. Rule maturity still has an incomplete semantic contract

OR-7793 is closed, but the implementation deliberately leaves two follow-on issues:

- fixed-point evaluation is opt-in;
- OR-7781 records a mismatch between the host and reference interpreter for new bindings within a pass;
- no corpus module currently opts into settled semantics;
- ordered watches can rely silently on lag.

That is acceptable as a compatibility transition, not as an end state.

The maturity path should be:

1. define the exact fixed-point semantics against the reference interpreter;
2. hold host and interpreter equal for multiple bindings and cyclic cases;
3. report forward dependencies in ordered modules;
4. reject or diagnose non-monotone settled rule sets;
5. migrate one reference module at a time;
6. make settled semantics the default only after order dependence reaches zero or an explicit declared baseline.

This is not the top immediate P1 anymore, but it is a prerequisite for calling Kyr’s rules declarative.

# 8. Narration remains a semantic boundary problem

OR-5203 shows progress: action lines now carry some typed event information. But the remaining narrator still infers several meanings by comparing strings:

- fight conclusion;
- someone falling;
- an item already said to be gained;
- blow/roll/save rewriting;
- turning-point selection.

The proper endpoint is not “a better parser for narration.” It is:

```text
runtime event
  → typed feedback event
  → narration policy over events
  → formatted sentence
```

Formatting must be the last step.

This overlaps with receipts and semantic tracing. If actions, effects, rolls, gains, falls, and conclusions retain semantic identities, the narrator can merge/drop/rewrite by event kind and participants. That also makes prose variation safe: changing a sentence can no longer change behavior.

After action receipts, OR-5203 is the next best integrity slice.

# The real dependency graph

I see the core maturity program as this:

```text
Fresh evidence
     │
     ▼
Stable semantic identities
     │
     ├──────────────┐
     ▼              ▼
Real receipts    Bound silver artifacts
     │              │
     ▼              ├───────────────┐
Typed events         ▼               ▼
     │          Direct generators  Reusable installation
     ▼              │               │
Semantic narration  └───────┬───────┘
                             ▼
                    Precise change/read sets
                             │
                             ▼
                 Incremental player projection
                             │
                             ▼
                 Fast, trustworthy engine pages
```

Platform packages are an outcome of this graph, not a node near its beginning.

# Recommended execution order

## Gate 0: restore trustworthy measurement

The nightly has been red and the health reading is stale. Before claiming movement:

- restore current quality and performance readings;
- ensure timing-bearing specs have real entries in `test/timings.json`;
- separate kept-country, fresh-process, simulation, screen, frame, and browser figures;
- run the next cold round after the opening is stable.

Without this, every later optimization is hard to prioritize.

## Slice 1: authoritative Action identity

Deliver:

- bound Action/Topic identities in silver;
- exact provenance;
- one runtime consumer;
- no name lookup in that consumer;
- OR-7951’s planning split.

This is the prerequisite expressivity slice.

## Slice 2: real committed-action receipts

Deliver:

- receipt keyed by bound Action identity;
- `once` and `done(action)` over receipts;
- save/replay proof;
- one reference-loop latch removed;
- `done_<id>` lowering deleted.

This is the prerequisite causal-integrity slice.

## Slice 3: one offer per campaign revision

Deliver:

- one `offered` collection;
- every mark and menu row derived from it;
- no presentation call to `campaign.offered()`;
- decision-time and grounding-count improvements;
- full/incremental equality.

This joins one-projection integrity with performance.

## Slice 4: subtract map/routes and eager forecasts

Deliver:

- no itinerary or chart work without an earned/open instrument;
- forecasts computed outside the frame and retained by a valid dependency key;
- one ordinary act’s rebuilt screen sections reported;
- OR-7614 browser p95 remeasured.

This attacks the observed act floor.

## Slice 5: kept-country installation delta

Deliver:

- population proportional to newcomers;
- shared validation retained;
- one batched join and settle;
- affected projection only;
- OR-7850 under one second.

This is the shortest startup path players repeatedly feel.

## Slice 6: one direct generated silver family

Deliver:

- one generator emits values, not text;
- same binder/conformer as authored source;
- semantic equality against the old text path;
- generated-text count ratcheted;
- old writer/cache deleted;
- fresh-process start remeasured.

This joins language authority, platform separation, and startup performance.

## Slice 7: typed narration remainder

Deliver one OR-5203 family end-to-end from event to final formatting, deleting its string inference. Repeat family by family.

# What is not on the critical path

Based on the code, I would not currently prioritize:

- creating `kyrie-runtime` and `kyrie-player` directories;
- eliminating all 51 wrong-way imports;
- a handwritten Kyr parser;
- a Rust/Wasm runtime;
- general-purpose incremental computation before one screen section proves it;
- more surface forms before Action identity and receipts are authoritative;
- memoizing every expensive function;
- broad fixed-point migration before the host/interpreter contract is exact.

Those may become useful, but none removes the present serial blockers.

# The most important architectural call

If I had to choose one unifying architectural objective, it would be:

> Make the conformed silver module a real, immutable, bound artifact—not an ordinary `Module` wearing a type brand—and carry its identities and dependencies through committed events into the player projection.

That single direction unlocks:

- stronger Kyr expressivity without more syntax;
- real causal receipts;
- safe narration;
- direct generator output;
- narrower cache invalidation;
- reusable installation;
- incremental screen construction;
- campaign-scoped platform boundaries;
- better explanation and debugging.

The project already owns most of the pieces. The maturity work is now about making them one continuous semantic pipeline.
````

**The lead's reading** (7 December):

- Agreed: the order holds, and architecture moves only through the reference slice. Slices 3 and 4 are the act floor
  the perf map measured, and are taken first; Slices 1 and 2 are the Instruments stream's next language work, ahead
  of the generators' gate; Slice 6 keeps values inside the binder.
- §4B, corrected by measurement the same night: most of a fresh process's re-parse was no store at all. Only
  NodeBundleSource opened it, and the specs and walks host the engine on bundles in memory; preloaded, kite's first
  frame went from 8.2–8.5 s to 4.1–4.2 s (r3-1213). The narrow silver key (OR-7969) is still right, as invalidation.
- §5, measured: a fact key built by hand takes the same ~140 ns as Bun's `JSON.stringify`, so the gain needs a new key
  format, which moves every digest and kept trace. Left undone, as the analysis places it.
- Gate 0 is the morning's work: the nightly read and filed, the cold round after pulp lands.

**Rows:** OR-7964 (one offer per revision, Slice 3), OR-7965 (no chart or routes without a map, Slice 4), OR-7966
(no forecast in the frame unless kept, Slice 4), OR-7967 (one screen section kept by its reads, Cut C), OR-7968 (an
action's bound identity, Slice 1), OR-7969 (silver kept by a narrow key, §4B), OR-7970 (generators hand values, Slice
6), OR-7972 (one screen slice campaign-scoped, §6), OR-7973 (settled rules by default, §7). Already held: OR-7634
(receipts, Slice 2), OR-1363, OR-5411 and OR-7850 (Slice 5), OR-5203 (Slice 7), OR-7781, OR-7614.

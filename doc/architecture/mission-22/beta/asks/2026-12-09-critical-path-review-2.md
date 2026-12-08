# The critical path adjusted: an architecture review the owner passed on, 9 December (night)

**The owner, 9 December (night)**, verbatim:

````text
Here's some new arch feedback if it's helpful for sequencing --
````

**The review**, verbatim as the owner pasted it:

````text
Maturity progress is strong at the engine/language level and still weak at the player-consequence level. The critical path should adjust accordingly.

The biggest change is this:

> We no longer primarily need to invent the semantic architecture. We need to make the player experience consume it.

Action identity, committed receipts, one offer per revision, engine-owned map ways, phase types, and map subtractability are all real. Language Gates 1, 3, and 4 are met; Gate 2 is 2/3. Performance also moved substantially:

- start: 7.1 s → 4.7 s;
- decision: 27 ms → 17 ms;
- journey leg: 43 ms → 17 ms;
- browser p95: roughly 523/489 ms → 460/427 ms;
- experience gate: 39/39.

But the owner’s current complaint is more fundamental: “still very loose and not quite a game.” The new supported-slice failures explain why:

- acts do not clearly tell their consequences;
- the menu does not consistently impose a coherent hierarchy;
- the opening can be escaped without earning it;
- gold can still stop or loop;
- the script dialect is not yet genuinely authorial;
- combat has no meaningful stakes;
- progression does not appear in play;
- the world’s adventure corpus is not perceptibly present.

That is now the maturity frontier.

## My overall assessment

### Language foundations: strong progress

Met or essentially established:

- declaration identity;
- authoritative Action/Topic identity;
- exact provenance;
- phase distinctions;
- committed Action identity in events;
- identity-keyed `once`/`done` receipts;
- no private `done_<id>` latches;
- one migrated reference-loop latch;
- scene scripts across most of the corpus.

The next challenge is adoption, not foundation.

### Integrity: structurally strong, experientially incomplete

Kyrie can now know exactly which act was committed and preserve its receipt. But the player still may not know what that act changed.

That gap is visible in OR-8131:

```text
committed act
  → world writes
  → typed receipt exists
  ✕ player-facing consequences
```

This is the highest-leverage maturity problem now.

### Performance: moving decisively, still outside contract

The algorithmic direction is working. The reductions in decision, journey, start, memory, and browser time are too large to dismiss as noise.

But none of the formal performance targets is met yet:

- decision 17 ms against 15;
- still turn 63 ms against 30;
- leg 17 ms against 5;
- browser p95 427–460 ms against 300;
- full start 4.7 s against 1.

The encouraging part is that the bottlenecks are now specific:

- browser p95: first act, first way, and one slow narration-heavy ordinary way;
- first way: cast/Sittings recomputation during module take-up;
- made-ahead start: cold first screen and telling;
- fresh browser world: generated texts, around 10 seconds in the latest suspect reading;
- kept-country start: not yet measured cleanly in CI.

### Platform: enough proof; not the immediate frontier

Portable platform is proved. Map command authority and subtractability are excellent examples of how the separation should continue.

OR-7613—attention in the session—is still worth closing. But package extraction, edge elimination, and general platform restructuring should remain held. They are not blocking the first hour from becoming coherent.

### Product acceptance: the measurement has become more honest

The cold-play rubric v2 is an important maturity improvement. Earlier scores in the 80s were inconsistent with the owner’s experience because the player scored their own session and serious failures did not cap categories strongly enough.

A calibrated score around 32 may look like regression, but it is better evidence. The project should not optimize for preserving old cold scores.

## The most important critical-path adjustment

I would make OR-8131 the central cross-track item and join it explicitly with OR-5203.

The current sprint treats them sequentially:

1. committed changes told;
2. typed narration cleanup.

Architecturally they are the same program:

```text
committed event
  → typed consequences
  → relevance policy
  → narration policy
  → formatted lines
  → every client
```

Building OR-8131 as a separate mechanical “diff narrator” risks creating prose that dumps facts and then has to be reworked by OR-5203. Instead, define the typed consequence vocabulary once.

For example:

```ts
type Consequence =
  | { kind: "acquired"; item: EntityId; quantity: number }
  | { kind: "spent"; resource: EntityId; quantity: number }
  | { kind: "joined"; person: EntityId }
  | { kind: "condition"; subject: EntityId; condition: EntityId; gained: boolean }
  | { kind: "opened"; passage: EntityId }
  | { kind: "learned"; knowledge: EntityId }
  | { kind: "moved"; subject: EntityId; from?: PlaceId; to: PlaceId }
  | { kind: "fight-ended"; outcome: FightOutcome };
```

Then distinguish:

- player-relevant consequences that must be told;
- bookkeeping changes that remain silent;
- consequences already covered by authored prose;
- several changes that should merge into one line;
- consequences whose detail is deferred to a focused page.

That would directly advance:

- OR-8131;
- OR-5203;
- OR-8133’s coin count;
- promise fidelity;
- causal tracing;
- narration durability;
- client parity;
- cold-play trust.

It should land with a performance guard because more narration must not undo the recent browser gains.

## I would change the immediate ordering

The new sprint is directionally good, but the active queue contains broad new surface while a few bounded supported defects remain outside it.

I would order the near-term work as follows.

### 1. Clear the small supported defects already understood

First:

- land/finish OR-8059, the fight telling at 390;
- close OR-8092, the unearned walk out of the oubliette;
- finish OR-8094’s remaining silent stop and night loop.

These are direct trust failures in the supported first hour. They should not wait behind “all adventures in the hex” or perks.

OR-8092 in particular is exactly the kind of defect the queue rules say should displace a less urgent row: the opening claims confinement without enforcing it.

### 2. Build typed consequences and narration as one spine

Combine the implementation architecture of OR-8131 and OR-5203.

Acceptance should require:

- every committed change classified;
- every player-relevant consequence told or explicitly covered by authored narration;
- gathering a pile tells kind and count;
- joining, learning, opening a way, gaining/losing a condition, and spending coin are typed;
- fight-end, fall, gain, roll, and save handling use event kinds;
- no sentence matching for migrated families;
- all clients receive the same lines;
- narration remains durable in history;
- browser p95 does not regress materially.

This is now the maturity critical path.

### 3. Finish the one-menu contract

OR-8098 is the next product-architecture item:

- at most four selectable rows;
- paging and back are frame controls;
- no `More`, `Something else`, `Leave`, or `Back` masquerading as acts;
- engine-owned ordering and paging;
- parity across page, terminal, and runner.

Then OR-8133 becomes a small consumer:

- item focus in the same frame;
- pile collected in one press;
- count told through the typed-consequence pipeline.

This is better than implementing OR-8133 before the menu and consequence contracts stabilize.

### 4. Re-run the owner routes before adding more surface

Once the bounded first-hour defects, consequences, and four-row grammar land:

- replay the owner-style lives;
- replay the existing cold routes;
- verify no silent gold stop;
- verify every act tells what matters;
- verify no page exceeds four rows;
- do not yet run a fresh broad cold player.

A fresh cold round comes only after the known P1s are lowered into proofs and closed.

## I would modify the World critical path

OR-8125—placing all 59 adventures in the reference hex—is directionally consistent with compactification, but it is too broad as one operational step and could damage performance, menus, and coherence.

“Placed” must not mean “installed and active at startup.”

I would split the work into honest rows:

1. **Placement substrate:** every adventure has a deterministic topological placement descriptor, requirements, and stable identity.
2. **Lazy body:** an undiscovered adventure contributes no body, actors, rules, or menu rows to the active world.
3. **Findable hook:** a small hook can be produced by Explore, a keeper, evidence, or an appropriate check.
4. **Three proving adventures:** one discovered through each of the intended mechanisms.
5. **Corpus migration:** the placement/findability census rises in batches.

That prevents “60+ adventures in the hex” from becoming “60 adventures loaded into the first screen.”

The key invariant should be:

> Breadth exists as latent possibility; the player encounters only a sparse, causally selected surface.

OR-8126 and OR-8127—Explore and feature → keeper → hook—are therefore part of OR-8125’s architectural prerequisite, not merely later embellishments.

## Performance critical path: a slight reorder

The refreshed evidence changes the performance order.

### Browser p95

OR-7614 should remain after the consequence work because OR-8131 changes narration—the very layer contributing to the slow ordinary tail.

After OR-8131/OR-5203 stabilizes:

1. land the incremental Sittings/cast work for first-way module take-up;
2. measure first act, first way, and ordinary tail separately;
3. close p95 only on the actual FEEL line;
4. then optimize the remaining slow narration-heavy ordinary way if needed.

Do not build a general incremental projection system yet.

### Kept-country start

OR-7850 needs a clean CI measurement before implementation continues. Local readings varied from roughly 1.9 to 3.7 seconds with machine load.

Add the kept-country stages to a suitable CI instrument so the project has:

- restore;
- drawing;
- company installation;
- joined check;
- settle;
- first frame.

Then optimize the dominant current stage. Without this, OR-7850 is operating on historical attribution.

### Made-ahead browser start

OR-7110 remains a good target after the consequence/narration path:

- headless made-ahead first frame is now 364 ms;
- browser Play is around 1.2 seconds;
- first look/telling accounts for a meaningful part.

The gap is no longer country generation. It is browser startup, cold projection, and telling.

### Fresh-world start

OR-1138 is where direct silver construction may become critical. The latest cold browser reading attributed about ten seconds to texts, though the runner was suspect.

Take one additional reading. If confirmed, OR-8067—the first generated family delivered as values through the binder—should move ahead of further micro-optimizations. That would advance language Gate 6 and fresh-start performance together.

## Language critical path adjustment

The language path should now be:

1. typed consequences and narration;
2. make offered rows carry `ActionId` if OR-8079 is not already fully landed in the current record;
3. eliminate one OR-5201 page/engine inference using semantic identity;
4. finish the script dialect on the oubliette;
5. use friction from that rewrite to choose the next form;
6. direct-silver constructor;
7. only then generalize identity to another declaration family.

I would reconsider Gate 5’s wording. “An act with a person, and for an amount of gold” may be useful, but it should not become syntax built to satisfy the meter. The scene-dialect rewrite should demonstrate whether those are genuinely the next two repeated obligations.

The gate’s durable intent should be:

> The next product-driven form removes repeated private machinery from the reference experience.

If `with person` and `for gold` satisfy that, build them. If the script rewrite reveals a more urgent missing semantic form, split or revise the gate honestly.

## Script dialect: important, but constrain it

OR-8097 matters because the current conversion proved equivalence but not authorial usability. The owner is right: a script that remains mostly Kyr has not delivered the intended abstraction.

The oubliette is the correct bounded proof. Require:

- scene flow visible top-down;
- speech as speech;
- choices beneath the scene that offers them;
- links as explicit flow;
- conditions named once in authorial language;
- no raw Kyr on a page;
- complex rules allowed below the scene layer;
- identical stable IDs and player behavior;
- read aloud as part of review.

But do not resume the remaining 12-adventure conversion until this is right. Otherwise the project will replicate the wrong dialect fifty-nine times.

## Revised critical path

I would now express it as:

```text
Close bounded first-hour trust defects
              │
              ▼
Committed changes → typed consequences → narration
              │
              ├──────────────► item counts and one-press gathering
              │
              ├──────────────► eliminate text inference
              │
              └──────────────► trustworthy cold-play scoring
              │
              ▼
One menu, four rows, engine-owned paging/back
              │
              ▼
Replay owner routes: coherent first hour
              │
       ┌──────┴─────────┐
       ▼                ▼
First-way/browser p95   Script dialect proven
       │                │
       ▼                ▼
Kept-country/start      Direct generated silver
       │                │
       └──────┬─────────┘
              ▼
      Next cold acceptance round
```

The World stream can proceed alongside this only if its adventure placement is lazy and cannot enlarge startup or the first menu.

## What the maturity score now means

The unchanged “3 of 7 exits” understates progress because those exits are binary and strict. Internally, the maturity movement is real:

- language identity: established;
- language phases: established;
- receipts: established;
- one offer: established;
- map authority: established;
- subtractability: demonstrated;
- decision time: near target;
- journey time: substantially improved;
- experience gate: fully within bands;
- cold-play evaluation: recalibrated honestly.

The project is now failing less from missing architecture than from a missing final semantic projection:

> The engine knows what happened, but the player-facing experience does not yet consistently say what happened, why it mattered, and what to do next.

That is the adjustment I would make: put typed consequences and the four-row grammar ahead of further broad language, platform, world, or combat expansion. Once those land, performance and expressivity work will be evaluated against a coherent game rather than a moving collection of surfaces.
````

**Adopted (the lead, 9 December, night):** the revised critical path, with these calls. OR-8131 and OR-5203 are one
spine: one typed consequence vocabulary, every committed change classified (told, silent, covered by authored prose,
merged, deferred to a focused page), with a browser performance guard; told-1215 is its first half and Studio (OR-8136)
waits behind it. The bounded defects first: OR-8092 lands with dialect2-1215; OR-8059 is cut out of order-1214 as a
commit of its own; OR-8094's silent stop and night loop. OR-8125 split into five rows, the lazy invariant ("breadth as
latent possibility") its acceptance. The owner's routes replayed before new surface. OR-7850's stages measured in CI
before more cuts; OR-1138 read once more, OR-8067 ahead of micro-optimizations if confirmed. Gate 5's intent restated:
the next product-driven form removes repeated private machinery, chosen by the dialect rewrite's friction. The re-cut
backlogs are in sprint-2026-12-10.md.

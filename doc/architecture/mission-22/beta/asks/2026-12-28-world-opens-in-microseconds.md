# A world opened in microseconds, and the sittings' rough edges (the owner, 28 December)

A review the owner passed on, with a note of their own on the sitters' cut-outs at its end. Word for word:

> Kind of an interesting reflection on how we can get to microsecond world starts -- maybe useful for us
>
> ```
>
> Yes. **Microseconds are a credible target for opening a world.** I’d distinguish that from producing its first playable scene, which has to ground real actions and tell the player where they are. Right now those operations are coupled to writing and installing much of a country. The five-second wait tells us how much work the startup path does. It tells us very little about the floor.
>
> I ran a small in-process benchmark against the current relational store, with the inputs already in memory:
>
> | Operation | Median |
> |---|---:|
> | Create an empty `World` | **0.46 µs** |
> | Fork a prebuilt 10,000-fact world with `begun()` | **1.09 µs** |
> | Load 128 prebuilt facts | **52 µs** |
> | Load 10,000 prebuilt facts | **5.1 ms** |
>
> These are synthetic Bun measurements, with one relation and no generation, compilation, rule settling, or rendering. The useful result is the difference between **sharing an existing world** and **materializing facts**. Kyrie already has the cheap primitive. The startup path rarely gets to use it in isolation. [World constructor and structural sharing](/home/jweissman/work/kyrie/packages/kyr-lang/src/world.ts:41)
>
> ### What I’d formalize in the world layer
>
> **A world can be determinate before it is realized.** Opening it fixes the seed, generator and content versions, shared definitions, and the commitments that must be stable across visits. It can hold recipes for places that have never been built in memory. Realizing one of them uses a stable placement identity and produces an ordinary delta against the same relational world. Kyr declarations and the generator can both supply that substrate.
>
> The important distinction from the current approach is **what gets deferred**. Today the assembler draws and writes the country, then the campaign installs that country before it decides which separately packaged placements can wait. To get a step change, the distant site’s writer should never run at startup. There should be no interior text to serialize, no actors to instantiate, and no facts to project for that site. The work begins at the recipe when something actually needs it. [Country writing and composition](/home/jweissman/work/kyrie/src/world/world-assembler.ts:103) · [Country installation before placement deferral](/home/jweissman/work/kyrie/src/campaign/campaign-assembly.ts:50)
>
> The hardest part of the contract is **the difference between absent and unrealized**. A query shouldn’t conclude there’s no keeper because the site containing them hasn’t been built. A road, a rumour, or a distant institution’s effect on today’s prices may already matter and belongs in the early facts or rules. Interior contents can wait. Some cross-country queries may legitimately need a wider scope, but they should make that cost explicit. I’d keep queries read-only against a fixed revision and let the engine realize needed units at explicit boundaries. That preserves the distinction in your Esquire notes between querying, assembling, and committing a transition. [Current world definition](/home/jweissman/work/kyrie/packages/kyr-lang/src/world-definition.ts:1) · [Existing checks for dependencies that prevent deferral](/home/jweissman/work/kyrie/src/campaign/pending-placements.ts:259)
>
> ### The experiment I’d run
>
> Take **OR-8490** and split one real outlying site at the **writer boundary**. Keep its ID, approach, and whatever the first town can legitimately say about it. Leave its interior, inhabitants, and local rules as a keyed recipe. The first frame **and an immediate first command** should perform zero realization work for that site. On approach, use the existing placement machinery to commit the result. Compare the player-visible offers, consequences, and subsequent keyed draws with an eager run through entry and save/resume. This can use **OR-11006**’s ordinary-delta contract and **OR-2052**’s eager/background equivalence proof. [Country-level deferral](/home/jweissman/work/kyrie/doc/features/VI-platform/startup.feature:914) · [Shared placement operation](/home/jweissman/work/kyrie/doc/features/VI-platform/layers.feature:1907) · [Schedule-independence proof](/home/jweissman/work/kyrie/doc/features/VI-platform/testing.feature:96)
>
> Then hold the opening fixed and add **10× as many dormant recipes**. Count the distant writers invoked, entities materialized, facts installed, and rules considered. Measure **world open, first playable frame, immediate answered press, and first approach** separately. The decisive result would be that startup scales with the facts and rules the opening actually needs, while the untouched country adds little or no realization work. That is stronger evidence than one faster seed or a frame that displays sooner while the first command still waits. We’ve already observed that latter trade-off in OR-9363. [First-press deferral result](/home/jweissman/work/kyrie/doc/features/VI-platform/startup.feature:674)
>
> I’d put **microsecond world-open** in the kernel benchmark, and keep the **first playable frame and immediate answered press** as the product targets. Formalizing the world layer is worth doing now if it lets us prove that distinction in a real start. The first deliverable I’d want is a town you can actually play in while the rest of its country is still recipes.
>
> ```
>
> Just in passing: your cuts for some of the sittings are pretty rough and create grainy artifacts against the background. If it reads like a smooth outline that's one thing but jagged/gross doesn't meet the aesthetic bar here, we should be much a bit more thoughtful about composition

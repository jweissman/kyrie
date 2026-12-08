# The deployed page played, and the architecture reviewed again: the owner, 9 December (morning)

**The owner, 9 December (morning)**, verbatim:

````text
Good morning, let's try to keep pushing but -- still seeing some pretty major issues in the deployed application. Mystic's emblem is still not great; I noticed hovering changed the brightness of atlas indicators (they should not respond like that in general since the brightness may eventually become significant so it should always just be rendered the same regardless of hover states). But more worryingly I was definitely running into confusing scenarios -- it still seems like you can just walk out of the oubliette without breaking door or any skill check. It also felt like there were golden paths that seemed to lead in circles or else just peter out. I don't feel like the party limit is strictly enforced somehow. That said would be nice to try to make progress against maturity/language goals since I think that engine and arch clarity is probably how we get leverage on trust -- here's some arch review thoughts
````

**The review**, verbatim as the owner pasted it:

````text
The architecture has crossed an important threshold: several things that were previously only proposed as a shared maturity spine now exist on main and have produced product and performance effects.

The supported gate has fallen from fifteen P1s to eight. More importantly, those eight are concentrated:

- four startup/responsiveness defects;
- two remaining text-semantic defects;
- one guidance defect;
- one fight-layout defect.

That is convergence. The project is no longer facing fifteen unrelated maturity problems.

## What has genuinely changed

### The semantic identity path is real

Action and Topic identity now survives into the conformed module and committed event. The implementation proves:

- installation-qualified identities;
- references bound or refused before installation;
- Scene/Mercy provenance;
- identity surviving namespacing;
- committed events and traces consuming the identity directly;
- compile/bind budgets held.

The feature record is explicit in [installed-domains.feature](/home/jweissman/work/kyrie/doc/features/V-language/installed-domains.feature:24).

The next language-health reading should recognize OR-7968 as closed; the current health output was generated at an earlier revision and still reports it as blocking Gate 2.

### `once` and `done` now use real identity-keyed receipts

OR-7634 has closed. The old `done_<id>` relation family is gone. Receipts now use the language’s one protected receipt relation keyed by bound Action identity, and the first reference-loop latch has been migrated.

That is a larger maturity gain than its P2 classification suggests. It joins:

```text
authored Action
  → bound identity
  → installed act
  → committed event
  → durable receipt
  → done(action)
```

Save, resume, replay, installation isolation, and source lookup are all proved. The next health reading should show language Gate 4 met.

### One authoritative offer is established

OR-7964 is closed. A frame now asks what is offered once per campaign revision and carries that collection through presentation. The old repeated calls were cache hits, so this did not improve timing, but it closed an integrity gap:

> rows, marks, prices, refusals, skills, and other readings now consume one offer.

That was the right result even though it was performance-neutral.

### The map is now genuinely more subtractable

This is the strongest platform/performance result.

OR-7610 moved cross-country map ways into engine `MapWays`; the page no longer composes commands. That ownership fix then allowed OR-7965 and OR-8083 to land safely:

- hidden maps do not chart the whole map;
- travel asks engine navigation directly;
- a mapless frame plans no cross-hex leads;
- only relevant in-hex leads are planned.

The frame cost over twenty gold-led frames changed roughly:

- kite: 259–277 ms → 71–116 ms;
- a1: 223–232 ms → 60–65 ms.

That is exactly the desired architecture pattern:

```text
authority correction
  → subsystem becomes subtractable
  → unnecessary work disappears
```

The earlier failed optimization skipped the first step; the successful one proves the method.

### Scene conversion is now broad

The corpus has moved from 22 to 47 of 59 adventures in scene form. The mill/oubliette—the reference opening—is among them.

That means script form is no longer a prototype. The remaining twelve should be treated as aftercare and friction discovery, not as the central language project.

## Where we are by dimension

### Product: much narrower failure surface

Only two remaining supported P1s are primarily immediate experience defects:

- OR-7537: gold leads a weary company toward an expedition instead of the known bed;
- OR-8059: fight telling overlaps or clips at phone width.

These are bounded.

OR-7537 needs a priority rule: a blocking bodily need outranks an aim whose eventual acts remain possible but are currently unwise. The acceptance already distinguishes “ready to level” from “must rest,” which is good.

OR-8059 is a fixed-region composition defect: keep the heading’s height, scroll newest lines within the turn region, preserve the fade, and never move the choices. It should close with the required 1280/390 contact sheet.

After those two, the supported gate becomes almost entirely architecture and performance.

### Integrity: the remaining frontier is formatted meaning

The project has closed identity, receipts, one offer, and map authority. The principal remaining semantic-integrity failures are now OR-5201 and OR-5203.

OR-5203 is the important engine half:

- fight ends;
- someone falling;
- gains already told;
- blow/roll/save rewriting;
- turning-point selection.

Some typed feedback work already exists, but the remaining narrator still compares sentences. The endpoint remains:

```text
event
  → typed feedback
  → narration policy
  → formatted sentence
```

OR-5201’s page-side census can then be burned down family by family. This is no longer blocked on the absence of Action identity.

### Language: the foundation phase is essentially over

Language Gates 1 and 3 are met. Gate 4 should become met on the next current reading. Gate 2 is now blocked mainly by adoption:

- OR-7968’s identity representation is closed;
- OR-5201 remains;
- offered rows do not yet carry `ActionId`.

The most important next language row is therefore OR-8079:

> Every offered row carries the bound identity of the act it performs, and sessions match intentions to acts by identity rather than command spelling.

This is the correct second consumer of the identity work. Receipts prove identity backward into causality; offered rows prove it forward into interaction.

After OR-8079, use the identity to delete one OR-5201 inference. Then address typed narration. I would not prioritize `Action with person` or `for N gold` until that adoption chain is complete.

### Platform: one remaining authority closure

OR-7610 is closed. OR-7613 remains:

- attention state should live in the session;
- all clients should send the same attention events;
- all should draw the same resulting state.

That is the last current platform row in the active queue. It should close, after which broad platform restructuring should pause.

The 51 wrong-way edges, 28 cycle edges, and missing packages remain real debt, but the map result reinforces the correct policy: remove an ownership ambiguity, obtain a behavioral proof, and only then move structure.

### Performance: we must remeasure before choosing the next optimization

This is now the most important operational fact.

The official performance readings are still from December 4. Since then, the project has removed a large amount of map and route work from normal frames. The supported gate still quotes:

- browser p95 411–431 ms;
- start and first-frame numbers from before the newest projection cuts.

Those numbers may still fail, but they no longer describe the current frame path.

The next performance action should be measurement, not another optimization:

1. run the current FEEL/browser lane in CI;
2. refresh the quality walk;
3. separate first-way module take-up from ordinary mapless acts;
4. refresh kept-country start stages;
5. publish the current health reading.

The latest map work could materially move OR-7614, OR-7110’s cold first screen, and the first-frame component of OR-7850. We should not optimize around obsolete attribution.

## The critical path now

I see four serial gates.

### Gate 1: close the two bounded experience P1s

Close:

1. OR-8059, fight telling at 390;
2. OR-7537, bodily need before a currently inappropriate aim.

These are small enough that they should not remain mixed into an architecture campaign.

Then replay the existing affected routes. Do not start a fresh broad cold round while the supported P1s remain.

### Gate 2: establish current performance truth

The current health page correctly says performance has not been measured since December 4. Refresh:

- ordinary browser act p50/p95;
- first-way act;
- made-ahead Play → first frame;
- kept-country first frame;
- headless decision, turn, and journey leg.

This reading determines the order of the next performance work.

My expected decision tree is:

```text
If ordinary mapless acts now pass:
    isolate first-way/module-take-up work for OR-7614
else:
    profile the remaining screen/frame sections

If made-ahead browser start is near target:
    close OR-7110 before deeper startup work
else:
    optimize cold screen/telling

For kept-country start:
    continue OR-7850’s measured installation/settling cuts
```

### Gate 3: close the startup seam

The four remaining startup P1s are related, but not identical:

- OR-7614: ordinary browser act p95;
- OR-7110: made-ahead world, browser overhead and first look;
- OR-1138: freshly drawn world in the page;
- OR-23: the visible loading/interstitial experience.

The likely order is:

1. OR-7850 even though it is a requirement rather than a defect: kept-country first frame under one second;
2. OR-7110: made-ahead browser start;
3. OR-7614: first-way/module-take-up p95, if still failing after the map cuts;
4. OR-1138: fresh-world page path;
5. OR-23: delete the extra loading-screen kind once long work no longer requires it.

OR-23 should close last because its unwanted screen is partly a symptom of the time beneath it. Removing the screen before removing the wait would hide rather than solve the problem.

For OR-7850, the last accepted breakdown remains useful:

| Stage | Current approximate cost | Direction |
|---|---:|---|
| Beginning selection | 138 ms | retain/cache |
| Region drawing/writing | 390 ms | persist beside country |
| Restore/copy | 115 ms | structural reuse |
| Company installation | 340 ms | company delta only |
| Last kit and settle | 220 ms | one settle |
| Joined check | 130 ms | check only what joined |
| First frame | 274 ms before latest map cuts | remeasure now |

The latest map changes may already have reduced the final row significantly.

### Gate 4: complete semantic adoption

Once responsiveness is under control, the language/integrity sequence should be:

1. OR-8079: offered rows carry `ActionId`;
2. delete one command/word inference using that identity;
3. OR-5203: finish typed narration families;
4. finish the page-side OR-5201 census;
5. OR-8067: one generator family hands bound values to the bundle;
6. ratchet generated Kyr text downward;
7. only then select the next product-driven language form.

This moves the project from “the language has identities” to “the platform relies on those identities.”

## A revised dependency view

```text
Bound Action identity ──► durable receipt        [done]
         │
         └──────────────► identity-bearing row   [next]
                                  │
                                  ▼
                         no command/text inference
                                  │
                                  ▼
                         typed event narration
                                  │
                                  ▼
                         semantic page projection

Engine-owned map ways ──► map subtractability    [done]
                                  │
                                  ▼
                         cheaper ordinary frame
                                  │
                                  ▼
                         fresh browser measurements
                                  │
                    ┌─────────────┴─────────────┐
                    ▼                           ▼
             first-way p95               startup first frame
```

The architecture is now forming a coherent graph rather than a list of ambitions.

## What I would deprioritize now

I would not interrupt this path for:

- package extraction;
- general wrong-way-edge cleanup;
- all remaining scene conversions at once;
- settled-rule migration across the corpus;
- a general projection graph;
- the forecast redesign;
- new combat mechanics;
- additional Kyr surface forms;
- more world breadth.

The scene conversion can continue in small batches when it does not displace the critical path, but 47/59 is enough to establish the direction.

Combat design remains important, but OR-8059 is the current obligation. Fix the page’s semantic composition before commissioning action meters, AP, or a new battle system.

## Immediate order I would use

1. Close OR-8059.
2. Close OR-7537.
3. Refresh nightly, quality, FEEL, and start-stage measurements on current main.
4. File the current health reading so OR-7968 and OR-7634 register correctly.
5. Drive OR-7850 from the refreshed breakdown.
6. Close whichever of OR-7110 or OR-7614 the new measurements show is cheapest and most causal.
7. Close OR-7613.
8. Land OR-8079 and remove one OR-5201 inference.
9. Finish OR-5203’s typed narration.
10. Run the next cold round only after the supported P1 gate is clear.

## Bottom line

We now look like a project exiting architectural discovery and entering architectural adoption.

The major ideas are no longer speculative:

- semantic identity works;
- causal receipts work;
- one offer works;
- engine-owned map commands work;
- subtractability works and produced a large measured gain;
- scene-first authoring is broad.

The critical path is correspondingly simpler:

> Close the last two immediate experience defects, obtain current performance evidence, remove the startup/first-way waits, carry Action identity into offered rows and narration, then validate the resulting loop with a fresh cold player.

That is a much healthier position than even a day ago.
````

**Filed (the lead, 9 December):**

- The owner's play comes first: four defects filed, each P1 except the hover (P2): OR-8092 (the oubliette walked out of
  with no door broken and no check: the 8 December call that the slip is a sure act is overruled), OR-8093 (an Atlas
  indicator's brightness changes on hover), OR-8094 (gold paths that go round or peter out on the deployed page),
  OR-8095 (the company's limit not held). The mystic's emblem is the existing wanted scenario "The mystic's emblem
  reworked" (creation.feature), raised by this ask.
- Adopted from the review: its order (OR-8059 and OR-7537 first, then measurement on current main before the next
  optimization, then OR-7850, OR-7110/OR-7614, OR-7613, OR-8079 and one OR-5201 inference deleted, then OR-5203); no
  cold round before the supported P1 gate is clear; scene conversions in small batches only (55 of 59 are in scene
  form on raise2; the last three wait).
- Already in flight: OR-8059 rides on order-1214 (its full run pending); OR-7537 is the gold-care builder's next row.

**Rows:** OR-8092, OR-8093, OR-8094, OR-8095, OR-8059, OR-7537, OR-7850, OR-7110, OR-7614, OR-1138, OR-23, OR-7613,
OR-8079, OR-5201, OR-5203, OR-8067.

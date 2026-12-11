# An external review, 14 December (passed on by the owner "if it helps with sequencing")

Verbatim:

> Yes. The current checkout looks like it has crossed an important threshold: Kyrie is now architecturally coherent
> enough that its main maturity problem is no longer "can the engine support this?" It is "can the project close the
> loop between its machinery, its evidence, and the player's experience?"
>
> My short verdict:
>
> - Structural maturity: strong and improving.
> - Operational maturity: promising but not freshly proved.
> - Language maturity: real foundations, incomplete workflow.
> - Product maturity: still the limiting factor.
> - Platform separation: sufficiently proved for beta, internally untidy.
> - Performance: recent work may have changed the picture dramatically, but the official gate is stale.
>
> ## Where maturity is now
>
> The generated exit report says 4 of 7 beta conditions are structurally met:
>
> - Trust and integrity: met.
> - Authorial leverage: met.
> - Portable platform: met.
> - Independent acceptance: met.
> - Defect gate: not met.
> - Responsive play: not met.
> - Played quality: not met.
>
> That is a revealing shape. Kyrie has proved that it can be a platform, but not yet that its flagship product is
> mature.
>
> I would describe the maturity levels like this:
>
> | Level | State |
> |---|---|
> | One authoritative engine and projection | Achieved |
> | Reproducible, mechanically trustworthy play | Substantially achieved |
> | Responsive routine operation | Possibly close; current proof is stale |
> | A coherent language-to-runtime authoring system | Partly achieved |
> | A compelling, causally connected first hour | Not achieved |
> | A cleanly separated, independently evolvable platform | Proven externally, incomplete internally |
>
> The central risk has therefore inverted. Earlier, product work risked papering over weak architecture. Now
> architectural and presentation work risk continuing indefinitely without forcing a strong game loop.
>
> ## The most important recent movement
>
> ### Performance may be much healthier than the exit page says
>
> The official gate still reports browser settlement around 427–460 ms and every performance target unmet. But the
> current history contains materially newer work:
>
> - browser choice-to-paint p50 fell from 126 ms to 61 ms;
> - p90 fell from 258 ms to 94 ms in the measured 40-step wander;
> - world packing is now performed once instead of repeatedly sending roughly 16 MB of text;
> - expression parsing fell from 30.5 ms to 8.7 ms;
> - long sessions now report p90, slowest acts, and per-quarter medians.
>
> Those measurements do not automatically close OR-7614—the accepted browser spec, viewports, cold paths and CI
> conditions still govern—but they suggest that "browser acts are intrinsically too slow" may already be obsolete.
>
> The immediate performance priority should be a fresh official quality reading, not another speculative
> optimization.
>
> ### Trust is structurally met, but not experientially complete
>
> The trust gate now passes:
>
> - zero client focus divergence;
> - zero client-invented decisions;
> - strict Atlas census passes;
> - kept traces replay.
>
> That is a substantial achievement.
>
> But the supported slice still contains OR-8094, OR-8131 and OR-5203: gold can still lose continuity, consequences
> are not fully told, and narration still has text-derived behavior. Therefore "trust met" currently means the
> structural instruments pass, not that every first-hour interaction is trustworthy.
>
> That distinction should remain explicit:
>
> - Structural trust: met.
> - First-hour trust: blocked by known P1s.
>
> ### The planning system is exposing more honestly
>
> There are now 14 supported P1s across 211 declared rows, and 23 owner-reported P1s against played quality. That
> looks worse numerically, but it is largely healthier accounting: the supported surface and its failures have become
> more explicit.
>
> The problem is not the larger denominator or row count. The problem would be allowing those rows to remain open
> while adding unrelated surfaces.
>
> ## The next maturity level
>
> The next level is not another package, language construct, book, or visual application.
>
> It is:
>
> > The reference life is causally complete, fast, and authoritatively explained from action through consequence and
> > return.
>
> A mature reference expedition should demonstrate:
>
> 1. The player understands where they are and what matters.
> 2. No ordinary page overwhelms them with choices.
> 3. Guidance reaches a real destination without looping or silently stopping.
> 4. A fight presents meaningful danger and cost.
> 5. An action clearly reports its material and social consequences.
> 6. The world retains those consequences.
> 7. Returning changes the next departure.
> 8. All clients receive the same engine-owned page.
> 9. Routine interaction meets the latency budget.
> 10. The source reads like a fictional situation rather than compiled control machinery.
>
> That single demonstration would advance product, language, integrity, platform, and performance simultaneously.
>
> ## The critical path
>
> ### 1. Reconcile the evidence with the current implementation
>
> Run the current revision through the authoritative measurements and update the generated state.
>
> Specifically:
>
> - browser settlement at 1280 and 390;
> - cold and prepared Play paths;
> - first frame and first act;
> - decision, ordinary turn and journey leg;
> - consequence census;
> - text-inference ratchet;
> - owner-style seeded routes;
> - current supported P1 count and exit gates.
>
> The call: pause further performance optimization until this reading identifies what remains dominant. Recent
> improvements are large enough that the old profile is no longer a sound work queue.
>
> ### 2. Close the semantic spine
>
> OR-8131, OR-5203 and OR-5201 remain the highest-leverage architectural cluster.
>
> The mature invariant should be:
>
> ```text
> committed change
> → typed consequence
> → relevance classification
> → witnessed telling or deliberate silence
> → durable history
> → identical client projection
> ```
>
> Completion requires:
>
> - no player meaning inferred from labels or prose;
> - narration merging by event identity and kind;
> - every relevant committed change represented by a typed consequence;
> - every `covered` change carrying evidence of what told it;
> - unknown relations failing the census rather than defaulting to covered;
> - the exact text shown retained in history;
> - no measurable browser regression.
>
> The current consequence architecture is good, but the classification policy still deserves scrutiny. A namespaced
> fact should not be considered covered merely because its relation contains `__`; coverage should have a witness.
>
> This cluster is the best maturity investment because it simultaneously retires language, trust, narration and
> first-hour defects.
>
> ### 3. Finish one complete expedition–return causal chain
>
> Then concentrate Game and World work on this route:
>
> - finish OR-8094 gold continuity;
> - finish OR-8098's remaining More/Back/talk/trade violations;
> - consume the consequence spine through OR-8133's one-press pile;
> - make the first dungeon's combat genuinely dangerous under OR-8129;
> - make return produce a causally linked difference in the next departure, closing OR-2053;
> - replay the same route before opening more world surface.
>
> This is more important than placing the entire adventure corpus. Three excellent, discoverable situations that
> affect later play are more mature than 58 nominally installed adventures.
>
> ### 4. Turn language progress into an author workflow
>
> The language track has not been lost, but it needs a sharper outcome.
>
> Already achieved:
>
> - declaration identity;
> - authoritative binding;
> - distinct phase views;
> - receipt-backed `once` and `done`;
> - retained action identity at runtime;
> - early script dialect;
> - shared belief, testimony and debt concepts.
>
> The next sequence should be:
>
> 1. Close OR-5201: eliminate remaining semantic reads of words.
> 2. Finish one complete situation—the oubliette—in the script dialect.
> 3. Remove its remaining embedded Kyr and fence exceptions.
> 4. Apply one shared concept to a contrasting second adventure.
> 5. Measure the reduction in private flags, duplicated rules and source hops.
> 6. Expose source → compiled identity → committed event → consequence in the minimal Studio trace.
> 7. Only then select the next language form.
>
> I would revise Gate 5's practical interpretation. "An act with a person" and "an act for gold" should be proving
> cases, not a predetermined language design. The successful form is the one that removes repeated authorial
> machinery from real situations.
>
> ### 5. Treat internal platform separation as controlled debt
>
> Tethys already proves the portable lifecycle. Therefore the platform's next step is not broad extraction.
>
> Do this instead:
>
> - maintain the no-new-violations ratchet;
> - close ownership defects encountered on the critical route;
> - extract obligations only when both Westernesse and Tethys exercise the boundary;
> - move toward `kyrie-runtime` and `kyrie-player` after the contracts are stable;
> - do not interrupt the reference loop to chase all 51 wrong-way edges or 28 cyclic edges.
>
> The platform is externally credible but internally coupled. That is manageable debt, not the current beta blocker.
>
> ## Recommended order for the active queue
>
> I would order the work as:
>
> 1. Fresh authoritative performance and health reading.
> 2. OR-8131 + OR-5203 + OR-5201 semantic closure.
> 3. OR-8094 gold continuity.
> 4. OR-8098 final one-menu/frame-control closure.
> 5. OR-8133 as the consequence pipeline's consumer.
> 6. OR-8300 phone conversation containment.
> 7. OR-8129 consequential combat.
> 8. OR-2053 return changes the next expedition.
> 9. OR-8097 complete author-readable dialect.
> 10. OR-8125 only as three lazily discovered proving situations.
>
> OR-8432's journey-leg work can proceed when the fresh quality reading confirms it remains over 5 ms. It should not
> displace semantic closure merely because it is numerically crisp.
>
> ## What to hold
>
> Until that route is proved, I would hold:
>
> - additional encyclopedia depth beyond defects and existing commitments;
> - mass corpus conversion;
> - broad package extraction;
> - new presentation applications;
> - Kyrie TV;
> - generalized Studio work;
> - generalized model checking;
> - more world breadth near the starting settlement.
>
> The encyclopedia work is polished and architecturally sound, but it is now surface beyond the critical maturity
> constraint. The danger is that attractive, bounded work outcompetes the harder causal loop.
>
> ## The decisive milestone
>
> The next maturity milestone should be stated in player terms:
>
> > A player can begin quickly, prepare, enter the deep, survive a consequential encounter, discover and gather
> > something in one intention, return to a town that recognizes what happened, and see a concrete reason why the next
> > expedition will differ—without a confusing page, silent consequence, broken lead, or perceptible wait.
>
> When that is true and held by a seeded journey, an adversarial player, the browser timing gate, and a cold round,
> Kyrie will have moved from "an impressive engine with a playable product" to "a mature product built on a credible
> platform."

## The lead's take, and the calls (14 December)

The review is right about the shape, and this morning bore it out: the nightly had been red in five places for up to
two weeks, unread, while new surface landed. Adopted:

- **The fresh reading is tonight's nightly,** with everything landed today (the fight told by its outcome, the
  browser and suite mends, the openings' false gold). It is read first thing tomorrow, and no performance
  optimisation is started before it. A dispatched run now would cost a whole second nightly, and this afternoon's
  work does not wait on it.
- **The queue's order is the review's,** the semantic spine first (OR-8131, OR-5203, OR-5201). Its acceptance takes
  the review's wording: every covered change carries the witness that told it, and an unknown relation fails the
  census. Checked against the code: ActConsequences marks whole kinds covered (whatever was learned, wherever the
  company came) with no witness carried; the consequence census reads an act's ownership from the `__` namespace.
- **OR-8125 is narrowed** to three discoverable proving situations in the home hex that change later play, not the
  corpus placed whole. This is the afternoon's creative work: the owner asked for fun first-hour activities, and three
  such situations are what the review asks for.
- **Held:** encyclopedia depth beyond its defects, Kyrie TV, mass corpus conversion, broad extraction, generalised
  Studio. Of this morning's lookbook ask, the inventory alone (OR-8572) goes on, as the instrument for OR-8541 and the
  one-press pile (OR-8133) on the critical route; the page MWE (OR-8571) waits behind the route.
- **The decisive milestone** is the review's sentence, in player terms; the beta gate's played quality is read against
  it.

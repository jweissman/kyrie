# What an Atlas indicator says (the owner, 28 December)

The owner: "Some interesting reflections on atlas indicators -- I think this one is pretty deep, since it goes to perceptual trust in the presented model; but also I worry we've accumulated a lot of cruft/baggage around them and haven't really thought their ontology?", and with it an external review. Verbatim, its links made relative:

> Yes. The Atlas has a coherent structural pipeline, but it does not yet have one coherent global definition of “valid indicator.” That distinction matters: the implementation can prove every local contract it currently measures while the player still experiences a misleading or incoherent model.
>
> The current pipeline is genuinely substantial:
>
> 1. An opportunity aspect is inferred in [aspects.ts](../../../../../src/presentation/aspects.ts).
> 2. [ground-rules.ts](../../../../../src/presentation/ground-rules.ts) determines whether the player is entitled to perceive that claim.
> 3. [attest.ts](../../../../../src/presentation/attest.ts) attaches a witness.
> 4. [fold.ts](../../../../../src/presentation/fold.ts) propagates witnesses through drawers, places and routes.
> 5. [emphasis.ts](../../../../../src/presentation/emphasis.ts) converts the claim into the setting-defined visual grammar.
> 6. [runner-fidelity.ts](../../../../../src/cli/runner-fidelity.ts) separately asks whether executing an action produced a corresponding outcome.
>
> That is good architecture for provenance. It prevents arbitrary client decoration and establishes that a mark came from something in the engine projection. But “has a witness” currently covers several semantically different promises.
>
> A mark can mean:
>
> - This action will do the marked thing now.
> - An action inside this drawer will do it.
> - This passage leads toward somewhere it can be done.
> - This person might be willing to do it.
> - This situation presently contains danger or wonder.
> - This action has a chance of producing the outcome.
> - This is relevant to the player’s current aim.
>
> Those are not interchangeable claims. Yet they are frequently represented by the same aspect and nearly the same visual treatment.
>
> ## Where the global rules pull apart
>
> There are several concrete tensions between doctrine and implementation.
>
> First, DR-009 says facets are inferred from “what Kyr does.” But [aspects.ts](../../../../../src/presentation/aspects.ts) derives many aspects from promotion reasons such as `asked`, `spoils`, `danger`, `unvisited`, or `toward`. Those explain why a row was promoted; they do not necessarily describe what pressing it will cause. Ranking provenance has become part of the semantic promise.
>
> Second, DR-124 says that a row does what it says in one press. Folding deliberately allows an opener to inherit the mark of an inner action. Structurally, this is well witnessed: the opportunity really is inside. Experientially, however, pressing the marked row may only open another drawer. “Contains a blue opportunity” and “this press teaches you something” need different contracts.
>
> Third, DR-031 describes Atlas colour as opportunity in the current scene, while directional witnesses allow marks for remote opportunities. Faintness captures some distance, but distance is only one distinction. It does not express “inside,” “conditional,” “attempt,” or “present state.”
>
> Fourth, grounds encode radically different confidence levels. A payoff ground can say someone “may have something for you”; companionship can be grounded because someone “might go with you”; wonder is essentially grounded by immediate uncanniness. The same hue can therefore represent certainty, inference and possibility. The internal model knows these distinctions; the indicator grammar mostly discards them.
>
> Fifth, the Atlas is described as setting-owned in [atlas.mercy](../../../../../data/rules/atlas.mercy), but only its appearance is truly setting-owned. The semantic handling of the known aspect names is repeated in `Aspects`, `GroundRules`, and `RunnerFidelity`. Adding a new aspect with actual meaning still requires coordinated TypeScript changes.
>
> Finally, the headline measurements are narrower than “the player was never misled”:
>
> - The strict Atlas census primarily proves that first-act coloured claims are grounded.
> - [atlas-honesty.ts](../../../../../scripts/atlas-honesty.ts) checks marked command rows along selected routes.
> - Chance failures are treated as conditional promises rather than breaches.
> - Exploration is not treated uniformly with coloured aspects; OR-8305 records unkept exploration promises outside the main breach count.
> - Folded, directional and place-level indications are covered by separate structural tests rather than one end-to-end validity model.
>
> So “zero Atlas breaches” is valuable evidence, but it currently means something closer to “the particular classes of claim this instrument recognizes have witnesses and matching outcomes.” It does not prove global perceptual honesty.
>
> ## The missing architectural object
>
> I think the missing center is an explicit `AtlasClaim`, rather than passing around an aspect string plus loosely associated ground and witness:
>
> ```ts
> interface AtlasClaim {
>   aspect: AspectId;
>   support: CommandId;
>
>   mode:
>     | "direct"       // this command fulfils the promise
>     | "contains"     // this control exposes the supporting command
>     | "toward"       // this step moves closer to the support
>     | "state";       // describes something presently true
>
>   certainty:
>     | "assured"
>     | "conditional"
>     | "chance";
>
>   ground: Ground;             // why the player may perceive it
>   promise: OutcomePredicate;  // what would keep the claim
>   revision: number;           // world state against which it was attested
>
>   freshness?: "new" | "repeatable" | "spent";
>   distance?: number;
> }
> ```
>
> Then the global rule can become precise:
>
> > An Atlas indicator may be rendered only when its claim is epistemically grounded, currently supported or reachable, visually qualified for its mode and certainty, and checkable against an explicit fulfillment rule.
>
> This would unify the existing machinery rather than replace it:
>
> - Ground rules supply `ground`.
> - Attestation supplies `support` and `revision`.
> - Folding preserves the claim while changing `mode` from `direct` to `contains` or `toward`.
> - Emphasis renders both aspect and qualification.
> - Command consequences check `promise`.
>
> Crucially, the fold must preserve the supporting leaf and claim mode instead of collapsing everything back to `aspects: string[]`.
>
> ## Each aspect also needs a semantic contract
>
> The aspects in [atlas.mercy](../../../../../data/rules/atlas.mercy) are not actually one ontological category:
>
> | Aspect | What it principally claims |
> |---|---|
> | Undertaking | Relevance or progress toward an intention |
> | Danger | A perceived present hazard |
> | Payoff | A prospective beneficial consequence |
> | Knowledge | A prospective epistemic consequence |
> | Wonder | A remarkable present state, sometimes an opportunity |
> | Companionship | A social affordance with varying certainty |
> | Exploration | Novelty or direction toward unseen world state |
>
> Trying to validate all seven as “press command, observe matching delta” will remain awkward because danger and wonder can be state assertions, while payoff and knowledge are usually consequence promises.
>
> The contract should therefore be per aspect *and mode*. For example:
>
> - `knowledge/direct`: executing the command adds new knowledge, testimony, or tried information.
> - `knowledge/contains`: this control exposes a reachable `knowledge/direct` command.
> - `danger/state`: a player-perceivable hazard currently exists.
> - `exploration/toward`: this step advances a route to unvisited or newly revealed world state.
> - `payoff/chance`: the action genuinely attempts a typed gain, and the presentation makes the contingency perceptible.
> - `wonder/state`: something presently uncanny exists; it should become spent if repetition reveals nothing further.
>
> That last rule would directly address defects such as repeated inert marvels continuing to appear violet.
>
> ## What I would do next
>
> I would make Atlas validity a focused architectural slice, without redesigning its appearance yet.
>
> 1. Write one canonical “Atlas claim validity” contract that reconciles DR-008, DR-009, DR-010, DR-031 and DR-124. Define `direct`, `contains`, `toward`, and `state` explicitly.
>
> 2. Introduce `AtlasClaim` around the existing data without changing rendered output. Record the support command, claim mode, ground, certainty and originating reason. This will expose where information is currently lost.
>
> 3. Separate promotion reasons from aspects. `Why` may continue to select and rank rows, but it should cease being the final authority for the semantic promise. Claims should eventually derive from typed affordances and predicted consequences.
>
> 4. Replace the regex-based outcome interpretation in [runner-fidelity.ts](../../../../../src/cli/runner-fidelity.ts) aspect by aspect with the campaign’s typed consequence data. The present regexes form a second, partially independent Atlas ontology.
>
> 5. Run one unified census over every visible surface: direct action rows, drawer openers, lenses, rail diamonds, places and directional indications. Report separately:
>
>    - grounded claims;
>    - supported/reachable claims;
>    - fulfilled or correctly qualified promises;
>    - perceptually understood claims.
>
> 6. Bring exploration into the same model instead of leaving unkept instances “quiet.” Either it is a genuine opportunity claim with a fulfillment rule, or it is a separate navigational notation.
>
> 7. Close the perceptual gap represented by OR-1134. A cold player should be able to infer what a mark promises and whether it means “now,” “inside,” “toward,” or “possibly.” Mechanical provenance cannot substitute for this test.
>
> My overall judgment is therefore: the Atlas is not architecturally incoherent, but its coherence currently stops at provenance. It has strong answers to “where did this mark come from?” and increasingly good answers to “was the player allowed to know it?” It has a fragmented answer to the more important question: “exactly what proposition did the system just communicate, with what confidence, and what would make that proposition true or false?”
>
> Making that proposition first-class is probably one of the highest-leverage integrity improvements available. It would improve trust, simplify the presenter, remove duplicated semantic interpretation, and give the language a clearer target for expressing affordances and consequences.

## What the lead found, and took

Read against the code, and over 54 turns of two kept routes (the golden walk and the ninth cold play: 68 marks, each
place, act and aspect once):

- **How far off.** 24 marks promise what the press itself does, 12 something inside the row, 32 something farther along
  a way. The fold already keeps this, as witnesses with the inner act's id and "direct" or "directional"; nothing names
  it, checks it or counts it by surface. So the review's `AtlasClaim` is a name for what the witness should say, not an
  object to add beside the four there are (Claim, Witness, Leaf, Attested).
- **Certainty.** 13 of the 23 marks of knowledge, gain or company stand on a ground that says only "may". 20
  of the 23 were kept when pressed: the engine knows they are true. "May" is what the company could know of it, not how
  likely it is. A check's chance is said by the row's words already ("unlikely · one try").
- **Grounds that cannot refuse.** Anything uncanny, anyone who might pay, tell or come along: each has a ground whatever
  the company knows. The mark there is the engine's courtesy, and the census counts it as evidence.
- **Exploration.** 24 of the 68, led for seven different reasons, one of them the way back out. It is a leftover, not a
  promise, and has no colour already.
- **State.** Marks stand on action rows alone (DR-031), so none need describe the world: danger and wonder are promises
  about a press like the rest. The review's fourth mode is left out.
- **What keeps a promise** is read by regular expressions over change lines, a second list of what the aspects mean. On
  this sample they misjudged no gain, though they would take coin spent for coin gained.

Decided as DR-369. Rows: OR-10740 to OR-10744; OR-8305, OR-2431 and OR-1134 stand where they are.

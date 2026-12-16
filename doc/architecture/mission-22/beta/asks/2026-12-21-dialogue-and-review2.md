# The owner, 21 December (r4, evening): Wenna's dialogue, the prose's mouthfeel, and a second architecture review

## The play notes

Verbatim ("Just some quick playtesting notes, don't let it derail you -- please keep doing derisking and research in the
foreground ahead of working tracks"):

> Wenna needs to be handled much more deftly in the prologue. But more generally perhaps conversation and dialogue need to be more unified. For instance, one of the first menu items is "Ask Wenna how to get out". But this must be treated specially, and not even properly as dialogue, because it doesn't show up in her actual conversation menu if I go to speak with her! A few questions come up: are we narrativizing dialogue? Maybe a good rule would be to forbid that -- I'd rather expand conversation to handle multiple speakers than have convesration that isn't semantically conversation in the engine!
> The mouthfeel of the language is still ugly and harsh with no sense of sonority or radiance. It's all flat and heavy and deathly, interminably, insufferably dull. I'm not sure how much more plainly I can even articulate it. I'd almost declare dialogue bankruptcy and suggest we rewrite every line as it currently stands but given that I'm currently not even sure all dialogue is even properly modeled as such, maybe we wait on constraints like that. I'll just keep a running sample of things: "Then stand where the ladder lands." Wenna, again speaking _indirectly_ and not through a proper conversational flow. It may be that ultimately we _do_ want to collapse conversation back into the normal resting scene and just hover a portrait -- again ideally the person/portrait is just an 'instrument' in the exact same environment. But for now I think it's probably best to keep it logically separate (again the nice old master portrait view is one of the nicest pages in the game, although -- again most of this is borrowed aura from the actual power of the art)

## The review

Verbatim ("Here's a new arch review if it helps with sequencing at all, hopefully something useful there for us to take away:"):

````text
We are substantially closer to a coherent architecture, but not yet to a maintainable platform. The important shift is that the intended seams now exist in code. The remaining work is to make those seams authoritative and economical.

My overall verdict:

- Structural separation is strong.
- Semantic ownership is approaching coherence.
- Authorial expressivity has its first convincing proof, but not yet repeatable leverage.
- Performance remains the forcing function that will determine whether the architecture is genuinely mature.

The checked-in health snapshot predates current HEAD, so its exact defect and timing counts are stale. The current planning view reports 11 supported-slice P0/P1 defects, while the older health snapshot reports 18. I would not claim new performance progress until the nightly evidence is refreshed.

## What has genuinely improved

The logical architecture is no longer the main problem. The layer gate reports zero wrong-way dependencies and zero folder cycles. The non-Westernesse lifecycle is proved. Client decisions and focus parity are at zero. Those are meaningful achievements, not document assertions.

The command spine is also becoming real:

- `CampaignEvent` carries authoritative act identity and typed consequences in [campaign-types.ts](/home/jweissman/work/kyrie/src/campaign/campaign-types.ts:75).
- `CommandCoordinator` now owns transaction completion, receipt creation, transcript steps and the post-command projection contract in [command-coordinator.ts](/home/jweissman/work/kyrie/src/session/command-coordinator.ts:49).
- `CommandResult` is the one hand that constructs and records the command’s successive parts in [command-result.ts](/home/jweissman/work/kyrie/src/campaign/command-result.ts:12).
- The browser is receiving engine-owned questions for place, talk, lenses and fight hands rather than inventing their menu structure.

The language track has also moved beyond grammar experimentation. The Oubliette is now entirely its `.scene` source, with its lowered declarations retaining source provenance. The relevant focused gates passed locally: 23 tests across layers, command identity, transactionality, text inference, script ownership and the opening passed in 2.87 seconds.

That is the strongest position Kyr has been in.

## Where maintainability is still weak

The principal weakness is no longer dependency direction. It is the width and incompleteness of the player/runtime protocol.

Although `PlaySession.command()` returns the intended `Commanded` value, the production browser still calls `session.perform()`, then reconstructs the rest itself:

- It captures before/after player state.
- It invokes `ActionFeedbackView.read`.
- It builds another `PlayerFrame`.
- It constructs its own transcript entry and movement interpretation.

That is visible in [engine-host.ts](/home/jweissman/work/kyrie/web/engine/engine-host.ts:223). Terminal, runner and autoplay code also continue to reach directly for `PlayerFrame`, `PlayerView` and session internals.

So the new protocol exists, but the main consumers do not yet live on it. Until they do, every semantic change still has several downstream integration sites.

There is also a subtle correctness hole in the current projection carrier. [CommandProjection](/home/jweissman/work/kyrie/src/session/command-projection.ts:5) captures the mutable `Campaign` and computes the frame only when first requested. If command A returns, command B runs, and only then A’s projection is requested, A can observe B’s campaign state. Current clients may sequence around that, but it is not a safe public result contract.

The logical layer lint is valuable, but it permits a very broad player-to-runtime surface. `PlayerFrame` exposes `campaign`, `world`, and `offered` directly in [player-frame.ts](/home/jweissman/work/kyrie/src/presentation/player-frame.ts:22), and roughly 119 presentation files import campaign/session code. Zero wrong-way edges therefore means “dependencies point downward,” not yet “the platform has a narrow, stable API.”

That is why extracting `kyrie-runtime` and `kyrie-player` now would mostly put package names around a large internal interface.

## Where expressivity really stands

The Oubliette is a genuine language victory, but it also reveals the next problem very clearly.

It is now one 602-line script instead of a script plus parallel Kyr. That eliminates dual authority, preserves provenance and is far easier to inspect structurally. But it still contains:

- roughly 150 lines of glossary predicates;
- a long collection of private flags;
- many aims repeating overlapping conditions;
- incident ordering encoded indirectly through those conditions;
- fairly literal relational logic beneath author-friendly names.

See the glossary and stakes in [opening.scene](/home/jweissman/work/kyrie/data/openings/oubliette/opening.scene:78) and [opening.scene](/home/jweissman/work/kyrie/data/openings/oubliette/opening.scene:231).

So OR-8097 proves that the dialect can own a complex adventure. It does not yet prove that authors can express complex adventures economically. “Zero Kyr beside the script” is a valuable ownership metric, but it can conceal complexity moved into glossary aliases.

The corpus makes the same point: the new ratchet still counts 53,077 lines of Kyr across 62 folders containing scripts. The contrasting Adit conversion, OR-9162, has already identified three missing capabilities: exposing a chosen member to a hazard, a scenario-specific consumable/healing kind, and authored yielding. That is exactly the kind of second proof the language needs.

## The critical path I would use

### 1. Make `Commanded` the actual public lifecycle

Migrate browser, terminal and runner world acts to:

```text
Given { key, act }
    → Commanded {
        result,
        receipt,
        transcript step,
        stable post-command revision/projection
      }
```

The acceptance should be concrete:

- No client reconstructs before/after action feedback.
- No client independently builds the post-command frame.
- A test executes A, executes B, then asks for A’s projection and still receives A’s frame.
- Fault injection continues to prove that world, history, receipt and projection commit or roll back together.
- Focus-only client navigation remains clearly separate from world commands.

This is the highest-leverage maintainability step because it turns the coordinator from an internal helper into the actual platform boundary.

### 2. Close the semantic representation leaks

OR-5201 is down from 46 word reads and 32 ID spellings to five and one. The remaining reads are mostly map signs, tower shape, road context and one repeated “why.” Finish them with typed fields supplied by the engine.

More importantly, stop treating serialized world-change strings as an internal semantic API. `WorldChange` has successfully centralized their parsing, but the mature direction is:

```text
structured world delta
    → consequences, narration, invalidation, trace
    → serialized history at the persistence boundary
```

The command result should carry structured changed relations/entities while it is live. Durable prose and string history can remain, but runtime and presentation should not deserialize their own output to recover meaning.

This closes language Gate 2 and completes the source-to-result semantic chain:

```text
script source
→ bound declaration identity
→ grounded act
→ committed delta
→ typed consequences
→ telling and projection
→ durable history
```

### 3. Turn the semantic result into the performance architecture

The project already has `CampaignReading`, `PlayerRevision`, `WorldReads` and per-frame reading caches. What it lacks is sufficiently precise invalidation across commands. Consequently a new revision still tends to recompute broad legal-action and presentation graphs.

Use the structured command delta to identify which relations, entities, clock components and log components changed. Then reuse unaffected computations:

- legal actions;
- knowledge and perception;
- aims and gold continuity;
- question/menu construction;
- routes;
- narration inputs.

This is the real overlap between maintainability and performance. Explicit dependencies make code understandable and testable; they also make incremental computation possible.

The proof should remain behavioral equivalence plus the existing targets: decision under 15 ms, non-journey turn under 30 ms and journey leg under 5 ms. No cache should land without an eager-versus-incremental equivalence test.

### 4. Use the Adit as the second expressivity proof

Complete OR-9162, but classify each missing form before adding syntax:

- Is chosen-member exposure a general act capability?
- Is scenario food a catalog/domain declaration rather than scene language?
- Is yielding a reusable incident outcome?

Only concepts shared by the Oubliette and Adit—or clearly demanded by another contrasting case—should become language forms.

The acceptance should measure more than “no `.kyr` file”:

- fewer private flags;
- fewer repeated glossary conditions;
- fewer source-to-behavior hops;
- complete source provenance into the command result;
- no increase in generated control machinery;
- the existing Adit pin remains play-identical.

The obvious subsequent language concept is explicit incident dependency. The Oubliette itself says the script cannot express that one incident waits on another. Encoding that relationship once would remove repeated conditions from aims, scenes and culmination logic. That is exactly the kind of stronger concept Kyr should add.

### 5. Narrow the API, then extract packages

Once clients consume `Commanded` and a frame no longer exposes unrestricted campaign internals, add an import gate for public entry points—not merely layer direction. For example, player code should import runtime through a small exported surface rather than any file under `src/campaign`.

Only then physically extract `kyrie-runtime` and `kyrie-player`. At that point the move confirms a contract. Before that, it risks canonizing accidental access.

## What I would adjust in the active path

I would use the currently free third platform slot for OR-5201 and treat it as paired with the command-result work. It should not remain outside the active queue while it is the sole blocker of the language track and a prerequisite for clean incremental projection.

The resulting architectural sequence is:

1. Refresh the evidence floor and repair nightly/inner-loop confidence.
2. Make `Commanded` stable and migrate the browser first.
3. Close OR-5201 with typed semantic fields and structured deltas.
4. Drive incremental projection from those deltas.
5. Prove the script dialect on the Adit and add only the shared missing concepts.
6. Enforce narrow public imports.
7. Extract runtime and player packages.

I would not split Campaign or the presenter merely because they are large, and I would not begin a broad package move. Campaign and presentation are legitimate logic centers. The maturity goal is a strong, typed, immutable protocol between them—one that authors can trace and clients can consume without reconstructing meaning.
````

## Filed (21 December)

- OR-9500 (direction, P1): no dialogue narrativized: what a person says to the company is conversation in the engine (a
  topic of their talk, its speaker and turn), never an act that tells speech outside it; conversation grows to hold more
  than one speaker rather than speech leaving it. "Ask Wenna how to get out" is the owner's example: an act of the pit,
  not in her talk.
- OR-9501 (defect, P1): the gold cannot lead within a conversation: a topic whose answer the aim needs is never gold in
  the talk ("Take your leave" is never gold, and the gold walk stalled inside it), which is why the oubliette's builder
  made Wenna's plan an act (oubliette-1221's report). The engine cause behind OR-9500's example.
- OR-9502 (direction, editorial): the language's mouthfeel — harsh, flat, heavy, without sonority or radiance; a
  dialogue rewrite ("dialogue bankruptcy") waits until dialogue is modelled as conversation (OR-9500); the owner's
  running sample begins "Then stand where the ladder lands."
- OR-9503 (P1, architecture): Commanded the public lifecycle: the browser first, then the terminal and runner, migrated
  to `command()` and its projection; no client reconstructs feedback or builds the post-command frame.
- OR-9504 (closed, 21 Dec, fg2-1221): a command's projection asked after a later command is still its own
  (PlaySession seals the last projection before the campaign moves: test/small/commanded).
- OR-9505 (direction, architecture): a structured world delta carried live by the command result (changed relations and
  entities), the string history serialized only at the persistence boundary; invalidation and incremental projection
  driven from it.
- OR-9506 (direction, language): explicit incident dependency in the script dialect (one incident waiting on another),
  proved on the oubliette and the adit (OR-9162), before other new forms.

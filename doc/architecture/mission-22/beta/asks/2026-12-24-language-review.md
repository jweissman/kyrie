# Kyr as a language to write in: a review the owner passed on, 24 December

The owner's words, word for word: "Some interesting thoughts on language evolution that might be useful for maturity work stream"

The review, word for word (its links made to open from here):

I think Kyr is at a rather interesting inflection point. **The underlying language is considerably more expressive than the experience of writing it would suggest.** And I think some of our efforts to make it accessible have inadvertently concealed the underlying concepts that would make it intelligible.

I've been looking at the grammar, compiler, reference semantics, actual authored adventures, the two new openings, and the recently extracted situation bricks. I also tried some small changes to real scripts in memory to see how the compiler responded.

My conclusion is that we should make **language design a first-class architecture track again**, with a somewhat different objective from the one we've been pursuing.

The goal should be that a human can describe a fictional mechanism in terms of its own concepts, compose it with other mechanisms, and understand its consequences without mentally executing the compiler.

There is a substantial amount of work to do there. Fortunately, we've already built much of the machinery we need.

---

# 1. Where we actually stand

I would distinguish several kinds of language maturity.

| Dimension | Assessment | Principal limitation |
|---|---|---|
| Relational foundations | Strong | Authors still encounter too much storage representation |
| Operational semantics | Fairly strong | Different forms expose different subsets of the execution model |
| World construction | Emerging | Construction, binding and installation are insufficiently unified |
| Fictional abstraction | Emerging | Authors repeatedly implement concepts through collections of facts |
| Compositionality | Promising | Bricks and sockets are ahead of the language's general abstraction facilities |
| Surface syntax | Weak | Too many conventions, embedded sublanguages and context-sensitive meanings |
| Human authoring workflow | Weak | An independently authored fragment can still be difficult to execute and inspect |
| Formal guarantees | Uneven | Strong local checks coexist with consequential heuristic interpretations |

I would be comfortable saying that Kyr is becoming a credible **implementation language for an IF engine**.

I would still hesitate to recommend it to somebody who wanted to write a game.

## The corpus provides some evidence

I did a lexical census of the current `.scene` corpus under `data/`.

| Measure | Count |
|---|---:|
| Scene files | 690 |
| Files containing a `## Glossary` | 7 |
| Files containing `## Stakes` | 4 |
| Files containing recognizable raw effect statements in parentheses | 485 |
| Files containing `[when ...]` with predicate calls | 518 |

These are textual counts, with overlapping categories. Much of the corpus predates the newer dialect, so they measure migration and exposure more directly than language quality.

The more revealing comparison is between our two reference openings.

| | Adit | Oubliette |
|---|---:|---:|
| Source lines | 207 | 1,044 |
| Glossary declarations | 34 | 283 |
| Exact positive/negative definition pairs | 10 | 55 |
| Longest option line | 263 characters | 326 characters |

The newer language has successfully removed much of the literal Kyr machinery from the pages. It has also created a considerable amount of vocabulary that the author must maintain.

Look at [the oubliette glossary](../../../../../data/openings/oubliette/opening.scene#L41).

```text
the pit is lit: not unlit(pit)
you can see: not benighted(you)
Wenna has seen your own light: witnessed(wenna, gleam)
Wenna has yet to see your own light: not witnessed(wenna, gleam)
```

And further down, a manually enumerated spatial predicate.

```text
inMill(you): at(you, pit) or at(you, cellar) or at(you, wheelpit)
             or at(you, pen) or at(you, stones) or at(you, loft)
             or at(you, bank) or at(you, yard)
```

The language makes the pages easier to read. The author still has to construct and maintain a little ontology, a translation dictionary, a state machine, and a spatial model.

That is a significant clue about where to go next.

---

# 2. The fundamental problem with the scene language

I think we have conflated **readability, writability and expressivity**.

These are three different properties.

The following is quite readable, taken from [the adit](../../../../../data/openings/adit/opening.scene#L173).

```text
* Let Dai call Ivor off the prop [when Dai is with you; 2 minutes]
    *'Ivor Lloyd,' Dai calls, 'my da carried you home from the pit
    for twenty years.' ...*
    (Ivor lifts the prop) -> back
```

The condition and consequence are particularly attractive.

But to write that consequence, the author must know that elsewhere in the script this definition exists.

```text
Ivor lifts the prop: state(prop, raised) and not at(ivor, mouth)
```

And they have to understand that a proposition consisting of certain kinds of facts can also be interpreted as an instruction to make those facts true.

That brings us to a fairly fundamental language-design problem.

## 2.1 Questions and commands are different things

The current [SceneGlossary](../../../../../packages/kyr-lang/src/scene-glossary.ts#L131) implements `makes`, which interprets the condition behind a phrase as a set of effects.

Positive facts become assertions. Negated facts become retractions. Certain equalities become assignments. Some compound predicates cannot be interpreted this way.

[SceneOptions.leads](../../../../../packages/kyr-lang/src/scene-options.ts#L177) also uses this mechanism when linking to a page with a condition.

This is clever, and occasionally delightful. It is also consequentially surprising.

Consider the real [match-striking choice](../../../../../data/openings/oubliette/opening.scene#L551).

```text
* Strike a match [woodcraft against the draught 25; 1 minute;
                  a match spent either way; press long on the last]
    success: *The straw takes.* -> the pit, lit
    failure: *The draught snuffs it.* -> again
```

The target page is declared later.

```text
SCENE THE PIT, LIT at pit when the pit is lit
```

And the glossary defines the phrase.

```text
the pit is lit: not unlit(pit)
```

I ran the actual lowering twice, modifying the glossary in memory for the second run.

| Glossary definition | Generated success effects |
|---|---|
| `not unlit(pit)` | Spend a match, retract `unlit(pit)` |
| `not unlit(pit) and witnessed(wenna, gleam)` | Spend a match, retract `unlit(pit)`, assert `witnessed(wenna, gleam)` |

The match-striking action itself was unchanged.

**An edit to the definition of a condition changed the consequences of an earlier action.**

Imagine an author modifying the conditions under which Wenna should speak, then discovering that striking a match now causes her to witness something.

This is exactly the kind of thing that makes a language feel unsafe to write.

### What I would do

Give the language a fundamental distinction between a question and a change.

Illustrative syntax throughout the rest of this review is proposed design, not currently accepted Kyr.

```text
Condition the pit is lit
    not unlit(pit)

Effect light the pit
    remove unlit(pit)
```

Then the scene becomes explicit about its consequence.

```text
* Strike a match
    Check woodcraft against the draught
    Time 1 minute
    Spend 1 match either way

    success:
        *The straw takes.*
        light the pit
        -> the pit, lit

    failure:
        *The draught snuffs it.*
        -> again
```

Some simple conditions could still have automatically provided setters, particularly declared states and properties. They should have explicit, predictable update semantics.

A destination guard should be something the compiler can check against the outcome of a transition.

It should never silently supply arbitrary fictional consequences.

This gives us a beautiful potential diagnostic.

```text
The pit, lit requires Wenna to have witnessed your light.

Striking a match establishes light in the pit.
It does not establish that Wenna witnessed it.

The destination may be unavailable after this choice.
```

That is the beginning of an intelligent authoring environment.

## 2.2 Adding a glossary changes the language

There is another problem visible in [SceneHeads](../../../../../packages/kyr-lang/src/scene-heads.ts#L45), [SceneActs](../../../../../packages/kyr-lang/src/scene-acts.ts#L34) and [SceneGlossary](../../../../../packages/kyr-lang/src/scene-glossary.ts#L70).

Without a glossary, an author can write Kyr conditions on a page.

With a glossary, conditions must use its vocabulary. The glossary reader rejects parentheses and splits terms on `and` and `or`.

So introducing a glossary is a change of dialect across an entire file. It also restricts compositional expression of conditions.

I would strongly prefer a language in which an author can begin with a single direct condition.

```text
when not locked(door)
```

Give it a name when useful.

```text
Condition the door is unlocked
    not locked(door)
```

Use that name wherever convenient.

```text
when the door is unlocked and holding(you, key)
```

Then factor a larger expression.

```text
Condition you can enter
    the door is unlocked
    and (the guard is absent or you have permission)
```

Each extraction should be a semantics-preserving refactoring.

The controlled-English vocabulary becomes an author-defined library, usable incrementally.

## 2.3 Identity should survive writing

I also tried two edits to [the toll-dish situation](../../../../../data/situations/toll-dish/situation.scene).

Changing the label `Look over the toll-dish` to `Examine the toll-dish` changed the generated action ID from `look_over_the_toll_dish` to `examine_the_toll_dish`.

That follows directly from [SceneOptions.named](../../../../../packages/kyr-lang/src/scene-options.ts#L206). Authors can already avoid it through explicit IDs.

The second experiment was more concerning. I added a second glossary entry with the same normalized name and a different definition.

```text
the rim is found: rimFound(keeper)
The rim is FOUND: dishPraised(keeper)
```

The lowerer accepted the duplicate, reported zero seams and changed the examination action's effect to `Assert dishPraised(keeper)`.

The ordinary phrase map overwrites an existing entry in [SceneGlossary.add](../../../../../packages/kyr-lang/src/scene-glossary.ts#L36).

I would fix duplicate detection immediately. More broadly, I'd establish a contract for authoring.

- Editing prose preserves semantic identity.
- Reordering unrelated declarations preserves behavior.
- Extracting a named condition preserves behavior.
- Adding vocabulary cannot silently change the interpretation of existing vocabulary.
- Renaming an entity updates or diagnoses every reference.
- Every semantic consequence has an identifiable source.

These are incredibly important language properties. They are also relatively inexpensive to test mechanically.

---

# 3. The deeper problem is in Kyr itself

Let's put `.scene` aside for a moment.

Consider [Kyr's own introduction to the language](../../../../../packages/kyr-lang/src/examples/door.kyr).

```kyr
Relation holding(group, thing).
Relation locked(thing).
Relation shut(thing).
Relation free(group).

Action unlock(actor: group) "Unlock the door" {
  Requires at(actor, cell) and holding(actor, key) and locked(door).
  On success { Retract locked(door). }
  Result "The lock turns over with a clank.".
}
```

As a demonstration of the reference interpreter, this is pretty good.

As the beginning of an authoring language, it immediately asks several questions that the platform should increasingly be able to answer.

- How does a lock work?
- Which key operates it?
- Can it be picked or broken?
- Does the key have to be held?
- Does opening the door change the topology?
- Is the door visible from both sides?
- What happens if another character opens it?

We have mechanisms for a number of these already, including `Thing`, `Change`, `Passage`, `State`, `Query` and `Verb`.

The missing feature is the ability to **define an abstraction of this kind once, give it an intelligible interface, and reuse it throughout the language**.

My dream would be that straightforward authored content could eventually look something like this.

```text
Place the cell
    A low stone room. Water runs down the north wall.

Place the yard
    Daylight, a tethering post and an empty trough.

A heavy door connects the cell to the yard.
    It is shut.
    It is locked with the iron key.

The iron key lies under the straw in the cell.

When you first enter the yard
    *You are out, under the open sky.*
```

The important design question is where that expressivity comes from.

Ideally, `locked with` is a concept defined in a Kyr library. The door's affordances, constraints and implications are available to the runtime, inspection, generation and simulation through the same definition.

We currently have many of the ingredients for this. They are divided among several facilities.

| Facility | Existing strength | Missing generalization |
|---|---|---|
| `Query` | Typed, reusable conditions | Convenient author-facing vocabulary and binding |
| `Verb` | Named typed operations | Reusable, compositional world changes |
| Mercy `Phrase` | Readable effect macros | Shared binding and semantic identity |
| Mercy `Macro` | Parameterized declaration expansion | Accessible, composable interfaces |
| `Thing` | States and changes | State semantics reusable outside physical things |
| `Situation` | Incidents, dependencies and progress | Explicit outcome semantics |
| `Stage` | Binding and installation | General structured inputs and outputs |
| Deem | Variation and construction | Shared constructive semantics |

See the [Kyr grammar](../../../../../packages/kyr-lang/src/Kyr.ohm#L442), [Mercy grammar](../../../../../packages/kyr-lang/src/Mercy.ohm#L50) and [macro expansion records](../../../../../packages/kyr-lang/src/macro-uses.ts#L8).

I think the next substantial advance comes from making these facilities coherent with one another.

---

# 4. A formal direction for Kyr

If I were designing the next generation of the language, I would give it a small number of fundamental semantic categories.

This is my preferred starting point.

| Construct | Meaning | Informal type |
|---|---|---|
| Identity | A particular thing in a world | `Entity<K>` |
| Property | A value belonging to something | `Entity → Value` |
| Relation | A fact connecting things | `A × B → Bool` |
| Query | A derived question | `World × Arguments → Answers` |
| Effect | A specified change | `World × Arguments → Delta` |
| Transition | An enabled, consequential undertaking | `World × Arguments → Outcomes` |
| Construction | A plan for creating and binding things | `Inputs × Seed × World → Plan` |
| Process | A persistent pattern of possible change | `State × Events → Transitions` |

Some of these categories already exist quite explicitly in the implementation. The [transition representation](../../../../../packages/kyr-lang/src/transition.ts#L13) and [world definition](../../../../../packages/kyr-lang/src/world-definition.ts#L1) are especially encouraging.

The missing work is to make the distinctions systematically available to the author.

I see five particularly valuable advances.

## 4.1 Typed state and properties

This is probably the single biggest immediate opportunity for increasing expressivity.

Look at [the man in the peat](../../../../../data/situations/peat-man/situation.kyr#L7).

```kyr
Relation sackLifted(entity).
Relation calledStranger(entity).
Relation calledFather(entity).
Relation sackLaidBack(entity).
Relation peatLeft(entity).

Query peatAnswered() means
    calledStranger(keeper) or calledFather(keeper) or sackLaidBack(keeper).
```

There are at least three different concepts here.

1. Whether the body has been uncovered.
2. The answer given concerning the body.
3. Whether the company has abandoned the matter.

The answer is particularly interesting. It has several intended alternatives.

A human might naturally express it this way.

```text
The answer is one of
    unanswered initially
    a stranger
    her father
    silence
```

And subsequently write

```text
when the answer is unanswered
```

or

```text
set the answer to her father
```

The formal benefit is considerable. The language can know that exactly one answer is current, which assignments are legal and which alternatives exist.

That enables diagnostics about unreachable branches, contradictory states and incomplete handling.

Kyr's current exclusive relations provide part of this machinery. A finite, initialized property adds a defined domain and a guarantee that a value exists.

I would implement this by generalizing the existing `Thing` state machinery into a reusable property concept that lowers to ordinary relational storage.

I would be careful to preserve the distinction among the following.

- **Current state** can change.
- **History** records something that happened.
- **Knowledge** belongs to a particular knower.
- **Claims** can be believed, challenged or contradicted.
- **Commitments** constrain subsequent developments.

For instance, telling the keeper that the body is her father should not establish that the body actually is her father.

That distinction matters enormously for the kinds of fiction Kyrie wants to support.

This is where I would bring **OR-8156** and **OR-6501** back into the conversation. [Relation kinds](../../../../../doc/features/V-language/shared-concepts.feature#L7) and [generalized phases](../../../../../doc/features/V-language/forms.feature#L943) have been sitting around as fairly distant directions. I would promote a carefully bounded intersection of them.

## 4.2 Named effects as a genuine abstraction

Kyr already has `Query`, which is an excellent primitive.

I want its natural counterpart.

```text
Effect release(person: Person, gaoler: Person)
    requires captive(person, gaoler)

    remove captive(person, gaoler)
    establish freedBy(person, you)
    establish grateful(person, you)
```

An effect like this should be usable in:

- An action.
- A conversation.
- An NPC's action.
- A consequence of a check.
- A simulation rule.
- A spell or item.
- A generated situation.

It should have typed arguments, declared requirements, inspectable changes and a source location.

Current World Kyr `Verb` declarations are considerably more constrained. The ordinary [verb declaration checker](../../../../../packages/kyr-lang/src/verb-declarations.ts#L4) restricts their lowering, while Mercy phrases and the specialized effects vocabulary have their own facilities.

I would establish a common typed effect representation underneath them, beginning with parameterized groups of existing `Change` values.

Keep the first version deliberately limited.

- No arbitrary looping.
- No dynamic evaluation.
- No unrestricted recursive effects.
- No invisible access to campaign state.
- All guards evaluated according to the existing atomic transition semantics.

This preserves one of the best properties of Kyr today, which is the ability to reason about an action before executing it.

Eventually an author should be able to define an interesting new mechanic in a small Kyr library and use it naturally in ordinary scenes.

That's a very different level of expressivity from adding more built-in verbs.

## 4.3 First-class questions and bindings

Kyr has a surprisingly capable relational solver already. The [query mode analysis](../../../../../packages/kyr-lang/src/query-modes.ts#L5) deals with binding, negation and variables that must be ranged over their types.

But authors are still required to understand quite a lot of the underlying mechanics.

Consider the actual opening condition.

```kyr
gearInHeap(you):
    company(you) and restores(?i) and at(?i, cellar)
```

An author should be able to distinguish these different questions directly.

```text
whether any gear is in the cellar

which gear is in the cellar

how much gear is in the cellar

whether all your gear is in the cellar

whether nobody in the cellar can see you
```

I would expose a small, formally scoped relational expression language along these lines.

```text
some item in your belongings where item is in the cellar

no person in the cellar where person can see you

each witness of the theft
```

These have different mathematical meanings.

| Expression | Meaning |
|---|---|
| `some` | Existential quantification |
| `no` | Negated existence |
| `all` | Universal quantification |
| `each` | Enumeration or a bounded effect over bindings |
| `number of` | Cardinality |
| `one` | A unique value, checked for uniqueness |
| `draw` | A stable keyed selection |

Even the distinction between `one` and `draw` would be valuable in world assembly.

The compiler should know which names an expression binds, which it requires beforehand, and which can escape the expression. It should reject ambiguous or unsafe bindings at the source.

This is where a relational foundation provides a genuine advantage. We can deliver a fairly natural authoring syntax with precise semantics, and the source of these questions remains available to the query planner.

## 4.4 Explicit outcomes and alternatives

I think this is the most important improvement to the *fictional* expressivity of Kyr.

At present we have a tendency to represent an outcome as a fact that happens to occur in a resolution predicate.

That loses information.

Consider [False Tokens](../../../../../data/situations/false-tokens/situation.scene#L14).

```text
the maker is named: named(keeper)
the tokens are buried: buried(keeper)
the farms keep their stalls: buried(keeper) or aside(against)
it is settled: named(keeper) or buried(keeper) or aside(against)
it is open: not named(keeper) and not buried(keeper) and not aside(against)
```

There is something genuinely interesting going on here.

There are several ways to end the search. Two have a common social consequence. One can be brought about by an entirely separate, nested complication.

And the choice to hide the tokens can fail, resulting in the maker being identified.

The current language encodes this through a carefully coordinated collection of predicates and events.

I'd like to be able to write something approximately like this.

```text
Situation The false tokens

    The search can end by
        the maker being named
        the tokens being buried
        the examiner standing aside

    The farms keep their stalls when
        the tokens are buried
        or the examiner stands aside

    When the farms keep their stalls
        the examiner leaves
        word spreads through the shops
        near can hear the news from you

    When the maker is named
        the examiner leaves
        word spreads of the sealed pot
```

The individual outcomes should retain their identity through compilation. The shared consequences can still be derived from ordinary world facts.

That gives the engine access to a very meaningful distinction.

**Different actions can lead to the same outcome, and the same action can lead to different outcomes.**

This is indispensable for:

- Interesting failure.
- Alternate approaches.
- Consequence forecasting.
- Non-prescriptive guidance.
- NPC participation.
- Emergent resolutions.
- Procedurally generated variations.

It is also a place where formal semantics could immediately improve the integrity of the product.

### There is a concrete problem in the current compiler

I examined [SituationOrder.serve](../../../../../packages/kyr-lang/src/situation-order.ts#L61), which infers which actions serve an incident by comparing the facts an action writes against the facts an incident reads.

It uses the inferred relationship to modify the action's actual requirements.

I took the existing [yard and dog example](../../../../../test/small/situations.test.ts#L11), made the gate incident depend on quieting the dog, and added three small actions in memory using the existing parser.

| Action's success effects | Compiler's interpretation |
|---|---|
| `Retract open(gate)` | Serves opening the gate, requires the dog to be quiet |
| `If quiet(dog), Assert open(gate)` | Serves opening the gate, requires the dog to be quiet |
| `Assert open(gate), Retract quiet(dog)` | Serves both incidents, bypasses the quiet-dog requirement |

The last one is especially revealing. An action that **wakes the dog** is treated as serving the incident of quieting it.

The reason is visible in [the read/write comparison](../../../../../packages/kyr-lang/src/situation-order.ts#L84). Negation disappears when collecting reads. Assertions and retractions are treated alike when collecting writes. Guards are lost during that comparison.

This has implications far beyond this particular feature.

We need to distinguish formally between:

- An action touching a fact.
- An action potentially advancing a condition.
- An outcome guaranteeing a condition.
- An action intended to serve a particular incident.
- An action actually resolving an incident in a particular world.

These are different relationships. The implementation currently has places where it treats them as interchangeable.

I would make that distinction a priority before adding more incident semantics.

The initial implementation can use a conservative condition analysis over signed facts, explicit assignments and guarded effects. Unknown cases should remain unknown. A full theorem prover is unnecessary.

The same analysis could subsequently improve the Atlas, forecasting, planning, lint and authoring diagnostics.

## 4.5 Persistent processes

The longer-term objective is to make it easy to describe things that continue happening.

A debt, an investigation, an illness, an apprenticeship, a haunting, a siege, a courtship, a succession dispute.

Each has something like:

- Participants and roles.
- Current circumstances.
- Possible developments.
- Enabling conditions.
- Interruptions.
- Consequences.
- An eventual resolution, perhaps several.

I would continue developing `Situation`, `Occasion`, `Promise` and related constructs against that common semantic model.

I would resist trying to unify every fictional process into one universal state machine. Some processes are primarily temporal, some are relational, some are deliberative and some are explicitly procedural.

The useful commonality is that their structure and consequences remain inspectable after lowering.

The existing [SemanticRecord](../../../../../packages/kyr-lang/src/semantic-record.ts#L24) is very close to the right place to build on.

---

# 5. What I would want the language to feel like

If we were to take a serious pass at the surface syntax, I would aim for two closely related authoring registers.

## World Kyr

A compact, structured, declarative language for defining things, relationships and mechanisms.

I actually like quite a bit of the current World Kyr syntax. I would preserve its explicitness while making the most frequent concepts more economical.

Something approximately like this.

```text
Situation toll_dish "The toll-dish" at home

    Requires
        home: place
        keeper: person
        near: person, optional

    State
        examination: hidden, discovered
        verdict: pending, corrected, endorsed

    Condition settled
        verdict is corrected or verdict is endorsed

    Incident the rim
        resolved when examination is discovered

    Core the measure
        after the rim
        resolved when settled

    When the company leaves before settlement
        remember the dish was left unresolved
```

The semantics should be available without reading any of the associated prose.

## Scene Kyr

A screenplay-like language for writing the actual experience.

```text
SCENE THE MILL YARD at home

    *The wheel stands still, and grass has come up in the yard.*

    * Look over the toll-dish
        when you know of the dish
        and examination is hidden
        time 10 minutes

        *Under the flour your thumb finds a seam.
        Someone has soldered on a second rim, two fingers deep.*

        set examination to discovered
```

```text
SCENE THE DISH with keeper

    when examination is discovered
    and verdict is pending

    > Show {keeper} the second rim

        KEEPER. My grandfather said the farms were mean.

        *{They keeper} files the rim off and gives you two loaves.*

        set verdict to corrected
        give you 2 rations
        spread news of the corrected measure

    > Tell {keeper} the dish is fair

        KEEPER. I knew it. Let them grind elsewhere.

        set verdict to endorsed
        give you 4 gold
        spread news of the endorsement
```

This is intentionally a design sketch. The original situation also has abandonment, town testimony, durable knowledge and consequences that would need preserving in a real migration.

The characteristics I care about are:

- Prose is visually dominant.
- A condition looks like a condition.
- A change looks like a change.
- A choice is identifiable without parsing a long bracket.
- Common conditions are scoped once.
- Related outcomes are visually adjacent.
- The author can read the fictional design in order.
- The names refer to typed declarations.
- There is a precise expansion into ordinary Kyr.

I would especially favor **indented clauses for complex choices**.

The present bracketed syntax is attractive for small annotations.

```text
> [once] Ask about the mill
```

It becomes quite difficult under pressure.

```text
* Tell Ivor ... [when ...; persuasion against ... 15;
  5 minutes; cost: ...]
```

The current [SceneOptions reader](../../../../../packages/kyr-lang/src/scene-options.ts#L80) is effectively parsing a miniature language inside those brackets.

I'd retain simple annotations and give complicated actions a structured block.

For example, a much more substantial encounter might look like this.

```text
* Tell Ivor nobody will hear of his coal

    when Dai is absent
    and Ivor will still listen

    check persuasion against his fear of the reeve, 15
    time 5 minutes

    success:
        IVOR. Nobody? Nor the boy?

        *The prop comes up on his shoulder.*

        Ivor lifts the prop
        remember Ivor went home

    failure:
        IVOR. That's what they all say.

        *He settles his weight on the prop.*

        Ivor refuses further persuasion
```

There is still real programming here. An author should be able to see it, modify it, and understand it without knowing the representation of a `Change` or an `Operator`.

I would also allow compact and expanded forms to have exactly the same syntax tree. An automatic formatter can handle much of the conversion.

---

# 6. Where extracting the world becomes important

I think your intuition about the world is substantially right.

The question is where to draw the seam.

Right now a Kyr author is often simultaneously specifying:

- The kinds of entities that exist.
- The particulars of a world.
- How those particulars come into existence.
- How they evolve.
- How the player encounters them.
- How those encounters are narrated.

There are good reasons for these things to cooperate. There are equally good reasons for them to be independently expressible.

I would aim for this architecture.

```text
                  Authored sources
             Kyr · Scene · Mercy · Deem
                         │
                         ▼
              Typed semantic analysis
                         │
           ┌─────────────┼─────────────┐
           ▼             ▼             ▼
      Construction   Transitions   Experience
         plans        & processes   declarations
           │             │             │
           └─────────────┼─────────────┘
                         ▼
                  World substrate
              schema · facts · queries
              identities · constraints
               deltas · commitments
```

The world should provide the nouns and the basic mathematics of change.

Kyr should provide the language for describing circumstances, transformations and processes.

The setting should provide the vocabulary and meaning of its particular domain.

The experience layer should provide the means of encountering and expressing that world.

## We have made real progress here

The current [WorldDefinition](../../../../../packages/kyr-lang/src/world-definition.ts#L1) is already deliberately independent of the rest of the language, and `World` can operate over that definition.

We also have:

- [WorldReads](../../../../../packages/kyr-lang/src/world-reads.ts#L1) for dynamic dependency tracking.
- [WorldReceipts](../../../../../packages/kyr-lang/src/world-receipts.ts#L17) for durable semantic evidence.
- [SceneSockets](../../../../../packages/kyr-lang/src/scene-sockets.ts#L1) for declared requirements.
- [StagedSituations](../../../../../src/campaign/staged-situations.ts#L31) for binding situations into worlds.
- [Bricks](../../../../../src/campaign/bricks.ts#L14) for selecting compatible authored structures.

I would make a **logical world interface** a dependency of the language work immediately. Physical package extraction can follow once the dependency boundary is demonstrated.

### The missing abstraction is a world fragment

I would like a situation to be a self-contained, typed description of a possible piece of a world.

Something like this, conceptually.

```text
Fragment The false tokens

    takes
        a house
        a keeper
        optionally a neighbour

    creates
        an examiner
        a search
        a set of false tokens

    accepts
        a complication concerning belonging

    exposes
        whether the examiner stands aside
        whether the search has ended
        whether the farms retain their stalls
```

The author should be able to:

- Instantiate it directly.
- Place it in an existing world.
- Ask a generator to supply suitable roles.
- Supply a particular complication.
- Explore its possible outcomes.
- Nest it inside another situation.
- Create it during simulation.
- Inspect the resulting facts.

The `false-tokens` and `own-kin` pair is already a small, compelling demonstration of this possibility.

[Own Kin](../../../../../data/situations/own-kin/situation.scene#L7) accepts `aside` as a mark. Its host reads that mark to resolve the search without naming the maker.

That is genuine composition. The [brick tests](../../../../../test/small/bricks.test.ts#L61) exercise it.

I'd consider this one of the most promising recent advances in the whole project.

The next step is to generalize a socket's interface beyond entity bindings and writable marks.

For example:

| Socket | Possible meaning |
|---|---|
| `keeper: Person` | A required participant |
| `near: Person?` | An optional participant |
| `home: Place` | A required location |
| `safe: Condition` | A read-only condition supplied by the host |
| `release: Effect(Person)` | A permitted operation supplied by the host |
| `resolution: Outcome` | A result exposed to another process |
| `trouble: Fragment` | A nested constructive component |

The author should be able to specify a mechanism's assumptions and guarantee its outputs without learning the private representation of its host.

That's where world extraction pays a language dividend.

---

# 7. We need a real compiler front end for scene authoring

I think this is the largest architectural investment I'd advocate in the language implementation.

Today the scene language has an Ohm grammar, but much of its actual semantics is distributed through subsequent interpretation.

For example:

- [Scene.ohm](../../../../../packages/kyr-lang/src/Scene.ohm) recognizes the general page and line structure.
- `SceneHeads` interprets head strings.
- `SceneGlossary` interprets phrases and derives writes.
- `SceneOptions` interprets clauses and consequences.
- `SceneStakes` parses incident declarations.
- `SceneActs` resolves phrases.
- `SceneValues` constructs ordinary Kyr values.
- `SceneLowering` orchestrates the process.

Some of this is extremely good work. In particular, the move towards directly constructing typed declarations and preserving source mappings is valuable.

But I would make the intermediate author-facing representation considerably more explicit.

```text
Source text
    ↓
Parsed scene
    ↓
Bound scene
    ↓
Typed scene
    ↓
Semantic declarations and transitions
    ↓
World module
```

Each stage should have a clearly defined responsibility.

### Parsed scene

Preserve the author's complete structure.

- Source spans.
- Sections.
- Nested choices.
- Dialogue.
- Conditions.
- Consequences.
- References.
- Comments and prose.

### Bound scene

Resolve references against one vocabulary.

```text
Ivor               → person
the fallen prop    → thing
the drift          → place
Ivor lifts the prop → effect
the prop is down   → condition
```

Ambiguity is an error with alternatives named at the source.

Currently [MercyPhrases](../../../../../packages/kyr-lang/src/mercy-phrases.ts#L65) enumerates matches in library order, and [SceneActs](../../../../../packages/kyr-lang/src/scene-acts.ts#L86) takes the first successfully filled reading. There is some type-directed binding already.

I would complete that work. Collect every valid interpretation, accept a unique meaning, and diagnose competing meanings.

This also makes the existing **OR-7450** much more consequential than it appears at first glance.

### Typed scene

Check semantic categories.

- A condition cannot appear as an arbitrary effect.
- A missing optional participant cannot be dereferenced.
- A state assignment must belong to its property's domain.
- A receipt belongs to a known act.
- A check has well-formed outcomes.
- The operations required by a fragment are supplied.
- A declaration cannot silently shadow another declaration.

### Semantic lowering

Construct the existing Kyr representations.

Keep source-level identities and relationships for tools, particularly the hierarchy of situation, incident, act, outcome and effect.

Do this incrementally. I would begin with the glossary and choice clauses. The screenplay structure can remain largely unchanged.

There should be no need to introduce another execution engine.

---

# 8. Authoring needs a genuinely short feedback loop

I tried the actual authoring workflow against `data/situations/toll-dish/situation.scene`.

| Command | Observed result |
|---|---|
| `bin/kyrie scene lower ...` | Successful, zero seams |
| `bin/kyrie scene lint ...` | Zero errors, three pieces of advice |
| `bin/kyrie scene play ...` | Failed with `No player view for this campaign` |

One of the lint advisories identified the structural incident declaration on line 27 as excessively complicated prose.

This corresponds closely to the existing [OR-10365](../../../../../doc/features/V-language/authored-patterns.feature#L217). A bound brick also needs a suitable host and participants for a meaningful preview.

Compare [ScenePlay.alone](../../../../../src/cli/scene-play.ts#L82) with the little world constructed by [the brick test fixture](../../../../../test/small/bricks.test.ts#L14).

The latter already knows most of the things an authoring preview needs.

This is an enormous opportunity.

I would make every authored situation independently executable through a minimal automatically constructed host.

The ideal workflow would be something like this.

```bash
kyrie scene play toll-dish.scene
```

```text
The toll-dish

Sample world
    Home        The mill at Alder Ford
    Keeper      Nell Rook
    Neighbour   Abel Moss

Situation
    The second rim       unresolved
    The measure          waiting on the rim

The wheel stands still, and grass has come up in the yard.

1. Ask Nell Rook why the yard is empty
```

And then support operations such as these, conceptually.

```bash
kyrie scene explain toll-dish.scene "Show the second rim"
kyrie scene explore toll-dish.scene
kyrie scene sample toll-dish.scene --seed alder
kyrie scene check toll-dish.scene
```

An explanation might say:

```text
Show Nell Rook the second rim

Unavailable because
    You have not discovered the second rim.

Discovery is possible through
    Look over the toll-dish
        Requires knowledge of the dish
        Takes 10 minutes

Knowledge is available through
    Ask Nell Rook why the yard is empty
```

This is the practical payoff from formalizing conditions, effects and processes.

The author should be able to ask the game how their game works.

### Performance belongs in this work too

I would set explicit, initially aspirational authoring targets.

| Operation | Target |
|---|---:|
| Recheck a changed scene in a resident process | Under 50 ms |
| Explain a choice in an existing preview | Under 20 ms |
| Instantiate a small standalone situation | Under 100 ms |
| Replay a short authoring trace after a prose edit | Under 100 ms |
| Cold CLI preview of a simple fragment | Under 1 second |

These are proposed targets, not current measurements.

The architecture already contains important pieces for this. The current [KeptLowerings](../../../../../packages/kyr-lang/src/kept-lowerings.ts#L14) caches lowerings by source texts and their environment.

The next step is to distinguish changes in prose, vocabulary, behavior, world construction and schema.

A dialogue edit should have substantially different invalidation behavior from changing the type of a relation.

That would make the performance work and the language work unusually productive companions.

---

# 9. The critical path I would recommend

I would organize the next substantial language initiative into ten steps.

These are intentionally bounded. They don't require putting the rest of the project on hold for a language redesign.

| Step | Work | Acceptance |
|---|---|---|
| **1** | Establish authorability examples | Adit, oubliette, toll-dish, peat-man and false-tokens have measured representative authoring tasks |
| **2** | Make fragments playable | A bound `.scene` can be checked and played independently with generated or explicitly supplied roles |
| **3** | Establish safe editing | Duplicate names, silent shadowing, ambiguous phrases and unstable identities have mechanical checks |
| **4** | Separate conditions and effects | Editing a guard cannot silently introduce an unrelated world change |
| **5** | Repair incident inference | Signed, conditional and alternative effects are distinguished, with regression tests from the gate and dog |
| **6** | Introduce a bound, typed scene representation | Names, conditions, effects, clauses and source locations are available before lowering |
| **7** | Generalize typed properties | A repeated cluster of mutually exclusive flags becomes a checked finite property |
| **8** | Generalize reusable effects | The same typed consequence is used by ordinary Kyr, scene choices and a world process |
| **9** | Establish the world fragment interface | A fragment can be assembled, inspected, composed and instantiated without a bespoke campaign |
| **10** | Rewrite the reference experiences | The two openings and contrasting situations become exemplary, shorter and safer to modify |

The dependencies are roughly:

```text
         Authoring examples
                 │
        Independent preview
                 │
           Safe editing
                 │
       Conditions / effects
          ┌──────┴───────┐
          │              │
    Sound incident   Typed scene
       analysis       binding
          │              │
          └──────┬───────┘
                 │
       Properties and effects
                 │
         World fragments
                 │
        Reference rewrites
```

World-interface work can begin alongside the early steps. I would avoid making the rest of the language wait for completion of a package extraction.

## Register alignment

A surprising amount of this is already represented in the registers.

| Existing row | How I would focus it |
|---|---|
| [OR-10365](../../../../../doc/features/V-language/authored-patterns.feature#L217) | Make standalone authoring work, extending the proof to bound situations |
| [OR-7450](../../../../../doc/features/V-language/forms.feature#L1114) | Unique typed phrase binding |
| [OR-7449](../../../../../doc/features/V-language/forms.feature#L1104) | Specify the distinction between navigation and fictional effects |
| [OR-8156](../../../../../doc/features/V-language/shared-concepts.feature#L7) | Introduce meaningful distinctions among stored, derived and historical truths |
| [OR-6501](../../../../../doc/features/V-language/forms.feature#L943) | Generalize finite properties and transitions |
| [OR-8157](../../../../../doc/features/V-language/shared-concepts.feature#L13) | Extract repeated fictional concepts into reusable libraries |
| [OR-8187](../../../../../doc/features/V-language/shared-concepts.feature#L108) | Establish common semantic operations across the authoring languages |
| [OR-10218](../../../../../doc/features/V-language/authored-patterns.feature#L105) | Prove semantic preservation through the entire opening |
| OR-9514–9517 | Make the catalogue of authorable types and construction interfaces usable by the language |

I would add or split out a few specific items, subject to register deduplication.

- **Incident dependency inference respects effect direction, guards and alternatives.** This deserves defect treatment given the reproduction.
- **A glossary refuses duplicate normalized declarations.**
- **Extracting a named condition preserves executable semantics.**
- **A choice and its outcomes retain stable identities through prose edits.**
- **A scene exposes its typed requirements, effects and possible outcomes before installation.**
- **A world fragment can be checked against a generated minimal host.**

I would put the first two fixes, standalone authoring, and typed phrase binding near the front of the queue.

---

# 10. How I would judge whether we're actually succeeding

I think we need to be somewhat skeptical of our existing language progress metrics.

For example, the opening can now be written without inline Kyr. That is a real achievement, held by [the scene-flow test](../../../../../test/small/scene-flow.test.ts#L110).

But zero inline Kyr doesn't establish that the opening has become easy to author.

I'd introduce a few more demanding measures.

### A. Authoring obligations

For a particular fictional change, count how many independent places the author must edit.

Take the task of adding a third resolution to the toll-dish situation, perhaps replacing the measure with a new one purchased at the company's expense.

Today the author may have to consider:

- A flag.
- Its glossary definition.
- The inverse condition.
- The settlement predicate.
- The open predicate.
- The new choice.
- Its effects.
- Its observation.
- Its testimony.
- Its consequence in town.
- Its interaction with abandonment.

Some of these are genuine creative decisions. Others are bookkeeping that should follow mechanically.

Measure the difference.

### B. Refactoring invariance

Automatically test that ordinary editorial changes preserve the relevant semantics.

- Rename a label.
- Extract a condition.
- Reorder declarations.
- Introduce an unused glossary entry.
- Move a shared condition to an enclosing scope.
- Extract a reusable effect.
- Replace a direct reference with an equivalent bound role.

Compare executable transitions, resulting world deltas, offers and explanations.

### C. Independent comprehensibility

Give an unfamiliar author a small situation and ask them to perform specific tasks.

- Add a believable failure outcome.
- Make an existing participant optional.
- Add a second means of resolving an incident.
- Make the same situation work in a different location.
- Explain why an action is unavailable.
- Arrange for an NPC to resolve the situation independently.

Count the time, incorrect attempts, diagnostic quality, and occasions when they must consult TypeScript.

These can start as cold-agent exercises under the existing acceptance ladder, with human evaluation at milestones.

### D. Reuse

Measure the number of things an author can accomplish using existing high-level vocabulary.

An author should gradually spend more time writing interesting circumstances and less time implementing the meaning of a promise, a lock, a debt, an accusation or an injury.

---

# 11. The larger ambition

I keep coming back to the game I would want somebody to be able to write in Kyr.

Imagine an author writes about a village where a miller has been taking too much grain. The miller has a family, owes money, employs an apprentice and supplies three villages.

The author describes the circumstances and a handful of distinctive interactions.

The player discovers the fraud. They can confront the miller, conceal it, report it, correct it themselves, acquire the mill, arrange compensation or leave the village entirely.

Some of those possibilities should follow from general world mechanisms. Some should be particular to the authored situation. Some should arise through the interaction between independently authored systems.

Later, the apprentice might expose the fraud without the player's involvement. A new mill might be constructed downstream. A shortage might change the importance of the measure. The player might encounter a family that suffered from the original arrangement.

The author should be able to contribute something specific and literary to that world without anticipating every combination of events.

**That is where I think Kyr could become genuinely extraordinary.**

A relational world gives us persistent circumstances. A typed transition language gives us consequential action. Constructive world fragments give us variation. A process language gives us developments over time. A screenplay surface gives us human particularity.

We've spent a great deal of effort building all five.

The decisive next step is making them available to one another, and ultimately to the person sitting down to write.

If I were allocating the next dedicated language effort, I'd put approximately **40% into the semantics and compiler, 30% into actual authoring ergonomics and reference rewrites, 20% into independently constructible world fragments, and 10% into authoring instruments and measurement.**

I would make one promise the organizing principle of that work.

> An author should be able to introduce a new fictional concept, give it a coherent meaning, and use it throughout the world without modifying the engine.

That is the language-level maturity milestone I would pursue now.

*This was a read-only review. I exercised the existing CLI and compiler with real sources and in-memory variations. The proposed syntax and performance targets are design recommendations. I haven't implemented them or run the full game or browser suites.*

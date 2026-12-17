# The owner, 21 December (r4, night): expressivity and authorability, at 100,000 lines

Verbatim, the owner's message and the two pieces it carried:

> Wanted to say congrats, we've crossed over 100k sloc of ts on this project easily just in `src` (though `kyr-lang` makes it more). Here's few design thoughts to mark the occasion, I think mainly on expressivity and authorability insofar as those are truly distinct spheres of concern for us (I think they're connected and even interlinked/mutually-constructing but not identical) --

## Expressivity

Kyrie has crossed approximately 100,000 lines of TypeScript in `src`, with a further substantial implementation now extracted into packages. We are approaching 10,000 commits. We are also only beginning to see glimmers of the game we ultimately intend to build.

This is not a request for arbitrary code reduction or another architectural mission. It is a reflection on the economics of the next phase of development.

**We must emerge from Beta with a platform on which the marginal cost of creative development is substantially falling.**

The original purpose of Kyr, Deem, Mercy and the surrounding architecture was to allow us to express interesting fictional worlds, processes, rules and situations at a high level. We cannot continue building the remainder of Westernesse at the native implementation cost at which we have built its foundations.

In pursuing the existing critical path, please keep the following principles in mind.

**1. Semantic compression.** Look for small, expressive concepts that unify apparently distinct mechanisms. A commitment should be as relevant to a wizard's research or an adversary's plan as to the player's undertaking. An observation should be as relevant to an instrument or a divination as to an ordinary perception. Seek abstractions grounded in genuinely different uses, not abstraction for its own sake.

**2. Subtraction by construction.** Prefer architectural changes that eliminate entire categories of redundant work over changes that merely reorganize them. A complete command result should eliminate subsequent rediscovery of consequences. A coherent projection should eliminate competing readings of the world. Lazy activation should eliminate work on irrelevant content. Installed rules should eliminate special treatment of individual catalog entries.

**3. Measure the creative dividend.** In addition to computational performance, consider the marginal cost of authoring a spell, character build, conversation, institution, opening or interesting scenario. How much native code changes? How much bespoke control machinery is required? How quickly can it be verified and revised? These costs should fall as the platform matures.

**4. Preserve and extend.** A substantial architectural investment should ultimately have two demonstrations: that it preserves or improves existing play, and that it makes a genuinely new possibility easier to express. Avoid mistaking code motion, package extraction or a successful grammar extension for the complete achievement.

**5. Respect the small reference game.** The reference experience is where the aspirations of the language, runtime, rules, simulation, corpus and presentation must converge. It must become both an excellent small game and an excellent example of how to build one using Kyrie.

**6. Design at the appropriate level.** When we introduce new creative material, favor expressing it through rules, ontologies, declarations, generative tables, commitments and scripts. Native implementation should increasingly provide reusable machinery rather than particular fictional behavior.

**7. Maintain the horizon.** We ultimately want autonomous parties, developing institutions, historical processes, strategic adversaries, extraordinary transformations and radically different worlds. Performance and architecture should make that future economically possible, rather than merely optimizing the particular world we instantiate today.

**8. Let the game guide the architecture.** Actual human play reveals conceptual failures that isolated mechanical tests may miss. Unintelligible navigation, causally incoherent situations, circular ability descriptions, uninteresting choices and lifeless dialogue are not insignificant finishing details.

None of this supersedes the r4 commission. Close the existing Beta gates. Resist additional surfaces and speculative projects. The point is to make those investments produce the greatest possible downstream simplification and creative freedom.

Gamma should mark a transition from primarily constructing the machinery of Westernesse to constructing Westernesse through that machinery.

## Authorability

We are approaching 10,000 commits and have crossed approximately 100,000 lines of TypeScript in `src`, apart from the growing packages. We already possess nearly a million words of authored prose.

We do not principally need more adventures at this point. The existing corpus must be pruned, decomposed, clarified and made exemplary before we expand it further.

**Gamma is to be a mission of mechanical and generative saturation, not another mission of story accumulation.**

We want to fill the world and its surviving story structures with spells, monsters, abilities, perks, feats, equipment, professions, meaningful checks, environmental interactions, unusual discoveries and different possible developments. We want the experience to vary substantially between lives, while maintaining strong dramatic structures and a coherent simulation.

The architectural work of Beta should make that possible at an increasingly low marginal cost.

### 1. Establish a catalogue of authorable types

The feature map tells us what the game can do. We need an equally clear account of what an author can make.

Inventory the actual authorable types of the installed system: spells, abilities, feats, perks, creatures, ancestries, professions, materials, plants, items, institutions, environments, encounters, situations, mechanisms, wonders and other forms already supported.

For each, we should be able to discover its declaration form, supported properties, references, compositional dimensions, effects, examples, validation and limitations.

Favor a clear, uniform and readily editable authoring surface. Deem tables are particularly desirable wherever selection, weighted variation and compositional overlays are relevant. A narrower format may suffice for simple declarations. Do not introduce another general-purpose language merely for uniformity.

The essential principle is one canonical semantic representation of each authored kind of thing, available to the installed setting, generation, the rules, authoring tools and presentation.

Where possible, derive the catalogue from the actual language and installed definitions rather than maintaining another independent account of them.

A human should be able to sit down and edit a plant catalogue, write an interesting spell, introduce a new monster family or extend the provision of perks without needing to first understand the TypeScript implementation.

### 2. Recover the original compositional vision of Deem

Templates describe the construction of kinds of things; tables supply particular choices and variations.

Avoid specialized generators for every individual monster, ancestry, profession or variant. A dragon's lineage, maturity, environment and exceptional adaptations should be compositional dimensions where appropriate. Do not enumerate every combination as an independent creature.

Likewise, characters, items, settlements, institutions and situations should increasingly be constructed from coherent, reusable dimensions.

Templates must themselves be clear and readable. Do not replace specialized native generation with large, obscure programs written inside Deem templates.

Preserve module-local tables, explicit dependencies, stable identities, meaningful generation context and inspectable provenance.

The catalogue should be easy to sample directly. We should be able to generate specimens, constrain their properties, compare results, inspect their provenance and verify their validity without launching a full campaign.

### 3. Decompose the existing corpus

The current corpus is large enough. The work is to make its substance more available and more effective.

Distinguish work worth keeping whole, work worth parameterizing, work worth decomposing and work worth shelving.

Recover reusable characters, places, situations, incidents, mechanisms, institutions, objects, literary fragments and generative patterns.

Do not destroy the particularity of genuinely distinctive authored works. Not every character or circumstance should become interchangeable. The author must be able to specify what is essential and what may vary.

But many particulars in many existing situations can become table-driven, and many sub-situations can become reusable structures applicable in different places.

The aim is to produce more interesting possible lives from less repetitive authored machinery.

Retain source provenance and deliberate dispositions. Verify that preserved adventures remain coherent after decomposition.

### 4. Improve the Kyr–Deem–Mercy handoff

We should be able to move repeatedly between authored structure, generated particulars and simulated developments.

An authored situation may request appropriate participants or places, define constraints, draw on local or setting tables, generate further structures and bind them under usable identities. A simulated outcome may supply the circumstances of a further authored situation.

Do this through structured values, declarations and shared semantics. Avoid native code that generates scenario-specific Kyr text or embeds material that ought to be available to authors in the ordinary languages.

Authors should be able to declare necessities; generators choose compatible particulars; the runtime determines contingencies.

Continue to explore semantic forms for situations, commitments, institutions, claims, actions and their consequences where they demonstrably compress existing machinery and improve authorial leverage.

### 5. Preserve the language and runtime boundaries

Continue the existing work on packages, logical isolation, the complete command result, the single player projection, lazy realization, dependency tracking and independent rules execution.

The generic runtime and clients must not acquire setting-specific assumptions as the content catalogue expands.

Mercy should increasingly be capable of describing high-level process and command structure. The structural ply is interesting because it may make rule execution more intelligible and extensible without imposing an unconditional sequence of expensive operations.

Preserve the distinction between defining rules, evaluating them, committing world changes, observing the results and presenting them.

Consider eventual runtime substitutability only as the consequence of an adequately established boundary. An alternative implementation language is not a goal in itself.

Recover also the original intention that Deem expressions and Kyr effects should be partially evaluable and explainable in context. This can underpin accurate descriptions, tooltips, dice explanations, forecasts, balance tests and authoring diagnostics without duplicating mechanical semantics.

### 6. Make catalogue growth computationally economical

There is a fundamental scaling requirement implicit in Gamma: increasing the number of possible creatures, spells, perks, items and situations should not proportionally increase the cost of an ordinary local act.

Distinguish definitions, selectable possibilities, stable placements, realized entities and active processes.

Prepare and share immutable definitions. Realize only what is relevant. Run only rules and processes whose applicability or progress requires evaluation. Produce player observations only for consumers that need them.

Measure catalogue growth separately from active-world growth. In particular, preserve the performance targets and ratchets established in Beta while increasing content breadth.

Keep fast, setting-independent verification of rules and individual content families. Expensive campaigns and browser journeys should prove integration, not substitute for elementary mechanical tests.

### 7. Saturate the surviving story structures

During Gamma, expand the mechanical catalogue and systematically make its contents relevant to existing play.

A spell must have intelligible effects and situations in which those effects matter. A creature must be discoverable, inhabitable or encounterable in the world. A feat must make meaningful actions available. A perk must have an opportunity to exercise its distinction. Equipment must be useful in the material and social world.

Use existing adventures and situations as proving contexts for these capabilities. Add encounters, checks, preparations, alternative interventions, rewards and discoveries through their existing structure rather than automatically increasing the amount of narrative material.

Cover high-level play and exceptional capabilities as well as early adventuring. There should be coherent character and situation fixtures that permit us to test the world of advanced builds directly.

### 8. Make playtesting variable and enjoyable

The same opening and broad story-shape should be capable of substantially different realizations.

Vary not only names and appearances but also participants, relationships, origins, obstacles, available abilities, foes, knowledge, resources and compatible incident sequences.

Keep deliberately fixed seeds and reference journeys for regression verification. Separately develop variable journeys for evaluating the actual experience and the breadth of its possibilities.

Use constrained situations, arenas, higher-level character fixtures and direct catalogue sampling for rapid design iteration. These need not become new player-facing surfaces.

We should be able to encounter something interesting and different in repeated play without having to generate a completely new adventure each time.

### 9. Verify the authorial dividend

The measure of our architectural progress is not primarily the number of abstractions, packages or lines removed from `src`.

It is increasingly possible to express substantial new content without native changes; to generate richer worlds without increased routine costs; and to introduce more interesting variation with less repetitive source.

For the authorable catalogue, favor practical demonstrations:

- Add a new plant, material or item and inspect its interactions.
- Add a spell and prove its effects in a tiny rules environment and an existing situation.
- Add a creature lineage or adaptation without creating a new generator.
- Add a perk that changes the opportunities available in an existing scene.
- Realize distinct versions of a surviving story from its declared constraints and tables.
- Show that independent authored modules can compose without special-purpose native glue.

Draw these demonstrations from actual creative intentions rather than manufacturing trivial examples solely to satisfy an architectural metric.

### Scope and sequence

None of this expands the binding Beta exit conditions. Complete the existing architecture, language, performance, trust and experiential work.

The reduction of the corpus precedes further large-scale story production.

Gamma should then characterize itself by a flourishing of the playable possibilities of the existing world, supported by the mature authoring surfaces. It should be increasingly possible for the creative director and independent authors to work directly in the game's data, rules and literary forms.

We are trying to reach a point at which developing Westernesse means predominantly authoring Westernesse, rather than perpetually extending the native implementation of Kyrie.

## Read by the lead

- **Beta's exit is unchanged.** These principles govern how the remaining Beta work is done (subtraction by
  construction, the creative dividend measured) and what Gamma is: saturation through the machinery, not story
  accumulation.
- **Rows** (wanted directions, M22-gamma unless said):
  - OR-9514: the catalogue of authorable types, derived from the language and installed definitions;
  - OR-9515: Deem's compositional generation and direct catalogue sampling;
  - OR-9516: the creative dividend measured in Beta (a new beta instrument);
  - OR-9517: Deem expressions and Kyr effects partially evaluable and explainable in context.
- **Already rows:** the corpus decomposed (OR-9211), with this ask's four dispositions (keep whole, parameterize,
  decompose, shelve) added to it.
- **Today's work, read against principle 3.** Of the night's changes:
  - **Data alone:** Wenna's plan became a topic of her talk (one scene file), and the circus was held to its day (one
    line of its manifest).
  - **Native code:** the leave's gold (talk-question), every adventure's way in (RegionGates), the sound on the painted
    page, and the press tick.

  The reach is the instructive case: a placement rule every adventure shares, written once in the engine, where a
  per-adventure edit would have been 59. That is the kind of native work the direction wants: reusable machinery, not
  particular fictional behaviour.

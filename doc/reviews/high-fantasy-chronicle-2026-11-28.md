# High-fantasy chronicle: from consequential history to generated prose

## Finding

The target prose does not chiefly derive its power from archaism, long names or elevated adjectives. It derives from
**causal compression over a deeply structured world**. A paragraph commonly carries an intention into an act, meets
resistance, changes a person, object, people or place, and leaves a consequence that another episode inherits. Names,
genealogies, artifacts and geography remain legible because they are the durable identities through which those
consequences travel.

Kyrie should therefore not begin with an “epic prose generator.” It should make epic history, select it into episodes,
and only then realize prose. The required path is:

```text
durable identities and forms
  → intentions, claims, oaths and inheritance
  → causal events and long processes
  → evidence, memory and source-relative accounts
  → threads selected into episodes at several scales
  → a factual and rhetorical plan
  → controlled prose realization
```

Kyrie's present directions are unusually compatible with this path: stable identity, semantic tracing, one
relational transition engine, Situation/Occasion/Undertaking, the new Thread–Beat–Situation–Shape–Saga proposal,
identity apart from form, knowledge apart from truth, atomic commands, lazy realization and a continuing generated
history. The principal missing layer is a queryable causal history connecting these parts. The largest adjacent gaps
are historical identity for collectives and institutions, succession and inheritance, artifact lives, autonomous
intentions, source-relative cultural memory, aggregate conflict, long-duration change, and a narrator that plans an
account from events instead of paraphrasing state.

## 1. What gives the reference its shape

### 1.1 History is made of caused changes

The fundamental narrative unit is not an entry in a gazetteer. It is:

```text
condition → intention → act → resistance → transformation → aftermath
```

A mountain, weapon, realm or people becomes interesting because somebody made, opposed, carried, broke, inherited,
renamed or remembered it. Geography is historical. Artifacts are historical. Even natural conditions are often the
material remainder of opposed purposes.

**Mitigation for Kyrie:** require substantial generated lore to be supported by an event or process. A generator may
create a mountain as physical geography, but a named mountain with a cultural role should normally have a making,
settlement, conflict, route, rite or remembered event that explains why it bears narrative weight.

### 1.2 Identity survives transformation

The prose repeatedly follows something through changed form: a spirit takes a body; a blade is broken; a realm becomes
a remnant; a place changes its name; a people divides; an office passes to a successor; a defeated power loses its
manifestation but not its agency. This is the source of depth: the present contains the past without being identical
to it.

**Mitigation:** make identity/form/history a common contract, not separate artifact, spell and plot conventions. A
transformation must say what identity is retained, what form changes, what capacities follow the form, what relations
survive, and what evidence the transition leaves.

### 1.3 Threads return after long absence

An object, bloodline, oath, grievance, hidden place or antagonism can vanish from the foreground and return generations
later. The reader recognizes it because its identity and last consequential state are restored economically.

The story-shape direction's `Thread` is the right beginning. It should work recursively at scene, adventure, saga,
dynastic and age scales. A thread may sleep; it should not need a polling rule or an active quest while nothing touches
it.

**Mitigation:** retain a thread's bindings and event history independently of its current shape. Wake it when a typed
change touches its subject, a claimant, a condition of settlement, or an explicit future date. On return, the narrator
should re-anchor it by its last consequential event, not repeat its full biography.

### 1.4 The narrator has sources and limits

The reference distinguishes what happened from what was witnessed, reported, remembered, disputed, inferred later or
never known. Its uncertainty is structured, not decorative.

**Mitigation:** a historical account must have a knowledge horizon: source tradition, time of composition, accessible
records, audience, cultural vocabulary and stance toward disputed claims. The narrator must not reveal a private motive
merely because it is in the world store. Conversely, a later chronicler may infer a cause that no participant knew at
the time, provided the inference and its grounds are represented.

### 1.5 Episodes are selected by consequence, not elapsed time

Centuries can be compressed while one council, refusal, oath, gift, betrayal or death receives several paragraphs.
The expanded moment redirects later histories; the omitted days do not.

**Mitigation:** historical significance should be estimated from durable consequences: threads touched, unique things
moved, offices changed, promises made or broken, places transformed, possibilities opened or closed, dependants
affected, later events caused, and duration of the change. Authors can promote or suppress an event, but adjectives in
its prose must not be the source of significance.

### 1.6 Personal motives produce world-scale changes

The actors may be vast, but their purposes remain intelligible: making, possession, mastery, preservation, vengeance,
repair, fear of loss, fidelity and refusal. High fantasy becomes random spectacle when world changes have no
character-level cause.

**Mitigation:** every autonomous historical actor needs retained intentions, commitments, limits, beliefs and means.
World generation should not emit “a war occurred” until it can name at least the participants' aims, the matter under
contention, the means they committed, the resistance met and the consequence that survived it.

### 1.7 Aftermath makes the event real

Major passages usually answer “what was different afterward?” A victory disperses rather than erases an enemy; an
alliance cannot be assembled again; a watch is abandoned; a lineage dwindles; an artifact passes from knowledge; a
place changes its name; a neglected boundary admits a later danger.

**Mitigation:** extend aftermath beyond Undertakings. Every material Event or long Process should expose its direct
aftermath and later dependants. A generated episode is incomplete if it ends at success without selecting at least one
durable alteration or explicitly recording that none occurred.

## 2. Authoring support

### 2.1 A consequential-situation worksheet

For substantial material, author tools should ask:

1. **What endures?** A person, people, house, place, artifact, office, oath, practice, condition or secret.
2. **Who wants what?** Include older grounds, feared loss, mistaken belief, prohibition and available means.
3. **What is under pressure?** Possession, relationship, boundary, succession, way of life, knowledge, resource or
   supernatural condition.
4. **What happens without the company?** Name an actor and world change, not an expired objective.
5. **What can intervene?** Physical, social, economic, intellectual and magical approaches must touch shared state,
   not five labels leading to one flag.
6. **What remains?** Scars, authority, enmity, changed access, a new name, obligation, capability, custom, ruin or
   evidence.

This should be a Studio/CLI review over compiled semantics. It should show blanks and contradictions, not force every
situation to fill every intervention mode.

### 2.2 Durable roles

Provide reusable process roles such as maker, keeper, claimant, heir, witness, usurper, exile, founder, restorer,
destroyer, successor and oath-bound companion. They are roles in a particular process, never character classes. A
`keeper` is meaningful only with what is kept, for whom, on what grounds and until what condition.

**Mitigation:** role declarations lower to ordinary typed relations and semantic records. Lint a role lacking the
relation that gives it meaning; do not create a parallel role interpreter.

### 2.3 A thread inspector

For each thread, show:

- identity and kind;
- binding event;
- current form, condition, keeper and location;
- claimants and interested actors;
- event history;
- dormant wake conditions;
- unresolved promises or threats;
- evidence and source-relative knowledge;
- ways it can be settled, transformed or reawakened.

Authors should be able to answer “am I adding an episode to an existing shape, a situation to its library, or a new
shape?” The inspector should identify an existing thread/shape fit before a new private predicate is written.

### 2.4 Authorial zoom

Authors need explicit editorial controls:

- expand this event as a scene;
- preserve this exchange or image;
- summarize this interval;
- always name this transfer;
- follow these threads;
- withhold this cause from this source;
- revisit this aftermath;
- do not name this minor participant.

These controls select and frame true events. They must not add fictional effects absent from the world.

### 2.5 Themes as selection, not simulation

Authors may associate tensions—making/possession, memory/forgetting, fidelity/mastery, preservation/freedom—with
threads and situations. The narrator uses them to prefer contrasts and recurrences. A theme does not write facts or
decide outcomes.

## 3. Simulation additions

### 3.1 A causal event ledger — first priority

Unify command receipts, semantic process records and durable history around a queryable event value:

```ts
interface WorldEvent {
  id: SemanticId;
  kind: EventKind;
  interval: WorldInterval;
  place?: EntityId;
  participants: RoleBinding[];
  intentions: SemanticId[];
  causes: EventLink[];
  changes: TypedChange[];
  resistance: EventLink[];
  witnesses: Witness[];
  evidence: EntityId[];
  processes: SemanticId[];
  threads: SemanticId[];
  provenance: Provenance;
}
```

The ledger is a causal graph, not a second mutable world. Authoritative state remains in the world store; events say
how it came to be. Events must be produced during atomic settlement, so a rolled-back command leaves neither state nor
history.

**Mitigations:**

- Do not store rendered prose in the semantic event; narration remains durable separately.
- Use references to typed deltas rather than copying whole before/after worlds.
- Permit a command to produce several events and an event to summarize several low-level changes.
- Require a declared summary relation between a synthetic historical event and its constituent events.
- Index by participants, place, threads, relations changed and causal parents.
- Add `why event`, `what followed`, and `what changed because of` inspection commands.

### 3.2 Historical identity

Apply stable identity and retained history to persons, things, places, peoples, houses, realms, institutions, offices,
practices and names. The same place may change habitation, ruler and name without becoming a new place. A realm may end
while a people survives. An office may survive its holder.

**Mitigation:** never use display names as identity. Make split, merge, succession and transformation explicit events;
do not silently rewrite one entity into another.

### 3.3 Intentions and bounded historical agency

An actor or institution needs retained intentions with desired condition, grounds, constraints, committed means,
urgency, current step and reconsideration triggers. AX-10's typed change set should wake relevant intentions; absent
actors must not run a general planner every turn.

Ordinary life remains a standing Practice. A caravan is a retained Journey. A political project sleeps until news,
resources, a deadline or a succession wakes it. The runtime must explain why an intention acted or waited.

### 3.4 Claims, oaths and obligations

Model claims over objects, offices, places and rights with claimant, grounds, evidence, recognizing authorities and
opposition. Strength must not be one universal score: recognition and enforceability are contextual.

An oath or strong Promise needs parties, witnesses, terms, prohibitions, duration, inheritance, discharge and breach.
It should lower into the one rules engine and retain semantic identity. A later narrator can then connect a breach to
its consequences without recognizing a bespoke predicate name.

### 3.5 Names and epithets

Names need referent, giver/community, language, grounds, interval and social scope. Support original names, translated
names, exonyms, titles, earned epithets, names after transformation and forgotten names. Renaming is an event. The
generator should award an epithet for a deed or condition, not draw one independently from a table.

### 3.6 Descent and inheritance

Distinguish biological descent, house membership, legal heirship, office succession, apprenticeship lineage,
artifact custody and inherited obligation. Generate genealogy only where something consequential travels through it.
This prevents ornamental family trees while enabling claims, heirlooms and long memory.

### 3.7 Artifacts with lives

An Artifact semantic record should bind an ordinary thing to maker, making event, materials and source, intended
purpose, powers and costs, names, custody, claims, famous uses, damage, repair, placement effects and destruction
conditions. It must not become a special artifact runtime.

Start with one artifact whose custody changes across five expeditions. Require every narrated transfer to match
possession/custody/claim events and every claimed power to use common effect machinery.

### 3.8 Institutions, offices and peoples

An institution needs identity, members, offices, decision procedure, resources, holdings, practices, intentions and
memory. An office needs jurisdiction, powers, duties, symbols, seat, holder and succession. A people needs languages,
homeland or remembered homeland, practices, institutions, collective memories, divisions, mergers and successor
identities.

Gamma's generated institutions will remain scenery unless this runtime half exists. Prove it on a shrine or trading
fellowship before a kingdom.

### 3.9 Knowledge and cultural memory

Extend the emerging epistemic model beyond the company:

```text
truth → witness → testimony/record → institution/tradition → later account
```

Support public reports local to a place, institutional archives, house traditions, religious doctrines, popular tales,
suppressed accounts and scholarly disputes. Exact person-to-person propagation is unnecessary for every ordinary fact;
the abstraction must still retain sources, locality, time and possible error.

### 3.10 Aggregate conflict and scale

Strategic conflict should retain participants, leaders, objective, geography, committed resources, supply, information,
key engagements and aftermath. It may refine into local fights, but the local resolution returns a receipt to the same
operation. Never simulate an army as thousands of ordinary combat turns.

### 3.11 Long processes

Model decline, growth, migration, corruption, return and cultural change as retained processes with causal inputs,
rates or stages, interruption and observable symptoms. A timer alone is insufficient. “The watch weakened” should be
grounded in loss of households, resources, authority or attention; its consequences should include empty posts, unsafe
routes or lost reports.

### 3.12 Material and environmental transformation

World-changing magic and historical labour must alter routes, settlement viability, resources, visibility, danger,
practices, migration and paintings as appropriate. This is OR-1097's world-effects bridge generalized beyond magic.
Do not implement full physical simulation; require every narrated transformation to change the authoritative
affordances it plausibly bears upon.

## 4. Kyr additions

The following are semantic forms to prototype, not a commission for immediate grammar. Each must lower into existing
facts, changes and rules while retaining a first-class record.

### `Event`

Declares participants, causes, intended change, evidence and aftermath for an authored or synthesized historical
event. A runtime event created from a command has the same compiled shape.

### `Intention`

Retains an actor's desired condition, grounds, constraints, means and wake conditions. It is the NPC/institutional
counterpart of—not necessarily identical to—a player-facing Undertaking.

### `Claim`

Names claimant, subject, right, grounds, evidence, recognition and rivals. It composes with ownership, custody, office
and law rather than replacing them.

### stronger `Promise` / `Oath`

Retains terms, witnesses, prohibitions, discharge, breach and inheritance. An oath is not completed merely because its
speech occurred.

### `Lineage`

Declares what descends and by which relation. Members are realized only when history needs them.

### `Artifact`

Bundles an ordinary thing's provenance, claims, powers and life history for authoring and inspection.

### `Transformation`

Names the identity retained, form or condition changed, cause, interval, installed effects and material evidence.

### `Source` / `Tradition`

Declares who witnessed, recorded or transmits a proposition, with scope, omissions and disagreement. It must use the
same epistemic assertions as play.

### `Chronicle`

Selects an interval, source horizon, followed threads, promoted events and compressed spans. It is a view over history,
not authored outcome prose.

### `Age`

Begins and ends on changes to the world's regime of possibility: an institution, power, route, people, technology or
magic becomes dominant, absent or transformed. A date range alone is not an Age.

## 5. Narration architecture

### 5.1 Four projections over one history

- **Scene:** direct acts and speech over minutes or hours.
- **Tale:** several scenes around one consequential situation or undertaking.
- **Chronicle:** years or generations, selecting decisive events and long changes.
- **Myth/history:** origins and world transformations, explicitly source-relative.

Do not create four stores. They are projections over the same entities, processes and events.

### 5.2 Selection before wording

Score candidate events using persistence, causal degree, threads, unique identities, institutions, places and changed
possibilities. Group them through causal closure: prior state, motive, resistance, decisive change and aftermath.

The selector should reject:

- events whose only change is a private latch;
- repeated ordinary events with no new consequence;
- names that never recur and hold no role;
- generated lore unsupported by a process or source;
- aftermath prose not backed by settled changes.

### 5.3 Rhetorical plans

Produce a checked intermediate plan before sentences. A normal episode plan is:

```text
establish changed condition
→ introduce actor through relation and motive
→ state obstacle or opposing intention
→ narrate decisive act
→ report material/social transformation
→ close on durable aftermath or later memory
```

An annal may use `when → who → act → reason → remainder`. A character notice may use identity, allegiance/kinship,
distinctive capacity, consequential deed and present condition. These plans give clarity without forcing one cadence.

### 5.4 Surface realization

Only the final layer chooses syntax, register and cadence. It needs reference management, titles and name variants,
temporal and causal connectives, apposition, parallel structure, motif recurrence and calibrated uncertainty.

An LLM may realize a closed factual/rhetorical plan, but it must not invent history. Validate its output against the
plan by extracting named entities, asserted events and modal certainty. On disagreement, fall back to deterministic
templates or regenerate; never silently accept unsupported claims.

### 5.5 Clarity defaults

- One paragraph normally follows one principal thread and one historical movement.
- Introduce a person through house, office or relationship; a place through geography or realm; an artifact through
  maker, keeper or deed.
- Re-anchor a returning thread with its last consequential state.
- Prefer concrete evidence of decline or flourishing to an unsupported abstraction.
- Generate a proper name only for a persistent referent or one needed later.
- End an episode with changed possibility, not a generic statement of importance.

### 5.6 Wonder defaults

Powers and wonders should have a domain, characteristic method, constraint, material signature, kind of follower,
characteristic gift and characteristic harm. Their presence should alter ordinary life—travel, craft, food, weather,
authority, death, memory, language, architecture or ritual—not merely provide luminous description.

Prefer incomplete victories and secondary effects. A defeated enemy may be dispersed; a preserved realm may become
dependent on its preserving instrument; a repaired road may expose a border; mercy may preserve a future claimant.
These follow from shared systems, not a twist table.

## 6. Failure modes and mitigations

### Ornate nonsense

**Risk:** a language model decorates thin state with invented antiquity.

**Mitigation:** no realization before a checked event and rhetorical plan; validate every named causal assertion.

### Lore without play

**Risk:** histories grow while the reference game remains unchanged.

**Mitigation:** every proving history leaves a present affordance, evidence, relationship, route, claim, practice or
danger the player can encounter.

### A second plot engine

**Risk:** Chronicle, Shape or Saga executes outcomes independently of Kyr rules.

**Mitigation:** these select, stage and retain meaning; ordinary commands and rules alone change the world.

### Universal ontology

**Risk:** the kernel hard-codes kings, gods, feudal claims and fantasy magic.

**Mitigation:** kernel contracts cover identity, event, intention, claim, office, source and effect. Settings install
their types, laws and vocabularies.

### Simulating every century turn by turn

**Risk:** autonomous history violates the performance doctrine.

**Mitigation:** standing Practices, event-driven intentions, aggregate processes, lazy realization and adaptive
horizons. Expand detail only around consequences and observation.

### Generated genealogical noise

**Risk:** hundreds of names and descendants without causal purpose.

**Mitigation:** realize a descendant when inheritance, relationship, succession or later participation requires one.
Unrealized generations may remain a counted lineage interval.

### Retrofitted causality

**Risk:** the narrator invents a cause after outcomes are known.

**Mitigation:** distinguish event-time causes, later inferences and cultural explanations. A retrospective claim needs
a Source and grounds.

### Fictionalized transformation

**Risk:** an ending says a forest darkened or history vanished while only a private flag changes.

**Mitigation:** the fiction-to-state audit should inspect Chronicle and Ending prose most strictly. A claimed
transformation must correspond to authoritative effects on affected entities or be explicitly classified as a source's
belief.

## 7. The proving slice

Do not start with creation mythology. Begin with one object in the compact reference game, preferably the brothers'
old writing proposed by the story-shape direction.

Across five expeditions:

1. Give the writing a maker or inheritance, keeper, claimant and reason it matters.
2. Let the company discover it through evidence.
3. Let another group take custody with its own intention.
4. Permit recovery by bargain, theft, surrender or fight using shared effects.
5. Read it at the shrine, changing one present practice, relationship or capability.
6. Let the town, shrine and opposing group remember the outcome differently.
7. Leave one material remnant or later affordance.

Generate from the same settled event graph:

- the scene narration the player saw;
- a concise artifact history;
- a one-paragraph town annal;
- the shrine's account;
- the opposing group's account;
- a retrospective after a later consequence becomes known.

### Acceptance

- Every factual sentence is supported by state, event or attributed belief.
- The writing retains one identity through every transfer and possible transformation.
- Custody, claims and knowledge remain distinct.
- At least two interventions reach different outcomes through shared world semantics.
- No Chronicle/Shape code mutates the world.
- A source cannot narrate facts outside its horizon.
- Returning prose re-anchors the thread without repeating its whole history.
- The account remains readable with no more proper names than persistent roles require.
- The history produces a present playable consequence.
- An author can inspect why every selected event and sentence appears.

## 8. Recommended order

1. Finish beta's authority, situation, atomic-command, semantic-retention and incremental-change contracts.
2. Add a minimal causal event ledger to command settlement and save/restore.
3. Prove identity, custody, claim, source and aftermath on the writing.
4. Build the thread/event inspector and deterministic artifact-history renderer.
5. Add source-relative Chronicle views and rhetorical plans.
6. Only then experiment with constrained generative realization.
7. Extend the same contracts to one institution and office, then one lineage and long process.
8. Attempt mythic and civilization-scale generation only after those cases remain truthful in play.

The event ledger is the common blocker with the greatest return. It helps not only prose, but semantic tracing,
artifacts, news, reputation, history, story threads, inspection, replay and autonomous agency. The source model and
historical identity follow it. A surface prose model should come last.

## Conclusion

The desired default is not “sound legendary.” It is:

> A consequential thing happened for an intelligible reason; it changed identifiable parts of the world; the change
> endured through objects, places, people and memory; and the narrator knows why this episode, from this source, is
> worth telling now.

When Kyrie can represent that sentence mechanically, high-fantasy prose becomes a disciplined projection of the game
rather than a literary alibi for systems the engine does not possess.

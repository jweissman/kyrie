# A formal analysis of Kyr: the owner, 10 December

**The owner, 10 December**, verbatim:

````text
Sort of interesting "formal analysis" of Kyr --
````

**The analysis**, verbatim as the owner pasted it:

````text
Formally, Kyr currently models a world as a finite, typed relational structure with numeric fluents, acted upon by guarded state transitions and closed under production rules.

That sounds modest, but it is already enough to support a surprisingly deep theory of fictional worlds. The limitation is less the underlying model than how little of its potential is presently made explicit.

## Kyr’s present formal character

A Kyr world can be approximated as:

\[
W = \langle E, K, F, M \rangle
\]

where:

- \(E\) is a finite set of entities;
- \(K\) assigns kinds to entities;
- \(F\) is a set of ground relational facts;
- \(M\) maps grounded measures to numbers.

For example:

```kyr
locked(door)
at(party, cell)
noise(cell) = 2
```

are respectively two Boolean fluents and one numeric fluent.

A predicate is evaluated against one such structure:

\[
W,\rho \models P
\]

where \(\rho\) binds variables or action parameters to entities. Kyr’s predicates include relation calls, negation, conjunction, disjunction, numeric comparisons, queries, and counts.

An action is approximately a guarded command:

\[
a(\vec{x}) =
\langle
\operatorname{pre}_a(\vec{x}),
\operatorname{eff}_a(\vec{x})
\rangle
\]

A grounded action \(a(\vec{e})\) is offered when:

\[
W \models \operatorname{pre}_a(\vec{e})
\]

and its effects are admissible. Execution produces another world:

\[
W \xrightarrow{a(\vec{e})} W'
\]

The important semantic choice is that guarded changes are evaluated against the world at the beginning of the action. The changes then occur as one moment. This is closer to a synchronous state transition than an imperative program in which earlier assignments affect later conditions.

Afterward, rules derive further transitions until rest:

\[
W' \xrightarrow{r_1} W_1
   \xrightarrow{r_2} \cdots
   \xrightarrow{r_n} W^*
\]

So the complete meaning of an act is closer to:

\[
\operatorname{Act}(W,a)
=
\operatorname{settle}(\operatorname{apply}(W,a))
\]

The resulting game is a labelled transition system:

\[
\mathcal{G} = \langle S, A, {\rightarrow}, s_0, G \rangle
\]

with reachable worlds as states, grounded acts as labels, an initial world, and a goal predicate.

That is already a respectable formal model—not merely a bag of assertions.

## What sort of world is it?

Kyr’s world is presently:

- Extensional: it stores which facts hold, not propositions as objects.
- Actualist: it primarily describes the one actual world, not alternatives or possibilities.
- Finite: action parameters range over the installed finite entity population.
- Discrete: change occurs at action or watch boundaries.
- Mostly deterministic: randomness and checks belong mainly to the host.
- Relational: entities have meaning principally through facts connecting them.
- Closed-world in practice: absence of a fact generally makes the relation false.
- Mutable but historically thin: current state is first-class; causal trace and campaign history exist alongside it but are not ordinary world terms.
- Globally objective: the `World` represents truth independently of any character’s knowledge.
- Partially epistemic at the edges: observations can teach facts, but knowledge is not yet a general modal system.
- Hybrid logical/numeric: Boolean relations coexist with numeric measures.

The closest established relatives are:

- Datalog and production systems for facts, queries, bindings, and rules;
- STRIPS/PDDL for action preconditions and effects;
- guarded-command languages for enabled transitions;
- action languages such as \(A\), \(B\), and \(C+\);
- the situation calculus for reasoning about actions and changing fluents;
- the event calculus for persistence and temporally situated events;
- dynamic logic for propositions about what holds after actions.

Kyr is not cleanly any one of these. It has a practical hybrid semantics shaped by game authoring.

## Why it can look perfunctory

Most authored Kyr uses facts as flags:

```kyr
Assert helped(miller).
Assert opened(crypt).
Assert known(party, rumor).
```

That is the lowest-cost use of a relational language, but it often amounts to giving Boolean variables long names. A fact becomes meaningful only because some later action or rule happens to inspect it.

The deeper cell example works because several independent declarations meet through shared semantics:

```text
oiled(door)
      ↓
opening does not increase noise
      ↓
heard(cell) remains false
      ↓
the gaoler rule does not fire
```

No declaration says “take the quiet escape branch.” The consequence arises compositionally.

Much of the broader corpus apparently does not yet reach this standard. It asserts bespoke facts that are read by bespoke rules. Formally, that produces a large transition system, but not necessarily a rich one: it may be highly enumerated rather than generative.

A rich world model gets leverage from laws that apply across many independently authored situations. For example:

```text
flammable(x) ∧ exposedTo(x, fire) → burning(x)
burning(x) ∧ inside(x, room) → smoke(room) increases
smoke(room) ≥ threshold → obscured(room)
breathes(y) ∧ at(y, room) ∧ obscured(room) → endangered(y)
```

Then lighting one object can interact with architecture, perception, creatures, alarms, travel, and conversation without a script enumerating those consequences.

That is where Kyr could become much deeper.

## The latent formal power

### 1. It can model affordances rather than menu entries

An action can be understood as an affordance licensed by a relation among actor, world, and capability:

\[
\operatorname{affords}(W,x,a)
\iff
W \models \operatorname{pre}_a(x)
\]

This is more interesting than writing each visible option explicitly. If kinds, capabilities, tools, materials, positions, and social authority are represented compositionally, the offered actions genuinely arise from the world.

Kyr already gestures in this direction with grounded parameters, requirements, means, and actions derived from things.

### 2. It can model institutional facts

Not every fact is physical. Kyr’s relational core is especially suitable for social ontology:

```text
owes(person, person, amount)
holdsOffice(person, office)
recognizedBy(claim, institution)
promised(person, proposition, person)
permitted(person, act)
obliged(person, act)
```

These are not merely flags if general rules govern transfer, recognition, authority, default, testimony, and remedy.

A coin has value because an institution recognizes it. A marriage, debt, title, taboo, verdict, border, or promise exists partly through collective rules. Kyr’s vocabulary—especially `Promise`, `Undertaking`, and `Occasion`—points toward this, but its value language cannot yet comfortably treat propositions or acts as terms.

### 3. It can represent causal dispositions

A world is richer when facts describe not only its current appearance but how it is disposed to respond:

- dry wood can burn;
- frightened enemies may flee;
- a blocked stream accumulates water;
- an insult is remembered;
- an unpaid debt affects trust;
- an opened route changes trade;
- a witnessed crime alters testimony and authority.

Rules are effectively laws of fictional nature. The key is making them general, typed, and mechanically explainable rather than local trigger scripts.

### 4. It can support counterfactual reasoning

Because a transition can be planned without being committed, Kyr is close to being able to ask:

\[
W \models [a]P
\]

“After every possible execution of \(a\), does \(P\) hold?”

or:

\[
W \models \langle a \rangle P
\]

“Is there a way of performing \(a\) after which \(P\) holds?”

That would support:

- truthful opportunity marks;
- planning;
- danger previews;
- authorial lint;
- causal explanation;
- “what if?” inspection;
- NPC deliberation.

The current `Transitions.plan` is a small operational beginning. It is not yet a complete counterfactual semantics because capabilities, randomness, time, and combat are not uniformly pure or represented.

### 5. It can support model checking

For small fragments, one could enumerate reachable worlds and ask properties such as:

\[
AG\;\neg lost(key)
\]

“The key is never irretrievably lost.”

\[
AG\;(promisedReward \rightarrow AF(receivedReward \lor explicitlyRefused))
\]

“Once a reward is promised, eventually it is received or explicitly refused.”

\[
AG\;(offered(a) \rightarrow executable(a))
\]

“Every offered action can actually be executed.”

\[
AG\;(caught(party) \rightarrow \neg offered(leave))
\]

“A caught party is never offered the ordinary exit.”

The cell tests already perform a small bounded exploration of reachable worlds. Turning that into an explicit fragment model checker would be a natural development, particularly for promises, softlocks, action truthfulness, and rule termination.

## The most important missing dimensions

### Intensionality

Kyr can say:

```text
known(party, tower)
```

but `tower` is an entity, not the proposition “there is a tower beyond the marsh.” That prevents a clean account of:

- belief;
- doubt;
- testimony;
- lies;
- promises;
- questions;
- inference;
- conflicting descriptions;
- de re versus de dicto knowledge.

A serious epistemic system distinguishes:

\[
K_{\text{Mara}} P
\]

“Mara knows \(P\),” from \(P\) itself.

And it may distinguish:

\[
B_{\text{Mara}} P
\]

“Mara believes \(P\),” even where \(P\) is false.

The project need not adopt full modal logic, but it needs some form of reified, typed claim if knowledge and conversation are to become more than relations between characters and fact-like entity IDs.

A bounded design might introduce:

```text
Claim gate_open = open(gate).
believes(mara, gate_open)
witnessed(mara, gate_open)
```

The danger is unrestricted self-reference and difficult higher-order unification. Claims should probably be immutable quoted propositions with explicit free parameters, not arbitrary runtime AST values.

### Persistence and change

Kyr treats facts as fluents, but persistence is implicit: a fact stays true until retracted. This is a practical solution to the frame problem, similar to inertia in action languages.

What is less explicit is which relations are:

- inertial;
- derived;
- event-like;
- historical;
- temporary;
- epistemic;
- institutional.

At present these categories are often encoded by convention. Making them semantically distinct would improve checking considerably.

For example, a derived predicate should not be asserted directly. An event should not remain true forever. A historical fact should be append-only. A temporary condition should name its clock or terminating condition.

### Identity through time

Entities are stable identifiers, but Kyr lacks a general account of transformation:

- Is the repaired sword the same sword?
- Is a person polymorphed into a wolf still a person?
- Does a dissolved company persist as an institution?
- Is a burned building the same place?
- Can two descriptions be discovered to denote one entity?

These are ontology questions, not implementation trivia. A persistent narrative world eventually needs distinctions among identity, kind, role, state, constitution, and representation.

### Events as first-class causal objects

Kyr records traces, but events are not yet ordinary things about which the world can reason.

A richer formal model would distinguish:

\[
\operatorname{holdsAt}(F,t)
\]

from:

\[
\operatorname{happens}(E,t)
\]

and connect them:

\[
\operatorname{initiates}(E,F,t)
\]
\[
\operatorname{terminates}(E,F,t)
\]

Then one could naturally represent:

- someone witnessing an attack;
- a promise made during a conversation;
- a door being opened by force rather than with a key;
- a fire caused by lightning rather than arson;
- responsibility and attribution;
- rumors about events;
- histories that survive later state changes.

The proposed durable transition receipt is almost this event layer. If receipts become first-class causal records, Kyr gains a form of event calculus without requiring authors to write temporal logic directly.

### Nondeterminism and uncertainty

Kyr’s core transition system is mostly deterministic. The host supplies dice and checks. Formally, those could mean either:

- nondeterministic transitions;
- probabilistic transitions;
- transitions parameterized by an externally supplied result.

These are different interpretations.

For replay, Kyr currently prefers the third: semantic random identities choose a determinate result for a particular run. For planning, however, the second or first is needed. An authorial tool should be able to ask what can happen across all outcomes, while a live campaign commits exactly one keyed outcome.

A useful distinction would be:

\[
\operatorname{outcomes}(W,a) = \{W_1,\ldots,W_n\}
\]

for analysis, and:

\[
\operatorname{execute}(W,a,\sigma)=W_i
\]

for a particular seed/history \(\sigma\).

### Concurrency

Rules “firing to rest” simulate a synchronous reaction phase, but the world itself has little formal concurrency. Long actions, travel, NPC pursuits, environmental processes, and combat all progress on adjacent clocks.

A deeper model would treat a long process as a continuation or temporally extended event, not an action whose final effects are held in host control flow:

\[
c = \langle a, t_0, t_f, \text{invariants}, \text{interruptions}, \text{pending effects} \rangle
\]

Then multiple continuations can coexist and interact. The difficult question becomes not merely “what fires next?” but “which processes overlap, and what observations or conflicts arise between them?”

## Rules and fixed points

Kyr’s production rules deserve special attention. “Fire until rest” suggests a least-fixed-point semantics, but the actual language permits retractions, numeric changes, narration, and possibly order-dependent behavior.

Classical Datalog obtains a unique least fixed point because its rules are monotone: adding facts never invalidates earlier conclusions. Kyr rules are not necessarily monotone:

```text
P → retract Q
not Q → assert R
R → assert Q
```

With negation and retraction, settlement may:

- depend on rule order;
- oscillate;
- reach different stable states;
- fail to settle.

The interpreter detects some non-settling cases operationally, but a deeper formal account should classify rules.

One promising division is:

1. Derived rules: monotone, stratified, purely compute views.
2. Reactive rules: consume an event or transition and produce effects once.
3. Constraints: reject inadmissible worlds.
4. Scheduled processes: fire at declared temporal boundaries.
5. Maintenance rules: restore an invariant to a fixed point.

These should not all share one operational interpretation merely because their surface form is “when P, do Q.”

For the derived subset, Kyr could use stratified Datalog semantics. For reactive rules, explicit triggering events are cleaner than repeatedly testing state. For constraints, admission should check them before commit. That classification would make the language both more formal and more understandable.

## A deeper conception of a Kyr world

I would characterize the intended model as a causally structured institutional world:

\[
\mathcal{W} =
\langle
O,\; S,\; L,\; E,\; T,\; A,\; K,\; N
\rangle
\]

where:

- \(O\): ontology—entities, kinds, roles, identities;
- \(S\): state—physical, social, numeric, and institutional fluents;
- \(L\): laws—derived truths, constraints, and causal dispositions;
- \(E\): events—what occurred, with participants and causes;
- \(T\): temporal processes and continuations;
- \(A\): available actions and their transition semantics;
- \(K\): situated knowledge, belief, testimony, and evidence;
- \(N\): narrative projection—how events and states are rendered to a witness.

Kyr currently has strong beginnings for \(O, S, A\), a useful but conflated \(L\), and partial versions of \(E, T, K,\) and \(N\).

That is why it feels simultaneously perfunctory and promising. The code uses relations for simple assertions because facts and guarded changes are the mature part of the model. But the architecture is reaching toward something broader: not just a database of what is true, but a semantics of what can happen, why it happened, who could know it, and how it should be told.

The deepest path is probably not “more expressive syntax.” It is to distinguish and connect these semantic categories:

```text
truth
≠ event
≠ cause
≠ evidence
≠ perception
≠ knowledge
≠ claim
≠ narration
```

Once Kyr can preserve those distinctions through one transition-and-receipt protocol, the humble assertions cease to be mere flags. They become the propositions of a small executable theory of the fictional world.
````

**The lead's reading (10 December),** beside doc/design/assessment-2026-12-09-campaign-structure.md: the analysis names the same seam as the transition-algebra
review and the three shared concepts (receipts become events; continuations become standing commitments; planning
without commit becomes counterfactuals), and adds three things worth taking now or soon:

- **A bounded model checker over fragments** (OR-8154, P2, Instruments): the trust contracts as temporal properties
  over a fragment's reachable worlds: every offered act executable (an act never lies), no softlock (from every
  reachable world some act or the goal), every promise eventually received or explicitly refused, rules settle. The
  oubliette's "no free way out" census and the fixed-point specs are its first instances; it generalizes them.
- **Rules classified** (OR-8155, P3, a direction with OR-7973): derived (stratified, monotone views), reactive (once,
  on a triggering event), constraints (checked at admission, before commit), scheduled (at a declared boundary),
  maintenance (an invariant restored); the lint names a rule whose form fits none.
- **Relations declared by kind** (OR-8156, P3, a direction): inertial, derived, event, historical, temporary,
  epistemic, institutional; a derived relation never asserted, an event never left true, a historical fact
  append-only, a temporary one naming its clock.

Typed claims (intensional knowledge: who believes what proposition, on what grounds) are the assessment addendum's first
open question, where belief.kyr already holds claims, conviction, refutation and testimony; held with the post-beta
direction.

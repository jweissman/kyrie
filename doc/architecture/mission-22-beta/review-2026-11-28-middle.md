# The middle architecture (an external review shared by the owner, 28 November, night)

**Status: adopted as a direction.** It is Gamma's platform, with its first proving slice in Beta's reference game. Kept
here in its own words: its findings, its gaps, its order and its slices whole, and the eleven sections' bodies
abridged. The lead's mapping onto today's work follows at the end.

## The finding

> The current architecture plan contains many of the necessary lower-level foundations and the feature map names
> nearly all the desired capabilities. What is missing is the middle layer: reusable world semantics connecting facts
> and actions to autonomous people, property, evidence, institutions, and events over time.

> Kyrie has a credible plan for truthful execution and authored story structure, but not yet for persistent autonomous
> agency or the social-material semantics those agents act upon.

| Unlocking system | Candidate families unlocked | Existing plan |
|---|---|---|
| Engine authority, atomic commands, explicit situation state | All of them | Strongly planned and partly built |
| Retained Situation/Occasion/Undertaking/story semantics | Plots, quests, investigations, wizard errands, artifact stories | Planned; story shapes added today |
| Autonomous agents and bounded off-screen progression | Villains, thieves, wizards, followers, caravans, raids, living sites | Recognized, but no complete architecture |
| Evidence, belief and identity model | Rumors, lies, investigations, disguises, tracking, recognition | Feature-mapped; one small proof planned |
| Rights, custody, ownership and claims | Theft, prisoners, property, tribute, artifact disputes, trade | Feature-mapped; architecture largely missing |
| Groups, offices, delegation and aggregate action | Guilds, factions, armies, government, holdings, sieges | Feature-mapped; architecture largely missing |
| Resource flow and transformation | Trade, supply, crafting, magic costs, logistics, regional economy | Several directions; no bounded runtime design |
| Generalized conflict endings and consequences | Morale, surrender, capture, nonlethal combat, escape | Feature-mapped; only ordinary combat is mature |
| Historical and mythic causal generation | Myths, artifacts, wizard history, magical regions | Aspirational; generation consistency contract missing |
| Scale abstraction | Parties, companies, armies, civilizations | Vision exists; no operational contract |

## The eleven systems (abridged)

1. **Identity, state, provenance and history for every important world object.** A contract over compiled facts and
   event records, not a superclass: identity, kinds and forms, state, provenance, history. Invariant: "Any
   consequential change to identity, form, custody, condition or rights is attributable to one committed command or
   world event and remains traceable after save and restore." A story thread references an ordinary durable entity;
   it is not a second persistence system.
2. **Autonomous agents with aims, means, beliefs and bounded deliberation**, the single largest unlock.
   - **An Intention:** actor, desired condition, grounds, known means, constraints, resources, urgency or next
     reconsideration, current step, status.
   - **An Agenda:** reconsiderations woken by relevant change, time, arrival or news, budgeted by relevance,
     symbolic until interaction needs them, deterministic, inspectable ("Why did the bandit act now?").
   - "Do not simulate every absent person minute by minute."
3. **Evidence, belief, testimony and recognition.** Assertions are a proposition plus provenance: holder, attitude
   (observed, heard, believes, suspects, denies, knows), source, time, strength and visibility, over ordinary world
   semantics. Recognition is built on the same model, so disguise, theft alerts, bounties, infiltration and rumour
   become one family. "Without typed provenance, rumor propagation becomes ordinary `knows` facts and silently becomes
   true."
4. **Rights, possession, custody, claims and obligations.** These are not one `owns` fact: possesses, controls,
   claims (with grounds), holds a right, owes, permits. Rights are installed vocabulary. Prove it first through one
   artifact: "A shrine owns a relic; the priest keeps it; a baron claims hereditary right to it; a thief possesses it;
   the player has promised to return it."
5. **Conflict endings: morale, surrender, restraint and custody.** Surrender is an agreement and a situation
   transition (a YieldOffer: demanded acts, promised restraint, duration), not a hit-point condition. Morale is
   derived from wounds, odds, leadership, loyalty, escape, stakes, fear and past treatment of captives: "whether this
   actor continues this engagement and why". This is the first extension of combat after "fights that cost".
6. **Groups, offices, institutions and delegation.** An organization is an actor with internal authority: members and
   roles, offices apart from their holders (jurisdiction, powers, obligations, succession), resources, practices,
   collective intentions, a decision procedure. Orders are retained intentions owned by the subordinate.
7. **Aggregate journeys, engagements and scale transitions.** A CampaignOperation is an ordinary retained process. A
   refinement into a local encounter preserves participants, position, time, resources spent, constraints and the
   objective, and returns a receipt to the aggregate.
8. **Resource flows, production and transformations.** Stocks, practices (inputs, workers and tools, time and
   conditions, turned into outputs, waste, wear and evidence) and flows over routes; prices as local policy, not
   equilibrium. The first proof is the expedition loop: a bulky find, transport, a town specialist, the next
   expedition changed.
9. **Generalized effect sentences and material affordances.** An effect declares its source, target, preconditions,
   cost, world writes, duration, repetition, resistance, provenance and horizon. "Magic stops being a special
   resolution channel."
10. **Story shapes, threads and situation selection.** "Story shapes must arrange opportunities; they must not author
    outcomes the world machinery cannot produce." Every beat declares the semantic capability it requires, and
    staging fails if the installed world cannot supply it.
11. **Historical generation and mythic coherence.** Event-derived history (truth, then cultural account, then event,
    then surviving evidence, then present institution or practice, then playable situation), consuming the same causal
    ledger as live play.

## What the plan gets right

Outcome and authoritative action meaning; explicit situation state; atomic commands and receipts; retained semantic
constructs; incremental evaluation ("AX-10's typed change set and wake-index work is not merely performance
optimization … the substrate for waking agent intentions, updating claims, detecting crimes, propagating news"); campaign
isolation and installed domains; horizons and lazy realization.

## The gaps

- **A, a canonical retained-agent protocol:** beliefs, intentions, commitments, means, triggers, budget, the last
  decision and its reason, delegated work, built on the change sets and the event scheduler.
- **B, rights, possession and custody:** possession, control, ownership, claim, permission, obligation, violation and
  transfer.
- **C, epistemic assertions and recognition:** true, observed, told, believed, suspected, claimed, recognized as,
  publicly reputed.
- **D, a causal world-event ledger:** cause, command or process, participants, place and time, world changes,
  witnesses, semantic process and visibility, unifying receipts, history, thread histories, news and institutional
  memory.
- **E, aggregate organizations and delegated action.**
- **F, a bounded off-screen agenda:** event-driven waking, time-based reconsideration, relevance budgets, symbolic
  journeys and practices, deterministic order, lazy materialization, explanation, and a cold/full oracle for bounded
  cases.
- **G, aggregate scale and refinement.**
- **H, stock-flow-transformation semantics.**
- **I, installed law and accountability:** act, then observation and evidence, then recognized violation, then
  authority's notice, then response, then adjudication or conflict, then durable consequence.
- **J, generated-coherence validation:** conformance checks over generated silver values. Every cost obtainable, every
  rite executable, every claimed artifact real or marked mythical, every situation stageable.

## The order

```text
Current beta foundations (Outcome, atomic commands, situation state, retained semantic records, typed change sets)
1. Causal event ledger + durable entity contract
   ├── 2. Evidence, belief and recognition
   ├── 3. Rights, possession and custody
   └── 4. Agent intentions and bounded agenda
5. Groups, offices and delegation
   ├── 6. Conflict endings and prisoners
   ├── 7. Stock, flow and transformation
   └── 8. Story shapes using real systemic changes
9. Aggregate scale and strategic operations
10. Causal history, myths and civilization-scale change
```

## The proving slices (from the reference game)

1. **The stolen writing:**
   - the brothers' writing has a maker, a keeper and a claimant;
   - goblins take it, and the shrine keeps its claim;
   - tracks and witnesses are the evidence; the goblins mean to sell it;
   - the company may buy, steal, fight or negotiate for it, and a yielding goblin may become a prisoner or guide;
   - what is done with it changes relationships, and its history is readable after.
2. **A prisoner exchange:** custody, surrender terms, delegated guards, promises, escape, reputation, and group
   obligations.
3. **One active thief:** beliefs about value, intention, evidence, recognition, stolen status, a fence, a bounty, an
   off-screen agenda.
4. **One settlement practice and one interrupted flow:** stock, flow, practice, transport, availability, news, and
   consequences.
5. **A small institution with an office:** a holder, a relic, an obligation, a disagreement, and a vacancy.

**Out of scope even then:** tile-level fluid, soil chemistry, crop ecology, mechanical power networks, fortress labour
optimization, world markets, individually simulated armies, structural fire propagation, body-part wrestling, and
exhaustive magic ontologies.

> The best common blockers are the causal event ledger, retained-agent protocol, epistemic assertions, and
> rights/custody graph. Those four together would turn artifact stories, investigations, crime, prisoners, followers,
> villains, institutions, rumors, disguises and many wizard plots from isolated authored tricks into one interoperable
> world system.

## The lead's mapping onto 28 November's work

- **The change set exists now.** The keyed reads (OR-1436, landed today) are the typed change set the review wants
  agents woken by. An Agenda is a ReadDependents of intentions, waking on their keys.
- **Author and actor on every act** (OR-2159, the three Kyrs' proving cases) is the root of agency and control:
  persuasion, charm, domination, confusion. It is also where an Intention's chosen step enters the world, as a Mercy
  command authored by the agent (OR-2157).
- **Identity and form are already apart** (the transformations note). The durable entity contract (gap D, system 1) is
  that note made runtime, with a thread referencing an entity rather than holding one.
- **Beats require capabilities.** The story-shapes note (OR-2220) checks a beat's tension against what its situation
  does. The review adds the stronger check: a beat declares the semantic capability it needs (custody transfer, an
  adverse claim, discoverable evidence), and staging fails without it. Adopted into OR-2220's design.
- **The stolen writing is one slice, not two.** The story-shapes proving case and the review's first slice are the
  same thread. It is proved once: the writing as a durable entity with a keeper and a claimant, taken, evidenced,
  sought by an agent with an intention, won back by more than one means, its history readable.
- **The order fits Beta's end.** Beta's foundations (Outcome, atomic commands, situation state, change sets) are the
  review's bottom row. The middle layer is Gamma's platform, after the first fifteen minutes hold.

**Rows:**
- OR-2330: the causal event ledger and durable entity contract;
- OR-2331: epistemic assertions and recognition;
- OR-2332: rights, possession and custody;
- OR-2333: intentions and the bounded agenda;
- OR-2334: the stolen writing as the joint proving slice;
- OR-2335: conflict endings, the first after "fights that cost".

All are directions, in the order above.

# Campaign structure and the critical path: the lead's assessment

*9 December 2026 (evening). An answer to the owner's reflections of the same day
(asks/2026-12-09-campaign-structure.md), which ask for an assessment, not new beta work: which capabilities exist,
which are partial, which meet a real architectural limit, and which investments enable several at once. Claims about
the code are the lead's reading of main; each "exists" names where, and anything not checked is marked "to verify".*

## The short answer

The engine already has most of the *mechanisms* these directions need. What it lacks are **three shared concepts** that
would turn them into authorable structures. In the owner's words, these are "general architectural improvements that
substantially reduce the cost of realizing higher-level designs":

1. **A place tree.** Every place, container and site is a node with a parent, children and siblings. Navigation,
   containment, the hex at once, the two tiers, the safehouse's rooms and the inventory's body plan all become views of
   one tree. The owner's "tiny thought" names this.
2. **Standing commitments: an undertaking with an owner, a clock and a policy.** Commissions, campaign frames, act
   developments, an institution's secret undertaking, a retainer's standing orders and a combatant's intention are all
   the same shape. Each is something an agent has committed to, advancing on the world's clock by a policy, observable
   and interruptible. Situations, aims, goings-on and the fight's forecasts are four partial implementations of it today.
3. **Speculative execution as a first-class runtime service.** A branch of the world that runs a policy forward and is
   thrown away, deterministic by keyed randomness, never writing back. Forecasts and autoplay do this privately today.

Each of the three is an adoption of something half-built, not a new system, and each serves several of the owner's
twelve capabilities.

## The capabilities

| Capability | Today | Limit or gap | What would unlock it |
|---|---|---|---|
| Historical preconditions (origins) | **Partial.** Origins (data/origins), the reason for coming (`{reason}`, why_*), standings; the oubliette's premise as facts (OR-8022). | Origin, profession, allegiance, vocation, commission and predicament are not distinguished; the origin rarely outlives the opening. | A small schema of the seven, each a world fact with its people and institutions written at assembly (authored necessity + generated particulars), and the opening reading them. OR-8124 (the past asked in play) is its first case. |
| Persistent objectives (commissions, frames) | **Partial.** Aims and objectives the gold follows; situations with incidents, core and done; receipts. | An aim is the player's; nothing holds an owner's commitment across acts. Frames don't exist. | Standing commitments (2). A frame is a commitment with acts. |
| Act structures | **Partial.** Situations; the career/zero-to-epic capabilities as wanted scenarios. | No first-class act with its own world developments. | An act as a standing commitment of the *world* (its developments scheduled, their realization open). |
| Authored constraints → procedural realization | **Exists, in pieces.** Deem tables and templates, Markov names, the region writer, quarters, adventures placed topologically (OR-8125, building). | Authoring "must exist" versus "generated within" is implicit; templates still hand Kyr text (3,738 of 10,915 declarations). | The generator values gate (OR-7970/OR-8067: values through the binder) and an explicit necessity/particular/contingency marking in the dialect. |
| Institutional templates | **Partial.** Settlement matrix, quarters, guilds/law/religion capabilities, goings-on (data/goings-on) that run on the clock. | Institutions are places and people, rarely agents with their own undertakings and disagreements. | An institution as a group with members, authority and standing commitments (1 and 2): recruitment, capability growth and internal conflict become policies, not scripts. |
| Delegated agency (party vs retinue) | **Partial.** Membership, the company's limit (OR-8095), companions' arcs, companion orders. | One flat company; no decision rights, no standing orders, no acting on one's own beyond a fight. | Relationships carrying authority and decision rights; retainers holding standing commitments (2). The party remains the tactical unit. |
| Persistent processes | **Exists.** The world's clock, goings-on, scheduled rules (noon at the mill), renewal of the deep. | They are rules, not observable processes with progress the player can read. | Standing commitments (2) give each a progress the page and the radio can tell. |
| Speculative execution | **Partial, private.** `Campaign.fork` (a structural copy sharing the immutable world, src/campaign/campaign.ts); fight forecasts (forecast-tool, OR-7320's keyed forecast); autoplay; keyed randomness by stable identity; the kyr-oracle's full-versus-incremental equality. | Forking costs a copy of mutable state; no isolation guarantee checked; no policy interface shared by player, companions, foes and autoplay. | (3): a branch service with copy-on-write world state (the delta evaluator, the owner's other system, is the candidate), a "no write escapes" invariant, and one decision-policy interface. It also pays for balancing (the war machine) and the counterfactual companions. |
| Independent scripts (drama) | **Partial, and now moving.** The script dialect (OR-8097: the oubliette near zero Kyr), typed narration (OR-5203), consequences told from the change set (OR-8131), Westernesse Radio's scripts. | The literary layer still rewrites sentences in places (OR-5203's remainder); the corpus mostly Kyr in a veneer. | Finish the dialect on the oubliette, then raise by the reference experience's order; the teleplay-backwards commission once the dialect reads well. |
| Shared semantic operations (Mercy) | **Partial.** Mercy phrases (data/rules/scene.mercy) lowering to acts; bound identity; receipts; one offer. | Effects and combat resolution are mostly native code, not authored rules. | Grow Mercy one operation family at a time where it deletes native code, each specialized by the compiler (normalization, incremental evaluation), never interpreted at a cost the budgets refuse. |

## The critical-path directions

| Direction | Today | The small investment that enables several |
|---|---|---|
| One substrate, many instruments (Westernesse, Spectrum, literary, Radio, TV) | The page, terminal, runner and Spectrum draw one projection (parity specs); radio scripts exist. | Keep "one projection" strict (OR-8135's parity of an act's telling is the latest). A TV client is a fifth reader of the same trace. |
| Kyrie TV / Radio | Radio scripts and a desk-check; paintings, portraits, the music engine. | An autoplay session's typed trace (receipts + typed narration + consequences) is already the script. A modest illustrated serial reads it. Do it after OR-8131 lands, so every scene says what happened. |
| Combat continuous with the world | Engagements, forecasts, awareness and the secure way in; danger as genuine (OR-8129 open). | Standing commitments (2) for a foe's intention gives initiative on detection and a chance to avoid, prepare or circumvent. |
| Voice and sound | The music engine, the foley bed, separate bed and effects. | Narration typed by speaker and manner (the dialect's `MORROW (through the grate)`) is what text-to-speech needs. It is already being built. |
| Minimal Studio | Trace → source links exist in pieces (identity carries file:line, OR-7968; the lint resolves raised declarations to script lines). | "From a scene, open its source line, edit, replay" is three steps over what identity now carries. It is the cheapest enabler of every authoring direction. |
| Literary client and Cosmopolite | The typewriter renderer; Tethys and the second-world boundary specs. | Cosmopolite as a tiny scenario set in the dialect, on the kernel horizon. It tests separation without a second world. |

## The owner's three small thoughts

- **Topology and containment as one tree.** Agreed, and it is the first of the three concepts above. Navigation's
  confusion (outdoors region vs indoor storey, a hub with 27 ways, a book in a box on a shelf) is the absence of a
  parent/child/sibling model. The town's quarters (topo-1216) and nested containment (OR-8132) should both be built on
  it, not separately.
- **Inventory on a body plan.** Slots by body region (bodies and armour-regions capabilities exist as wanted), packs as
  containers with sizes, numbers shifting as you snap a build together. It is the tree again: a body is a container
  with typed slots. This is where much of the RPG's "crunch juice" lives.
- **The character page.** A compositional rebuild over deeper queries, front-loading battle numbers: damage, to-hit,
  armour, a representative spell or ability and its numbers. It is a page of the engine's question like any other (one
  projection), reading the creature's derived stats rather than re-deriving them.

## A sequence for ninety days, without retracing steps

1. **Close beta's foundations** (sprint 10–17 December and the next): consequences told, four rows and the town's
   topology, the oubliette in the dialect, combat at the encounter budget, performance gates.
2. **The place tree** (the first shared concept), adopted by navigation, containment and the hex at once.
3. **Minimal Studio**: from a scene to its source line, edit, replay.
4. **Standing commitments** (the second), first for a foe's intention and a retainer's standing orders, then for
   institutions and an origin's commission.
5. **Speculative execution** (the third) as a service, first for balancing and companion policy; a TV serial over an
   autoplay trace.
6. **The creative expansion**: origins with real antecedents, one campaign frame (the owner's gold: a commission), the
   teleplay-backwards adventure commission, the corpus raised and deepened.

In a year: the five frames as variations over one substrate, institutions with their own histories, delegated combat
at the prince's scale, and Cosmopolite as the proof that the substrate is the product.

**Held, not commissioned:** nothing here enters beta's sprints until the owner says so. The three small thoughts are
held as directions in doc/architecture/mission-22/beta/sprint-2026-12-10.md (archived: docs-archive-2026-12-28).

---

# Addendum: the owner's clarifications, and the four open questions (9 December, night)

*The owner's reply (asks/2026-12-09-campaign-structure-2.md): continue beta's gates first; distinguish the place tree's
relations; standing commitments as the most important investment; speculative execution isolated against every leak;
four open questions; minimal Studio and a TV experiment brought forward; a creative demonstration for each investment;
the ninety days a dependency hypothesis, not a delivery commitment.*

## The place tree is containment, and only containment

The tree answers one question: *what is this inside?* Every other relation stays its own, and the tree must not quietly
stand in for any of them:

| Relation | What it answers | Where it lives today |
|---|---|---|
| containment | inside what? (settlement › house › study › cabinet › manuscript; body › belt › pouch) | `within` (places), `inside` (things), one level deep for things (OR-8132) |
| adjacency | what touches what, regardless of passing (the far bank, the wall between rooms) | implicit in passages |
| traversability | where can one go from here, and at what cost: a door, a secret passage, a portal, a climb, a refusal | `Passage`, shut states, refusals, Crossing.bound |
| perceptibility | what can be seen, heard or known from here (across the river, through the grate) | `noticed`, `perceives`, Observe … as sound, `sees` (OR-8041) |
| ownership | whose is it | `owns`, `ownedItem`, `forSale` |
| authority | who may decide about it (the mill is Morrow's while he holds it) | `holds`, `keptBy`, lairs, standing |
| reachability | what a given character knows how to reach, now | KnownWays (the known-ways projector), Itineraries |

The navigation and focus inconsistencies the owner keeps meeting are mostly places where one relation was used for
another: a hub with 27 ways (containment used as traversal: everything in the town "on the green"), a shop's door
straight onto the green, the item focus page drawing its own controls (focus treated as a separate surface instead of a
node of the tree), the hidden map's ways (reachability confused with traversability, OR-7610). The first demonstration
(below) is the place tree used only for containment, with traversal, perception and reachability read beside it.

## Standing commitments: their states, and five distinctions

A commitment is *something presently undertaken toward a possible future*. Its life: proposed → undertaken → advancing
⇄ resisted → (redirected) → fulfilled | abandoned | failed, with interrupted as a pause in any active state. Time gives
it opportunities, never progress: a step advances only when its circumstances, capabilities and resources allow and its
policy chooses to take it.

| Distinction | Means | In the model |
|---|---|---|
| intention | what is wanted, and toward what | the commitment's aim (a world condition) |
| motivation | why: a need, a loyalty, an order, a grudge | its grounds (facts it was taken up on; dropped if they fall) |
| authority | who may set it, change it, or call it off | a relation of the one who holds it to the one who set it (the retainer's lord) |
| knowledge | what the holder believes about the way there | read through the holder's own knowledge (`knows`, `believes`), never the world's truth |
| execution | the acts actually taken | ordinary acts, committed with receipts, under the same rules as the player's |

Begin with a foe's intention (it hunts what it has detected, and the company can see the signs and get out of its way)
and a retainer's standing order (fetch the healer at dawn; hold the door). Then test the same machinery, unchanged,
against a commission, a journey, a construction, an institution's recruitment, and a campaign.

## Speculative execution: every way a branch could leak

A branch must not reach the authoritative world through:

- **randomness**: draws keyed by stable identity are reproducible, but a branch must key its draws apart (the branch's
  own id in the key) so it neither predicts nor consumes the real draw;
- **persistent identities**: ids minted in a branch (a new item, a new receipt) never enter the real world's namespace;
- **caches**: the cache registry (OR-7971) scopes every entry to a world revision; a branch's revisions are its own;
- **history**: the log, receipts and narration of a branch are discarded with it;
- **external effects**: the parse store, telemetry, the page, the audio. None is called from a branch.

The benchmark compares four approaches on a representative fight and a ten-turn town walk: structural fork
(`Campaign.fork` today), copy-on-write facts (the delta evaluator), replay from a snapshot, and an undo journal. The
measures are time to branch, cost per step and memory. The decision-policy interface keeps apart what the actor
knows (its knowledge), what it may decide (its authority), how it values an outcome (its evaluation), and what actually
happens (the authoritative resolution, which no policy can see ahead of time except in a branch).

## The four open questions

1. **Knowledge and inference.** More exists than the assessment said. data/rules/belief.kyr holds claims as things
   people believe with a conviction; facts that refute a claim; reasons that shake a belief; arguing that sways or is
   scorned; testimony passed on between people (`heardOf`, `passesTo`, overhearing). Evidence and connecting clues have
   capabilities (evidence, connecting-clues, history-evidence, myth-and-fact). What's missing is the **claim as a
   first-class record**: who said what, to whom, when, on what grounds. That would allow conflicting interpretations
   and evidence groups ("these three things together point to the miller") to be authored as data, and inferences
   that unlock acts, the way OR-8097's glossary makes conditions words. Standing commitments carry this too: an
   investigation is a commitment whose steps are evidence gathered.
2. **Constrained realization.** Compactification's topological placement, Deem tables, the region writer and quarters
   realize authored needs procedurally today, but each constraint is hand-written in code. The investment is a small
   constraint vocabulary over the place tree and its relations ("near water", "within a day of the town", "hidden from
   the road", "below the hill"), satisfied at assembly by search. Necessities are constraints, particulars are what the
   search picks, contingencies are the simulation. This is OR-8125's first real test.
3. **Dramaturgy.** A typed trace is the material of a script, not a script. Drama needs three things the trace doesn't
   supply. *Selection*: which events become scenes (stakes, a change of relationship, a reversal). *Staging*: who is
   present and what each wants then. *Voice*: lines that express wanting, in each character's register. Standing
   commitments supply the wanting (characters with intentions, motivations and knowledge say what they want). The
   dialect supplies the voice and the authored exchanges. The teleplay-backwards commission supplies the target. The
   editorial test (strip the narration, read the dialogue alone) is the measure, and TV is where it is watched.
4. **Language expressivity: the marginal cost.** Each investment turns a class of feature from native code into data:
   - a new activity becomes a commitment template;
   - a new institution becomes a group with commitments;
   - a new check or reward becomes a bracket item and a typed consequence;
   - a new place becomes a node with its relations;
   - a new exchange becomes script lines.

   The measure: lines of authored source and lines of native code per new feature, read for each demonstration below,
   and the native share falling.

## A creative demonstration for each investment

| Investment | Demonstration | Evidence |
|---|---|---|
| The place tree | From the settlement, into the scholar's house, the study, the cabinet, a manuscript read: one tree, every step coherent, back out by the same tree | a headless walk and a contact sheet of each step |
| Standing commitments: a foe | A wolf pack that has scented the company hunts it across the old woods; the company sees the signs and can avoid, prepare or turn | an autoplay trace and a page walk |
| Standing commitments: a retainer | A hired hand at the safehouse fetches the healer at dawn on a standing order, while the company is in the deep | the trace, and the world on return |
| Standing commitments: an institution | The charcoal-burners' guild recruits, quarrels and builds a kiln while the protagonist is away a week | the world before and after, and what the protagonist hears |
| Speculative execution | A tactical evaluation of a fight's next act by branching, the authoritative world byte-identical after | a spec comparing world digests before and after |
| Minimal Studio | From a scene on the page: open its source line, add a question to a person, save, replay to the same point and ask it | a recorded loop under a minute |
| TV / Radio | An autonomous oubliette-and-first-town adventure watched as an illustrated serial, its dialogue alone conveying what happens | the dialogue-only script, the editorial test |

## Studio and TV, brought forward

- **Minimal Studio, slice 1** (OR-8136): on the page in a dev mode, each line and row carries its source (bound identity
  already carries file and line, OR-7968). "Open source" opens that line in the editor. On save, the module is
  re-lowered (the lowering cache, OR-8072), linted, and the session replays its commands to the same point (traces
  replay by semantic id). It uses the ordinary languages and corpus, with no separate model of the world.
- **TV / Radio, slice 1** (OR-8137): an autoplay life through the oubliette and the first town, rendered as a page that
  plays its typed trace as an illustrated serial: paintings, portraits, the speakers' lines, the consequences (OR-8131),
  the browser's own speech synthesis to begin. Its raw trace and dialogue-only script are kept beside it. It proceeds now
  on existing autoplay and typed narration, and it is meant to show the deficiencies, not wait for them to be fixed.

Both enter the Instruments backlog after OR-8097 and OR-8131 (doc/architecture/mission-22/beta/sprint-2026-12-10.md (archived: docs-archive-2026-12-28)), within the cap of three builders.

## Sequencing, as a dependency hypothesis

Beta's gates first. Then, in dependency order rather than as dates: the place tree, Studio and TV (observation and
authoring latency), standing commitments, speculative execution, and stronger campaign authorship. Small creative pieces
press on the architecture throughout: each demonstration above is one.

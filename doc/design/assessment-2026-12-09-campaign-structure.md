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
held as directions in sprint-2026-12-10.md.

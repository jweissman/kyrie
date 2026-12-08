# Campaign structure and the critical path: the owner, 9 December (evening)

The owner, introducing it: not new work for beta, "just a summary of some things I've been thinking about". The lead's
answer is doc/design/assessment-2026-12-09-campaign-structure.md.

**The owner, 9 December (evening)**, verbatim:

````text
Please don't take this as new work for beta but just a summary of some things I've been thinking about. A few tiny thoughts:
- The containers-within-containers issue seems similar conceptually to the topological problem, ie at the 'top level' within a nav container, I need to be able to go to any other top-level entrypoint, or down into a path below, or up a node in the tree above me (unless I'm in the outermost space). It would be nice to be able to reason about this and I suspect lack of clarity around topology is why nav is no confusing and unintuitive. 
- It would be nice to model inventory more clearly, with a body plan to snap inventory onto, a clear area for different packs, and different regions with different sizes for different packs, different sizes for armor. A lot of percetual juice belongs here since a lot of the 'crunch' of an RPG like this is snapping together your build and seeing numbers shift around.
- The character page is still a mess; it needs a compositional rebuild, deeper queries and less abstraction/indirection. We need to frontload some clear battle damage stats; representative magical attacks/special abilities and _their_ battle stats etc. 

Here are some more reflections we could chew over too, on campaign structure and critical path:
````

**The reflections**, verbatim as the owner pasted them:

````text
# Campaign Structure
## 1. Relationship to the present mission

M22 Beta remains primarily concerned with performance gates, architectural consolidation, correctness and closure.

The recent architectural improvements are encouraging. Continue pursuing them while the work is producing substantive progress.

The following guidance concerns the higher-level expressive capabilities I want that architecture to make possible. It should inform architectural decisions without automatically becoming a new set of immediate Beta requirements.

We should continue preparing for a substantial creative expansion once the languages, performance and execution machinery are sufficiently mature.

## 2. Recover stronger authorial control

The current opening scenarios, including constrained starts, often feel insufficiently controlled, historically grounded or dramatically consequential.

The player has a character class and a constitution, but frequently lacks a recognizable vocation, allegiance, commission or reason for being in their circumstances.

I think there was something valuable about the earlier origin-story conception.

An origin does not necessarily need to launch the protagonist immediately into a quest. It should establish the historical circumstances of the person.

Distinguish among:

- Constitution.
- Profession.
- Origin.
- Allegiance.
- Vocation.
- Commission.
- Immediate predicament.

If the protagonist begins in Ubliad, there should be a historically intelligible reason why they have come down on the wrong side of local political circumstances.

If they begin trapped in a ravine, establish what they were doing when they became trapped.

These antecedents can be authored, selected from tables or procedurally realized. They need not involve a comprehensive simulation of the protagonist's earlier life.

However, they should become real determinations of that life. The people, institutions, obligations and conflicts introduced through the origin should remain significant beyond the opening.

## 3. Establish campaign frames associated with the five colors

Investigate the possibility of a broad frame story for each color.

Red might concern establishing a defensive foothold, developing a fortress and founding a free company.

Gold might concern a commission, the establishment of relationships and the accomplishment of a major collective undertaking.

Green might concern acquiring property, developing productive capabilities and establishing an enduring enterprise.

Blue might concern information gathering, research, investigation and the gradual discovery of a broader historical situation.

Violet might concern initiation, extraordinary discoveries, ancient instruments and mysteries.

These are illustrative frames rather than five independent games.

The player should have a substantial degree of freedom in how they pursue the frame, which opportunities they develop and how they respond to historical circumstances.

The frame should supply continuity and orientation, not prescribe every action.

## 4. Take the first three acts more firmly in hand

I want a stronger authorial architecture for Acts I–III.

Act I concerns the establishment of a life: an immediate contested situation, companions, somewhere of one's own and the beginning of an adventuring rhythm.

Act II concerns regional extension: networks of places, institutions, undertakings, mysteries, productive relationships and independent historical agents.

Act III concerns planetary and strategic agency: the ability to intervene in the affairs of kingdoms, civilizations, planes and the deeper history of the world.

We should be capable of authoring significant historical developments within these acts.

The freedom of the game should live substantially in how the protagonist responds to those developments, rather than requiring every significant event to arise from unstructured wandering.

Avoid conflating authorial control with railroading.

We should be able to specify important events, institutions, relationships and dramatic propositions while leaving their particular realization, interpretation and consequences open.

## 5. Distinguish different orders of authored and generated reality

I want the authoring architecture to support a meaningful distinction among:

**Authored necessities:** Circumstances, relationships and structures that must exist for the intended work to be coherent.

**Generated particularities:** People, places, institutions, objects and historical details realized procedurally within those constraints.

**Simulated contingencies:** Outcomes that remain open and depend upon the actions of the protagonist and independent historical agents.

For example, an author might specify a religious order with a headquarters, several branches, a secret undertaking and an internal disagreement.

The generator should establish appropriate locations and participants.

The simulation should allow the order to recruit, develop capabilities, establish relationships, pursue its undertaking and experience internal conflicts.

The protagonist should encounter the consequences of those activities through particular scenes and adventures.

We should not need to individually script every manifestation of the institution's historical life.

## 6. Develop the safehouse into a continuous institutional structure

The safehouse should not be merely somewhere to sleep.

It should be a place the protagonist meaningfully controls and can develop.

Initially, it provides shelter, storage, recovery, hospitality, companionship and opportunities for preparation.

It should eventually be possible to develop it into a household, productive holding, fortified outpost, fortress or seat of a larger institution.

Different trajectories might include a free company, academy, commercial enterprise, religious order or extraordinary sanctuary.

Investigate how this can be expressed through shared concepts of ownership, occupancy, capabilities, resources, instruments, construction, membership and authority.

Avoid implementing separate and disconnected systems for every order of development.

The growth of the protagonist's home should be one of the ways in which personal agency becomes collective and historical agency.

## 7. Distinguish parties from retinues and other associations

We need a richer conception of the people associated with a protagonist.

The immediate adventuring party should be distinguishable from a retinue, entourage, company or wider institution.

Close companions participate in the continuing life of the protagonist. They possess their own personalities, capabilities, relationships and intentions.

Party members cooperate within immediate undertakings and may participate in direct tactical coordination.

Retainers and members of an entourage should be capable of acting independently according to assigned responsibilities, allegiance and standing orders.

A prince or king may exercise substantial authority without directly controlling every individual associated with them.

Investigate whether these distinctions can be represented through relationships, membership, authority and decision rights rather than numerous special-case entity systems.

The protagonist should increasingly be capable of acting through others without those people ceasing to possess agency of their own.

## 8. Reconsider combat in relation to delegation and scale

I am increasingly open to automated combat if it can be made compelling, intelligible and interruptible.

We should distinguish the immediate tactical experience of a gladiator or adventurer from the delegated combat experience of a prince, captain or sovereign.

The latter should not necessarily interact directly with every battle or choose every action.

Investigate a model in which combatants have action readiness, intentions and autonomous decision policies.

Actions can progress toward execution, and the player may intervene at appropriate points to change targets, issue commands, employ abilities or reconsider an action.

The system should support automatic execution without making the player feel that they have relinquished all meaningful agency.

Preserve the importance of confrontation, commitment, disengagement and the initial tactical opportunity before sustained autoplay.

Consider pause, interruptibility and adjustable pacing. Do not make fast manual reactions a prerequisite for exercising thoughtful tactical agency.

Ideally, human decisions, companion policies, enemy policies and headless autoplay should participate in the same authoritative combat process.

## 9. Investigate counterfactual tactical evaluation

One of the potentially important benefits of a much faster and more isolated engine would be the ability to simulate alternative continuations of an encounter.

Could we take a representative battle state, evaluate the available actions, execute possible continuations and estimate their effects upon the probability of achieving a desirable outcome?

Rather than evaluating a spell merely by damage or immediate success probability, we could estimate its contribution to the overall encounter.

This might support:

- Intelligent companion and enemy behavior.
- More compelling autoplay.
- Tactical diagnostics.
- Balancing abilities and builds.
- Identifying meaningful interventions.
- Character-dependent tactical assistance.

Investigate the architecture required for efficient state branching, deterministic randomness, isolated speculative execution and reproducible replay.

Speculative runs must not modify authoritative state or introduce side effects into the actual game.

Consider both binary victory and richer outcome measures, including survival, protection, expenditure, accomplishment of objectives, acquisitions and safe withdrawal.

We should not necessarily display precise numerical estimates to the player. Initially, this may be most useful as an internal design, balance and decision-policy instrument.

Also distinguish privileged simulation knowledge from information available to the particular actor.

## 10. Mercy and higher-level authorship

I continue to be interested in developing Mercy toward an expressive language for rules, processes and meaningful operations.

The larger ambition is to author increasingly substantial portions of the game at a high level.

An author should be able to establish origins, commissions, campaign frames, act developments, institutional structures, contested situations, costs, rewards, checks, consequences and delegated activities without requiring extensive bespoke application code.

Eventually, investigate the possibility of expressing much of combat and effect resolution as authored rules operating on efficient native primitives.

The runtime should increasingly concern itself with executing, validating, scheduling, querying and resolving these descriptions.

However, greater abstraction must not introduce prohibitive interpretive overhead.

Continue investigating compilation, normalization, specialization, incremental evaluation, dependency analysis and efficient native execution.

We want expressive authoring and economical execution.

## 11. Develop dramaturgy through the script conversion

Once most existing adventures are successfully expressed in the script format, I would like to cautiously reactivate the adventure writer.

The creative commission should not simply be to produce more scenarios resembling the present ones.

We should design backwards from ideal teleplays.

Write the dramatic exchanges we want to hear. Establish the necessary historical circumstances, motivations, relationships, mysteries, decisions and consequences. Determine what must actually be represented in the simulation for those exchanges to be truthful.

Then express the adventure through the languages, execute it and examine the resulting script.

Strip away most explanatory narration as an editorial test.

Does the dialogue convey what is happening? Does it express recognizable personalities, intentions, stakes and historical relationships? Does the adventure possess dramatic development and consequences?

Do not use post-processing to conceal deficiencies by inventing events that never took place.

We want the literary and simulation layers to become increasingly capable of realizing compelling drama together.

## 12. Requested architectural assessment

Please consider the extent to which the present and emerging architecture supports the following:

| Capability | Desired result |
|---|---|
| Historical preconditions | Intelligible origins and starting circumstances |
| Persistent objectives | Commissions and continuing campaign frames |
| Act structures | Controlled expansion of agency |
| Authored constraints | Coherent procedural realization |
| Institutional templates | Living guilds, cults, companies and households |
| Delegated agency | Independent companions and retainers |
| Persistent processes | Activities unfolding across time and decisions |
| Speculative execution | Fast counterfactual analysis and tactical evaluation |
| Independent scripts | Literary and dramatic iteration |
| Shared semantic operations | High-level authorship without bespoke implementations |

Identify which capabilities already exist, which are partially supported, which expose genuine architectural limitations, and which investments could enable several of them simultaneously.

I am particularly interested in finding general architectural improvements that substantially reduce the cost of realizing higher-level designs.

Do not treat this as a requirement to build all five campaign frames, strategic combat, institutional simulation and counterfactual planning before closing Beta.

The purpose is to establish a direction in which our existing work can become increasingly expressive.

We want to develop the game from a collection of systems and situations into a coherent historical experience: a person with a past, a reason to act, companions, a home, continuing undertakings and an expanding capacity to participate in the transformation of the world.

# Critical Path

M22 Beta remains defined primarily by performance gates, architectural consolidation and dependable execution. Continue this work while we are making substantive progress. Do not prematurely abandon it in favor of a large content expansion.

However, I want our architectural decisions to increasingly support the following direction.

## A shared substrate

Kyrie should become a fast, expressive medium for executing authored worlds.

Westernesse, Spectrum, a literary client, Kyrie Radio and Kyrie TV should be different instruments for experiencing that substrate, not independent implementations of the game.

Preserve authoritative state, actions, knowledge, processes and event semantics across these experiences.

## Radio and television

Investigate a minimal browser-based Kyrie TV experience that allows us to witness an autonomous adventure continuously.

Compose existing paintings, portraits, dialogue, text-to-speech, music, environmental sound and scene transitions.

Keep the initial implementation modest. An illustrated radio serial is sufficient.

The purpose is to evaluate dramatic intensity, dialogue, exposition, causality, continuity and episodic form.

Preserve access to the raw execution trace and dialogue-only script. Do not conceal simulation deficiencies by inventing events during editorial post-processing.

Use these experiments to investigate the relationship between a compelling drama and a mechanically compelling game. We should not assume that they are identical.

## Combat and the surrounding world

Continue investigating the integration of combat with ordinary world activity.

We need coherent semantics for danger, perception, awareness, hostility, approach, confrontation, commitment, engagement, disengagement and resolution.

Hostile enemies should exercise initiative when they detect a protagonist.

However, the protagonist should possess meaningful opportunities to investigate, avoid, prepare for or circumvent danger before engagement, where the actual circumstances permit this.

These opportunities should emerge from simulated circumstances rather than arbitrary delays in enemy behavior.

Combat should remain continuous with the rest of the world. Its initial conditions and consequences should reflect what happened before it and what actually occurs during it.

## Voice and sound

Explore the eventual integration of text-to-speech into the ordinary playable experience.

Preserve optional subtitles and a durable, accessible textual record.

Distinguish immediate dialogue from the protagonist's continuing intellectual life, knowledge and historical record.

Develop a restrained approach to environmental sound, ambient score, diegetic music and dramatic motifs.

Do not reopen speech recognition as a major project at present.

## Minimal Studio

I increasingly suspect that a modest version of Kyrie Studio may be an important enabling investment before the largest phase of content expansion.

The immediate objective is to reduce authorial latency.

From an experienced scene, allow us to identify and inspect its source, edit prose, add questions, introduce checks, establish relationships, add events and consequences, and replay the result.

Studio should work directly with the ordinary authoring languages and corpus. Avoid establishing an independent semantic representation of the world.

Do not begin with an elaborate comprehensive authoring environment.

Make a small number of common creative operations extraordinarily straightforward.

Human authorship and generated elaboration should increasingly participate in the same creative workflow.

## Literary client and Cosmopolite

Consider a modest, predominantly textual client with a durable, typewriter-like literary trace.

It should be capable of presenting Westernesse as well as an initial Cosmopolite experience.

Cosmopolite should initially be a very small experiment in contemporary life: an apartment, a few relationships, a profession, a continuing undertaking, conversation, news and ordinary activities.

Use it to investigate platform/product separation, literary expressivity, social simulation and institutional relationships.

Do not treat it as a requirement to develop a second vast world alongside Westernesse.

## Sequencing

The main direction I would like us to investigate is:

1. Close the foundational Beta work.
2. Complete the transition toward high-level scripts and literary separation.
3. Establish useful observation and replay instruments.
4. Reduce the cost of human authorship through minimal Studio.
5. Develop much more compelling representative adventures.
6. Expand the corpus and deepen the simulation through sustained creative pressure.

Small experiments can proceed in parallel where they do not undermine the critical path.

Please assess which of these capabilities already exist, which are partially supported, which depend on unresolved architectural work, and which small investments could enable several objectives simultaneously.

I want us to be considerably closer to the vision in ninety days and in a year, without unnecessarily retracing our steps.

The long-term objective is not merely to generate a great quantity of content. It is to acquire an expressive medium through which we can continuously create, experience, evaluate and enrich interesting worlds.
````

**Filed (the lead, 9 December):** held as direction, not beta work, as the owner asks. The assessment is
doc/design/assessment-2026-12-09-campaign-structure.md. The three small thoughts (one tree for navigation and
containment, inventory on a body plan, the character page rebuilt) are held as directions in sprint-2026-12-10.md.

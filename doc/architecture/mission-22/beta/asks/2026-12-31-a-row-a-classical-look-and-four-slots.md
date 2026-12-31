# A row, a classical look, and a wizard with four slots (the owner, 31 December, late afternoon)

The message, with the notes pasted in it:

> One tiny thought might be to take a _tiny_ pass over the menu action item as a component. Maybe think about it in the lookbook. We could experiment with a more compact layout. We probably should do this in general -- ie see what a 'classical' RPG look feels like for us, with world log as a thin horizontal layer along the bottom where choices live, more or less inline with text and not differentiable from it; and conversation as a vertical aside; this would probably go best alongside an attempt at Survival mode (single wizard running around a dungeon autocasting projectile attack like eg magic missile, but also with an area attack that fires occasionally, aura around the caster, and a signature move which can be done occasionally/when your power meter refilles -- each of these slots (projectile, area, aura, signature) should be configurable by 'charms' like fork/split/intensify/etc that have different effects depending on what they modify; this should also help us with visualization of magical attacks which could add a lot just to normal combat). Speaking of which: normal combat really needs a rethink. Here's some notes on all this if it helps --
>
> ```
>
> # Combat expressivity and the Survivor laboratory
>
> We should experiment with a small, fast-paced Survivor-like mode as a laboratory for Kyrie's combat system, character formation, magical ontology and spatial instruments.
>
> The objective is not to build a second RPG or replace the existing player. It is to discover what is intrinsically enjoyable about our rules engine when stripped of its current dramaturgical and navigational difficulties.
>
> This work should remain bounded and subordinate to Beta stabilization.
>
> ## 1. The minimal playable experiment
>
> Start with one wizard in a small arena or generated dungeon, fighting increasingly substantial groups of enemies.
>
> - Direct, responsive movement.
> - Automatic attacks and spellcasting.
> - Experience, automatic leveling and frequent build-development opportunities.
> - Equipment acquisition, with simple equip-or-sell decisions.
> - A charm merchant offering permanent modifications.
> - Several enemies with genuinely different behaviors and vulnerabilities.
> - A visible signature ability that the player activates deliberately.
>
> Use existing Kyrie combat rules wherever possible. Do not develop a parallel, incompatible rules implementation simply because the presentation is different.
>
> ## 2. The four magical registers
>
> Experiment with four configurable spell slots:
>
> | Register | Execution policy |
> |---|---|
> | Projectile | Repeated automatic casting |
> | Area | Periodic automatic casting |
> | Aura | Sustained or periodically pulsing effect |
> | Signature | Deliberate activation, subject to charge, energy or cooldown |
>
> These are execution registers rather than necessarily exclusive spell categories.
>
> Characters should acquire spells as they develop and be able to substitute appropriate learned spells into their registers. The four registers should be sufficient to support substantially different configurations without burdensome micromanagement.
>
> The signature register is important: the player should have something expressive to do beyond movement and passive build configuration.
>
> ## 3. Charms as permanent metamagical grafts
>
> Distinguish charms from equipment and virtues.
>
> - Equipment is replaceable.
> - Virtues shape behavioral priorities, techniques and affinities.
> - Charms permanently modify the character or one of their ability registers.
> - Learned spells constitute the character's repertoire.
>
> Initially experiment with charms attached to registers, retaining their benefits when the spell occupying that register changes.
>
> Character-wide charms may offer broader statistical or magical improvements. Register-specific charms should permit more radical transformations.
>
> Potential charm families:
>
> - Forking
> - Echoing
> - Chaining
> - Piercing
> - Anchoring
> - Mirroring
> - Refraction
> - Acceleration
> - Condensation
> - Contingency
> - Replication
> - Reversal
>
> A charm may operate differently depending on its register. For example, Forking could introduce additional projectiles to a projectile spell or secondary points of origin to an area spell.
>
> Repeated investment should sometimes unlock qualitatively new behavior rather than merely stacking numerical bonuses.
>
> Mirror → additional projectile → temporary casting image → spellcasting double → multiple independent echoes.
>
> In campaign play, charms should have genuine permanence. Exceptional high-level magic might permit their removal, but ordinary equipment swapping should not.
>
> In Survivor, permanence is scoped to the run.
>
> ## 4. Expand magic through the SRD's implicit penumbra
>
> Our vision is not simply to maximize spell count. It is to discover the larger magical system implied by the existing corpus.
>
> Continue SRD alignment as its own undertaking, preserving the distinction between SRD spells and our original extensions.
>
> Explore magical traditions along several axes:
>
> - Vertical development from elementary effects to capstones.
> - Horizontal expansion across schools, conditions, damage types and applications.
> - Extraction and development of subschools, such as summoning, calling and teleportation.
> - Medium-specific traditions, such as illumination and sound.
> - Combinations of traditions, such as holography and mirror magic.
> - Metamagical transformations of existing spells.
>
> Spells should eventually admit classification by medium, form, operation, school, subschool, duration, target, scale and inscription or execution method.
>
> Use this structure to identify interesting missing possibilities, not to generate every possible combination.
>
> ## 5. Buildlets
>
> Begin conceptualizing a substantial catalogue of composable buildlets: small authored configurations representing a recognizable tactical or magical strategy.
>
> Examples include:
>
> - Barrage caster
> - Beamcaster
> - Auramancer
> - Chaincaster
> - Mirror mage
> - Temporal cloner
> - Blink mage
> - Summoner
> - Resonator
> - Geometer
> - Contingent caster
> - Regenerator
> - Ward architect
> - Holographer
>
> A buildlet may define preconditions, relevant abilities, supporting modifiers, intensification opportunities, synergies and vulnerabilities.
>
> It should not necessarily be something the player explicitly selects. The system could recognize emerging affinities and modestly weight subsequent rewards toward relevant opportunities while preserving unexpected alternatives.
>
> The long-term ambition is dozens of substantially differentiated, combinable buildlets. The immediate experiment should demonstrate only a handful.
>
> ## 6. Prestige classes and apex combatants
>
> Use the experiment to develop the combat identities of our more unusual prestige classes, especially mathematicians and technomages.
>
> A mathematician should not simply be an unusually powerful damage dealer. Their expertise concerns the composition of events:
>
> - Recurrence
> - Contingency
> - Temporal duplication
> - Spatial exchange
> - Projection
> - Redirection
> - Conditional execution
> - Manipulation of possibility
>
> An apex mathematical adversary might employ temporal clones, blink between positions, maintain interdependent wards and establish networks of mutually supporting magical effects.
>
> The tactical challenge should come from understanding and dismantling their configuration, not merely exhausting an enormous health pool.
>
> Ideally, such configurations arise from the same small set of composable mechanisms available to player characters.
>
> This requires explicit semantics around triggered execution, duplication, effect ownership, lifetimes, recursion limits and resource accounting.
>
> ## 7. Active-time combat is a core-game concern
>
> Independently of the Survivor presentation, investigate a genuinely active-time battle mode for Westernesse.
>
> The normal condition of combat should be forward progression:
>
> - Individual action meters fill.
> - Combatants execute queued actions or consult their policies.
> - Virtues and configured triggers guide autonomous behavior.
> - The player can revise intentions without necessarily pausing everyone.
> - A tactical pause permits deliberate configuration of the whole party.
> - Signature abilities and important interventions remain available to the player.
>
> Consider manual, active-time, tactical-pause and automatic execution as policies over the same combat runtime.
>
> Party formation should increasingly mean assembling a complementary ensemble of behaviors rather than individually commanding every combatant on every turn.
>
> Preserve the possibility of ranks and files in conventional combat, supporting interception, area effects, cones, adjacency and formation-sensitive techniques.
>
> ## 8. Simulation time is independent of presentation time
>
> Do not tie authoritative rules execution to browser animation frames or wall-clock latency.
>
> The runtime should support:
>
> - Fast headless resolution.
> - Theatrical real-time presentation.
> - Accelerated and slowed presentation.
> - Tactical pause.
> - Advancement to meaningful decision or danger boundaries.
> - Deterministic replay given equivalent initial conditions and choices.
>
> This is particularly important for MCP. A voice-mediated DM should be able to advance a battle through meaningful intervals rather than requiring the player to issue split-second commands.
>
> The combat system must remain authoritative and usable without a graphical client.
>
> ## 9. Spatial representation remains downstream
>
> Retain the distinction between:
>
> 1. World topology and containment.
> 2. Optional tactical geometry and positioning.
> 3. Rendering and input.
>
> Kyrie's world should continue to be fundamentally concerned with meaningful places, connections, entities and events.
>
> The world instrument may realize those structures geometrically and provide navigation, cartography or spatial exploration. It must not silently invent connections or interactions unavailable to the authoritative world.
>
> Survivor could eventually suggest an alternative general-purpose player: characters moving through illustrated maps, with compact atmospheric scene cards and fuller dialogue compositions opening during conversations.
>
> We should not commit to that direction prematurely.
>
> Preserve inversion of control and clean interfaces so that a terminal renderer, painted map, tile-based explorer or hypothetical future 3D renderer can consume the appropriate world capabilities.
>
> ## 10. Reusable spell visualization
>
> Develop a small vocabulary of visual primitives driven by resolved combat events:
>
> - Projectile
> - Ray
> - Lance
> - Burst
> - Cone
> - Aura
> - Barrier
> - Chain
> - Vortex
> - Summoning or duplication
>
> Visualizations should distinguish source, target, form, medium, duration and intensity without independently resolving effects.
>
> Reuse these primitives in Survivor, conventional combat, rehearsal and other future instruments.
>
> They should make different magical builds immediately recognizable, even under restrained graphical treatments.
>
> ## 11. Scaling and rehearsal
>
> Use this laboratory to investigate increasingly substantial simulations:
>
> - One mage against a swarm.
> - Several complementary party members.
> - Opposing adventuring companies.
> - Large groups on generated battlefields.
>
> Measure the cost of actual simulation separately from presentation, projection and animation.
>
> The long-term aspiration is to populate our larger Deem-generated maps with numerous autonomous simulants and observe their tactical interactions. These experiments should also inform the strategic conflict system.
>
> Rehearsal remains an important related capability: evaluate builds and behavioral configurations repeatedly without mutating a live campaign.
>
> ## 12. Immediate proof
>
> For the first experiment, establish:
>
> - One playable wizard.
> - Four functional execution registers.
> - Several visually distinct spells.
> - A handful of composable charms.
> - Meaningful leveling and equipment decisions.
> - Differentiated enemies.
> - At least three recognizable and mechanically distinct builds.
> - Authoritative combat receipts and a headless execution path.
>
> Demonstrate that the player can deliberately develop contrasting strategies, such as rapid projectiles, persistent area damage and duplication.
>
> Then let us play with it.
>
> The experiment succeeds if it becomes an enjoyable little toy in its own right and exposes concrete improvements that can flow back into Westernesse.
>
> Do not interpret this as authorization to abandon Beta's remaining maturity, performance, reliability and baseline playability gates. Avoid adding dependencies or architectural weight to the core solely for the experiment. Register the broader ambitions, but keep the first implementation narrow.
>
> The governing ambition is to make the underlying combat system expressive enough that several very different games and instruments can draw pleasure from it.
>
> ```

Later the same day:

> I think the tiniest MWE for survivor might just be -- huge arena with single mage and practice dummy, just to get the basics of motion and targeting down?

## The lead's reading

- **The row and the classical look** are ruled on in DR-682: OR-14111 (the row, in the lookbook) and OR-14112 (the look).
- **The survival game** gains four slots and its charms in DR-683. OR-13983 stays its row, and is begun on Friday, 1 January.
  The marks that spells are drawn by are for every fight: OR-14113.
- **Fights in the game itself** are ruled on in DR-684: OR-14114, before OR-10930 and OR-8489.
- **The larger ambitions** (charms in a campaign, buildlets, the traditions of magic, a mathematician as a foe, crowds upon a
  drawn country) are one direction, OR-14115. None is begun before the first slice has been played.
- **The first cut** is the hall, one mage and a dummy, before any foe: added to DR-683 and OR-13983.

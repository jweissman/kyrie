# Five slots, and an algebra of combat (the owner, 1 January, early afternoon)

After the first table of charms by families of spell:

> Just to make sure I spell it out -- there should be five slots: primary (frequent effect)/area (timered effect)/aura (continuous effect)/reaction (when certain conditions hit)/signature (deliberate). Charms could fit into _any_ of them, _or_ graft onto an ability/item/equipment to enhance it. A basic fork charm might grant _mirror images_ to anyone who has it in the aura slot for instance; we should think through how all this works. These five slots are orthogonal to the colors -- anyway, here's some more general design thoughts on the combat algebra/ontology --

And pasted with it:

> # Elementary build mechanisms
>
> The Survivor experiment should investigate a vocabulary of composable combat mechanisms beneath our spells, weapons, charms, virtues and buildlets.
>
> Treat these as an exploratory design catalogue, not a requirement to implement everything immediately.
>
> ## 1. Execution registers
>
> Retain the four initial registers:
>
> - Primary: frequent automatic attack.
> - Area: slower periodic attack.
> - Aura: sustained effect.
> - Signature: deliberate activation.
>
> Consider a fifth register, Reaction, for event-triggered execution such as interception, spell turning, retaliation, emergency protection and contingency.
>
> Execution registers are independent of atlas colors. A primary attack need not always express Green chip damage, nor an area attack Red burst damage.
>
> For wizards, begin with a usable automatic projectile. Explore cantrips, improved cantrips and eventually a specific at-will mastery perk permitting repeated use of a selected higher-level spell at an appropriate cost.
>
> Distinguish arcade execution policies from ordinary campaign spell-resource rules. Do not accidentally grant unrestricted spellcasting throughout Westernesse.
>
> ## 2. Impact and damage shaping
>
> | Mechanism | Behavior |
> |---|---|
> | Fragmentation | A major impact releases secondary projectiles |
> | Piercing | An attack continues through its initial target |
> | Ricochet | An impact redirects the attack toward another target |
> | Concentration | Several weak attacks become one stronger attack |
> | Distribution | A concentrated attack becomes several smaller attacks |
> | Overkill | Excess damage propagates to nearby eligible targets |
> | Fracture | Repeated impacts reveal or create vulnerable points |
> | Precision | Attacks exploit a particular weakness or bypass a defined defense |
> | Entropy | Repeated small impacts erode defenses or other capabilities |
> | Resonance | Successive matching impacts progressively intensify |
>
> ## 3. Accumulation and consumption
>
> Effects need not deal damage directly to contribute to combat.
>
> | Mechanism | Behavior |
> |---|---|
> | Coating | Apply a persistent medium to a target |
> | Marking | Establish susceptibility to subsequent effects |
> | Stacking | Accumulate a bounded quantity of an effect |
> | Priming | Prepare an effect for subsequent activation |
> | Agitation | Additional impacts intensify an existing condition |
> | Propagation | Transfer or spread an existing condition |
> | Catalysis | One effect accelerates another |
> | Detonation | Consume a condition for an immediate burst |
> | Conversion | Consume one condition to produce another |
> | Harvest | Recover a resource from accumulated effects or defeated enemies |
>
> An exemplary build should combine coating, agitation, propagation and detonation.
>
> The initial effect does little damage but prepares targets. Rapid primary attacks develop or spread the condition. A slower area or signature attack consumes it.
>
> Such interactions should be discoverable through different spells and charms rather than inhering exclusively in one authored build.
>
> ## 4. Time and combat tempo
>
> | Mechanism | Behavior |
> |---|---|
> | Acceleration | Increase execution frequency |
> | Delay | Postpone an effect until a later moment |
> | Echo | Repeat an execution after a delay |
> | Cadence | Intensify an effect periodically |
> | Interruption | Prevent or postpone a committed action |
> | Erosion | Incrementally weaken action readiness or recovery |
> | Borrowing | Execute an action early at a subsequent cost |
> | Contingency | Execute when an authored condition becomes true |
> | Synchronization | Coordinate the timing of several effects |
> | Stasis | Temporarily suspend a particular process |
>
> Chip attacks could damage readiness, targeting, protection or recovery rather than health. This creates contemplable strategies based on dismantling an opponent over time.
>
> ## 5. Defensive operations
>
> Explore distinct defensive mathematics rather than treating every defense as a percentage reduction.
>
> - Flat mitigation.
> - Proportional mitigation.
> - Per-impact damage caps.
> - Finite absorption pools.
> - Regenerating wards.
> - Damage conversion.
> - Reflection.
> - Deflection.
> - Interception.
> - Damage sharing.
> - Delayed injury.
> - Recovery triggered by successful defense.
> - Expenditure of an alternative resource to absorb harm.
>
> Give these operations recognizable vulnerabilities and test their interactions with burst, chip, precision, attrition and reflective or triggered strategies.
>
> The five-color tournament should arise from mechanical relationships, not arbitrary color-based multipliers.
>
> ## 6. Environmental and effect interactions
>
> Begin exploring the possibility that active effects participate in the world and interact with other effects.
>
> | Interaction | Illustrative consequence |
> |---|---|
> | Ice projectile crosses fire | Transform into a steam projectile |
> | Lightning enters a wet region | Propagate across suitable nearby connections |
> | Light crosses a prism | Refract into additional rays |
> | Sound enters a resonant field | Increase intensity or persistence |
> | Flame encounters volatile coating | Consume the coating and produce a burst |
> | Gravity field encounters projectiles | Alter their trajectories |
> | Persistent field meets another field | Combine, neutralize or transform their effects |
> | Projectile encounters a mirror | Redirect according to the applicable reflection rule |
>
> These should be authored interaction rules over typed phenomena, not arbitrary renderer behavior.
>
> Define which properties are transformed and which are retained: source, force, duration, ownership, targeting, medium, damage and remaining resources.
>
> Avoid attempting a complete physical simulation. Select a handful of clear and mechanically rewarding interactions first.
>
> ## 7. Multiplicity and distributed execution
>
> | Mechanism | Behavior |
> |---|---|
> | Replication | Duplicate an effect or execution |
> | Projection | Create an alternate source of execution |
> | Relay | Execute through another entity |
> | Orbit | Sustain effects around a source |
> | Link | Establish a relationship between targets or sources |
> | Exchange | Substitute positions or other defined properties |
> | Synchronization | Several sources execute cooperatively |
> | Feedback | One effect produces conditions for another |
>
> These mechanisms are particularly important for mirror magic, technomages and mathematicians.
>
> Explicitly define propagation limits, lifetimes, event ancestry, ownership and whether triggered or copied effects can themselves trigger further effects.
>
> Cycles can be fascinating builds, but infinite execution must not become an accidental consequence.
>
> ## 8. Immediate experiments
>
> Choose a few small, demonstrable configurations:
>
> 1. Burst attack that fragments into additional projectiles.
> 2. Rapid attacks that progressively erode protection.
> 3. Coating, propagation and detonation across a group of enemies.
> 4. Sustained aura that modifies outgoing attacks.
> 5. Reflection or interception with meaningful counterplay.
> 6. Two compatible effects that transform when they intersect.
> 7. A temporary alternate casting source.
>
> Where possible, make mechanisms authorable and reusable across spells, items, virtues and charms.
>
> Provide observable combat receipts for component interactions, allowing rehearsal and headless tests to establish what actually happened.
>
> The goal is a small, expressive algebra of combat from which dozens of recognizable builds can emerge.

Ruled on in DR-727, which names the rows.

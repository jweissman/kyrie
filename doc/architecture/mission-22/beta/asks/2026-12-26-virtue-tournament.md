# Virtues in five colours: an experiment the owner put forward, 26 December

The owner's words, word for word: "And here were some design ideas about virtues that might be useful to capture -- it could be a fun experiment to run?"

The three papers, word for word, in the order they came (each later one goes over the ground of the one before it):

# Addendum: Virtue families, cyclic matchups, and the underlying ontology

We would like to pursue the virtue experiment with an additional explicit design principle: the five families of virtues should form a small cyclic strategy game.

## 1. Establish a five-color tournament

Explore a regular five-vertex tournament aligned with the Atlas:

- Each color has an advantage over exactly two other colors.
- Each color is disadvantaged against exactly two other colors.
- Identical colors have no inherent matchup advantage.

One provisional assignment:

- Red defeats Gold and Blue.
- Gold defeats Blue and Violet.
- Blue defeats Violet and Green.
- Violet defeats Green and Red.
- Green defeats Red and Gold.

This assignment is experimental, not canonical.

The advantage relationships should eventually have intelligible expressions within actual combat mechanics: aggressive interruption of preparation, endurance against burst damage, exploitation of defensive vulnerabilities, coordination against individual threats, and so forth.

For an initial experiment, a simple, clearly surfaced matchup rule is sufficient. Do not establish irreversible arbitrary global damage modifiers before we have understood the interaction with existing defenses, damage types, spell schools, and combat policies.

## 2. Differentiate virtues within each color

At the broadest level, a player should be able to recognize a red virtue as offensive or aggressive.

At a deeper level, individual red virtues should have distinct mechanical expressions:

- Courage: confront dangerous opposition.
- Ardor: accumulate and sustain offensive momentum.
- Decisiveness: concentrate force to remove threats.
- Audacity: exploit risky opportunities for extraordinary effects.

The other color families should have comparable internal differentiation.

The ambition is a system which is immediately intelligible at the color level but rewards experimentation with individual virtues, compositions, and intensifications.

For now, demonstrate both a difference between two colors and a difference between two virtues of the same color.

## 3. Demonstrate the tournament in rehearsal

Construct controlled scenarios in which we can repeatedly observe:

- A relatively aggressive build against a defensive build.
- A defensive build against a vulnerability-exploiting build.
- An anticipatory build subject to offensive interruption.
- Pure specialization compared with a hybrid configuration.
- The same party after substituting one virtue for another.

Expose the reasons for results in action traces: target selection, reactions, available capabilities, relevant matchup advantages, and resource expenditures.

We are interested in the qualitative behavior of the resulting builds, not simply comparing aggregate damage or win rates.

For the first experiment, prefer small, controlled situations over broad campaign integration.

## 4. Relate virtues to the five-resource economy

There should be a visual and conceptual family resemblance between virtue jewels and the five primary economic resources.

Keep their underlying semantics distinct:

- Economic resources are producible, consumable, and convertible stocks.
- Virtues are persistent or equippable dispositions and sources of capability.

Both may exhibit cyclic relationships and meaningful trade-offs. We should explore whether a common abstract representation of five-way tournaments is useful, but do not force combat advantages and economic conversion rules to share implementations.

## 5. Broader design principle: generosity through simulation

As we examine the ability system, keep in mind that the ultimate ambition is a formal system in which the implications of actions are taken seriously throughout the world.

For example, food creation magic should interact with actual provisioning, inventory, consumption, and potentially military logistics. Light magic should interact with actual illumination, visibility, perception, concealment, and spatial conditions.

A spell should not merely produce a locally plausible narrated outcome while leaving related systems untouched.

As preparation for Gamma, identify the simulation domains that exist, the meaningful operations available within each, and the relatively small additions that would unlock numerous coherent magical traditions.

We are particularly interested in operations that realize abilities in different forms: inscription, contingency, enchantment, permanence, delegation, and composition. These are longer-term design directions, not additional requirements for the immediate virtue prototype.

The immediate goal remains narrow:

**Make an intelligible five-color strategy structure, give individual virtues distinctive behavioral expressions, and let us experiment with their composition in real, rapidly repeatable combat.**

The five-color virtue tournament should be grounded primarily in concrete offensive and defensive techniques, rather than abstract thematic advantages or direct color-based damage modifiers.

Explore whether the tournament can arise from the mathematical properties of attacks and defenses.

For example, start with an equal raw damage budget of 24 over a common interval:

| Color | Attack profile | Defense |
|---|---|---|
| Red | One direct hit of 24 | Parry up to 8 damage from each of the first two direct hits |
| Green | Eight direct hits of 3 | Cap each direct hit at 8 damage |
| Blue | Three direct hits of 8 | Absorb 3 damage per direct hit, minimum 1; cancel the first two deferred effects |
| Gold | Two linked direct hits of 12 | Collective protection absorbing up to 8 damage from each of the first two incoming effects |
| Violet | Three deferred effects of 8 | Avoid the first direct hit; reduce subsequent direct hits by 2, minimum 1 |

These provisional rules produce a five-color tournament in pairwise damage comparisons without explicit colored damage bonuses:

- Red beats Blue and Gold.
- Green beats Red and Gold.
- Blue beats Green and Violet.
- Gold beats Blue and Violet.
- Violet beats Red and Green.

The numbers are illustrative, not balanced game statistics. Gold's collective protection should eventually have genuine collective requirements and costs. The refresh interval and timing semantics also need investigation.

The immediate experiment should establish whether the existing ability and combat-resolution machinery can express:

- Individual damage packets and multi-hit attacks.
- Flat damage absorption.
- Percentage mitigation.
- Per-hit damage caps.
- Limited defensive reactions.
- Persistent or deferred damage.
- Conditional evasion and interception.
- Cleansing and interruption.
- Composition of different defensive properties.

First demonstrate the smaller Red/Green/Blue cycle, then explore the full five-way tournament.

We should be able to test equal raw damage budgets against different defenses and observe the expected matchup relationships through actual resolution, rather than by consulting a scripted winner table.

Virtues can then grant or intensify these offensive and defensive techniques, as well as modifying when those techniques are preferentially used by autonomous combatants.

The important design distinction is between damage type, temporal damage distribution, delivery mechanism, defense mechanism, and combat intention. These should remain separable.

Ultimately, the individual virtues within a color family should express different realizations of its broader strategic identity, and combinations should allow characters to develop hybrid offensive and defensive configurations.

This is intended as a small mechanical laboratory for combat design, not a commission to replace the combat engine or expand the stabilization queue substantially.

# Virtue tournament: mechanical basis and experimental validation

The five-color virtue tournament should be grounded primarily in concrete offensive and defensive techniques, rather than abstract thematic advantages or direct color-based damage modifiers.

Explore whether the tournament can arise from the mathematical properties of attacks and defenses.

For example, start with an equal raw damage budget of 24 over a common interval:

| Color | Attack profile | Defense |
|---|---|---|
| Red | One direct hit of 24 | Parry up to 8 damage from each of the first two direct hits |
| Green | Eight direct hits of 3 | Cap each direct hit at 8 damage |
| Blue | Three direct hits of 8 | Absorb 3 damage per direct hit, minimum 1; cancel the first two deferred effects |
| Gold | Two linked direct hits of 12 | Collective protection absorbing up to 8 damage from each of the first two incoming effects |
| Violet | Three deferred effects of 8 | Avoid the first direct hit; reduce subsequent direct hits by 2, minimum 1 |

These provisional rules produce a five-color tournament in pairwise damage comparisons without explicit colored damage bonuses:

- Red beats Blue and Gold.
- Green beats Red and Gold.
- Blue beats Green and Violet.
- Gold beats Blue and Violet.
- Violet beats Red and Green.

The numbers are illustrative, not balanced game statistics. Gold's collective protection should eventually have genuine collective requirements and costs. The refresh interval and timing semantics also need investigation.

## 1. Establish the underlying mechanical primitives

The immediate experiment should establish whether the existing ability and combat-resolution machinery can express:

- Individual damage packets and multi-hit attacks.
- Flat damage absorption.
- Percentage mitigation.
- Per-hit damage caps.
- Limited defensive reactions.
- Persistent or deferred damage.
- Conditional evasion and interception.
- Cleansing and interruption.
- Composition of different defensive properties.

First demonstrate the smaller Red/Green/Blue cycle, then explore the full five-way tournament.

We should be able to test equal raw damage budgets against different defenses and observe the expected matchup relationships through actual resolution, rather than by consulting a scripted winner table.

## 2. Virtues should be portable across classes and levels

An important extension of the experiment is to establish that virtues are genuinely compositional and portable.

I want to be able to attach a virtue to a character of any heroic class, at any level from one through nine, and observe the corresponding strategic properties emerge in combat.

The virtue should not require a bespoke integration for every class and level.

However, its realization may differ according to the character's available capabilities.

For example, Red may be expressed through:

- A fighter's heavy strike.
- A wizard's concentrated magical discharge.
- A monk's release of accumulated focus.
- A rogue's opportunistic execution.
- An artificer's sudden expenditure of stored energy.

These should remain recognizable realizations of a shared offensive principle.

At higher levels, the techniques could become more complex, conditional, and temporally extended. They should not simply become numerically larger versions of level-one techniques.

## 3. Different virtues within one color must preserve its strategic identity

Each color should eventually contain several distinct virtues.

All virtues belonging to a color should contribute toward that color's characteristic advantages and vulnerabilities, while realizing those relationships through different techniques.

For instance, Red virtues might express burst damage through:

- Immediate concentration of force.
- Accumulation followed by release.
- Exploitation of a vulnerability.
- Expenditure of resources for a disproportionately powerful attack.

These implementations should be recognizably different in their behavior, costs, timing, and opportunities for intervention.

We should avoid simply applying a shared color modifier that conceals mechanically identical implementations.

Demonstrate that several distinct virtues can realize the same broad matchup relationships through genuinely different means.

## 4. Make this a standing headless experimental suite

Once a minimal fixture works, establish a systematic combat laboratory across:

- All heroic classes.
- Every character level from one through nine.
- All implemented individual virtues.
- All relevant cross-color virtue pairings.

Begin by testing otherwise equivalent characters within each class and level, changing only the virtue configuration. Then extend coverage to cross-class encounters and heterogeneous parties.

There should be both:

**Controlled primitive experiments**, in which offensive budgets and defensive capabilities are deliberately normalized to isolate the underlying mathematical relationship.

**Real character experiments**, in which actual class capabilities, advancement, equipment, spells, action constraints, and decision policies participate in combat.

Run multiple seeded trials where randomness is material. Control for initiative, position, equipment, encounter conditions, and other variables which could obscure the effect of the virtue substitution.

At minimum, collect:

- Damage inflicted and prevented.
- Time or actions until incapacitation.
- Outcome frequencies.
- Defensive reaction utilization.
- Resource expenditure.
- Trigger activation frequencies.
- Action and target selection.
- Variability between trials.
- Differences from the equivalent unmodified character.

Evaluate the intended matchup advantage as a measurable tendency, not a requirement that the nominally favored color win every encounter.

A favorable matchup should confer an advantage. It should not determine the outcome independently of the quality of the build, the situation, or the decisions taken.

## 5. Use the experiments to investigate deeper balance questions

The tournament is a calibration device, not a complete theory of balance.

We should separately investigate:

- Whether a virtue has meaningful effects at every level.
- Whether some classes have disproportionate affinity for particular virtues.
- Whether higher intensifications remain qualitatively interesting.
- Whether offensive and defensive combinations produce dominant strategies.
- Whether diversified builds can overcome specialist disadvantages without becoming universally superior.
- Whether certain reactions, triggers, or combinations generate unintended recursive behavior.
- Whether the underlying damage-resolution primitives remain coherent as new content is added.
- Whether party compositions exhibit capabilities that cannot be adequately characterized by individual combat tests.

A specialist should ideally be capable of astonishing effectiveness within a particular domain, but have meaningful weaknesses. A hybrid should be adaptable, without necessarily matching the specialist's peak capability.

## 6. Virtues and the broader combat ontology

Virtues can grant or intensify offensive and defensive techniques, as well as modifying when those techniques are preferentially used by autonomous combatants.

The important design distinction is between damage type, temporal damage distribution, delivery mechanism, defense mechanism, combat intention, and the source of power. These should remain separable.

Ultimately, the individual virtues within a color family should express different realizations of its broader strategic identity, and combinations should allow characters to develop hybrid offensive and defensive configurations.

We should also be able to evaluate the same strategic principle when it is expressed through martial, arcane, divine, technological, vital, psychic, or mystical capabilities.

## 7. Scope

Begin with the smallest working mechanical demonstration. Establish the laboratory incrementally, reusing existing character creation, combat resolution, rehearsal, and headless testing machinery.

Please report which aspects can already be expressed declaratively and which require general improvements to the combat ontology.

This is not a commission to replace the combat engine or substantially expand the stabilization queue.

It is an opportunity to establish a durable experimental foundation for Gamma: a framework through which new feats, spells, equipment, creatures, and other capabilities can be systematically investigated as they are introduced.

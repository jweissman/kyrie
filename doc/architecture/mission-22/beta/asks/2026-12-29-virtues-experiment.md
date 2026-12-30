# Virtues and combat formation: a closing experiment (the owner, 29 December, in the evening)

> A tiny exercise for a subagent while we spin things down and do final perf investigations if you like --

> # Closing design experiment: Virtues and combat formation
>
> Before spinning down this revision, investigate and, if the existing combat architecture permits it, implement a narrow vertical slice of the virtues system. Do not derail the remaining maturity, performance or SRD alignment work.
>
> The experiment should build directly on the existing Orsino-derived fighting machinery, combatant roles, abilities, reactions and autonomous decision policies.
>
> ## 1. Virtues
>
> A virtue is a composable element of a character's fighting identity, eventually represented as a small socketable jewel or emblem on the character sheet.
>
> Virtues should be capable of:
>
> - Modifying autonomous combat behavior and targeting priorities.
> - Establishing conditional responses and triggers.
> - Unlocking abilities and defensive or offensive techniques.
> - Combining with other virtues.
> - Intensifying when repeated.
>
> They are not another character class, ancestry, moral alignment or school of magic.
>
> Begin with two virtue slots per experimental character. Existing combat roles may supply a default virtue.
>
> ## 2. Minimal experimental vocabulary
>
> These names and expressions are provisional.
>
> | Virtue | Tactical expression |
> |---|---|
> | Sword | Decisive offense, burst damage, exploitation of vulnerability |
> | Tree | Protection, interception, endurance, defense of vulnerable allies |
> | Sun | Restoration, recovery, preservation of allies |
> | Eye | Observation, precise targeting, exploitation of enemy behavior |
> | Moon | Evasion, redirection, concealment, disruption |
>
> Demonstrate that these influence actual combat decisions, not just passive numerical bonuses.
>
> Test a few combinations:
>
> - **Sword + Sword:** intensified offensive technique.
> - **Tree + Tree:** Bulwark, with meaningful protection of allies.
> - **Tree + Sun:** a protective or self-sacrificing guardian.
> - **Sword + Eye:** a precise hunter of vulnerable enemies.
> - **Tree + Moon:** a reactive defensive specialist.
>
> Prefer composing existing mechanical operations over introducing bespoke native logic for each combination.
>
> ## 3. Establish the beginnings of a tactical tournament
>
> The longer-term design is five Atlas color families, each containing several virtues.
>
> Each color family should possess a meaningful tactical advantage over two others and a vulnerability to two others. These advantages should emerge from the interaction of offensive and defensive techniques, not an arbitrary colored damage multiplier.
>
> An initial three-way experiment would suffice:
>
> - Red burst offense defeats a defense that requires time to establish itself.
> - Blue precision or disruption defeats sustained green recovery.
> - Green endurance and recovery defeat red offense once its initial burst is spent.
>
> The full five-color tournament is a subsequent design and balancing exercise. Do not prematurely canonize the color assignments of individual virtues.
>
> ## 4. Rehearsal and measurement
>
> Use the existing headless combat machinery to demonstrate:
>
> - Identical characters with different virtues fighting differently.
> - Identical virtues expressed through different classes.
> - Repeated virtues producing specialization.
> - Mixed virtues producing hybrid behavior.
> - At least one mechanically observable advantage and counterstrategy.
>
> Run seeded encounters at low, intermediate and higher levels where feasible. Report victories, time to resolution, damage, recovery, protective interventions and the actions selected.
>
> The eventual goal is to exercise the tournament across every class and levels 1–9, but do not make that a prerequisite for this experiment.
>
> ## 5. Architectural constraints
>
> - Virtue definitions and combinations should be authorable data or language definitions wherever possible.
> - Reuse the existing effect machinery, combat roles, decision policies and reactions.
> - Do not introduce a second combat engine.
> - Avoid adding another global rules scan or permanent cost to noncombat turns.
> - Do not undertake a character-sheet redesign as part of this work.
> - Keep the experiment independently testable and reversible.
>
> If the fighting machinery cannot express a desired behavior, identify the smallest missing general capability rather than implementing a special-purpose exception.
>
> The deliverable is a working experiment, a small comparative combat report, and a recommendation concerning how virtues should develop during Gamma. If the experiment is not cheaply realizable, preserve the design in the register and report the precise blockers.

# III. Simulation › People's motives, memory and bonds.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Strangers, friends, enemies, authorities and dependants met differently

  @OR-3171 @P3 @direction
  Scenario: Demands from above and below: patrons, elders and dependants asking
    Wanted: Demands and expectations from above or below: leaders, patrons, elders or subordinates ask for favours,
      protection, goods, presence or restraint that do not line up with what is convenient
    Status: open (29 Nov)
    How: a bond of station (a patron, a lord, a hireling) that asks of the company on its own clock, and remembers an
      answer (III word-given, memory-of-others)
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Institution, Guild,
      and Household Friction: "Demands and expectations from above or below"
    Note: crosses III belonging and status-change
    When: M22-beta, feature map

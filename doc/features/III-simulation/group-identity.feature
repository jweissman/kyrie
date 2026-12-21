# III. Simulation › Households, companies and institutions.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Groups with identities, members, roles, means and purposes that outlast their people

  @OR-3160 @P3 @direction
  Scenario: A place's reputation outliving its rulers
    Wanted: A place's reputation outliving its rulers: a town, roadhouse, tower or holding keeps its habits, grudges
      and standing after its leaders change or fall, so arriving there means meeting inherited expectations
    Status: open (29 Nov)
    How: a group's standing and grudges held by the group, not its head (III group-standing), read by its people after
      a change of rule (III regime-change)
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Cross-Mode &
      Cross-Scale Friction: "A place's reputation outliving its rulers"
    Note: crosses III regime-change and local-reputation
    When: M22-beta, feature map

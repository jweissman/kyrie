# III. Simulation › Consequence.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Reputation and standing

  Scenario: What was done with the shrine's bell decides what its keeper asks for a bed, or whether she has one
    Spec: test/small/missing-bell.test.ts
    In: the missing bell
    Test: is answered for by its keeper on a later day: hung, a bed for nothing; kept, none until it hangs

  Scenario: a settlement's or a person's standing changes their greeting, their prices and what they ask
    Wanted: a settlement's or a person's standing changes their greeting, their prices and what they ask
    Toward: test/features/choice/consequence.pin.test.ts (Choice & Consequence › Reputation and relationship: it.todo)

  @OR-356 @P2 @requirement
  Scenario: Reputation and standing
    Wanted: Reputation and standing: the capability as its pins hold it (a settlement's or a person's standing changes
      their greeting, their prices and what they ask) | the feature map, 24 Nov (doc/architecture/feature-map.md: a
      capability pinned that no request asked for)
    Status: open (24 Nov)
    How: 0 of 1 pins met; open: a settlement's or a person's standing changes their greeting, their prices and what
      they ask
    When: M22-beta, feature map

  @OR-3989 @P3 @direction
  Scenario: Standing as a progression framework
    Wanted: Distinct starting circumstances in one world: commoner, adventurer, aristocrat, king, vizier and perhaps
      Dark Lord, each a different combination of capabilities, possessions, standing, office, authority, knowledge and
      reach, standing gained or lost through actual world events (taken up as a priority on 29 Nov: brief-standing, the
      standing builder)
      Archaeology (21 Dec, D02): advancement by more roads than adventuring experience: wealth, education, service,
      marriage, office, training, exploration and achievement each advance a life in its own way | the owner's
      archaeology, 21 December (asks/2026-12-16-archaeology.md, D02).
    Status: open (29 Nov)
    Sources: the owner, 19 Nov (doc/design/directions-2026-11-19.md (archived: docs-prune-2026-12-28)), §3 (kept whole;
      filed by the asks audit of 29 Nov)
    When: a direction kept whole

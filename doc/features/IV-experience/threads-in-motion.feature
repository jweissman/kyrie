# IV. Experience › Beginning.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: A life begun inside threads already in motion: a debt, a feud, a claim, a thing with a past
  What the life steps into at its start or finds partway: stakes set going before it, which follow it into play.

  Scenario: Borrowed stakes: a life begun in debt holds a debt that comes due
    Spec: test/origins.test.ts
    In: an origin
    Test: holds a debt that comes due
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Cross-Mode &
      Cross-Scale Friction: "Borrowed stakes from another life or era"
    Note: crosses I jobs (debts) and III contracts

  @OR-3162 @P3 @direction
  Scenario: Borrowed stakes beyond the debt: a feud, an abandoned claim, a named thing whose past follows it
    Wanted: Borrowed stakes from another life or era, beyond the origins' debts: stepping into an unsettled feud, an
      abandoned claim, or a named object whose past follows it into new hands
      Archaeology (21 Dec, A02): an origin's antecedent (a crime, a debt, an allegiance, a loss, a relationship, a
      commission) is a world fact that keeps operating after the opening (a creditor still owed, a hunter still
      hunting, a liege still loyal); never discarded once its introductory text is told | the owner's archaeology, 21
      December (asks/2026-12-16-archaeology.md, A02).
    Status: open (29 Nov)
    How: origins and finds that carry a feud, a claim or a provenance the world remembers (III provenance, ownership;
      II artifact-lives)
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Cross-Mode &
      Cross-Scale Friction: "Borrowed stakes from another life or era"
    Note: the debt is met (origins); the rest is this row
    When: M22-beta, feature map

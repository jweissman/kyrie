# VI. Platform › The engine.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Identity kept through change of form, name, status and allegiance
  A person, place, group or thing that changes keeps its continuity and its ties, by stable keys.

  Scenario: Identity persisting across change: creature draws and initiative stay when an installation is renamed
    Spec: test/random-streams.test.ts
    In: random identities
    Test: keeps creature draws and encounter initiative stable when an installation is renamed
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Architecture, Rules,
      and Emergent Friction: "Identity persisting across change"
    Note: crosses III thing-identity and polymorph

  Scenario: A person keeps who they are through a change of standing: the brother keeps his face when he joins the company
    Spec: test/origins.test.ts
    In: an origin
    Test: keeps the brother's face when he joins the company
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Architecture, Rules,
      and Emergent Friction: "Identity persisting across change"
    Note: crosses I companions

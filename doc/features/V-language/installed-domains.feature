# V. Language › Generation and coherent worlds.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Installed Kyr domains that say what a world holds and what may be done in it

  Scenario: The setting installed for every spec
    Spec: test/small/setting-installed.test.ts
    In: the setting installed
    Test: is given for every spec by the preload, Imbar's reckoning and sky

  @OR-3188 @P3 @direction
  Scenario: An author's custom rule hooked into reactions and trade-offs
    Wanted: World rules that carry their own consequences: a custom rule, faction, magic or setting quirk an author
      introduces hooks into world state, reactions and trade-offs instead of floating as flavour
    Status: open (29 Nov)
    How: a domain's rule read by the people, prices and Atlas of the world it is installed in (facets inferred from
      what Kyr does), proved on one installed quirk
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Platform › Authoring (Writing
      Rules, Situations, and Worlds That Compose): "World rules that carry their own consequences"
    Note: crosses VI shared-mechanisms
    When: M22-beta, feature map

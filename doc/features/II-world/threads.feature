# II. World › Settlements.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Threads tying a town to its country

  Scenario: names the hobs and Holyking in the word of the bell, and Holyking holds the hobs and the bell
    Spec: test/features/world/threads-tied.pin.test.ts
    In: World › A town's threads tied to what the country holds
    Test: names the hobs and Holyking in the word of the bell, and Holyking holds the hobs and the bell

  @OR-8127 @P2 @requirement
  Scenario: A feature calls for a keeper, and a keeper carries hooks
    Wanted: World assembly in chains: a generated lake calls for a fisher's hut, the hut a fisher drawn by Deem's character
      template (Markov name, calling, temperament), the fisher one or two hooks from the feature's hook table, each a
      situation of the repertoire (OR-310, OR-311) instantiated with the local cast; the same tables rolled at play time
      by an Explore roll that lands on a hook | the owner, 9 December (asks/2026-12-09-living-hex.md (archived: docs-decisions-2026-12-28);
      doc/design/proposal-2026-12-09-living-hex.md (archived: docs-prune-2026-12-28))
      Archaeology (21 Dec, H10, P07): the chains longer (mountains give minerals, minerals industries, industries
      occupations and wealth, wealth institutions and their tensions, institutions people and situations); and two
      situations authored apart, placed in one region, share its things, people, places, rumours and institutions
      without losing their distinct meanings | the owner's archaeology, 21 December (asks/2026-12-21-archaeology.md,
      H10, P07).
    Status: open (9 Dec)

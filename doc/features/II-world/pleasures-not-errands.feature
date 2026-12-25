# II. World › Art, music and everyday pleasures.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Pleasures taken without becoming an undertaking or a sale

  @OR-9273 @P3 @requirement
  Scenario: An evening that asks nothing: an anthology of ten
    Wanted: A song heard through the inn wall. A garden behind the shrine the keeper lets the company walk in. The
      seal on the point at low tide. A feast where nobody wants anything. A beautiful clock in a merchant's house. Ten
      scenes not organised around adventuring, acquisition, violence or obligation, each its own pleasure, none
      starting an undertaking or paying a currency: the world worth inhabiting apart from its dangers | the owner's
      archaeology, 21 December (asks/2026-12-16-archaeology.md, I01)
    How: a gamma anthology commissioned as one piece of work, beside the Fun Friday pins
      (doc/design/fun-fridays.md (archived: docs-prune-2026-12-28);
      test/features/pleasure), which already play some of these but are not yet bound to this capability
    Status: open (21 Dec): recorded, not activated; in no slice or queue

  Scenario: are each played through, and remembered on coming back
    Spec: test/features/pleasure/pleasures-in-town.pin.test.ts
    In: three pleasant things on Edderwick's green
    Test: are each played through, and remembered on coming back

  @OR-11379 @P2 @requirement
  Scenario: Twenty to thirty more small pleasures, each an experience pin
    Wanted: "a concerted effort to made 20-30 more experience pins from the delightful activities list": each a thing done
      for its own sake, played through by its spec, remembered after, and found in the places a life comes to | the owner,
      25 December (asks/2026-12-25-friday-playtest.md; DR-422)
    Status: open (25 Dec)
    How: test/features/pleasure, from OR-9273's ten and the archived lists (doc/ARCHIVE.md), by lines of tables and scenes
      where one shape serves several
    When: M22-beta, World

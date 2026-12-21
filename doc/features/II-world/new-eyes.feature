# II. World › Exploration and adventure sites.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: New instruments and skills that make known places new

  @OR-9272 @P3 @requirement
  Scenario: The mill's old stones read again with Astronomy
    Wanted: The windmill on the green has always had odd stones set in its footing. A character who has learnt
      Astronomy at the orrery comes back and sees that they are a calendar: they mark the rising points of three
      stars, and the mill was built on something much older that watched the sky. Nothing at the mill changed; the
      character did | the owner's archaeology, 21 December (asks/2026-12-21-archaeology.md, H03, L07)
    How: a place's readings gated by the character's knowledge, instruments and senses (OR-7211, OR-4011), the motif
      of the ordinary building over an ancient installation
      (doc/design/worldbuilding-record.md (archived: docs-prune-2026-12-28))
    Status: open (21 Dec): recorded, not activated; in no slice or queue

  Scenario: asks in turn, teaches for coin what then shows in the woods, and tests before telling
    Spec: test/features/world/the-herb-wife-asks.pin.test.ts
    In: World › The herb-wife asks, and the shrine tests
    Test: asks in turn, teaches for coin what then shows in the woods, and tests before telling

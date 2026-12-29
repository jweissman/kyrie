# II. World › History, civilizations, artifacts and cosmology.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: History that leaves evidence in places, things, writings, customs and people

  @OR-9251 @P3 @requirement
  Scenario: Why the Long Man is called the Long Man
    Wanted: Nobody in the dale knows why the wall above the valley is called the Long Man; they say a giant. A scholar
      who reads Aenean hears murus longus in it, the long wall, and the Hall's writ calls it so. The name was worn
      down from a description, and the description was true: the wall is long, and it was built before the people who
      named it. Oakwood has oaks, or had them; Porthalen was Port Aline. A place's name has a reason the world can
      show, and the world can be read from its names | the owner's archaeology, 21 December
      (asks/2026-12-16-archaeology.md, C11, H08, L02)
    How: names generated through the world's languages and worn by history (src/world/history/wearing.ts), each
      keeping its etymon and reason as a fact a learned character or a book can tell; generation reading names'
      meanings back into geography and history (V-language causal-generation)
    Status: open (21 Dec): recorded, not activated; in no slice or queue

  @OR-13438 @P2 @defect
  Scenario: Who made the deep place under the old woods is one people, in its halls, on its marks and in the history
    Wanted: the Stone-Singers sang the halls out of the rock and "used no chisel", and the marks at the door said that their
      makers had "dressed limestone": of a people the country's history had not, it was told as the first people's that it
      had | the impatient presser's cold play, 28 December (v3-11, P59, P130)
    Spec: test/deep-makers.test.ts
    In: the makers of the deep under the old woods
    Test: are one people, on the marks at its door and in the history they teach
    Status: closed (29 Dec, first-rooms-1229): Histories.of. They are a third people of such a country, with a name of their
      own over the door and two facts of its history, how they lived and how they ended
    When: M22-beta, World

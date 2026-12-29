# III. Simulation › Land, weather and the turning year.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Fire, smoke, water, light and sound reaching what is near them

  @OR-9265 @P3 @requirement
  Scenario: A lamp knocked over in the corn-store
    Wanted: In the corn-store the rats knock over the company's lamp. The oil catches; the fire lights the loft so the
      hole in the wall is seen, warms the frozen hinge so the door gives, sets the sacks burning so the rats flee, and
      threatens the loft above where the miller's daughter sleeps. What fire does depends on what it reaches, and a
      spell, a tool or a creature that makes fire works on the same properties of the same things | the owner's
      archaeology, 21 December (asks/2026-12-16-archaeology.md, G01)
    How: materials with properties (burning, heat, light) that elements spread to by adjacency (III materials,
      elements-spread), one rule for fire whatever its source
    Status: open (21 Dec): recorded, not activated; in no slice or queue

  @OR-13580 @P1 @requirement
  Scenario: What is given off in a place goes along its ways, and is told in the next room by which way it comes
    Spec: test/small/what-spreads.test.ts
    In: what is in the next room
    Test: is heard from this one before it is met, light or no light, and by which way
    Status: closed (29 Dec): one measure the engine works out as it is asked (strongAt, DR-581), weaker by each way and
      twice so by a shut one, and nothing kept where it has come. Sound goes by it, in the village's crypt and in every
      band of the deep, and the line written for each band at each door of its room is out. The second element it had
      asked for is split off: thunder is OR-13590, smoke OR-13591 and OR-13592, light and an alarm OR-13593

  Scenario: A door shut keeps in what is heard
    Spec: test/small/what-spreads.test.ts
    In: a door shut
    Test: keeps in what is heard, and an open one lets it out

  Scenario: What has gone from the next room is heard there no more
    Spec: test/small/what-spreads.test.ts
    In: what is in the next room
    Test: is heard no more once it is gone from there

  Scenario: A turn in which nothing is loose does no work for what spreads
    Spec: test/small/what-spreads.test.ts
    In: a still turn
    Test: looks out from nowhere where nothing is loose, and from few places where something is

  @OR-13590 @P2 @requirement
  Scenario: A great noise is heard two rooms off, and whoever comes to it comes a room nearer
    Wanted: Thunder let loose in a cellar brings the yard's dogs down to it and the loft's owls as far as the yard, and a
      door shut on the way is heard through and not come through
    How: sound_carries (data/rules/elements.kyr) reads strongAt in place of its own rule of one room. Built and seen to
      work (29 Dec) on the branch spreads-smoke-1229: one rule for one rule, sound-carries' owls moved one room
    Status: open (29 Dec): split from OR-13580
    When: M22-beta, Instruments

  @OR-13591 @P2 @requirement
  Scenario: A den is smoked out
    Wanted: Old hassocks lit in a crypt, or a barricade in the deep, smoke for an hour. The smoke fills the next room after
      ten minutes. What breathes there leaves for good by a way with less of it, or else comes out to be met by whoever
      waits; the dead do not mind it; and a company that stays in it pays something said beforehand
    How: built (29 Dec) on the branch spreads-smoke-1229, and it works in a tiny crypt. What was learnt: only a beast that
      would quit when warned off (quitsWarned) can be driven off for good; the lit row offered to go straight back down,
      so the aim must wait until the smoke clears; staying in it cost a company nothing, which is the want still
    Status: open (29 Dec): split from OR-13580
    When: M22-beta, Instruments

  @OR-13592 @P3 @requirement
  Scenario: The church's trapdoor is shut on the smoke, or else its keeper is put out on the green
    Wanted: The trapdoor over the crypt can be shut and lifted. Shut, it keeps the smoke down; left open, the priest goes
      out to the green until it clears, and says so
    How: built (29 Dec) on the branch spreads-smoke-1229. What was learnt: how somebody stands with the company cannot fall
      below nothing, so blame alone changed nothing and the priest's going out is the consequence; the trapdoor is one
      more row on the church's page, and is offered only to whoever has been down
    Status: open (29 Dec): split from OR-13580; it waits on OR-13591
    When: M22-beta, Instruments

  @OR-13593 @P2 @requirement
  Scenario: Light, an alarm and water by the one construct for what spreads
    Wanted: A lamp seen from the next room by its glow, an alarm cried that goes from post to post, and a taking of
      somebody's own heard next door (roles.kyr's carriesTo, its own rule of one room) all go by strongAt; and water,
      which fills a place and stays there, is asked what it wants, being a store and not a strength (DR-581)
    How: carriesTo first, since it is the same rule over again; then an alarm; light last, since every page reads
      whether it is dark (benighted), and its reading would have to stay as cheap
    Status: open (29 Dec): split from OR-13580
    When: M22-beta, Instruments

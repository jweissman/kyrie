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
  Scenario: What is let loose in a place goes along its ways, and a shut door is felt
    Wanted: One construct for all that spreads (sound, smoke, light, scent, water, an alarm): let loose at a place, it
      goes to the next by each way, weaker by each and less through what is shut, and dies away. An author says what it
      is and what it does where it comes; the engine carries it. Sound goes one room today by a rule of its own
      (elements.kyr), and nothing else goes at all | the owner, 29 December (asks/2026-12-29-what-beta-was-for.md; DR-580)
    How: sound and one other first, in the first dungeon; sound's own rule taken out; only the places reached are worked
      out, and a turn is no slower. Acceptance: a door shut or open changes who comes, and the page says what is heard
      from the next room before it is chosen
    Status: open (29 Dec)
    When: M22-beta, Instruments

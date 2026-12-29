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
    Spec: test/small/what-spreads.test.ts
    In: a door shut
    Test: keeps back whoever would come to a great noise, who comes by it open
    Status: closed (29 Dec): one measure the engine works out as it is asked (strongAt, DR-581), weaker by each way and
      twice so by a shut one, and nothing kept where it has come. Sound's own one-room rule is out, and the line written
      for each band at each door of its room; smoke is the second. Water, light and an alarm are OR-13590

  Scenario: What is in the next room is heard from this one, in the dark too, and by which way
    Spec: test/small/what-spreads.test.ts
    In: what is in the next room
    Test: is heard from this one before it is met, light or no light, and by which way

  Scenario: A door shut keeps in what is heard
    Spec: test/small/what-spreads.test.ts
    In: a door shut
    Test: keeps in what is heard, and is felt at once

  Scenario: The crypt's beast is smoked out, and not killed
    Spec: test/small/what-spreads.test.ts
    In: smoke
    Test: drives out of the bone-house what breathes there, for good, and whoever keeps the church hears the quiet

  Scenario: The church's trapdoor left open lets the smoke up into it, and puts its keeper out
    Spec: test/small/what-spreads.test.ts
    In: a door shut
    Test: keeps smoke out of the church, whose keeper is put out on the green by it until it clears

  Scenario: What has no way out but by the company comes out of the smoke to be met
    Spec: test/small/what-spreads.test.ts
    In: smoke
    Test: brings what has no other way out to whoever waits for it, and a shut door keeps it in

  Scenario: A turn in which nothing is loose does no work for what spreads
    Spec: test/small/what-spreads.test.ts
    In: a still turn
    Test: looks out from nowhere where nothing is loose, and from few places where something is

  @OR-13590 @P2 @requirement
  Scenario: Light, an alarm and water by the one construct for what spreads
    Wanted: A lamp seen from the next room by its glow, an alarm cried that goes from post to post, and a taking of
      somebody's own heard next door (roles.kyr's carriesTo, its own rule of one room) all go by strongAt; and water,
      which fills a place and stays there, is asked what it wants, being a store and not a strength (DR-581)
    How: carriesTo first, since it is the same rule over again; then an alarm; light last, since every page reads
      whether it is dark (benighted), and its reading would have to stay as cheap
    Status: open (29 Dec): split from OR-13580
    When: M22-beta, Instruments

  @OR-13591 @P3 @requirement
  Scenario: Thick smoke is felt by the company in it, and nobody is led back down into it
    Wanted: The smoke that drives a badger out of a crypt only stings a company's eyes: staying in it costs nothing, and
      the lit row still leads down into it (it offers to lift the trapdoor just shut). Staying should cost something
      said beforehand, and the aim wait until it clears
    How: a reckoning of a place's smoke beside its dark in what the lit row keeps from; a small harm for each ten
      minutes in it
    Status: open (29 Dec): seen in building OR-13580
    When: M22-beta, Instruments

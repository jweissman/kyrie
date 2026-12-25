# III. Simulation › Work, production and logistics.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Training that costs output now for skill later

  @OR-11602 @P2 @requirement
  Scenario: A companion goes away to be taught, and comes back able to do it
    Wanted: Experience earned and the advancement realized are two things: whoever is ready to learn undertakes the training, study or instruction for its time, and is not there to go with the company meanwhile. Acceptance: a companion leaves for instruction, the others make an ordinary expedition while the time runs, and the companion comes back with the advancement realized. One choice begins it and the time is passed over as one: never a press for each day | the owner, 25 December (asks/2026-12-25-rehearsal-and-ensemble.md, §2)
    How: a standing commitment (OR-8648) held by the companion: a place, a teacher, an end on the world's clock and what it gives; the teachers and lessons there are (data/generation/town/teachers.kyrt, the lesson's fee), and a level ready and not yet taken, which the record already tells apart from one taken
    Status: open (25 Dec)
    When: M22-gamma, Game

  @OR-11603 @P3 @direction
  Scenario: Exercise is done in the world, with whoever and whatever is there, at a cost
    Wanted: Practice and sparring, a master's instruction, a company's drill, a wrestling or fencing match, a tournament, a formal challenge, a mannequin that fights back, an old engine for training wizards: a village's practice yard, a monastery and an academy offer different ones. Each takes time, weariness or coin, and gives what it costs: experience, skill, a readiness for what is ahead, leadership or a company's own practice. No way to gather experience without going anywhere, and a rehearsal (OR-11600) is none | the owner, 25 December (asks/2026-12-25-rehearsal-and-ensemble.md, §2)
    How: OR-6305 (the storekeeper's and the drill-yard's reading) and OR-4042 (the Company's lesson) first; a bout to yielding is fought already (Terms.yields); a contest declared by an author is a perk's already
    Status: open (25 Dec)
    When: M22-gamma, World

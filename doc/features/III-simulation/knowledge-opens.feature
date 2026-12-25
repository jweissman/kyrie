# III. Simulation › Perception, evidence and knowledge.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Knowledge that opens what could not be done before

  @OR-9249 @P3 @requirement
  Scenario: The sheep gone from the hills
    Wanted: A small commission: find out why the sheep are going from the hills. By its end the company has heard two
      accounts that cannot both be true, learnt why the fold is called the Wolf's Pay, copied an inscription on the
      boundary stone that a scholar can half read, followed a sale of fleeces to a dealer who never saw the sheep, and
      found the man in town with a reason to say nothing. Each thing learnt opens an act: knowing how the old sluice
      works lets it be worked, knowing the cult's sign lets one pass as a member, knowing the grievance makes a parley
      possible. The aim is not this adventure but making such an adventure easy to write: it asks all seven of
      knowledge-provenance, knowledge-opens, revised-understanding, topics-from-awareness, telling-and-writing,
      learning-kinds and true-clues | the owner's archaeology, 21 December (asks/2026-12-16-archaeology.md, C06 (and
      the owner's mystery commission))
    How: knowledge as typed facts with provenance that gate actions and topics (OR-424, OR-7205, the authoring
      exercise of 18 December's knowledge-gated way); written by a gamma author in Kyr with no native change, its cost
      measured (OR-9280)
    Status: open (21 Dec): recorded, not activated; in no slice or queue

  Scenario: teaches for coin a skill that then notices what it is for
    Spec: test/features/choice/asked-in-turn.pin.test.ts
    In: Choice › Asked in turn
    Test: teaches for coin a skill that then notices what it is for

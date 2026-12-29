# III. Simulation › People's motives, memory and bonds.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Relationships that outlive the situations that made them

  @OR-9242 @P3 @requirement
  Scenario: Wenna's joke about the rope, a year on
    Wanted: A year after the oubliette, Wenna still says 'mind the rope' whenever Aled offers to climb anything, and
      Aled has stopped minding. The company has a shared history: a joke that only they understand, a loyalty earned
      at the pit, a custom of eating the first night home at the Stone Horn, a worry Wenna keeps about her brother.
      Coming home means something because of them, not because hit points refill | the owner's archaeology, 21
      December (asks/2026-12-16-archaeology.md, A08)
    How: shared episodes kept as bond facts with their occasion, read by talk, rest and homecoming lines (OR-8143's
      typed consequences, OR-7452's companion stories); a census of the bonds a life's companions hold
    Status: open (21 Dec): recorded, not activated; in no slice or queue

  @OR-10580 @P3 @requirement
  Scenario: An adventure keeps a person's regard where the world does
    Wanted: Some forty measures in the adventures and goings-on mean how one person thinks of the company (the circus's
      and Gosses' regard, Hessel's goodwill, Skeel's kerensaTrust, the Lull's hesterTrust), each its own module's.
      Nothing can tell one from any other count, so no toast says it moved (OR-9681), the character's page does not show
      it, and its author writes the report by hand ("The Lamprey writes you down as a friend."). Acceptance: each that
      means one person's regard is standingWith (data/rules/bonds.kyr), its thresholds kept; those of a ward, an office
      or a mask are ruled on, a standing or the story's own; the lines that then only report it are gone | split from
      OR-9681 (toasts-1228, 28 December)
    How: one adventure at a time, as each is dissolved into tables; its specs hold its thresholds
    Status: open (28 Dec)
    When: gamma, World

  @OR-12640 @P2 @requirement
  Scenario: The bell is found, carried home and told, whoever carries it and whoever told of it
    Spec: test/bell-come-home.test.ts
    Test: is known at the door, answered for, hung, and spoken of again on a later day
    Wanted: The company comes home to Aiden with their mother's bell and is met as somebody who has it. Acceptance: one
      sequence, played from the press before the bell is found, in four ways, where it is the leader who carries it or
      a companion, and where the company has heard the tinker's account or never has. In each the way to Aiden is among
      the first page's rows at their door, what Aiden says names the bell and claims nothing the company was not told,
      the bell leaves the hands that had it, and Aiden speaks of it again on a later day | the owner passed on a review,
      27 December (asks/2026-12-27-guidance-the-runtime-owns.md, DR-483); the second blind outing's findings, after
      OR-12603 and OR-12604
    Status: closed (27 Dec, promises-1227): played as one sequence in all four ways, the bell carried by the leader or by a
      companion and the tinker's account heard or not: the way to the keeper's house is among the first page's rows at the
      green, what is said there names the bell, and a tinker only where the company was told of one, the bell leaves the
      hands that had it, and it is spoken of again on a later day. Its reading by a blind returner is OR-12647
    When: M22-beta, Game

  @OR-12647 @P2 @requirement
  Scenario: A blind returner brings the bell home on the deployed build
    Wanted: The bell's sequence is held by a spec, and no player has met it since it was mended. Acceptance: a blind
      returner on the deployed build who has found the bell is led to Aiden with it, tells them, and says afterwards whose
      it was and what became of it | the owner passed on a review, 27 December
      (asks/2026-12-27-guidance-the-runtime-owns.md, DR-483), split from OR-12640
    Status: open (27 Dec)
    When: M22-beta, Game

  @OR-12479 @P2 @requirement
  Scenario: Whoever goes out a second time can say what they went for, and what of the first trip sent them
    Wanted: The best thing any blind player has said of the village is why they left it again: a lamp for a healer whose
      mother was lost under the stones. Every play now ends by saying what was learned below, what had changed at home
      and why it went out again, or did not, beside its marks and never in them. Acceptance: three blind plays in a row,
      of one revision, each going out again for something it was told or found | a review the owner passed on,
      29 December (asks/2026-12-29-one-act-known-by-all.md, DR-544)
    Status: open (29 Dec): asked of every play from the impatient presser of 29 December on
    When: M22-beta, Game

  @OR-12940 @P2 @defect
  Scenario: Whoever the captain lets go home is home, and his father knows it
    Wanted: Cook well enough at the Leaving Supper and the captain grants one thing: asked for Nat Tuck, she sends him
      home, and a line says he walked there. Nobody called Nat is anywhere: the choice is a flag of the supper's own
      (boonNat) and a line of prose, against DR-045. Wanted: Nat a person of the place, drumming with the Company until he
      is let go and at the weir after; his father, in talk written apart from the supper, speaking of it, and of the
      other thing where the boon was spent on another; the same after a resuming | the review of 28 December (DR-506),
      checked in supper.scene and supper.kyr
    Status: open (28 Dec)
    When: M22-beta, World

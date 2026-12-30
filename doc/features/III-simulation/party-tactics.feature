# III. Simulation › Households, companies and institutions.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: A party that plans manoeuvres and preparations together

  @OR-9244 @P3 @requirement
  Scenario: The healer keeps one spell for the retreat
    Wanted: Before the company goes down to the captain's camp it agrees a plan: the healer keeps one cure for the way
      out whatever happens, the archer marks the captain first, and if the captain's brother joins, they leave. In the
      fight the healer refuses to spend that last spell on a scratch, and when the brother comes down the ladder the
      company goes as it agreed. The plan made at the fire is what decides the fight | the owner's archaeology, 21
      December (asks/2026-12-16-archaeology.md, B05 (the owner's encounters))
    How: a party plan as a set of policies and a retreat threshold set before an engagement and read by every member's
      automation (OR-8489, OR-1203)
    Status: open (21 Dec): recorded, not activated; in no slice or queue

  @OR-11604 @P2 @requirement
  Scenario: A role is a policy, and two companies set up differently fight differently
    Wanted: Vanguard, tank, skirmisher, striker, controller, healer and support: a calling gives one to begin with and does not fix it. A role is what someone means to do, whom they choose, what they save, when they change their mind and what they answer. One contract for the player's autoplay, companions, foes, a rehearsal and parties that act by themselves; a few policies that matter, their words grown by use, and no language for the player to program in. Acceptance: two companies of the same people with different roles meet the same foes and fight by plainly different means, and plain blows repeated do not settle every fight | the owner, 25 December (asks/2026-12-25-rehearsal-and-ensemble.md, §3)
    How: Tactics scores every legal act for whoever acts, by one set of weights and with no policy given to it (src/tactics.ts): the policy is what it is handed. DR-113's build as role (OR-7948), the healer's kept spell (OR-9244), a companion's standing order (OR-9243) and the company leaned by one order (OR-10930) are the same contract, and are built on it or not at all
    Status: open (25 Dec)
    When: M22-gamma, Game

  @OR-13701 @P2 @requirement
  Scenario: A bard left to fight unasked inspires the company
    Wanted: The game's tactics all but never choose Inspire (under one fight in twenty): what is laid on a whole side is
      weighed as if it fell on one (Tactics.score, apply: 6), below any blow. Over 1,000 fights of three against three at
      level 1, a warrior, a cleric and a mage on the other side, the bard who inspires whenever it is ready, and else
      strikes, wins 65 in 100, and the same bard by the tactics 42 (give or take 3) | the laboratory's dancer, 30 December
    How: scripts/balance/dancer-read.ts --levels=1 --against=warrior+cleric+mage --of=inspire,plain; acceptance: by the
      tactics the bard wins within five of the one who inspires, and no other calling's bouts are the worse for it
    Status: open (30 Dec)
    When: M22-beta, Game

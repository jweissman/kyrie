# III. Simulation › People's motives, memory and bonds.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: People pursuing ordinary and extraordinary aims while the company is elsewhere

  Scenario: Agents acting on their own leads: rivals for a deep site's prize set out on the second morning and leave their mark on each level
    Spec: test/deep-rivals.test.ts
    In: rivals for a deep site's prize
    Test: set out on the second morning, as the talk has it, and leave their mark on each level they pass
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Offstage Causality &
      Delayed Consequences: "Agents and actors acting on their own leads"
    Note: crosses III participants-act

  @OR-13581 @P1 @requirement
  Scenario: The village has lived a season before anybody comes to it
    Wanted: A past that was played and not told: the village's people deal, owe, quarrel and go down by the rules they
      will go on by, for a season before the life begins, each act kept as an event with who, whom, what and when. What
      they say of the past is said from that record, and whoever saw a thing knows it | the owner, 29 December (asks/2026-12-29-what-beta-was-for.md; DR-580)
    How: doc/design/2026-12-29-a-played-past.md: one table of the kinds of act, read by the season's player as the town is
      drawn and by the writer of the rules it goes on by; the kept act itself, and who saw it, is OR-13600's; keyed,
      at most twenty-four kept, ten milliseconds of a new life, and never again on a visit
    Status: open (29 Dec): how it is kept is built (OR-13600, DR-585); no season is played yet
    When: M22-beta, Game

  @OR-13600 @P1 @requirement
  Scenario: How an old acquaintance came to know the hero is an act the record holds
    Wanted: "Alarion sold you a map" was a line with no sale behind it, so that nobody else could know of it. The act is
      kept, with who did it, whom it was done to, what and when, and whoever saw it; the acquaintance, whoever saw it
      and the hero's own page say it from there | the owner, 29 December (asks/2026-12-29-what-beta-was-for.md; DR-580)
    How: an act is a fact (bonds.kyr's doneBy, doneTo, doneAgo; discovery.kyr's witnessed); each background's line an act
      done once and over, one that nobody saw marked so
    Spec: test/small/old-ties.test.ts
    In: somebody who knew you
    Test: is an act the record keeps, which whoever saw it tells and the hero's page has
    Status: closed (29 Dec, past-1229): said-held.you falls from 42 to 10. The act is written, not played (OR-13581)
    When: M22-beta, Game

  @OR-13601 @P1 @requirement
  Scenario: What a companion says of their own life is held, or is said as told
    Wanted: The first village's companions tell more of themselves that nothing holds than anybody (38 sentences of
      data/generation/town/companions.json): a corporal, a whistle, a first grave kept. Each is an act the record keeps,
      something they have, a trait of theirs, or is said as told | the owner, 29 December (asks/2026-12-29-what-beta-was-for.md; DR-580)
    How: OR-13600's kept act, asserted of the companion where they are written, and read by what they say. Learnt of the
      38: about four are the census's own mistakes (it does not read a table's `{t}_…(party)` as a condition, nor "I am
      going to" as no claim); most are ornament ("I had thought that was a failing") and are better said of now than
      held; one is a life worth keeping, Wystan Hale's corporal, the father of Aldous Fenn, whose rag is on the old
      tree, so that both can tell of it. And a companion says "have it" of a keepsake that then lies on a stone to be
      taken: it should be given
    Status: open (29 Dec): a try at all of it is on the branch companions-1229, where the count comes to 6 of the 38,
      and 76 of the village's 118; its two plays pass, and neither the lint nor CI has been run on it
    When: M22-beta, Game


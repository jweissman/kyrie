# VI. Platform › The engine.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: The oracle: what is seen, for a developer

  Scenario: is the engine's report: the seed, the commit, the place and the last act's command and timings
    Spec: test/features/interface/oracle.pin.test.ts
    In: Interface › The oracle
    Test: is the engine's report: the seed, the commit, the place and the last act's command and timings

  # Changed 30 November (the owner: "enable a crystal ball on every platform … tucked away in a corner"): it had been
  # offered only in a dev build, on this machine or under ?oracle; it is every build's now (guard-1130).
  Scenario: is offered by the page on every build, and to automation only under ?oracle
    Spec: test/features/interface/oracle.pin.test.ts
    In: Interface › The oracle
    Test: is offered by the page on every build, and to automation only under ?oracle

  Scenario: is within three presses of play and of a life's making, and two of the title, in the page's two clients
    Spec: test/features/interface/crystal-ball.pin.test.ts
    In: Interface › The crystal ball
    Test: is within three presses of play and of a life's making, and two of the title, in the page's two clients

  Scenario: names the seed, the life, the place and the last acts, saves a record that replays to the same digests, in the page's host and the terminal
    Spec: test/features/interface/crystal-ball.pin.test.ts
    In: Interface › The crystal ball
    Test: names the seed, the life, the place and the last acts, saves a record that replays to the same digests, in
      the page's host and the terminal

  Scenario: Back returns to the page it came from: walks the hammer, a part of Options and Back, each Back landing on the page before, never one unseen
    Spec: test/features/interface/crystal-ball-back.pin.test.ts
    In: Interface › The crystal ball
    Test: Back returns to the page it came from: walks the hammer, a part of Options and Back, each Back landing on the page before, never one unseen

  Scenario: from Options, the ball goes back to Options, over a game or before one
    Spec: test/features/interface/crystal-ball-back.pin.test.ts
    In: Interface › The crystal ball
    Test: from Options, the ball goes back to Options, over a game or before one

  Scenario: in the browser, the ball's Back is to Options, and Options' to the page it was opened over
    Spec: test/features/interface/crystal-ball-back.pin.test.ts
    In: Interface › The crystal ball
    Test: in the browser, the ball's Back is to Options, and Options' to the page it was opened over

  @OR-13668 @P2 @requirement
  Scenario: A world's structure is checked on its graph, with no game begun
    Wanted: The places, ways, acts, facts, aims and wonders of a composed world as one graph, read from its declarations
      alone, and checked: everything reached from where a life begins; every wonder, piece of knowledge and aim spoken of
      by some place or act before it, so that the Atlas has grounds to point to it in its colour; no aim that cannot be
      finished, and nothing taught that nothing asks for | the owner, 30 December (asks/2026-12-30-story-graph.md)
    Spec: test/small/story-graph.test.ts
    In: the graph of a story, read and not played
    Test: says what is never come to, what waits on itself, and what nothing teaches
    Status: closed (30 Dec, nights-1230): bun scripts/story-graph.ts <world>: the places, ways, acts, facts, aims and
      wonders of a composed world as one graph, read from its declarations alone and checked with no session begun;
      everything reached from where a life begins, by a fixpoint that takes back no fact; every wonder, piece of knowledge
      and aim spoken of before it; no aim that cannot be finished
    When: M22-beta, Instruments

  @OR-13683 @P2 @requirement
  Scenario: The graph's word is held to a played life
    Wanted: Every place a kept trace comes to, every act it takes and every fact it learns is reached in its world's graph
    How: the traces of data already replayed by the suite, each step looked up in StoryGraph.reached
    Spec: test/traces.test.ts
    In: kept traces
    Test: come to nothing the graph of their world says none can: warmwall-door
    Status: closed (30 Dec, instruments-1230): each kept trace, as it is played again, is held to its world's graph, made
      of the world begun and not played: every place stood in, every act, of the things it was taken of (its Requires so
      bound), every fact learnt; none is missed of the five. An adventure played to its end is held at once
      (test/cleave); that a miss is named, with why, is test/small/story-graph-lives. bun scripts/story-graph.ts --lived
      tells each, and of its world three counts side by side, never one for another: what is possible, what is told of
      before it is come to, what was met
    When: M22-beta, Instruments

  @OR-13674 @P2 @requirement
  Scenario: A wonder told of draws its violet on the way toward it
    Wanted: Once a sign or an answer has told of a wonder, the ways that lead to it bear its violet from the places before
      it, until it is met; the graph then checks that every wonder has such a place | the owner, 30 December
      (asks/2026-12-30-story-graph.md)
    How: the fact that tells of it leads to it or its room (leadsTo), and the way is drawn as an errand's is, violet in
      place of gold; never before it is told, as a pip has a witness (DR-010)
    Status: open (30 Dec)
    When: M22-beta, Game

  @OR-8154 @P2 @requirement
  Scenario: A bounded model checker over a fragment's reachable worlds
    Wanted: The trust contracts as temporal properties checked over a fragment's reachable worlds (bounded): every offered act
      executable, no softlock (from every reachable world some act or the goal), every promise eventually received or
      explicitly refused, rules settle; a counterexample reported as the acts that reach it. The oubliette's no-free-way-out
      census and the fixed-point specs are its first instances | the owner, 10 December (asks/2026-12-10-kyr-formal-analysis.md (archived: docs-decisions-2026-12-28))
    Status: open (10 Dec)

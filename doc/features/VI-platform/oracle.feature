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
    How: src/topology's graph of places and ways joined to each act's needs and changes; reached by a fixpoint that takes
      back no fact and grants what only play decides, so that what it calls unreached is so. Beside OR-8154
    Status: open (30 Dec)
    When: M22-beta, Instruments

  @OR-8154 @P2 @requirement
  Scenario: A bounded model checker over a fragment's reachable worlds
    Wanted: The trust contracts as temporal properties checked over a fragment's reachable worlds (bounded): every offered act
      executable, no softlock (from every reachable world some act or the goal), every promise eventually received or
      explicitly refused, rules settle; a counterexample reported as the acts that reach it. The oubliette's no-free-way-out
      census and the fixed-point specs are its first instances | the owner, 10 December (asks/2026-12-10-kyr-formal-analysis.md (archived: docs-decisions-2026-12-28))
    Status: open (10 Dec)

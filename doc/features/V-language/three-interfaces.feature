# V. Language › Generation and coherent worlds.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Player, author and procedural agent meeting one authoritative fiction

  @OR-8136 @P2 @requirement
  Scenario: Minimal Studio: from a scene on the page to its source line, edited, linted and replayed
    Wanted: On the page in a dev mode each line and row carries its source (bound identity's file and line, OR-7968); open
      source opens that line in the editor; on save the module is lowered again (OR-8072's cache), linted, and the
      session replays its commands to the same point; the ordinary languages and corpus, no separate model. The
      demonstration: add a question to a person, save, replay, ask it, in under a minute | the owner, 9 December (asks/2026-12-09-campaign-structure-2.md; doc/design/assessment-2026-12-09-campaign-structure.md, addendum)
    Status: open (9 Dec)

  @OR-8697 @P3 @direction
  Scenario: kyr-cli, kyr-stdio and kyr-api derived from one map of Kyr's powers, the warm session first
    Wanted: bin/kyrie lifted into a kyr-cli package downstream of the player package; one map of Kyr's powers (inspect,
      why, lint, stats, replay, a command played, a page read), each a name, its arguments and its result, from which the
      CLI, the stdio/MCP server and the API are derived; a warm session holding the author's scenario answers first, the
      CLI its thin client where one runs. After OR-8696's coordinator; packages from proved protocols, not by moving
      directories | the owner, 17 December (doc/architecture/mission-22/beta/asks/2026-12-17-reduction-and-kyr-cli.md)
    Status: open (17 Dec)
    When: M22-beta, Instruments

# V. Language › Generation and coherent worlds.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Player, author and procedural agent meeting one authoritative fiction

  Scenario: A model that connects reads how to narrate, at the handshake and in capabilities
    Spec: test/play-service-mcp.test.ts
    In: remote play authentication
    Test: rejects anonymous play and supports MCP discovery and invocation over Streamable HTTP
    Sources: the owner, 26 December (asks/2026-12-26-narrator-guide.md); DR-468

  Scenario: A narrator pursues its own plan only to the next moment that is the player's
    Spec: test/the-long-man-company.test.ts
    In: authenticated DM tools
    Test: pursues a plan past mere moving to the first conversation; a lab walker stops at the same moments
    Sources: the owner, 26 December (asks/2026-12-26-dm-fidelity-and-ground-rules.md); DR-469

  Scenario: Nothing is adjudicated while anyone in the company has fallen
    Spec: test/play-pursuit.test.ts
    In: adjudication beside a fall
    Test: refuses to adjudicate while anyone in the company has fallen: a fall, a death and a system shock are the dice's
    Sources: the owner, 26 December (asks/2026-12-26-dm-fidelity-and-ground-rules.md); DR-469

  @OR-8136 @P2 @requirement
  Scenario: Minimal Studio: from a scene on the page to its source line, edited, linted and replayed
    Wanted: On the page in a dev mode each line and row carries its source (bound identity's file and line, OR-7968); open
      source opens that line in the editor; on save the module is lowered again (OR-8072's cache), linted, and the
      session replays its commands to the same point; the ordinary languages and corpus, no separate model. The
      demonstration: add a question to a person, save, replay, ask it, in under a minute | the owner, 9 December
      (asks/2026-12-09-campaign-structure-2.md (archived: docs-decisions-2026-12-28);
      doc/design/assessment-2026-12-09-campaign-structure.md (archived: docs-prune-2026-12-28), addendum)
      Archaeology (21 Dec, P18): and later, generated variation editable: an author chooses among several
      realisations, inspects their origins, alters particular features and keeps the result without making it
      incompatible with later generation | the owner's archaeology, 21 December (asks/2026-12-16-archaeology.md, P18).
    Status: open (9 Dec)

  @OR-8697 @P3 @direction
  Scenario: kyr-cli, kyr-stdio and kyr-api derived from one map of Kyr's powers, the warm session first
    Wanted: bin/kyrie lifted into a kyr-cli package downstream of the player package; one map of Kyr's powers (inspect,
      why, lint, stats, replay, a command played, a page read), each a name, its arguments and its result, from which the
      CLI, the stdio/MCP server and the API are derived; a warm session holding the author's scenario answers first, the
      CLI its thin client where one runs. After OR-8696's coordinator; packages from proved protocols, not by moving
      directories | the owner, 17 December (doc/architecture/mission-22/beta/asks/2026-12-17-reduction-and-kyr-cli.md (archived: docs-decisions-2026-12-28))
    Status: open (17 Dec)
    When: M22-beta, Instruments

  @OR-9278 @P3 @requirement
  Scenario: Ask the author what Morrow would say
    Wanted: In Studio, at the moment the company accuses Morrow of the miller's imprisonment, the engine has nothing
      for him to say. Studio asks the person watching: what would he say here? Their answer is kept as a line with its
      provenance, its conditions (Morrow, accused, his sister present) and its author, editable and reused whenever
      the same situation arises, and never confused with what the engine generated | the owner's archaeology, 21
      December (asks/2026-12-16-archaeology.md, K08, P17)
    How: human contributions as authored responses with conditions and provenance, beyond OR-8136's minimal
      edit-and-replay (V editable-generation)
    Status: open (21 Dec): recorded, not activated; in no slice or queue

  @OR-9279 @P3 @direction
  Scenario: One decision-policy interface for every chooser
    Wanted: Human selection, a companion's automation, an enemy's tactics, an adversary's strategy, a cold-play agent
      and the balance simulation all choose over one model of legitimate decisions: the same offered acts, each
      chooser constrained by its authority (what it may order) and its knowledge (what it can see), none reading the
      simulation's private truth. A companion is never a puppet because it sees what Wenna sees; a king's advisor
      chooses among the same kinds of act as the player, at another order of intervention | the owner's archaeology,
      21 December (asks/2026-12-16-archaeology.md, P05)
    How: recorded, not activated
      (doc/architecture/mission-22/beta/archaeology-reconciliation.md (archived: docs-prune-2026-12-28), P05): the
      existing
      parts are the engine-owned question (TB-09), the autoplay and cold-play runners, OR-8489's automations,
      OR-2159's author and actor, the yard's sparring and OR-8473's headless advance; their unifying purpose stated
      here for the first time. No slice or queue row; the next mission decides when
    Status: open (21 Dec): recorded, not activated; in no slice or queue

  @OR-12010 @P2 @direction
  Scenario: Every useful act of building, testing or playing Kyrie is reachable over MCP
    Wanted: A connected agent can do over MCP whatever a contributor does at the command line to build, test or
      play Kyrie: draw and play a world, set a lab walker going, run a capability's met scenarios, read the
      encyclopedia, lint Kyr, each within its role's permission | the owner, 26 December
      (asks/2026-12-26-dm-fidelity-and-ground-rules.md)
    How: a census of bin/kyrie's verbs and scripts/support's tools against the play service's registry, each gap
      a row; the lab walker on a live session is the first (autoplay, DR-469)
    Status: open (26 Dec): recorded, not activated; in no slice or queue

  @OR-12011 @P2 @requirement
  Scenario: A narrator adjudicates a player's own attempt in the world's vocabulary
    Wanted: A player's explicit attempt, which no offered action covers, is proposed with a skill, a difficulty and
      its effects as Mercy phrases, shown as terms, and on assent resolved by a keyed check and written to the world
      as an action like any other; hit points, conditions, death and magnitudes past a cap are refused by name |
      the owner, 26 December (asks/2026-12-26-dm-fidelity-and-ground-rules.md)
    How: doc/design/adjudication-by-mercy.md (DR-469): one act's phrases lowered to a one-action Kyr module,
      installed on a copy as the Merrow surety is
    Status: open (26 Dec): designed, not built

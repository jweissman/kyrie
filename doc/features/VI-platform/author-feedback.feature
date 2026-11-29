# VI. Platform › The engine.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Fast feedback while shaping content: a change seen in motion at once
  An author who changes a scenario, rule or setting sees it play out at once, not across a slow rebuild.

  Scenario: Fast feedback: a bare module played from the command line says why an act is refused, in Kyr
    Spec: test/small/single-module.test.ts
    In: a bare module, from the command line
    Test: is played, and says why an act is refused, in Kyr
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Platform › Authoring (Writing
      Rules, Situations, and Worlds That Compose): "Fast feedback loops while shaping content"
    Note: crosses V forms (kyrie lint)

  Scenario: Studio: every row and line of a frame is traced to where it was written, or counted a writer's
    Spec: test/small/studio-provenance.test.ts
    In: where a line was written
    Test: traces every row and line of a frame, or counts it a writer's; a row a writer worded by its act's words
    Sources: the owner, 29 Nov (the Studio brief): "an evolution of the Mono player to have editable conversations
      and prose"; OR-3820
    Note: the first hour's census is scripts/studio-census.ts (441 sentences: 303 an author can open, 138 TypeScript)

  Scenario: Studio: a draft is held over the source and laid into the running world, never written
    Spec: test/small/studio-drafts.test.ts
    In: a draft in the running world
    Test: writes the draft's words over every version a string holds, its holes as filled, and nothing told
    Sources: OR-3820

  Scenario: Studio: the guard refuses a module that no longer reads or names what it does not declare
    Spec: test/small/studio-drafts.test.ts
    In: the guard's lint, and where a save may go
    Test: refuses a module that no longer reads, a name it does not declare, and a template's words moved
    Sources: OR-3820

  Scenario: Studio: the author's mode costs play nothing, and the site has none of it
    Spec: test/small/studio-off.test.ts
    In: the author's mode, off
    Test: is reached by neither the page, its worker, nor the terminal's player
    Sources: OR-3820 (the brief: "off unless the mode asks for it")

  Scenario: Studio's MCP: an agentic author plays, finds a line, drafts it, sees it, and saves only as guarded
    Spec: test/studio-mcp.test.ts
    In: Studio's MCP server, for an agentic author
    Test: begins a life, traces its first frame, acts, finds a line, drafts it and sees it, and saves only as guarded
    Sources: the owner, 29 Nov: "it should have an MCP and offer any fast-track capabilities it has to agentic
      authors of prose for testing and fast iteration of content"; OR-3821
    Note: CI's suite and the night's (about thirty seconds); doc/authoring/studio.md

  @OR-3822 @P2 @requirement
  Scenario: Studio on the painted page: a line opened in place and a draft shown
    Wanted: The mono page's own author's mode, on the dev server alone: a row or a told line opened to its source in
      place (the sentence, its file and line), an edit drafted and the scene drawn again with it, saved through the
      same guard; no author's mode in the deployed site
    Status: open (29 Nov)
    How: the Studio server plays AuthoredHost behind the page's engine transport (the same envelopes the worker
      answers), and the page draws Frame.provenance under ?author; contact sheets at 1280 and 390
    Sources: the Studio brief, §2 and its contact sheets

  @OR-3823 @P3 @direction
  Scenario: Studio: simple interactions and incidents authored in place
    Wanted: Beyond words, an author adds a simple interaction (an act at a place, with its guard, its result and what
      it writes to the world) or an incident (a rule that fires once on a condition) from the scene where it belongs,
      and plays it at once
    Status: open (29 Nov)
    How: a draft that is a new declaration, not a literal: Studio offers the forms (forms.md) for the place and the
      people present, fills their names from the frame, drafts the Kyr into the module the place is of, and sees it by
      the module recompiled under the overlay source (a fresh start over StudioDrafts.files), not by a checkpoint's
      strings; the guard reads, lints and runs the module's journeys as for words. What the world keeps (AGENTS.md):
      an incident's present-tense consequence is a write, never only its telling
    Sources: the owner, 29 Nov: "eventually add simple interactions/incidents"

  @OR-3824 @P2 @requirement
  Scenario: Studio: a line traced by the declaration that told it, not by its words
    Wanted: The engine says which declaration told each line (an Observe, a Topic's answer, a Rule's say, a table's
      entry) and where that declaration's words stand, so that a line said alike in two places is never traced to the
      wrong one; and the journey reader's ProseProvenance and Studio's SourceIndex are one index
    Status: open (29 Nov)
    How: ReviewProvenance's units (the engine's own account of a step's makers) joined to DeclarationSites' spans, kept
      through installation where today a module installed keeps none; SourceIndex the fallback for a writer's words
    Sources: OR-3820's trade-off (text-traced, ambiguity counted as "+n alike")

  @OR-3825 @P3 @direction
  Scenario: Studio as an IDE for Kyr
    Wanted: Studio grows into an editor of Kyr itself: a module opened beside the scene it tells, its declarations
      found by the symbol table, lint as it is typed, a change to an act's guard or consequences seen at once
    Status: open (29 Nov)
    How: raw drafts (StudioDrafts' raw) generalised from a string to a declaration; the symbol table (OR-700) for
      go-to-declaration and references; kyr fmt on save; the reference interpreter for a fragment's run
    Sources: the owner, 29 Nov: "One day it might become something like an IDE for Kyr"

  @OR-3826 @P3 @requirement
  Scenario: Studio: a draft of a generation template reaches the towns drawn after it
    Wanted: A draft of a template the engine imports as text (data/generation/town/*.kyrt) is seen in a town drawn
      after the draft, not only in what is placed already
    Status: open (29 Nov)
    How: the generators read their templates through the installation's bundle source (as the openings' after.kyrt
      is read), so that Studio's overlay source reaches them
    Sources: OR-3820's limit (doc/authoring/studio.md)

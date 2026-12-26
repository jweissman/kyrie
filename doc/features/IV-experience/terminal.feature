# IV. Experience › The terminal.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Playing in the terminal

  Scenario: The terminal tells an arrival, then what came of an act
    Spec: test/small/terminal-walk.test.ts
    In: the terminal, walked
    Test: tells an arrival within the budget, and after an act what came of it, not the place again

  @TB-03 @P1 @requirement
  Scenario: A taxonomy of 10–12 action types for ordinary scenes, at most one promoted of each
    Wanted: A taxonomy of 10–12 action types for ordinary scenes, at most one promoted of each; combat and creation
      with their own diversity rules; an interaction-pattern language, not another score
    Status: open · progress (19 Nov, re-checked)
    How: eleven action types, at most one of a kind among the four (src/presentation/offer.ts, bd011a34a), held by
      small/offer-four. Remains: combat's and creation's own diversity rules, and the interaction-pattern language; no
      commit since 14 Nov touches either
    When: M21, lead

  @TB-04 @P1 @requirement
  Scenario: Blind terminal walks with the prose budget
    Wanted: Blind terminal walks with the prose budget: fail a walk averaging over three sentences of automatic scene
      narration; severe outliers reported apart; repeated descriptions, dates, unchanged status and restated facts
      found; a qualitative literary review of the transcripts that says where each fault lies (authored Kyr,
      templates, observation projection, rendering)
    Status: open · progress (19 Nov, re-checked)
    How: the walker and its budget built (scripts/terminal-walks.ts, small/terminal-walk), its finds mended
      (0dcd2c511, 49883669f), the laboratory's literary review taken (50c5a8c6f), the turn's budget trims description
      only (207eab360, OR-69). Remains: severe outliers reported apart, repeated descriptions and dates found by the
      walk
    When: M21, playability

  @TB-06 @P1 @requirement
  Scenario: The corpus matrix across callings, backgrounds, fates, seeds and policies
    Wanted: The corpus matrix across callings, backgrounds, fates, seeds and policies: available, promoted, selected
      and realized opportunities by atlas colour; action types and how often what matters is promoted; progress,
      discoveries, combat, companionship, retreat, loops, dead ends, completion; repetition; narration; what each
      build can perceive and do **Partly:** scripts/experience-matrix.ts (callings × a1/b2/c3/laboratory, curious
      walks: facets, opportunities led and buried, taken, aims seen through, changes, returns, loops, prose, payoff;
      identity pairs) and scripts/terminal-matrix.ts; baselines in mission-21/terminal/experience.md;
      scripts/promise-fidelity.ts for realized promises by facet. Open: backgrounds, fates and policies beyond
      curious; opportunity families (the act's subject on Offered)
    Status: open · progress (19 Nov, re-checked)
    How: scripts/experience-matrix.ts walks seven callings each with one background (TerminalMatrix.builds) over
      a1/b2/c3/laboratory, policies straight, curious or seeded (src/cli/runner-walk.ts), with fights walked
      (e4a4ceaae). Remains: more than one background a calling, fates, and opportunity families (the act's subject on
      Offered)
    When: M21, playability

  @TB-11 @P1 @requirement
  Scenario: A headless intent runner (the owner, 17 November)
    Wanted: A headless intent runner (the owner, 17 November): intents at a player's level ("pursue the aim", "talk to
      whoever would join", "go toward X", "rest until morning", "buy a light", "answer the riddle") resolved by the
      engine's projection into an act of the four, a lens unfolded, the book's aim followed, or a journey; each says
      how it resolved or which layer refused it; one resolver for runner, terminal and page
      (doc/architecture/mission-22/audit/intent-runner.md (archived: docs-compact-2026-12-28); AR-06 adjacent)
    Status: open (19 Nov, re-checked)
    How: the design is written (8aff582e0, doc/architecture/mission-22/audit/intent-runner.md (archived: docs-compact-2026-12-28)); no resolver exists in src
      (src/ui/intentions.ts groups choices for the page, it resolves no intent)
    When: M22

  @OR-2061 @P2 @requirement
  Scenario: The page and the terminal draw one question
    Spec: test/features/interface/terminal-draws-the-question.pin.test.ts
    In: the page and the terminal draw one question
    Test: on every page of the place, the aim followed and not, each row the same command and the same mark
    Status: closed (29 Nov, maturity-1129): every terminal row carries the leaves the engine's question holds for it
      (TerminalMarks, src/cli/terminal-marks.ts: the place's pages, the four by the act each is led for, the talk's
      rows, MenuMarks.led, rows and within; Something else… by the fold of what is out of view) and is painted from
      Fold.mark's Attested, which now says its chief aspect and its unasked words (Attested.aspect, said); what is
      perceived along a way is the frame's way's (PlaceWays: sensed.said, marks.perceived). Terminal.drawn,
      TerminalColour.indicated and prism, TerminalDoable.acts and the aspects of TerminalDoable.kinds are deleted;
      scripts/frame-marks.ts 7 → 0. Also: in a talk, each thing to say the same command and the same mark

  @OR-747 @P2 @requirement
  Scenario: Beginning again as someone else after an ending, in the runner and the terminal (split from…
    Wanted: Beginning again as someone else after an ending, in the runner and the terminal (split from CL-53, closed
      25 Nov): they offer only to begin again in this country from its first day, where the page goes back through
      creation; wanted, the engine's ending question offering a new life by creation, so that every client offers the
      same | CL-53 (cold play 6, its 3);
      doc/architecture/defects-by-cause-2026-11-25.md (archived: docs-prune-2026-12-28) §4
    Status: open (25 Nov)
    When: M22, terminal

  @OR-2020 @P3 @requirement
  Scenario: The terminal reads no Press
    Wanted: The terminal reads no Press: a numbered line still takes a consequential choice of creation at once, where
      the page reads it at a press and takes it at a hold (OR-1975), so the two clients take the same engine row
      differently | OR-1975's closing, 28 November
    Status: open (28 Nov)
    How: acceptance: the terminal reads the engine's Press, a number reading a held choice (its entry printed) and a
      second word or the number again taking it, held by a terminal creation spec
    When: M22-beta, Game

  Scenario: on every page of the place, the aim followed and not, each row the same command and the same mark
    Spec: test/features/interface/terminal-draws-the-question.pin.test.ts
    In: the page and the terminal draw one question
    Test: on every page of the place, the aim followed and not, each row the same command and the same mark

  Scenario: in a talk, each thing to say the same command and the same mark
    Spec: test/features/interface/terminal-draws-the-question.pin.test.ts
    In: the page and the terminal draw one question
    Test: in a talk, each thing to say the same command and the same mark

  @OR-7703 @P2 @requirement
  Scenario: The terminal's colour grammar held by a spec over every hue it paints
    Spec: test/small/terminal-hues.test.ts
    In: the terminal's hues (OR-7703)
    Test: paints a hue only on an indicator, played by keys in true colour
    Status: closed (7 Dec, small-1207): every SGR colour of a seeded walk, by keys in true and 256 colour and
      headless, read with the characters it paints; a hue only on the thin mark, the pip and the sure mark's shade,
      the words in the stage's inks. None found off an indicator after term-1206

  Scenario: on the page after the four, the engine's headings over the same rows
    Spec: test/features/interface/terminal-draws-the-question.pin.test.ts
    In: the page and the terminal draw one question
    Test: on the page after the four, the engine's headings over the same rows

  @OR-10794 @P3 @direction
  Scenario: The instruments drawn in letters
    Wanted: The sky and the other wondrous instruments are drawn on the terminal in letters, from the same rows
      the page draws. Today they are told there in words | the owner, 29 November: "even on terminal should have
      ascii art". The Spectrum's are OR-9791; found in the transcripts and never filed
      (asks/2026-12-23-found-in-transcripts.md)
    Status: open (28 Dec)
    When: M23, Game

  @TB-12 @P2 @requirement
  Scenario: `kyrie serve` is folded into the runner and retired
    Wanted: One resolution from the glance to doable rows (Doable.of), replacing Runner.within/way/keyed, Terminal.led/way and AutoplayRun.led's `#talk` slicing (WD-15's talk/topic gap); `bin/kyrie serve` folded into the runner (checkpoint, resume, card) and retired (mission-22/audit/threads.md §1–2)
    Status: open · progress (19 Nov, closure review): one presenter for the runner, the terminal, autoplay and the page: Doable read by each, test/small/one-projection.test.ts:46-62 (the four led alike, pressed alike) … Open: bin/kyrie serve was to be folded into the runner and retired, but stands (src/cli/kyrie.ts:89, src/cli/serve.ts) and builds its own view of the led acts from Narrator.leaf's glance.acts, not Doable: a fifth presenter no spec compares
    When: M22

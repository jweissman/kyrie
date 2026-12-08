# III. Simulation › Skills, tools, craft and mechanisms.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Instruments with their own controls, without every thing modelled in three dimensions

  @OR-7200 @P1 @requirement
  Scenario: An instrument is another way into the same authoritative actions, never a second action system
    Spec: test/small/instrument-commands.test.ts
    In: the page's instruments and rows
    Test: compose no command the engine did not give, beyond the counted few
    Status: closed (5 Dec, gate0-1205), split: the creation's instruments (the sky, the callings' wheel, the figures,
      the draw, the cards) take their targets from the step's cards (ComposedOptions.of) and commit by the step's
      choice (app.opening.choose; a card turned by CardDraw's face); hover, read and commit go through the one machine
      of attention (Attending.use; OR-7201); the rows play the engine's commands, and the three clients offer and
      attend alike (test/offer-parity and test/focus-parity, both baselines empty; test/client-parity). The page's own
      commands are counted and may only fall (test/small/instrument-commands). The remainder: the map's ways across
      country (OR-7610, closed 8 Dec) and the opening's Esc (OR-7611)
    When: the grammar of the interface, filed 2 Dec

  @OR-7610 @P1 @requirement
  Scenario: The map's ways across country are the engine's rows, never composed by the page
    Spec: test/small/map-ways.test.ts
    In: the map's ways across country
    Test: are the engine's rows: across the country, toward a hex not made out, and leaving the town
    Status: closed (8 Dec, map-1214): MapWays (src/presentation/map-ways.ts) gives the way for any hex or place
      chosen on the map (MapRows' journey, the plan laid, the way into the next hex, across the country, striking out
      toward a hex not made out, and setting out from a town said as leaving it), and MapView.way plays it;
      web/reader/map-view.tsx composes no command (test/small/instrument-commands: 3 to 0). MapWays.all offers every
      one a row each to serve's view (ways) and the terminal's map (TerminalBooks.ways); the next hex's way and the
      clients' parity in the same spec
    Sources: split from OR-7200 (gate 0 of the language track, 5 December)
    When: filed 5 Dec

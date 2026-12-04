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
      country (OR-7610) and the opening's Esc (OR-7611)
    When: the grammar of the interface, filed 2 Dec

  @OR-7610 @P1 @requirement
  Scenario: The map's ways across country are the engine's rows, never composed by the page
    Wanted: The map's ways across country are the engine's rows, never composed by the page: on the page's map
      (web/reader/map-view.tsx), a place or hex the engine's MapRows has no row for is still set out for by a choice
      the page writes itself, its command `travel:<id>` and its words the page's: MapView.step ("Go to …", a way
      crossing into the next hex), MapView.across ("Go across country to …"), MapView.toward ("Strike out toward …")
      and a march-stone's land.across given the page's words; MapView.leaving rewrites an engine row's label ("Leave …
      and …"). The terminal and the runner have no such ways, so the page offers acts no other client can | split
      from OR-7200 (gate 0 of the language track, 5 December)
    Status: open (5 Dec)
    How: MapRows (src/presentation) gives a row for each (the hex crossed, the country walked across, a hex not made
      out struck toward, the leaving said by the engine) and MapView plays only MapRows' rows. Cheapest acceptance:
      test/small/instrument-commands' count for web/reader/map-view.tsx falls from 3 to 0, and a MapRows spec on a Tiny
      region gives the three rows the page had composed
    When: filed 5 Dec

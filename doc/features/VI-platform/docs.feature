# VI. Platform › The engine.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Documentation and the register

  Scenario: Every link and cited path is found
    Spec: test/small/doc-links.test.ts
    In: the documentation
    Test: finds what every link names, and every path the code cites

  @OR-2102 @P3 @requirement
  Scenario: The feature map is a markdown file
    Wanted: The feature map is a markdown file: the owner asks to see it as a web page, beside the lookbook (OR-543),
      read top-down with its aspects, capabilities, pins, rows and negative space | the owner, 28 November
      (`scripts/support health`: "good information but hardly human readable")
    Status: open (28 Nov)
    How: acceptance: `bun scripts/feature-map.ts --html` writes a page published with the handbooks (or beside the
      lookbook), drawn from feature-map.json and the register alone, failing when stale like the markdown
    When: M22-beta, Instruments

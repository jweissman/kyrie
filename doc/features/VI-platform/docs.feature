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
    Status: closed (29 Nov, lookbook-1129): `bun scripts/feature-map.ts --html <file>` (scripts/feature-map-page.tsx)
      draws the tree from FeatureMap.data() alone on the backstage's folio, each capability opened to its pins and
      rows, then the negative space; the site's build publishes it at lookbook/feature-map.html, linked from the
      lookbook
    Spec: test/small/feature-map-page.test.ts
    In: the feature map's page
    Test: draws every capability of the tree, each aspect, and the negative space
    When: M22-beta, Instruments

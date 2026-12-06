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

  @OR-7949 @P2 @requirement
  Scenario: The project's news generated, with a delivery rate
    Wanted: doc/NEWS.md generated after each landing and nightly: rows closed, the sprint, the workstreams, links to
      sheets, cold scores and health, rows closed a day and a projected date at that rate | the owner, 6 December
    Status: open (7 Dec)
    When: M22-beta, Game

  @OR-7951 @P1 @requirement
  Scenario: The record reconciled with the code
    Wanted: Broad language rows split into their landed slice and what remains (binding families, once/done semantics
      vs latch removal, the phase views filed, Gate 6 narrowed to one direct silver constructor), and the health
      page's readings refreshed | the external review adopted by the lead, 6 December
    Status: open (7 Dec)
    When: M22-beta, Game

  @OR-7959 @P1 @direction
  Scenario: The authoring trail taught story-first and scene-first
    Wanted: A new author's first file is a scene script (people, what they say, what can be done, how it ends), with
      Kyr the layer reached when a scene needs a rule; the trail rewritten in that order once the conversion is broad;
      the guide becomes the reference, not the introduction; the exemplary code reflects how we want people to write |
      the owner, 7 December
    Status: open (7 Dec)
    When: M22-beta, Instruments

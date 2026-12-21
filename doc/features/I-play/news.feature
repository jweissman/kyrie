# I. Play › Conversation.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: News and rumour

  Scenario: A village teller conveys actual news
    Spec: test/small/theemptyseat-news.test.ts
    In: the same drama through different channels
    Test: lets a village teller convey actual news without starting or resolving the next event

  @OR-2505 @P3 @requirement
  Scenario: The talk page's measure on a phone (forty characters a line, SpeechMeasure.perLine) is worked…
    Wanted: The talk page's measure on a phone (forty characters a line, SpeechMeasure.perLine) is worked out from the
      dialogue's column at 390 and Newsreader's advance widths, not measured on the built page, as the four's 34 were
      (RowDepth.width); optical sizing at 20 px and the browser's own wrapping could make a line hold a few characters
      fewer. Measure it on the built page and hold it | OR-2500's remainder, 29 November
    Status: open
    When: M22-beta, Game

  @OR-365 @P3 @direction
  Scenario: News and rumour
    Wanted: News and rumour: people tell what they have heard of places and people far off, and the company asks for
      news, as a conversation of its own (no pin yet; cf. CL-67, US-15) | the feature map, 24 Nov (a capability
      neither built nor asked for)
    Status: open (24 Nov)
    When: M22-beta, feature map

  Scenario: Word travelling slower than you: never coming into the city, the news reaches you later from a drover
    Spec: test/the-third-night.test.ts
    In: The Third Night
    Test: never coming into the city: the news reaches you later, from a drover in another country
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Offstage Causality &
      Delayed Consequences: "Word traveling faster or slower than you"
    Note: crosses III telling-and-writing

  @OR-3170 @P3 @requirement
  Scenario: Word travelling ahead of the company: news of what it did already waiting at the next stop
    Wanted: Word traveling faster than you: news of what happened in one place already waiting at the next stop, or
      lagging so the company arrives ahead of the story, by the roads and who carries it
    Status: open (29 Nov)
    How: news as a carried thing with a speed (a drover, a rider, a bird) along the roads (III telling-and-writing,
      transport), met by the company where it has reached
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Offstage Causality &
      Delayed Consequences: "Word traveling faster or slower than you"
    Note: news lagging is met; news ahead is this row
    When: M22-beta, feature map

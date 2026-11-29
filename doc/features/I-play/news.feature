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

# IV. Experience › The page.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: What an act would teach

  Scenario: is blue where the company would know something after it, and what it said is what is learned
    Spec: test/features/interface/teaching-outcome.pin.test.ts
    In: Interface › What an act would teach
    Test: is blue where the company would know something after it, and what it said is what is learned

  Scenario: is typed by what it teaches, and drawn so among the replies
    Spec: test/small/teaches-marked.test.ts
    In: what someone would tell
    Test: is typed by what it teaches, and drawn so among the replies

  @AP-03 @P1 @requirement
  Scenario: Facets inferred from what Kyr does (the owner, 24 November
    Wanted: Facets inferred from what Kyr does (the owner, 24 November: never indicators authors decorate acts with):
      an act whose effects give the company something to know is to learn, one that teaches an ability or calling is
      taught, a way into somewhere unvisited is to discover, a topic or story node leading toward such an act is
      someone with something to tell, an act that hands something over is a payoff; one derivation over operators'
      effects and reads, which the Atlas's marks and the glance's leading both read. Was: "no way to mark an act,
      thing or person uncanny, knowledge or payoff"
    Status: open (24 Nov, reworded on the owner's ruling)
    How: the author-side form once proposed (a `Facet <aspect>.` part on Thing, Person and Action) is withdrawn; the
      teaching outcome is already inferred (test/features/interface/teaching-outcome: blue exactly where the company
      would know something after the act), the rest of the facets to be derived as it is
      (doc/architecture/mission-22/beta/platform-separation.md) · Checked 17 Nov (round 7): violet is drawn now, as
      wonder's hue (Indicator.of; test/small/indicator-condition)
    Sources: H §2.2, opportunities gaps 1–2, design-opp 13
    When: M21, lead

  @OR-2323 @P2 @requirement
  Scenario: The five colours are not all drawn in the first lit frame on the page
    Wanted: The five colours are not all drawn in the first lit frame on the page: its four rows hold the rat (red),
      the aim to take up, the novice and the coin (green); the words (blue) and the orrery (violet) are behind
      Something else…, and gold comes one press later, on taking the aim up (the owner's ruling: gold only after
      Follow this) | the undercroft's contact sheet, 29 November
    Status: open (29 Nov)
    How: acceptance: a design call between the four rows and the direction's five things in one frame (the novice
      joining unasked, the aim taken up by the light, or a fifth row for a confinement), then the first lit frame's
      rows hold all five colours, pinned
    When: M22-beta, Game

  Scenario: asks for news by the source of the testimony and learns the fact it reveals
    Spec: test/small/teaches-marked.test.ts
    In: what someone would tell
    Test: asks for news by the source of the testimony and learns the fact it reveals

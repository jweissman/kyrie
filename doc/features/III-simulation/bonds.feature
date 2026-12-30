# III. Simulation › Consequence.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Bonds kept and come back to

  Scenario: holds, and is answered in what is offered
    Spec: test/small/payoff.test.ts
    In: a bond made, left and come back to
    Test: holds, and is answered in what is offered

  @WM-05 @P2 @direction
  Scenario: Return told through people
    Wanted: Return told through people: what others did reaches the company by witnesses and news; news heard late if
      away
    Status: open (19 Nov, re-checked)
    How: witnesses are direct perception only (src/campaign/witnesses.ts: present at the attempt, no offscreen
      hearsay), and news is folded on the page (src/ui/news-fold.ts); nothing carries what others did to the company
      by a witness's word later, nor news heard late for being away
    Sources: BRF-33, UNT-240
    When: M21, playability

  @OR-13614 @P2 @requirement
  Scenario: A small kindness between two people has something old behind it
    Wanted: "there should be some majesty in the sweeping vision, maybe especially in small moments of connection between
      characters, since it is granted an illusion of depth by mythological background" | the owner, 29 December (DR-589)
    How: ten moments between two of the company, or one of them and somebody of a town, each written whole and met once in a
      life, at a hearth, a grave, a height or a gate; each touches one thing older than both of them, a song, a king, a
      star, a burying, that the world holds somewhere and the moment does not explain. The cat's bell
      (data/situations/cats-bell) and the hares in the wall are the measure. Read aloud before any more are made
    Status: open (29 Dec)
    When: M22-beta, World

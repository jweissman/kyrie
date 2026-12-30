# II. World › Institutions.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Orders, troupes and companies

  @OR-9262 @P3 @requirement
  Scenario: Another company reached the barrow first
    Wanted: The company comes back to the barrow and finds the first level stripped, a camp-fire a day cold and a dead
      hob with a crossbow bolt in it. Another company, the Grey Lantern, out of Porthalen, has been recruiting, has a
      hall in town and a patron in the Concord Warden, and wants what lies below for reasons of its own. It may arrive
      first, fail, ask for help, or become an enemy. Two orders written apart, one the Venturing Guild and one the
      Grey Lantern, find each other through the common world, not a scripted crossover | the owner's archaeology, 21
      December (asks/2026-12-16-archaeology.md, F05, F06, F07)
    How: companies as institutions with members, facilities, resources and aims that advance off-screen (OR-8648,
      MT-22), rival parties exploring the same sites; two modules authored apart that meet only through shared places
      and vocabulary (P19)
    Status: open (21 Dec): recorded, not activated; in no slice or queue

  @OR-13152 @P1 @defect
  Scenario: Nobody who goes along says of themselves what their own words deny
    Wanted: Hilary, a mage, hired on with "I have read eleven books about whoever cut this", held out a letter the next
      day: "I never learned to read" | impatient-presser-v3-10, P64 to P67 and P116, 28 December
    Spec: test/small/claims-agree.test.ts
    In: what is said by and of one who goes with the company
    Test: is, in a favour, never what the rules say is not so of whoever asks it
    Status: closed (28 Dec, cold15-1229): whoever a favour is asked by was found among the company by nothing it says of
      them; a favour's front matter says what its words claim ("never literate", "never vowed"), and one of whom the
      rules say it is not found for it (FoundRoles, RoleRequirements.met). Every favour's words and every hire's line
      are held to it
    When: M22-beta, World

  @OR-13626 @P2 @defect
  Scenario: A lamp nobody lit is not asked for once the night has gone, and word comes of the man it was for
    Wanted: Joyce asked for a ladder to be held, for an uncle due over the hill that night; the ladder was still
      offered in gold at ten to eight the next morning, and nobody spoke of the uncle again | impatient-presser-v3-13, 29 December
    Spec: test/favours.test.ts
    In: a favour wanted by a night
    Test: is not asked once the night has gone, and word comes by day to whoever slept indoors
    Status: closed (29 Dec, talk-ends-2-1229): the lamp nobody lit is asked for until the night has gone, and word of
      the man comes by day to a company that slept indoors
    When: M22-beta, World

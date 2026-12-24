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

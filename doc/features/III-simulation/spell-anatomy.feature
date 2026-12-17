# III. Simulation › Religion, magic and transformation.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Spells and rites with targets, needs, costs, durations and consequences

  Scenario: Sleep as the SRD has it: a burst, a save, a difficulty
    Spec: test/sleep.test.ts
    In: Sleep, by the SRD's numbers
    Test: is a first-level burst, saved against at the SRD's difficulty and half the casting level

  @OR-9692 @P2 @direction
  Scenario: A compositional spell catalogue: medium, form and operation apart, the dimensions as coverage instruments
    Wanted: "Distinguish the magical medium from the form, operation, school, family, target, duration and scale of an
      effect. A lance is a form; sound, fire and light are possible media. Use these dimensions to organize, inspect,
      vary and develop the existing spell corpus. Do not blindly generate the Cartesian product. Families should share
      operative laws of the simulation. Light illuminates and interacts with perception. Sound propagates and may alert
      other creatures. Illusions deceive particular senses. Magic can affect objects, structures, places and
      relationships where its nature warrants it. Prefer shared rules and authored effect compositions over bespoke
      native mechanics for individual spells." And: "Establish the dimensions of spell design as coverage instruments:
      tradition, school, subschool, medium, operation, form, target, duration, scale, inscription and potency. Produce
      cross-sectional and pairwise coverage reports from the actual spell catalogue … Distinguish deliberate exclusions
      from unexamined gaps. Preserve the adopted SRD schools and subschools while separately recognizing their
      underlying operations and methods … First complete the literal modelling of the inherited SRD and relevant Orsino
      material … A catalogue approaching a thousand meaningfully integrated spells is an interesting aspirational
      target." Acceptance: each spell of the catalogue given its dimensions; the pairwise report generated, its holes
      each a deliberate exclusion or a gap; one medium's shared law (sound heard beyond its place) met by every spell of
      that medium | the owner, 23 December (asks/2026-12-23-design-threads.md)
    Status: open (23 Dec)
    How: the figments' senses (data/rules/figments.kyr, OR-8585) the first shared law; light's level and sound's
      carrying next (OR-8334, OR-8348)
    When: M22-gamma, Game

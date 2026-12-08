# VI. Platform › Rules that compose.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Two rules met coherently: side effects and secondary collisions
  Where two real rules meet, their interaction gives a coherent consequence rather than a silent clash.

  Scenario: Two rules met coherently: a hide takes Barkskin only where it is the better, never both
    Spec: test/small/hide.test.ts
    In: a hide
    Test: takes Barkskin only where Barkskin is the better, never both
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Platform › Rule Generalization vs.
      Special-Case Exceptions: "Side effects and secondary collisions"
    Note: crosses III armour-regions

  @OR-4010 @P3 @direction
  Scenario: The SRD migration's change of unit
    Wanted: The SRD migration's change of unit (the owner's strategy, 18 November: doc/architecture/reviews/srd-spell-
      migration-strategy-2026-11-18.md): from one spell and its proof slice to a typed capability and every spell it
      unlocks; execution grades E0–E3 beside the fidelity census; engine support apart from Westernesse availability (so
      breadth moves no draw); phases A (manifest), B (typed resolution, by an equivalence gate), C (broad E1), D (world
      magic), E (fidelity and product)
    Status: open (29 Nov)
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was SR-03
      (doc/architecture/register-archive.md)
    When: re-heard, 29 Nov

  @OR-7973 @P3 @direction
  Scenario: Settled rules by default, once no module leans on their order
    Wanted: The fixed-point semantics written exactly against the reference interpreter (OR-7781's mismatch for new
      bindings within a pass closed), host and interpreter held equal on many bindings and cycles; forward dependencies
      in ordered modules reported; a settled rule set that is not monotone diagnosed; the reference modules migrated
      one at a time; settled the default only when the order-dependence count is zero or a declared baseline | the
      owner, 7 December (asks/2026-12-07-maturity-path.md, §7)
    Status: open (7 Dec)
    When: M22-beta, Instruments

  Scenario: A game begins with its rules fired once, before anyone acts, as the reference begins a module
    Spec: test/small/rule-fixed-point.test.ts
    In: a watch's rules, to a fixed point
    Test: fires a module's rules as it begins, before anyone acts
    Sources: OR-7975 (the nightly's kyr lint, 7 December: the oracle's 3 tiny worlds differing at the start); the
      fragment corpus beside the reference (`bun scripts/kyr-oracle.ts oracle.jsonl --check`: 0 differ)
    Note: one that says something waits for the first watch (OR-8030)

  @OR-8155 @P3 @direction
  Scenario: Rules classified by what they are
    Wanted: Derived (stratified, monotone views), reactive (once, on a triggering event), constraints (checked at admission,
      before commit), scheduled (at a declared boundary), maintenance (an invariant restored); each with its own
      semantics, and the lint naming a rule whose form fits none (with OR-7973) | the owner, 10 December (asks/2026-12-10-kyr-formal-analysis.md)
    Status: open (10 Dec)

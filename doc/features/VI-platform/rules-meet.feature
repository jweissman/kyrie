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
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Rule Generalization vs.
      Special-Case Exceptions: "Side effects and secondary collisions"
    Note: crosses III armour-regions

  @OR-4010 @P3 @direction
  Scenario: The SRD migration's change of unit
    Wanted: The SRD migration's change of unit (the owner's strategy, 18 November: doc/architecture/reviews/srd-spell (archived: docs-compact-2026-12-28)-
      migration-strategy-2026-11-18.md): from one spell and its proof slice to a typed capability and every spell it
      unlocks; execution grades E0–E3 beside the fidelity census; engine support apart from Westernesse availability (so
      breadth moves no draw); phases A (manifest), B (typed resolution, by an equivalence gate), C (broad E1), D (world
      magic), E (fidelity and product)
    Status: open (29 Nov)
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was SR-03
      (doc/architecture/record.md)
    When: re-heard, 29 Nov

  @OR-7973 @P3 @direction
  Scenario: Settled rules by default, once no module leans on their order
    Wanted: The fixed-point semantics written exactly against the reference interpreter (OR-7781's mismatch for new
      bindings within a pass closed), host and interpreter held equal on many bindings and cycles; forward dependencies
      in ordered modules reported; a settled rule set that is not monotone diagnosed; the reference modules migrated
      one at a time; settled the default only when the order-dependence count is zero or a declared baseline | the
      owner, 7 December (asks/2026-12-07-maturity-path.md (archived: docs-decisions-2026-12-28), §7)
    Status: open (7 Dec)
    When: M22-beta, Instruments

  Scenario: A game begins with its rules fired once, before anyone acts, as the reference begins a module
    Spec: test/small/rule-fixed-point.test.ts
    In: a watch's rules, to a fixed point
    Test: fires a module's rules as it begins, before anyone acts
    Sources: OR-7975 (the nightly's kyr lint, 7 December: the oracle's 3 tiny worlds differing at the start); the
      fragment corpus beside the reference (`bun scripts/kyr-oracle.ts oracle.jsonl --check`: 0 differ)
    Note: one that says something waits for the first watch (OR-8030)

  Scenario: The reference agrees where the company's own step brings on a rule that moves another (OR-12936)
    Spec: test/small/oracle-walks-others-first.test.ts
    In: the reference beside the host
    Test: agrees where the company's own step brings on a rule that moves another
    Status: closed (28 Dec, gate-1228). Neither the host nor the reference was wrong: the check asked after each company
      in the order of the file, and Rook, written before the party, had come up to the yard by the fragment's own rule as
      the party came into the vault. One that no way takes there is asked after again once the others are walked

  @OR-8155 @P3 @direction
  Scenario: Rules classified by what they are
    Wanted: Derived (stratified, monotone views), reactive (once, on a triggering event), constraints (checked at admission,
      before commit), scheduled (at a declared boundary), maintenance (an invariant restored); each with its own
      semantics, and the lint naming a rule whose form fits none (with OR-7973) | the owner, 10 December (asks/2026-12-10-kyr-formal-analysis.md (archived: docs-decisions-2026-12-28))
    Status: open (10 Dec)

  @OR-8666 @P2 @direction
  Scenario: Orsino's migration and the SRD's alignment closed, and their notes out of the engine's data
    Wanted: The catalog carries 1,021 notes, 388 of them about Orsino or the SRD, and fidelity marks on about 1,300
      entries (913 faithful, 373 adapted), many embedded in the object literals the engine reads. Both tracks close
      only when the engine holds the concepts both need (feats as things, OR-8637; conditions and their durations; the
      SRD's character arithmetic, srd-arith2-1215). Meanwhile, a first step: the notes moved out of the data the engine
      reads into the generated audit (the handbooks), so the engine's data is data. Then each closed concept retires
      its notes | the owner and the lead, 15 December
    Status: open (15 Dec)
    When: M22-beta, Instruments

  @OR-7880 @P2 @requirement
  Scenario: The modules that read better settling say `Rules settle.`, one at a time
    Wanted: The fixed point is opt-in (`Rules settle.`, OR-7793) and no module of the corpus says it yet: wanted, each adventure, kit and generated template that reads better settling taken over one at a time, its specs moved where the watch's lag was what they leaned on (wrongboat, Wet Drusilla, the circus, arcology, the Book of Faces' gate, the house that grows, the silent lord, the Pendles, the ring, Gosse, the Hive, Hessel, Hollins, tallow's returning field), until settling can be the default | rules-1208, 8 December
    Status: open (8 Dec)
    When: M22-beta, Instruments

  @OR-13175 @P3 @defect
  Scenario: `Rules settle.` said by one shared file settles the rules of that file alone
    Wanted: The shared rules are made one module, and the flag is that module's (module-made.ts): said in services.kyr for
      the eight rules of its prices, it settled all 124 shared rules of a small world, and whoever warned a company off
      fell on it in the same wait (test/silent-lord-alone, test/silent-lord-turns-alone). Neither check:fast nor
      test:small saw it. Acceptance: said in one shared file, it marks that file's rules and no other's; or it is refused
      there, with its line | disposition-1229, 28 December
    Status: open (28 Dec)
    How: until then a shared rule that must come after another stands in a later file (roles.kyr's named_item)
    When: M22-gamma, Instruments

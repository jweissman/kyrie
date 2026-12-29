# V. Language › Generation and coherent worlds.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Identity, cause, knowledge, change, authority and intent shared across worlds

  @OR-8156 @P3 @direction
  Scenario: Relations declared by their kind of truth
    Wanted: Inertial, derived, event, historical, temporary, epistemic, institutional: a derived relation never asserted, an event
      never left true, a historical fact append-only, a temporary one naming its clock or ending; checked by the lint | the owner, 10 December (asks/2026-12-10-kyr-formal-analysis.md (archived: docs-decisions-2026-12-28))
    Status: open (10 Dec)

  @OR-8157 @P2 @requirement
  Scenario: The corpus's repeated ideas made shared concepts, its private flags deleted
    Wanted: The adventures write the same ideas over and over under private names (10 December: 5,906 relations and
      3,709 rules in 12 MB of adventure source; heard… in 18 adventures, told… 15, asked… 11, paid… and counted… 10,
      letter… and bell… 9, fed… 9, visited/walked/saw… 7–8). A concept census (relations and rules per adventure,
      repeated stems across adventures, a ratchet that only falls); then the top shared concepts as passive patterns,
      testimony first (onto belief.kyr's heardOf and passesTo), then payment and debt, presence and witness, messages
      and tokens, needs: shared relations and general laws, each adventure's private copies rewritten onto them and
      deleted, riding the dialect's glossary. The dividend measured per adventure (install time, heap, rules evaluated a
      turn, before and after); a concept extracted only where it removes a repeated obligation | the owner, 10 December (asks/2026-12-10-passive-patterns.md (archived: docs-decisions-2026-12-28))
    Status: open (10 Dec)

  @OR-8158 @P2 @requirement
  Scenario: Testimony: what is heard, told, asked and named, as one concept on belief.kyr
    Wanted: heard… in 18 adventures, told… 15, asked… 11, spoke…, answered…, named… 7 each: private relations for who has heard
      what. Rewritten onto belief.kyr's heardOf, passesTo, overhearing and claims; each adventure's private copies and their
      rules deleted | the owner, 10 December (asks/2026-12-10-passive-patterns.md (archived: docs-decisions-2026-12-28): "register the rule repetitions")
      Archaeology (21 Dec, C01): a claim kept as a record: who asserted it, when, to whom, on what grounds, with what
      confidence and how it bears on other claims; testimony never collapsed at once into established fact | the
      owner's archaeology, 21 December (asks/2026-12-16-archaeology.md, C01).
    Status: open (10 Dec; 28 Dec, testimony-1229: two situations go by the shared forms, OR-13257 and OR-13258; the
      adventures' own private marks are still to go over, each as it is next worked on)

  @OR-13257 @P2 @requirement
  Scenario: A story told by one person is doubted by another, and borne out later by somebody who had heard neither
    Wanted: One consequential thing told of the village, wrong and in good faith; what tells against it found by going
      somewhere; the teller doubts that first; and a scene of a later day, about something else, answers it. Who has
      heard what, and what they believe after it, is belief.kyr's, with no mark of the story's own | the review of
      28 December (asks/2026-12-28-first-expedition-and-the-second.md), under OR-8158
    How: data/situations/founders-bushel, staged by the village (village.kyrt, silver tithe). Its keeper's word is a claim
      she holds; the trader's bushel and a farm's seed-chest each refute it; a farm woman told of the one carries both to
      her (passesTo, by a phrase of its own: "carries word to")
    Spec: test/small/founders-bushel.test.ts
    In: the founder's bushel
    Test: told short to its keeper, is doubted, and borne out next day by one who had heard nothing of it
    Status: closed (28 Dec, testimony-1229): no relation, flag or rule for who has been told; what she believes goes from
      sure to shaken to let go by the facts she hears. Kept from her, the farms go on paying short
    When: M22-beta, World

  @OR-13258 @P2 @requirement
  Scenario: How a story ended is kept as what is said of it, and by no mark of its own beside that
    Wanted: The heifer in the pound kept six private relations and six rules: a mark for each way it may end, a rule to have
      each said at the inns, a mark that somebody had been told, and one that the pinder had refused. On the shared
      forms, the same story with every word and every end it had | OR-8158, as the second of its two situations
    How: data/situations/pound-heifer as a scene. What is noised abroad of the pound is how it ended (noised); who has been
      told is toldBy; that he will not forgive it is a thing the company knows
    Spec: test/picayunes.test.ts
    In: a picayune
    Test: is told of to somebody of the town as it ended, and not before
    Status: closed (28 Dec, testimony-1229): five of its six relations and its three rules for the telling are gone, with
      its 67 lines of Kyr; the mark left is that it was walked away from. No spec of it changed
    When: M22-beta, World


  @OR-8159 @P2 @requirement
  Scenario: Payment and debt: what is paid, owed, counted and sold, as one concept
    Wanted: paid… in 10 adventures, counted… 10, sold… 6: private latches for a price met or a debt settled. One shared
      relation family (owes, paid, sold) with its laws (a debt defaults, a payment settles it, a sale moves the thing) | the owner, 10 December (asks/2026-12-10-passive-patterns.md (archived: docs-decisions-2026-12-28): "register the rule repetitions")
    Status: open (10 Dec; 11 Dec, belief-1217: owes, a day, called in and paid are shared, test/small/debt-laws; the
      sale and the corpus moved onto them are not)


  @OR-8160 @P2 @requirement
  Scenario: Presence and witness: who was where and saw what, as one concept
    Wanted: visited… and walked… 7–8, saw… 7, crossed… 6, gate… 7: private flags for having been somewhere or seen something.
      One shared presence and witness record (the world's own `sees` and receipts), read by every adventure | the owner, 10 December (asks/2026-12-10-passive-patterns.md (archived: docs-decisions-2026-12-28): "register the rule repetitions")
    Status: open (10 Dec)


  @OR-8161 @P2 @requirement
  Scenario: Messages and tokens: letters, seals and bells as things that carry a claim
    Wanted: letter… 9, bell… 9, seal… 6, book… 7: private relations for a message carried, read, rung or broken. A token as
      a thing carrying a claim (OR-8158's claims), read, delivered or forged by shared acts | the owner, 10 December (asks/2026-12-10-passive-patterns.md (archived: docs-decisions-2026-12-28): "register the rule repetitions")
    Status: open (10 Dec)


  @OR-8162 @P3 @requirement
  Scenario: Needs: fed, rested, sheltered as the shared needs, never an adventure's own
    Wanted: fed… in 9 adventures: private relations for a need met. Onto the shared needs (core.kyr's hunger and rest), deleted | the owner, 10 December (asks/2026-12-10-passive-patterns.md (archived: docs-decisions-2026-12-28): "register the rule repetitions")
    Status: open (10 Dec)


  @OR-8163 @P3 @requirement
  Scenario: Fate and keeping: what became of someone, as one concept
    Wanted: fate… in 10 adventures, kept… 9, dawned… 7: private relations for an ending reached or a vow kept. One shared
      record of what became of whom, which the aftermath and the Annals read | the owner, 10 December (asks/2026-12-10-passive-patterns.md (archived: docs-decisions-2026-12-28): "register the rule repetitions")
    Status: open (10 Dec)


  @OR-8164 @P1 @requirement
  Scenario: The adventures modernized onto belief.kyr
    Wanted: The corpus predates belief.kyr: knowledge, rumour, testimony, doubt and argument are hand-made per adventure. Every
      adventure's knowledge reads and writes through belief.kyr (believes, conviction, refutes, heardOf, passesTo); the
      census counts adventures still on private knowledge relations, a ratchet that only falls | the owner, 10 December (asks/2026-12-10-passive-patterns.md (archived: docs-decisions-2026-12-28): "register the rule repetitions")
    Status: open (10 Dec)

  Scenario: moves a belief by the world: a refuting fact heard shakes it, evidence heard of holds it firmer
    Spec: test/small/belief-laws.test.ts
    In: belief moved by the world
    Test: shakes a claim a degree when a fact against it is heard, once, and the second such telling changes nothing
    Sources: the corpus thread's first laws
      (doc/design/worked-example-2026-12-10-fading-hero.md (archived: docs-prune-2026-12-28), gaps 4 and 5; OR-8164,
      OR-8158): data/rules/belief.kyr's refuted_heard (a refuting fact heard: a degree, once a fact, a reason kept),
      borne_out (evidence heard of: a degree, to the third) and believed_again (one who doubts without a reason); on the
      kernel and belief alone


  Scenario: lets a script say what its people hold true and who is told what, lowered to belief.kyr's own
    Spec: test/small/scene-belief.test.ts
    In: claims and facts in a script's front matter, and testimony in its words
    Test: plays the telling: the children shaken by the refuting fact through belief.kyr's own law
    Sources: the corpus thread (doc/design/worked-example-2026-12-10-fading-hero.md (archived: docs-prune-2026-12-28),
      gaps 2 and 3; OR-8164, OR-8158):
      the dialect's `claims:` (who holds it, how firmly) and `facts:` (what each refutes or bears out), lowered by
      packages/kyr-lang/src/scene-claims.ts; testimony phrases in data/rules/scene.mercy (`you tell {person} that
      {told}`, `you hear {told}`) over belief.kyr's heardOf

  Scenario: keeps a debt as one concept: owed by a day, called in once past, lifted once paid, said in a script's words
    Spec: test/small/debt-laws.test.ts
    In: a debt, owed by a day, called in, and paid
    Test: calls a debt in once its day is past and still owed, and lifts it once paid
    Sources: the corpus thread (doc/design/worked-example-2026-12-10-fading-hero.md (archived: docs-prune-2026-12-28),
      gap 6; OR-8159): dominion.kyr's
      owes with dueBy, debt_called and debt_settled over people's inDebtTo; scene.mercy's owedYou, youOwe, paysYou and youPay,
      a count said in words to twenty

  @OR-8187 @P2 @requirement
  Scenario: One semantic model under every Kyr fragment
    Wanted: Kyr is written in six forms that lower separately: World Kyr (.kyr), effect strings (KyrEffect.ohm: spells,
      items, hazards), the catalog's typed effects (Orsino's translation), Mercy (perks, phrases), the scene dialect and
      Deem's templates (.kyrt). Each lowered into one semantic model (an act: who may, what it needs, what it changes,
      at what cost, with what it tells), so that a spell, an item's use, a perk, a scene's choice and a world action are
      the same kind of thing, checked by one lint and read by one oracle (OR-8154). First slice: effect strings and
      typed effects lowered into the act model World Kyr already has, so a field spell and a fight's spell share it;
      the formal analysis's relation kinds (OR-8156) and rule kinds (OR-8155) on the same model | the owner,
      10 December (asks/2026-12-10-casters.md (archived: docs-decisions-2026-12-28); asks/2026-12-10-kyr-formal-analysis.md (archived: docs-decisions-2026-12-28))
    Status: open (10 Dec)
    When: M22-beta, Instruments

  @OR-8351 @P2 @requirement
  Scenario: The combination algebras loaded: one line form, one Deem table, one lint
    Wanted: The owner's A + B = C rules (Cartesia's sixteen domains and the general list, 46,750 lines) kept as text
      under data/generation/algebra/, one file a domain, compiled to a Deem table answering combine, parents, depth,
      neighbours and roots by stable ids; a lint that every result is reachable from the roots and no concept is named
      two ways. The occupations algebra (356 rules, 288 concepts) first. Acceptance: the table built for occupations; a
      fragment spec of combine, parents and depth; the lint in check:fast | the owner, 12 December
      (asks/2026-12-12-combination-algebra.md (archived: docs-decisions-2026-12-28);
      doc/design/combination-algebra-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M23, Instruments

  @OR-8353 @P3 @requirement
  Scenario: The alchemy workbench: bin/kyrie algebra combine, tree, near, census and bench
    Wanted: A tool over the algebras: two concepts combined with the result, its depth and how it was made (a rule, by
      kind, or a candidate); a concept's lineages to the roots and its neighbours; a census by domain; an interactive
      bench where a candidate is kept or rejected, the kept written to the algebra's file as a rule. Acceptance: a
      candidate kept at the bench is a rule the next combine answers | the owner, 12 December
      (asks/2026-12-12-combination-algebra.md (archived: docs-decisions-2026-12-28);
      doc/design/combination-algebra-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M23, Instruments

  @OR-8354 @P3 @direction
  Scenario: Open-ended combination: by rule, by kind, or a candidate
    Wanted: Where no rule combines two concepts, their kinds' small algebra answers, else a candidate composed by Deem's
      templates (a name, a kind, its parents) shown as a proposal and never put in play unreviewed. Acceptance: every
      pair of the occupation roots answered, each saying how | the owner, 12 December
      (asks/2026-12-12-combination-algebra.md (archived: docs-decisions-2026-12-28);
      doc/design/combination-algebra-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M24, Instruments

  @OR-11701 @P3 @requirement
  Scenario: Every relation, query and discovery declared is read by something
    Wanted: About sixty relations, twenty-one queries and nineteen discoveries are declared and read by nothing. Some may be an author's next step; none is deleted unread | a count of the corpus's names by use, 25 December (the lead)
    Status: open (25 Dec)
    When: M22-beta, Instruments

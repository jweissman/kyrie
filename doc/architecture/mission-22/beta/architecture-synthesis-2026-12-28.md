# Kyrie's architecture, synthesised (28 December)

**The owner, 28 December:** "Please keep analyzing a little bit. Maybe try to synthesize all the architecture
documents" ([asks/2026-12-21-gamma-ground.md](asks/2026-12-21-gamma-ground.md)).

**Read for it:**
- every document in doc/architecture (the registers and generated files aside) and its reviews;
- the mission-22 and beta notes, and the owner's architecture asks of 14 to 28 December;
- the 89 design notes in doc/design, and kyr-lang's own design notes.

Three readers each took a cluster and checked its load-bearing claims against the code. The lead checked again the
claims the extraction gate rests on. Where a claim was not checked, it says so.

## 1. What is built

The 20 November review's target architecture is, in substance, what stands today. It runs in six stages:

1. **Source.** Deem tables and templates, Kyr, scenes and Mercy are parsed, bound (the symbol table and declaration
   identity) and lowered into a conformed module. SemanticRecords (seven kinds: route, promise, occasion, situation,
   staging, expansion, riddle) are kept beside what each declaration became.
2. **Runtime.** One Campaign over an immutable, stamped World, with the creature store, the history and the watch
   loop. Operators are grounded on demand, catalogs are per installation, and the setting comes in through ports.
3. **The command.** `PlaySession.command` is the one public lifecycle (OR-9503). It yields one CommandResult with a
   structured delta (OR-9505), typed consequences and lineage. Narration is durable.
4. **The player frame.** One PlayerFrame per revision. The question is asked from the session's focus, and the menu
   tree folds its marks from its leaves.
5. **The clients.** The page, the terminal and the runners draw frames and decide nothing.
6. **The instruments,** across all of these: the registers and feature files, the quality and world gates, health,
   and the ratchets.

**The layers hold mechanically:**
- 0 wrong-way edges and 0 cycles (scripts/layers.ts);
- kyr-lang is extracted and imports nothing of the app;
- Canon sits behind ports, its counts at 0.

## 2. Where the directions point

Read together, the owner's directions describe an engine that has become a setting-free story machine:

1. **One transition.** A world act, an ability's effect and a command are one inspectable transition, from its
   requirements to its changes and continuations. An effect can write any fact, and identity is held apart from form.
   A module adds verbs, budgets and capabilities as installed vocabulary.
2. **Semantic objects that live at run time,** not only as records for tools:
   - a situation that scopes what may be done, with its exits, refusal and failure;
   - an engagement nested in it;
   - a standing commitment, with an owner, a clock, a policy and a lifecycle;
   - the story layer: thread, beat, shape and saga.

   Each keeps its causal history, so that "why" can be asked of it.
3. **Generation as typed values.**
   - A Deem template is called from Kyr and returns a checked declaration.
   - Generators emit values, never text that is parsed again.
   - Chains of feature, keeper and hook run the same at assembly and at play.
   - Everything is staged lazily and keyed by identity.
4. **Assembly by constraint.** A place tree for containment alone, with the other relations beside it. Canonical pins
   are solved into generated geography; there is a middle scale inside the hex, and offstage processes catch up
   honestly.
5. **Speculation as a service:** forecasts and simulated balance on branches kept apart.
6. **An authoring surface:**
   - the script dialect, with its five kinds and glossary;
   - flow endings and rolled tables in scenes;
   - specs living with their adventure;
   - a studio that goes from a trace to its source line.

## 3. The finding: the two programmes meet in one object

Beta's maturity programme and gamma's story programme have been planned apart. The first aims to make the spine true:
the command result complete, no meaning read from words, a public lifecycle. The second aims to make the world
generative: decomposition, story shapes, sagas.

They meet at one place. **The semantic records are the story layer's missing runtime objects.**
- `Promise`, `Situation` and `Staging` already exist as records that link source, participants and history.
- `Stage … of … at` already plays a lifted picayune to its end (story-shapes-findings.md).
- A `Situation` still "lowers to nothing the runtime runs: no interpreter, no scheduler"
  (packages/kyr-lang/src/situations.ts).

**Three things missing are one thing:**
- **a thread:** what persists through a story;
- **a standing commitment:** the owner called it "the most important investment" (campaign-structure assessment,
  9 December);
- **a situation that scopes play:** programme §3 of the seven.

Each is a stateful object with roles, a lifecycle and a history, which the runtime keeps and the command's result
changes. A saga is a commitment of the world. An institution's intent, a foe's plan and a retainer's orders are
commitments. A thread is a commitment carried across beats.

The recommendation is to build **one runtime undertaking**, lifted from the existing records rather than designed
anew:
- it is declared in Kyr;
- it is staged by `Stage`;
- it holds role bindings, including conditions and defaults;
- it has phases;
- its history is the command lineage filtered by participant (already proved in the story-shapes prototype).

That one object retires the largest share of the directions' gaps (section 4, B). It is also the extraction gate's
"one real scenario": the oubliette authored whole through it (OR-10218) would prove the lifecycle and the story layer
at once.

## 4. The gaps, ranked by what each blocks

### A. The spine: beta's maturity, and the extraction gate

The gate, as AGENTS.md states it, has three conditions. None is met today; each was checked by the lead:

1. **The command result complete. Not met.**
   - A command's words are settled before its delta exists: `ToldNames.act` at src/campaign/campaign.ts:351, the
     delta at :366.
   - The result is amended after it is written (`heard`, `tell`, `named` in src/campaign/command-result.ts:62–74),
     from three callers.
   - OR-10210 (a fight told from the delta) and OR-10216 (words alone are not an act) are wanted.
2. **The engine's reads of meaning from words near zero. Not met.**
   - 30 semantic reads remain (ratchets.json), down from 82.
   - The census reads only src/presentation, narrative, frame and ui (test/small/engine-word-reads.test.ts). The
     runtime's own reads in src/campaign and src/rules are not counted, so "near zero" cannot yet be read.
3. **A public lifecycle exercised by one real scenario. Not met.**
   - 164 player-layer files import the campaign directly. The 26 December review counted about 138, so the coupling
     has grown.
   - No contract suites run without Westernesse.
   - OR-10218 is wanted.

Also standing from the 20 November review:
- **Source still rewritten before it is parsed:** a module's shadowing rewrites its text by pattern
  (src/campaign/module-shadow.ts), against the compiler being the one authority.
- **Saves carrying compiled declarations,** not facts alone.

### B. The story layer and generation: gamma's critical path

In order of what each blocks:

1. **Keyed choice everywhere (OR-10361).** A new library entry moves every world, because the assembler makes one
   draw over all the scenarios that fit. It is small, and every other move waits on it.
2. **Generation that emits text.**
   - 74 of src/world's 122 files write Kyr text that is parsed again (`.kyrt`, ModuleSource.filled).
   - There is no typed call from Kyr into Deem.
   - This holds back the start (4.9 s against 1 s, 4.3 s of it drawing and composing the country), the living
     hex's hooks at play, lazy staging and the civilizational scale.
3. **Attachment by element kind.**
   - A lake is a land-cover cell, and a place's kind is read from its name (one of OR-9547's families).
   - About forty bespoke region choosers stand where one `spawns` or `attach` generator would serve.
4. **The runtime undertaking** (section 3). It covers:
   - roles that bind conditions, with defaults and pronouns;
   - a situation's scope;
   - threads and commitments.
5. **Beats.** Staging a beat when it is reached, `after` and `when` on a staging, list roles, and a stake the compiler
   can check against the deltas. The last reconciles declared beats with inferred facets.
6. **Effects that cannot write the world.** Effect targets are combatants, `it` and `here` alone. The transition IR
   (packages/kyr-lang/src/transition.ts) runs beside the present systems, not instead of them. This blocks
   transformations, perks as rule changes, combat as authored rules and a second rules domain.
7. **The place tree, one level deep.** It blocks the living hex's two tiers and the five kinds' places, and it keeps
   traversal confused with reachability (OR-7610).
8. **The script dialect, half made.** Two of 687 scenes end in a flow arrow, there is no `roll` and no table form, and
   no Faces or Matters. There are 1,064 `.kyr` files to 687 `.scene`.
9. **Speculation kept private** (`Campaign.fork`). It blocks balancing by simulation and companion policy.

**Held under compactification, so blocking nothing in beta:**
- the civilizational assembly (relational pins, the settlement matrix, the biome census);
- concept algebras.

## 5. Contradictions to settle

**Between directions, or with AGENTS.md:**
1. **Generated text against generated values.** OR-408's medallion ruling ("generators emit silver, not text parsed
   again") against the `.kyrt` mechanism compactification relies on.
   - Proposed: `.kyrt` is bronze, and the gap is its typed lowering. Keep the form and replace the re-parse.
2. **A second IR.** DIRECTION's "no competing IR" against transition.ts beside the present systems.
   - Proposed: the transition IR is gamma's, adopted where the undertaking needs it, never kept as a parallel
     interpreter.
3. **Declared beats against inferred facets.** Story shapes let authors tag beats; the facets ruling forbids
   indicators declared by authors.
   - Proposed: a beat's tag is a request the compiler checks against the deltas, never a mark shown to the player.
4. **One hex against an immense world.** Compactification against the civilizational atlas, Tethys's endless
   episodes and the infinite hexcrawl.
   - Proposed: the lazy frontier serves both. Pins are deferred until a map is earned, and that is said in the
     atlas's commission.
5. **"No campaign.json"** (the adventures-bind note) against AGENTS.md and the manifest-driven assembly.
   - Proposed: retire the note's line. The manifest is the installation.
6. **Five resources in the Atlas's five colours** against "the Atlas colours strictly mean an opportunity in the
   current scene".
   - The reference-game ruling already says the economy is "not a replacement for the Atlas's meanings". The
     five-colour note should say so.
7. **AGENTS.md's compactification bullets still list "the lenses at act II",** amended away by the bullets after
   them. Fix the text.

**In the beta programme:**
1. **Three statements of the extraction gate:**
   - 24 December: four rows closed;
   - 26 December: five conditions;
   - AGENTS.md: three conditions. It drops "contract suites without Westernesse", which is the condition that would
     make the 164 imports visible.

   AGENTS.md also points to platform-separation.md for the order, and that note stops on 5 December.
2. **Package names.** AGENTS.md says `kyrie-runtime` and `kyrie-player`. The owner's 18 December ask says
   `kyr-interpreter`, `kyr-runtime`, `kyr-player` and `kyr-rules`. The interpreter is in practice inside kyr-lang
   (`KyrInterpreter`), never ruled.
3. **Packages first or last.** The owner wants packages for cheaper, co-located tests (18 and 21 December). The
   reviews say extract last. The test-monolith note's middle way (test/runtime and test/player first) was never ruled
   or done. OR-10369 (kyr-lang as its own stream) is that middle way, for the one package already out.
4. **Performance as the exit's bar.** health.md scores exit 3 pass or fail against the targets, against the 18
   December ruling that they are a direction.
5. **r5's scope.** r5.md excludes new surface. The 28 December retro asks for about half of r5 aimed at feel
   (conversation, combat with teeth). One of them must give way.

**In the documents** (each a small correction):
- verification.md: a thirty-second push lane with sentinels (it is ten seconds, with none); it invites any builder to
  run the nightly; it calls the whole suite the deploy gate (the deploy waits on the push lane).
- pages.md: deploys "on every push" (it is after CI succeeds).
- scripts/layers.ts's header comment disagrees with its code on the handbook and the frame.
- haystack.md calls itself "the single control plane"; AGENTS.md never names it.
- gamma-expressive-capability.md counts four semantic forms (there are seven).
- engine-focus.md says "not yet built" (it is); maturity-status says a leak is pinned failing (none is);
  language-gates.md says OR-5201 alone (closed, now OR-9547).
- health.md's headline (3 of 7) and its readings (4 of 7) count differently.

## 6. Decisions for the owner

1. **The undertaking** (section 3): one runtime object for thread, commitment and a situation's scope, lifted from the
   semantic records, as gamma's first language work and the gate's one real scenario. Or keep them apart.
2. **The extraction gate, stated once:** the three conditions, or the five of 26 December. And whether contract
   suites (test/runtime, test/player) may be cut before the gate, for the test cost the owner wants to cut.
3. **The package roster:** kyr-interpreter retired into kyr-lang? kyr-rules wanted, and in beta or gamma?
4. **The word-read census widened** to src/campaign and src/rules before "near zero" is declared. The lead recommends
   yes.
5. **The installed domain** (Kyr as the ontology's authority, conditions first; dormant since 4 December): gamma's,
   or retired?
6. **r5's scope:** gamma's ground alone, or half of it on feel.
7. **kyr-lang as its own stream** (OR-10369): an exception to the one-builder ruling.

r5's five rulings stand beside these (r5.md).

## 7. The documents themselves

**Fold into doc/dev/architecture.md, then archive:**
- the old map's invariants and "where a change belongs" (doc/architecture/README.md);
- the domain model's canonical table, with its paths corrected (domain-model.md).

**Move into doc/dev/workflow.md, corrected:** verification.md, registers.md and pages.md.

**Archive as superseded,** each by its completion or by later reviews:
- performance.md (October);
- ratchet-migration-review.md, defects-by-cause-2026-11-25.md;
- reviews/arch-insights.md and reviews/opportunity-architecture-2026-11-19.md;
- canon-ports.md, engine-focus.md, maturity-order, tracks.md, closure-r4.md and exit-path.md;
- the two ply notes, language-path, presenter-graph and design-people-in-kyr.md;
- the alpha and early-beta briefs and the overtaken spikes, read body by body first (the readers judged these by title
  and date).

**Keep, and correct:**
- platform-separation.md, amended to carry the current gate, or AGENTS.md pointed at the 26 December ask;
- exit.md and health.json, regenerated (they still read 21 December);
- quantity.md, without its frozen 24 November table;
- orsino-semantics.md, with its command fixed.

## Not checked

- Whether the told-identity, told-places, offered-equals-cold and boundary-coexist specs pass (no specs were run).
- Review findings G and J of 20 November.
- Whether compiled operators are frozen.
- The fantasy domain's coupling inside the runtime: AGENTS.md says the core→fantasy edges "stay visible", but no
  instrument separates them.
- The declared-horizon fragment harness (OR-407).
- The longer design notes (perks, peoples, the economy) beyond their headings and a search for mechanisms.

# Gamma's preparatory pass, done in beta (OR-9509)

The owner, 21 December (asks/2026-12-16-gamma-prep.md): nightlies green, the full housecleaning and reorganization,
`data` as `setting` and `scenario`, the authoring surface restored, a massive pruning and decomposition of the prose,
and performance serving the inner loop first, then headroom. This page is the lead's reading and order.

## What was measured (21 December, main at 5ee8ac435)

- **The corpus is mostly provinces.** Of 1,055,191 counted words (scripts/corpus-words.ts), the 59 authored adventures
  installed as provinces of every world's first country (Countries.provinces) hold 780,586 (74%). The rest is 274,605:
  the circus 72,853, generation 64,329, situations, kits, openings.
  - The largest are book-of-faces (157,605), gosses-company (65,136), quittance (57,984), parliament-of-books (45,597) and
    the-grand-tour (35,866).
- **Few are entered.** The world gate's five-expedition lives, led by the first town, enter between 4 and 9 of the 59
  ("10. Authored adventures the five-expedition lives enter"). Every life installs all of them, as it should. The start
  and the heap pay for each (memory-heap census, 1 December: about 6 MB a module installed), which is the engine's
  cost to cut.
- **The two counts of words disagree, and both are partial.**
  - corpus-words counts quoted strings in data/**/*.kyr{,t}: 1,055,191.
  - The world gate's `words` counts prose and dialogue lines (CorpusWorks): 1,165,193.
  - corpus-words counts none of the scene scripts. data/**/*.scene is 687 files and about 793,000 raw words, syntax
    included. Read by the lead's regex (speech, told lines and choice labels, brackets and effects stripped), about
    436,000 of those words are ones a player reads. The largest are book-of-faces 38,203, quittance 26,503 and
    liberty-of-the-ice 21,846. So the corpus is nearer 1.5 million than 1.06 against the half-million budget, and the
    provinces' share is larger still.

## The reading (corrected by the owner the same evening)

The lead's first reading had the default setting install only the adventures that work. **The owner: "The whole
point is to install all the adventures, not to kick them out arbitrarily."** Every adventure stays installed in the
first country. Withdrawn. So:

1. **One count of the corpus.** It includes the scene scripts' prose and speech. The world gate's `words` and
   corpus-words become the same number: a reading made sound, with why.
2. **A ledger per scenario:** its words, whether a led life enters it, its open rows, its friction and its last cold
   play. It says where pruning pays: which stories are bloated, and which are reached and still dull.
3. **Pruning edits within each story.** Empty words go: the axe, at most three sentences a turn, no compound clauses.
   What a story does well is decomposed into situations and kits that generation can place, the story kept whole and
   installed. The largest go first (book-of-faces, gosses-company, quittance, parliament-of-books, the-grand-tour).
4. **The cost of installing everything is the engine's to cut,** never the content's: lazy take-up (OR-9363), placements
   held to their day, module heap. It is part of the inner loop's performance.
5. **The move to `setting/` and `scenario/`** (OR-8329; data-layout.md's order: a path alias in BundleSource.resolve,
   then folder by folder). An adventure's own specs move with it (OR-9510).
6. **The authoring surface restored:** one scenario written start to end in the scene script alone, installed by a
   campaign, played headlessly. It proves that the boundaries bought expressiveness.

## The test monolith (OR-9510; the owner, the same evening)

The owner: isolate, lower and cheapen tests to their layer without making them vacuous; prune full-world tests back
to very few, journey-oriented ones; give kyr-runtime and kyr-player clear test targets; colocate adventure-specific
tests with their adventure.

Measured from test/timings.json on 21 December:
- 2,416 timed spec files, 668 minutes kept in all;
- the 739 over ten seconds carry 626 of those minutes (94%);
- the hundred slowest carry 297 minutes (44%);
- 700 spec files start a whole world (ratchets.json: world-starters).

Breaking it apart:
- **Test targets by package.** packages/kyr-lang has its own tests already. kyrie-runtime and kyrie-player each get a
  test folder and a runner target that imports nothing above its layer, held by the import lint.
- **Adventure specs colocated with the adventure.** A scenario's folder holds its specs, which move with it in OR-8329.
- **A census of world-starting specs by what each proves.** A spec that proves a rule or a projection is lowered to a
  Kyr fragment or a page object (AGENTS.md: pay only for the semantics under test). One that proves a journey joins a
  few journey walks, each taking many checkpoints in one world. The world-starters ratchet falls with every one.
- **The order:** the hundred slowest first, which buy back half the suite's time.

## Order and owners

1. **Main's nightly green.**
   - Browser specs: landed (defects15-1221).
   - Quality: OR-9440, the defects helper.
   - The world gate's five reds: the variation helper, after loop2.
   - The long descents: OR-8921.
2. **The inner loop:** OR-9508, the maturity helper after typed-1221.
3. **The test monolith:** OR-9510, the hundred slowest first. It serves the inner loop and CI's minutes as much as
   any engine change.
4. **One count and the ledger:** steps 1 and 2 above, by the lead and the variation helper.
5. **Pruning within the largest stories:** OR-9211.
6. **The move:** OR-8329, each adventure's specs with it.
7. **The authoring proof.**

# Gamma's preparatory pass, done in beta (OR-9509)

The owner, 21 December (asks/2026-12-21-gamma-prep.md): nightlies green, the full housecleaning and reorganization,
`data` as `setting` and `scenario`, the authoring surface restored, a massive pruning and decomposition of the prose,
and performance serving the inner loop first, then headroom. This page is the lead's reading and order.

## What was measured (21 December, main at 5ee8ac435)

- **The corpus is mostly provinces.** Of 1,055,191 counted words (scripts/corpus-words.ts), the 59 authored adventures
  installed as provinces of every world's first country (Countries.provinces) hold 780,586 (74%). The rest is 274,605:
  the circus 72,853, generation 64,329, situations, kits, openings.
  - The largest are book-of-faces (157,605), gosses-company (65,136), quittance (57,984), parliament-of-books (45,597) and
    the-grand-tour (35,866).
- **Few are entered.** The world gate's five-expedition lives, led by the first town, enter between 4 and 9 of the 59
  ("10. Authored adventures the five-expedition lives enter"). Every life installs all of them. The start and the heap
  pay for each (memory-heap census, 1 December: about 6 MB a module installed).
- **The two counts of words disagree, and both are partial.**
  - corpus-words counts quoted strings in data/**/*.kyr{,t}: 1,055,191.
  - The world gate's `words` counts prose and dialogue lines (CorpusWorks): 1,165,193.
  - corpus-words counts none of the scene scripts. data/**/*.scene is 687 files and about 793,000 raw words, syntax
    included. Read by the lead's regex (speech, told lines and choice labels, brackets and effects stripped), about
    436,000 of those words are ones a player reads. The largest are book-of-faces 38,203, quittance 26,503 and
    liberty-of-the-ice 21,846. So the corpus is nearer 1.5 million than 1.06 against the half-million budget, and the
    provinces' share is larger still.

## The reading

The setting/scenario split, the pruning and the inner loop are one change seen three ways.
- **A setting** is the global campaign: rules, catalogs, the reference game's town, woods and deep, generation's tables.
- **A scenario** is a story: an adventure, an opening, a going-on.
- **A campaign** installs a setting and the scenarios it chooses.
- **Today every world installs every scenario** as a province. That is why the corpus, the start and the heap are what
  they are, and why compactification's "one place" is contradicted by 59 provinces a life never sees.

Pruning by decomposition, not deletion (AGENTS.md), then reads:
1. **One count of the corpus** that includes the scene scripts' prose and speech, and the world gate's `words` and
   corpus-words made the same number (a reading made sound, said why).
2. **A ledger per scenario:** its words, whether a led life enters it, its open rows, its friction, and its last cold
   play. That says which adventures "aren't working", by evidence, not taste.
3. **The default setting installs the scenarios that work.**
   - The rest stay whole in `scenario/`, each reachable by a door the player can reach (no hidden switches: a campaign
     of its own on the front page, as the 63 campaign files already are).
   - What a story does well is decomposed into situations and kits that the setting's generation can place in the hex.
   - The installed corpus falls under the half-million budget without one word deleted. The start and heap fall with
     it, which is the inner loop's and the player's headroom.
4. **The move to `setting/` and `scenario/`** (OR-8329; data-layout.md's order: a path alias in BundleSource.resolve,
   then folder by folder) follows the ledger, so that no file moves twice.
5. **The authoring surface restored:** one scenario written start to end in the scene script alone, installed by a
   campaign, played headlessly. It is the proof that the boundaries bought expressiveness.

## Order and owners

1. **Main's nightly green.**
   - Browser specs: landed (defects15-1221).
   - Quality: OR-9440, the defects helper.
   - The world gate's five reds: the variation helper, after loop2.
   - The long descents: OR-8921.
2. **The inner loop:** OR-9508, the maturity helper after typed-1221.
3. **One count and the ledger:** steps 1 and 2 above, by the lead and the variation helper.
4. **The default setting's scenarios chosen from the ledger:** a direction-level call, made by the lead on its evidence
   and written down.
5. **The move:** OR-8329.
6. **The decomposition of the largest stories:** OR-9211.
7. **The authoring proof.**

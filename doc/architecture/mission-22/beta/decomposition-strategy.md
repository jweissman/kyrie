# Decomposing the adventures: a de-risked strategy (28 December)

**The owner's ask:** "a big prelude to gamma needs to be decomposing the existing adventures into repeated situations".
**The standing rules:**
- prune by decomposing, never by deleting (AGENTS.md);
- every adventure stays installed (asks/2026-12-21-gamma-prep.md);
- the corpus budget of half a million words (OR-9211, OR-10360).

The design this lands on already exists: the owner's pattern language for story shapes
([direction-2026-11-28-story-shapes.md](../../../design/direction-2026-11-28-story-shapes.md)). It names five units:
- **thread:** what persists through a story;
- **beat:** an act's dramatic function;
- **situation:** a staged trouble with roles;
- **shape:** a grammar of beats over threads;
- **saga:** shapes bound to the world, filled from a library.

## What the corpus is (measured on main, 28 December)

**The corpus** (`bun scripts/corpus-words.ts --areas`): 1,581,891 words against a budget of 500,000.

| Kind | Words | Share |
|---|---|---|
| Adventures (24 works) | 1,082,705 | 84% |
| Goings-on (the circus) | 72,762 | 6% |
| Situations (4 counted) | 68,404 | 5% |
| Generation | 63,747 | 5% |

**The largest adventures:**
- Book of Faces, 203,669;
- Gosse's Company, 86,006;
- Quittance, 83,581;
- the Grand Tour, 54,715;
- Low Water, 51,996.

**The adventures are talk.** By a structural count over each adventure's .kyr and .scene files:
- Topics and asks: Book of Faces 537, Quittance 343, Gosse's Company 293, Low Water 222, the Parliament of Books 264.
- Places: tens to a hundred and more each.
- Rules: many, mostly state bookkeeping.
- Authored fights and trades: almost none.

**The prose is unique.**
- Of about 1,006,000 words in sentences, **1.6%** are repeated verbatim anywhere in the adventures.
- Of the repeats, the commonest are titles, "she looks at you." and gear lines.
- Structure repeats a great deal; words almost never do.

**The prose runs long.**
- Of 27,135 quoted passages, 4,662 (17%) run past three sentences.
- The words past the third sentence are 175,609, **23%** of the quoted prose.
- The owner's prose rulings (the axe; at most three sentences a turn) bear on much of that. Some passages are book pages
  or notes, which those rulings do not govern.

**Structure that repeats.** An example: Book of Faces' aftermath is a set of combinatorial "news" rules, one per
person per state the story left them in (Marrick named, unsaid or unknown; Hobb came, gave or stayed away). The
pattern, "a person's news by the state the story left them in", recurs across adventures. Its prose does not.

## What this means

1. **Decomposition shrinks structure, not words.** Re-expressing an adventure as situations, threads and beats removes
   rules, guards, private flags and hand-written presences; OR-8582's census counts them. It removes very few words,
   because the words are not repeated.
2. **The budget as stated cannot be met by decomposing.** Taking the adventures from 1.08 million to the roughly
   300,000 that a half-million total leaves them means losing about 70% of authored prose. That is deletion, which the
   rules forbid.
   - Credible reductions:
     - the axe, about 20–25%;
     - expository talk regenerated from facts, perhaps 10–20% more. This is OR-8358, "talk as a query of the world":
       rumour, directions and lore said from what the world holds, in the voice tables' words.
   - Together that is about 1.08 million → **650,000–750,000** for the adventures.
3. **So the budget needs the owner's ruling before gamma** (OR-10360). Three options:
   - **a) Keep 500,000 as the total.** This forces deletion; not recommended.
   - **b) Tier it:** 500,000 for what every life meets (the setting, the reference game, generation), and a per-work
     budget for each adventure, say 30,000 after the axe. 24 × 30,000 = 720,000. The biggest works are split or cut
     editorially: Book of Faces at 204,000 is a book, not an adventure.
   - **c) Words per reachable hour of play** in place of a total. It rewards density and punishes text no led life
     reaches.

   **The lead recommends b, with c reported beside it.**

## The strategy

### Phase 0, the instruments (before any adventure is touched; about two days)

1. **Pins into properties for the adventures' own specs.** The Ash's count digests, the adventure pins and the kept
   traces assert exact labels and transcripts. A decomposed adventure must keep its route and outcomes, not its
   wording. Rewrite each adventure's spec as properties:
   - its entries reachable;
   - its threads resolved;
   - its ending reached by its own route;
   - no gold round, no told breach.
   Without this, every adventure touched moves dozens of pins (Finding 5 of the 28 December retro).
2. **A per-adventure ledger, generated nightly:**
   - words;
   - words past three sentences;
   - topics, rules and private flags;
   - hand-written guards;
   - situations instanced from the library, against set pieces of its own;
   - reachable from the reference hex (OR-8125);
   - words per reachable hour.
   corpus-ledger.md is the start of it.
3. **The situation census:** each adventure's set pieces classed against the library's kinds:
   - the existing 20 situations (toll, den, debt-due, trial, silent-bell, stranded, caught-below…);
   - the 6 kits.
   It says which kinds recur and which set pieces are truly unique. Run it by a reading agent per adventure, with the
   classes reconciled by the lead; it is content work, so it parallelizes.

### Phase 1, one pilot, end to end

**The Lull** (34,153 words; already placed in the hex by its way, OR-9542; mid-sized; talk-led) as the pilot:
1. Name its threads and beats.
2. Instance the library's situations where its set pieces fit them.
3. Keep its unique set pieces and its voice as bound text: a situation's roles filled with its own people and
   lines.
4. Apply the axe to passages past three sentences, with a teleplay or radio listen before and after (the listening
   finds what counting does not).
5. Turn expository talk into facts the voice tables say.

**Accepted when:**
- its property spec passes before and after;
- a cold player can still finish it;
- its words, flags and declarations are measured both sides;
- the friction it hit is filed: every place the language could not say what the adventure needed (OR-10363 is the
  first).

The pilot's numbers set the per-work budget and the recipe.

### Phase 2, the library grows from what recurs

- Each kind the census found in three or more adventures becomes a library situation. Each lands with its roles, the
  beats it serves and Deem variation tables, proved by a Tiny fragment.
- **First candidates:**
  - "a person's news by the state the story left them in" (Book of Faces' aftermath);
  - the toll and the barred way;
  - the debt;
  - the den;
  - the trial;
  - talk that teaches the way somewhere.
- The library is what gamma authors against: "am I designing a story, or new rows for an existing shape?"

### Phase 3, the adventures re-expressed, in parallel

- Authoring agents, one adventure each, work to the pilot's recipe. Content parallelizes where engine work does not,
  once Phase 0's properties hold.
- **Order:** smallest and most reachable first. Book of Faces is last, and split, since at 204,000 words it is a book.
- Each adventure lands alone, with its ledger line before and after and its property spec green on a full-lane branch
  run.

## The risks, and what holds each

| Risk | Held by |
|---|---|
| The voice is lost in templating | Unique prose stays as bound text, never generated; a listening pass before and after each; the owner reads one pilot |
| Every change moves dozens of pins | Phase 0's properties first; cost of change read as a number |
| The language cannot say what an adventure needs | The pilot's friction filed as rows, and the language work ranked by how many adventures each gap blocks |
| A decomposed adventure no led life reaches | OR-8125's placement; "reachable from the hex" in the ledger |
| Placement reshuffles other worlds | OR-10361 (draws keyed by stable identity) mended before Phase 2 |
| The budget is met by deletion | The owner's ruling on OR-10360 first; reductions only by the axe, regeneration of exposition and decomposition |

## Decisions for the owner

1. The budget: a, b or c above. The lead recommends b.
2. The pilot: the Lull, or another the owner would rather see first.
3. Whether Book of Faces is split into a book and an adventure, or cut editorially.

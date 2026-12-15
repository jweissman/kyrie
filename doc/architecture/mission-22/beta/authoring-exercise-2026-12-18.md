# The authoring exercise of r4 §18, first run (18 December)

r4 §18: "Experience something. Identify its source. Make an ordinary creative improvement. Validate it. Replay it.
Examine the consequences." Run by the lead on the reference game's first town, its cost and clarity measured.

## The improvement

The herb-dealer of the old woods (Finnan in s0's taproom; data/generation/town/woods.kyrt, the woods every town draws)
says a boar "has had two dogs this year". Now the company can ask whose dogs they were (the dealer's own, and their
grudge), and, read right (an insight check), where the boar lies up: its runs become known, and the hidden way through
the holly to the wallow opens. A question with a reason to be offered, a check, a revelation, a change in the world.

## What it cost

| | |
|---|---|
| Native changes | none |
| Kyr | 15 lines in one template: a fact, a grounding assert added to the advice already told, one Topic, one Action |
| Forms used | `Entity … fact`, `Topic … when knows(…) once`, `Action` with `Speaker`, `Resolve check(actor, insight, dc_fair)`, `On success`, `Result`/`Otherwise`; the passage already `hidden until` the runs are known |
| Validated by | a fragment spec on RegionWoods (test/small/woods-dogs; the content and its spec kept on branch author-1218, not landed: a new topic in the reference town waits on the four rows, OR-8098): 2–7 s a run |
| Time, edit to a passing check | 4 minutes and five runs, by someone who knows the harness |

## Where it caught (each a papercut an author meets before any content)

1. `bin/kyrie lint data/generation/town/woods.kyrt` reads the template as legacy JSON and fails on its first `#`: the
   author's lint cannot take a template (OR-8707).
2. `bin/kyrie lint --help` prints no help: it begins the whole lint, over two minutes (OR-8708).
3. Replaying the reference world (`bin/kyrie play --world s0`) takes 25 s to reach its start in a fresh worktree, and
   prints no rows there: too slow and too blind for the loop. The fragment was the way, but it is a TypeScript spec.
4. In the fragment: the fixture's sky has fair weather already (a second is a duplicate state); initial knowledge
   must be of an established fact (the diagnostic says so clearly); a talk opens before its topics are offered; what
   was said is the journey's `page`, not `seen()` (what was perceived). Each costs a run.

## What it says for gamma

The language carries an ordinary enrichment without the platform: the authored structure (a grounded question, a
check, a knowledge-gated way) is the work, and it composes with what was already there. The cost is in the loop around
it: no template lint, a slow replay of the real place, and a fragment harness only a programmer can write. kyr-cli's
warm session (OR-8697), a warm verification process (OR-8705) and the inner loop's floor (OR-8706) are where that cost
falls; a template's fragment, asked by its file and played by labels without TypeScript, is the smallest useful step.

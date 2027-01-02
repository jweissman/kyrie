# The Long Way Out (Yewfold): friction

## Intent
A yew maze on Coldharbour Down, planted along the line a shepherd walked the Levy of Dun Rì out of the fog, sixty-one years ago. The village walks it each Lammas and calls fifty-three names. This year, after dark, something answers the Crier's question. The answer is a trooper of the Duke of Harle's horse (the Duke is Thrume's), hidden and fed by a child until he died, and left off the roll because he was the enemy. A Harle bridegroom is in the village, and the Lady wants the maze made a lawn. No ledgers: the drama is two people who each hold half of one name.

## What works
- Two halves of a truth: Mabyn knows "Wystan", Piers knows "Aldenmoor". The player carries each to the other.
- The hedger's nightly goodnight explains why the voice spoke now. It is given to the player in three mouths (Tamsin, Wystan, Mabyn's silence).
- Four endings by state, with three "also when" lines. Lawn and "Here" are real failures, not dead ends.
- Deadline is felt: the voice answers only after dark, so day one's night is spent waiting.

## Incomplete or weak
- The player can reach the climax without ever speaking to Wystan. The talk is optional colour.
- The climax is a single choice with long told prose. It would be better as beats at each stone.
- No check-based play (no persuasion or stealth). The Lady is turned by talk alone.
- Not registered in countries.json, as I was told not to edit global registries. It plays via its standalone campaign only. Its facts are local, not world events in imbar/events.kyr.
- No Deem variation: nothing here is drawn. I judged the fixed cast better than filler.
- Browser preview was not run. Human play: none.

## Verification
lint clean, names free, 9 specs pass (each of four endings, an early refusal), reach 10/21 topics (greedy, ends at e_lawn), voice repeats: five small ones, left.

## Authoring difficulties
- A scene `[if you know x]` needs a declared Discovery; the error named the phrase, but a typo there looked like a missing glossary.
- Passage labels come from the destination's name; I found them only by playing.
- Passing an "also when" ending through a walk proves the words were told, not that they read well.

## Proposals
- `bin/kyrie new` could emit a walks.json with every ending stubbed.
- A `--labels` listing of every offered label along a walk for spec-writing.

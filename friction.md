# The Late Thunder: friction

## Creative intent
A wonder adventure (the corpus had none): a bolt struck an oak above Brattle eleven years ago and its thunder never came. The sound walks down the Long Field a yard a day and reaches the green on the third evening; the light still stands in the oak with a girl, Bease Mirelow, held in it mid-laugh. Odiot's line is the thesis: a flash and its thunder are one remark in two halves, and the light lets go only when the sound is received. The thunder turns out to be one word, "Coming!", the reply to her mother's nightly call. Gert stopped calling because she believes the call killed her daughter.

Three ways to put a sound to rest, each a different moral shape: smother it (Evert's wool: the village is safe, the girl is held for ever), take it in (Hawin's bell: the deaf ringer hears once; the Ash wants the bell unless Maugh is told what is in it), answer it (Gert calls "Tea's on"). Doing nothing lets it break on the village, which frees the girl at a cost. Evert's wool is the default if the company does nothing by the third noon, so the harmless-looking route is the sad one.

## What works
- The default is a real ending, not a fail state; four others are earned by talk (Drice, Odiot, Hawin, Evert, Maugh, Gert).
- Two routes to Gert: Drice beside you (no roll), or your own hour in the front with a hard persuasion roll. Wax in one ear lowers the dc.
- Evert's change of heart reads what the company has actually told him and whether someone has promised to answer; his wall can also be pulled down by hand (and he remembers).
- Bease is a Person who appears on the green after any release, so the world goes on with her in it.

## Verification
- `bin/kyrie verify latethunder`: compiled clean; names free; 12 journey tests pass (every ending, both routes to Gert, bell kept/taken, wall default, wall pulled, Evert stood down, refusal of Hawin before the laugh is heard).
- `reach` alone ends at the wool; the other four endings are covered by journeys, not by exploration.
- Preview built (the page compiled and served); I could not look at the painted page, so the scene readings are unseen.
- No human play recorded.

## Not satisfying yet / incomplete
- One-liner prose repeats are deliberate refrains ("Coming", "the edge of the green"); the voice report still counts them.
- The oak could do more: there is nothing to do there but look. The cap that "has finished falling" is told, not given.
- Maugh is a one-note foil; the Ash/Dun Rì link is told in the endings only, not written to canon.
- Items: the wax is the only gear; no use for a bell-lining, rope or a second listener.
- Companions are never named: the adventure has no preset party, per the owner's ruling.
- Timing: the ring/call window runs from 15:00 to 18:00 on day 3; talk takes no time, so a player who plans can nearly always make it. The dread is in the first two days, not the last hour.

## Authoring difficulties
1. `Initially Assert state(...)` inside a Thing is refused; the first State is the default. Said nowhere in the guide I read.
2. An Ending's epilogue and an Observe both naming the same fact appear told twice; I made the Thing's own state text minimal.
3. Time jumps in Journey (`=day 3 16:00`) ran the rule only because the wall condition was already decided; a rule that moves a Thing needs its blocking state considered. Cost me a failing run to see that my own wall blocked my own front.
4. A moving presence (a front that crosses rooms) has no construct: I used a Thing moved by a rule with Retract/Assert `at`.
5. A reply that completes a half-sentence (the call and the answer) is two rules and two actions; a "Promise" or paired-utterance form would have helped.
6. `Rule … once says` is heard everywhere; I wanted it anchored to the mill. Endings are flagged the same way by lint ("heard everywhere") though they are meant to be.

## Proposed Kyr/Deem improvements
- A `Presence`/`Front` construct: a thing that advances through named places on a schedule, with a per-place line.
- A check that a Rule's blocker cannot deadlock a Thing the same module moves.
- Wonder as a first-class aspect on the page (the trail page says violet is not built); this adventure leans on it.
- Deem: a table of "held" phenomena (a held sound, a held light, a held breath) for generated hamlets would make this a kit.

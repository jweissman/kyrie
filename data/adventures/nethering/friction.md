# The Parting Figure: friction

## Intent
A dance as a conversation. Four figures, one partner each, so a player cannot meet everyone: Jory, Bram and Miss Gillow each
hold one piece of the unspoken last figure (step, tune, words); the Caller, dead eleven days, does not know it; the day's
living people (Ruth, Linnet, Cobbledick, Wethers) decide who is held and who is let go. STORY.md is the fiction as first written.
It is not a second Skirl: nobody withheld the figure out of pride; the one who "never said it" could not say her son's name.

## What works
- Scarcity of partners makes the night a choice rather than a checklist (journeys: whole_full, whole_kept, unsent, stranger).
- Endings are composed from facts the player set: Joss is *kept* if Ruth was never reached; Ferrand goes alone if Cobbledick never came; Jory stays if Agnes was never told. The world keeps it (`befell(nethering_sent|kept|dragged)`, `parting_written`).
- Six endings reached by explicit specs (specs/reel.kyr); the dawn path needs no dance at all.

## Incomplete / honest
- Not played by a human. Passing specs show the branches reach their endings, not that the prose lands. Read aloud, the Ladder and Hey pages are thinner than the Sleeve and the Parting.
- Not registered in data/adventures/countries.json (a global registry I was told not to touch); it plays by its campaign only. Integration needs a placement entry (side, terrain, rumour).
- No Deem variation. I wanted the unnamed fourteenth drowned dancer drawn per seed; I judged the cost (a die readable in guards but not in talk words) too high for a sketch.
- Hetty's "weak" Parting (parted_halting) and Wethers' choice are lightly written. Ruth/Joss/Linnet resolves only through the Ladder watch or two topics; Linnet's night talk is short.
- A bridge from the Highnether road to the larger world (the Bards' Hall, the Cauldron's "gives back the dead") is only Wethers.
- Day one before moonrise is mostly conversation; the only clock pressure is the night.

## Authoring difficulties
- Talk SCENE needs "with <person>"; a figure with choices and no person must be a SITUATION with a `[when …]` on every choice. Learned by error.
- Speakers must be in front-matter `cast:`; they then receive "they say" without an explicit `(says Name)`, because the cast carries no pronouns.
- Guarded lines inside a choice's answer are refused, and in endings must come after unguarded ones, so codas cannot precede a closing paragraph.
- A semicolon in a `facts:` text is read as a claim; `flags:` needs a glossary, so relations were declared in Kyr.
- Rules asserted `befell` after an ending fires never run, so the dawn event asserts it directly.
- Per-file `scene lint` cannot see facts declared in another file.

## Proposed Kyr/Deem improvements
- Pronouns in `cast:`. A "figure" / round form: a state thing whose pages are written once with its guard.
- Allow guarded lines in answers (or a `[when]` block).
- Endings that can read Rules' consequences in the same tick.
- A Deem table that can feed guarded pages, so a drawn row can change a talk.

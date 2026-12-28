# What the Bear Left: friction

## Intent
A cheese cave, a bear and a woman who has lost her nose. The question is who is to be believed about what a thing is: the old affineuse's knuckle, the boy's nose, the bear's refusals. Three clues point the same way, each by a different sense. The bear leaves Sourlow's wheels alone, Tam smells them bitter, and the rind is pink. The player is given many ways to the same truth, and different ways of living with it. The unpaid tenant of a cave is the quiet idea. Imelda Quist's mention of it comes back, once the player has fed the bear, in the line she says at the door.

## What works
- Eight endings turn on four facts the player decides: the bear (fed, driven, shot, left), the cub, the Sourlow wheels (open, quiet, or neglected to a bad Tasting) and whether Affery names Tam.
- Persuasion against Dair is hard until you have looked in his byre. A Deem die picks one of three causes for the taint. The player can only learn which by looking, and the three byre sights differ. I wrote nothing of it in a talk, because a talk cannot read a die.
- The deadline is felt: the clock closes the book at noon on day 3, and the bear takes more each night.

## What is thin or incomplete
- The Tasting is told as an ending, not played. It deserved a scene.
- The die changes only what is seen in the byre. The ending does not say which cause it was.
- Killing the bear is one check. There is no fight and no hurt. A failed shot can be repeated for nothing but time.
- Joss Marrick only wants the bounty. He has no turn of his own.
- Day-two and day-three raid observations (upper_gaps2/3) are written but never met by a walk. The byre variants (two of three) and the den (seen before the shot) are met only by luck of the die.
- Reach is greedy and found 1 of 6 acts; the specs cover every ending by hand. Passing specs are not the same as having enjoyed it. No human has played it.
- Persuasion seeds are brittle: a walk's dice move when any step is added. The named walk repeats an optional step ("?") to absorb a failed roll.

## Authoring difficulties
- A scene that mixes `>` topics with a `*` choice drops every `>` topic without warning (lint said nothing, only an "untaught" warning on the facts). I split the scene.
- A talk topic takes no skill check; only `*` choices do, and each needs Kyr conditions (`knows(party, x)`) where `>` takes phrases (`you know x`). The two syntaxes have different rules for the same idea.
- Ending order matters and `over` did not do what I wanted. I used plain file order and kept the most specific first.
- A difficulty name has one number across the module: "pride 14" and "pride 15" collided.
- Skills named in a check are not listed anywhere I could find (survival and ranged did not bind). I grepped the rules.

## Proposed improvements
- Lint a scene that drops topics because of a mixed `*` choice.
- A way to see which skills a check can name.
- Let a talk's text read a die, or let an Ending say "which it was" from a measure.
- A scene form for a staged Tasting (a scored public event the player can attend).

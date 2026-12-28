# Lot Forty-One: friction

## Intent
A sale as a clock: Lot 6 (a dead joiner's tools) at eleven, Lot 41 (the cellar) at three. Under the cellar floor sits Tuck, a giant fostered by a human house, who has held up a cracked beam for nineteen days because he was told to "till I fetch the carpenter". The knot is that nobody can let go. The answer is small and literal: be the carpenter, with the carpenter's own adze, which he knows by its ring. Ties to Thrume: Gurda is a Shoulder Hall giantess come down after the mountain turned over; the black-wool/young-ones' house custom is only echoed.

## What works
- The opening beat (a hand the size of a door bidding "One" from the window) and the vent conversation with Tuck.
- A chain that needs every link: Rue's "cat" -> vent -> Dilys's key -> Tuck's message -> Gurda's salt -> money for Lot 41 or the cheap chest; Wennie, her father's tools and the post.
- Several ways at each knot: Lot 6 by paying 30, by splitting the dealers' ring (the signal Mr. Spick answers is drawn per world from three), or from Mrs. Nutting afterwards for 60; Lot 41 by Gurda's bid, by Mr. Whistler withdrawing it, by persuading Mrs. Nutting, or by leaving it to her.
- Five endings from (Tuck freed or not) x (who holds Lot 41). Each has a spec walk.

## Incomplete / weak
- Not played by a human. Pass/fail only; nobody has judged pacing. Expect talk to feel cheap: only acts cost time, so the clock only matters if the player acts.
- Never offered by reach or by a spec: Mrs. Nutting's persuasion (dice), buying the chest from her for 60, "Ask Gurda to wait", Gurda's ties to the 'Empty Seat' witness (not written). The ring-split walk depends on the seed's draw (the tell is the left ear at seed lotforty).
- The failure of 'Watch Mr. Spick' (insight, easy) can eat the window for Lot 6 for a company with no insight; the clerk's hour also teaches the tell as a fallback.
- Lot 6 and Lot 41 are the only lots with agency; the other thirty-nine are patter. Tuck's commentary on lots 12 and 19 is the only echo. The parlour's lot-state lines did not show in play.
- Tuck, once freed, leaves the story in a sentence; no scene of Tuck seeing Gurda's face, only a garden tableau. Whistler's withdrawal scene is told in one paragraph.
- After the cellar door is opened the kitchen still says it is nailed shut in one description.
- The hatch's "OPEN" state text and Wennie's tools remaining in the company's pack after she uses them are untidy.
- Browser preview built and served (HTTP 200); I did not look at the pages.

## Authoring difficulties
- Scaffold and the CLI do not run on a fresh checkout until `data/generation/formulas.generated.json` exists (gitignored, made by a script that itself imports the file); I seeded it with {} then ran `bun scripts/generation-formulas.ts --write`.
- Two syntaxes for choices (`>` and `*`) with checks only in the second, and mixing them on one page fails with an unhelpful "guarded line is told whatever holds".
- `holding` takes a Kind, not an Item; `tools` as an Item name failed with "Invalid argument". A state may not share a name with a person (gurda).
- A draw-dependent act label (nose, ear, cough) needs three acts and three observations; a label with a parameter would be a quarter of the code.
- Spec seeds make checks deterministic but unreadable: a walk through a failed check has to retry blind.

## Proposed Kyr/Deem improvements
- A first-class sale/clock-lot construct: a Thing with timed states and "unsold goes to X".
- An act label that can read a measure ("Tap {tell}").
- `bin/kyrie play` printing the clock hour next to the watch.
- A scaffold step that bootstraps the generated formulas file.

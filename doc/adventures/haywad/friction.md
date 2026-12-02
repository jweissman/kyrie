# A Whale on Skelder Moor — friction

## Creative intent
A wonder with a clock and no villain. A drift-whale has lain "dead" on Skelder Moor for eleven years with a village built on
her; she is about to stand up. Four people want four things (to tether her, to keep her down, to preach her, to be forgiven by
her) and each is partly right. The new ideas: the blue lamps of the village burn the breath leaking from her wound; the
ropewalker's answer is a rope made to let go (a breaking-splice); the sieve of her baleen has strained twelve years of sky,
including a letter that never arrived. Not a ledger, a debt or an inheritance. Lore ties: Skerry Quay as a sea-town of the coast,
sky-whaling, the marches' moors. Story in story.md.

## What works (as far as automation can say)
- 11 journey tests: all seven endings reached by played or lightly-asserted routes (First Light, The View from the Back, Moored,
  Ten Feet Up, She Rose Crooked, The Long Fall, Fat Winters); the cellar door refused until Hesper names it; the letter given;
  Moult's breaking-splice; Marit reopening taps shut against her.
- verify: compiled clean, tests 11/0, reach 10/10 rooms. Preview serves (HTTP 200); I did not see the page.
- Deem: `(1d3)` picks the wind (east, north, west) told in the rising's last lines. Thin variation.
- Strongest moments, by reading: laying a hand on the hide; Moult taking off his boots; Ledbetter's confession; Hesper taking the
  hat off the peg.

## Incomplete or thin
- No human has played it. "Satisfying" is a claim of the writing, not of play.
- No kept traces (`traces 0 of 0`); the journeys live in test/haywad.test.ts. Two endings tests assert a relation (`maritAgrees`) instead of playing it.
- Not registered in countries.json (shared registry; I did not touch it). Proposed entry: id `haywad`, province, bundle
  `haywad/placed.json`, entry `road`, marker `otty`, terrain moor/hills, name "the Skelder country", rumour: "'North of here,' says
  {keeper}, 'there's a village on a hill with a ribcage. They say the lamps burn blue.'". placed.json is written, never played in a world.
- The Marit-persuasion check, the bell ring and the chapel lesson were not played in any journey (bell/isbister untested).
- The heart quickening is told only by the Row's signs and chapters; Otty's glass count (9, 14, 22) is not stated in numbers.
- The sieve gives exactly two items; Deem does not vary it. The adventure is mostly authored.
- Ending epilogues for "aboard" and "long_fall" do not mention who else is aboard; the Blowhole and chapel riding with her is told only in fates.
- Moult can be told "she is alive" only after Otty's hand-on route; a company that only talks to Hesper has no route to him.

## Authoring difficulties
- `Grave` is legal on Action/Topic, not Change; slashing the bladder had to become an Action. The load error ("The Grave is finished…") was clear.
- `site == throat` in Requires gives "site is no number its query is given". There is no readable way to say "this action only in room X" except `at(actor, room)` and dropping the site parameter.
- Place names collide globally (the Throat, the Wound, the Swallow were taken); I renamed rooms the page shows, so dialogue says Throat and the map says Sieve.
- Journey phases assume a position; I needed `>place` steps to keep phases composable. A named-state `start at` helper would help.
- Ending lint advises anchoring every ending's text; it applies to every adventure and could be quieted for endings.
- A rule that moves a person to follow the company (Ledbetter, Marit) is hand-written each time; `Follows` would help.

## Proposed Kyr/Deem improvements
- `Change` accepting `Grave`; actions accepting a room instead of a `site` binding.
- A heartbeat/pulse primitive: a measure that a clock steps through stages, with signs by stage.
- Deem variation of an item found in a sieve-like container (a table drawn at install).

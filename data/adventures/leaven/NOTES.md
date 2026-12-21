# The Mild Intention: notes

A crossing of Ullamar's dry bed by land-sloop, with a sourdough Mother to carry, a pilot going deaf and a hungry pirate.
Story: doc/adventures/leaven/story.md (archived: docs-prune-2026-12-28). Friction and verification:
doc/adventures/leaven/friction.md.

A province of the first country (data/adventures/countries.json: south, the Ullamar country), integrated 1 December. Specs: its own, in specs/ (Kyr Spec declarations, walks in specs/walks.json, run by test/adventures.test.ts: `KYRIE_ADVENTURE=leaven bun test test/adventures.test.ts`); its placement in a drawn world, test/leaven-placed.test.ts.

Seeds the tests rely on, by what the Deem roll draws for the thin crust (thin1, thin2, thin3): journey 1,3,2; c 1,3,1; k 3,1,1; d 2,3,2 (no bad leg).

Written as scene scripts (*.scene: doc/design/direction-2026-12-01-authoring.md (archived: docs-prune-2026-12-28),
OR-5632), raised from its Kyr by scripts/scene-raise.ts on 1 December; `bin/kyrie scene lower data/adventures/leaven`
prints the Kyr they lower to, and their seams.

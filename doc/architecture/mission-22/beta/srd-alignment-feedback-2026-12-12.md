# Feedback for the SRD alignment's author (12 December)

For the author of branch `codex/2026-12-09-srd-alignment` (nine commits, 9 December), and for whoever takes its next
slice. The plan (doc/architecture/mission-22/beta/srd-alignment-plan-2026-12-09.md) is sound and was adopted. What
landed, what did not and why, and how the next slice should be shaped so that it lands whole.

## What landed (batch7, 12 December)

**Part A, the instruments**, rebuilt by the sprint builder as three clean commits:
- the plan;
- the creature ledger (all 440 SRD monsters);
- the feat extraction (110 core feats beside 26 Mercy perks and 10 Orsino traits);
- the spell migration surface, selectable through Deem.

They change no behaviour, and the fidelity spec holds them. Along the way the speech census was found reading the new
Deem templates' quoted keys as speech; that was fixed, and three ratchets fell.

## What did not land, and why

**Part B, the behaviour** (the arithmetic, the spell levels, the creatures conformed, the creatures generated through
Deem, the Deepworks floors), each for a reason the next slice can avoid:

1. **It was not gated.** On the branch as pushed, check:fast passed but test:small failed 18 specs. Every slice runs
   `bun run check:fast` and `bun run test:small` before it is pushed (AGENTS.md, "Inner loop").
2. **The changes were tangled.** One commit added generated tables and a later one deleted them; behaviour changes
   sat between instrument commits. It had to be rebuilt by hand. Each commit is one change, and generated outputs are
   never committed: they are listed in scripts/generated-outputs.json and written by bootstrap-artifacts.sh.
3. **Each behaviour change moves every fight, and the fallout was left behind.** The arithmetic alone (ability
   modifiers rounding down, the warrior's d10, the ranger's d8) broke 12 small specs and 70 in CI:
   - fixtures whose combatants no longer fit;
   - a first-level mage left with a median of 3 hit points, one in five with 2 or fewer;
   - the first hour reckoned mortal against Orsino's rats, whose bite is not the SRD's.

   The SRD-accurate change is right (AGENTS.md: SRD-accurate changes land without a per-case ruling), but it lands
   with its consequences answered: balance fixed in data, fixtures given honest numbers, and claims kept or said why
   not.
4. **The spell levels left the authored parties invalid** ("choose 2 level-2 spells, not 1", eleven specs) and named
   Light twice in the mage's line ("Every mage knows Light and Light too").
5. **Conforming every SRD creature put 93 uncurated kinds in the encyclopedia.** Breadth in the source does not by
   itself put breadth in the world (the plan's own stopping rule). A creature reaches the book when it is met.

## How to shape the next slice

- **One behaviour change a slice,** with its fallout answered in the same branch, gated locally, then one dispatched
  CI run (`gh workflow run CI --ref <branch>`) watched to green.
- **The world gate read before and after** (`gh workflow run Nightly --ref <branch> -f only=quantity`), compared band
  by band. No band widened; a balance consequence fixed in data.
- **The order now in progress** (the sprint builder's B1, parked at a clean point on srd-b-1224):
  1. the arithmetic, with the SRD rat (1d3−4) and the mage's Constitution placement;
  2. each converted breed re-derived exactly;
  3. the spell levels, with the parties' picks re-fitted;
  4. the creature bodies, curated into the book as met;
  5. the Deepworks floors.

  A new slice starts from B1's handover list, not from the old branch.
- **The conditions next to it** (doc/design/conditions-2026-12-12.md): Orsino's prone, paralyzed and deafened diverge
  from the SRD. Prone means no actions, which is why the SRD wolf came over without its trip. That is a good next
  slice once the arithmetic lands.

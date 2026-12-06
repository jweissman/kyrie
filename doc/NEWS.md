# Where the work stands

*The latest news of the work, kept by the lead at each landing batch until it is generated (OR-7949): the mission, the
sprint, and the large initiatives, each in a few lines. `scripts/support status` prints it with the burn-down counted
from the tree. What is true of the product is [STATUS.md](STATUS.md); what is ruled is
[design/DIRECTION.md](design/DIRECTION.md).*

**As of 7 December 2026.**

## The mission: M22 beta

Readiness is now read per gate (`scripts/support health`): M22-beta's exit at 3 of 7 conditions, the language track's
Gate 0 met. The site is one channel, main at its root. The owner's governing question is unchanged: would a player
willingly make a fifth expedition? Their last verdict of play is 2 of 10; their latest plays found the opening
dull, the radio teleplays unlistenable, and the guidance wandering.

## What landed, 4 to 7 December

About 45 commits on main, naming some thirty rows.
- **Play:** the contested opening, the oubliette, drawn for new lives (OR-7750), with its allies led by gold and
  Morrow a warrior again (OR-7728, 7729, 7763); two acts that lied mended (a yield told twice, a fight told won with
  no blow, OR-7769); the gold one thread at a time and on through the adit (OR-7700, 7767); the first country and
  town named in Common (OR-7704); the calling names in the emblems' sepia, things saying their use (OR-7708, 7709);
  the home: Finnan's loft bought, its shelf, a companion waiting, the walk home told by what the trip met (OR-7713,
  7792); every told line drawn at every width (OR-7795, 7797).
- **The world and its books:** the encyclopedia on dark glass, wonders by kind, weapons by base, the Locatah a people
  (OR-7782..7787); the world map earned only by a real map, the Spectrum drawing its own (OR-7813, 7814).
- **Instruments:** generated files out of git, one ratchet ledger, a merge driver for the feature catalogue,
  self-bootstrapping worktrees (#91, OR-7845, 7780); the module phases (#92) and the delta evaluator measured on real
  workloads (#93: it replaces none of the caches; the cost is in rule wakes, projection and the frame); the start's
  stages attributed and a kept country at 1.97 s (OR-7711, 7774); `Rules settle.` as an opt-in fixed point, with three
  real rule bugs mended under the default (OR-7793); readiness by gate; the teleplay script and Westernesse Radio
  (OR-7724); 22 of 59 adventures raised into scene scripts with every stable id kept (OR-7875).
- **The record:** the asks kept one to a file (doc/architecture/mission-22/beta/asks), 66 rows filed from the
  owner's notes on 6 December and 18 more on 7 December (OR-7935..7952); the mission folders folded.

## Waiting, not landed

- **hex-1210** (the world map off, aims kept in the hex, heal and rest marked with a cross and a moon): parked. With
  the map off, an origin's errand across the hex is held but unreachable, and the gold stops on the green (13
  walks). It waits on OR-7900, the reasons brought inside the hex.
- **town-1210** (the antler tavern, the fading hero, the Wizard of the Wicks): its new lines break the dialogue prose
  rules; a rewrite of lines, not of rules.
- **pulp-1211**, carrying **open-1210** (the opening orchestrated: three matches against DC 25, the whisper, talk,
  recruitment and a fight by acts 4 to 9; Morrow speaking his own threat; the spoken share 17% to 48%): three page
  defects found on its contact sheet (the chandler's line in a prison, gold on a hopeless strike, a line cut at 390).

## Next, when builders resume

1. OR-7900: the reasons across the hex brought inside it, so the map can go off (and hex-1210 land).
2. The three waiting branches mended and landed.
3. The owner's directions of 6 and 7 December: the story in the options, one resting scene, combat's energy,
   victory points, build as role, nobles' retinues, and the world written by procgen (doc/architecture/mission-22/beta/asks).

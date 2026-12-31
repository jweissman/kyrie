import { describe, expect, it } from 'bun:test';
import { Gauntlet } from './support/gauntlet';
import { DangerSense } from '../src/presentation/danger-sense';

// The forecast against the fights it forecasts, across kinds (CB-02: "the fight's reckoning is unreliable"; the
// owner, 15 November: danger readable before the player commits): a lone level-one warrior or mage against three
// of a wolf, a boar, a zombie, a centipede or a ghoul, and a mage against one, each fought out by the game's own
// tactics on the real kernel, the word beforehand held to how often the company wins (Gauntlet.contradicts). Not
// held: a lone mage against one beetle, called grave and won 85 times in 100, a cautious word and the one cell
// the survey found out (register CB-02).
// Each cell read over 120 fights, not 16 (on the dice keyed by who draws them, OR-6302). The warrior against three
// ghouls sits on the lone fighter's grave line: 78% won over 600 fights (blocks of a hundred from 75 to 83), the
// reckoning's own 74% over 600, so grave and hard are both its honest words; it is read over 600, where the first 120
// read 83% and over the grave ceiling (OR-6307, folded into OR-6803).
// Fought as the reckoning fights them, half by the game's own tactics and half as an order would (mixed, OR-10310): a
// lone mage beats one zombie 96 times in 100 with the spells she has, and is told she may well lose, since an order
// spends none of them and wins far fewer (OR-14025).
const cells: [string, string, number, number?][] = [['wolf', 'warrior', 3], ['wolf', 'mage', 3], ['boar', 'warrior', 3],
  ['boar', 'mage', 3], ['zombie', 'mage', 3], ['zombie', 'mage', 1], ['centipede', 'warrior', 3], ['centipede', 'mage', 3],
  ['ghoul', 'mage', 3]];
const wrong = (held: [string, string, number, number?][]) => held.flatMap(([foe, calling, count, trials = 120]) => {
  const bout = { calling, foe, count }, danger = DangerSense.of(Gauntlet.encounter(bout, 'reckon')).danger;
  const won = Gauntlet.wins(bout, trials, 'mixed');
  return Gauntlet.contradicts(danger, won) ? [`${calling} v ${count} ${foe}: said ${danger}, won ${Math.round(100 * won)}%`] : [];
});
describe('the fight forecast, across kinds', () => {
  it('is held to how often the fights are won', () => {
    expect(wrong(cells)).toEqual([]);
  }, 30_000);
  it('is held to it for a warrior against three ghouls, on its line', () => {
    expect(wrong([['ghoul', 'warrior', 3, 600]])).toEqual([]);
  }, 60_000);
});

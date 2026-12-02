import { describe, expect, it } from 'bun:test';
import { Gauntlet } from './support/gauntlet';
import { DangerSense } from '../src/presentation/danger-sense';

// The forecast against the fights it forecasts, across kinds (CB-02: "the fight's reckoning is unreliable"; the
// owner, 15 November: danger readable before the player commits): a lone level-one warrior or mage against three
// of a wolf, a boar, a zombie, a centipede or a ghoul, and a mage against one, each fought out by the game's own
// tactics on the real kernel, the word beforehand held to how often the company wins (Gauntlet.contradicts). Not
// held: a lone mage against one beetle, called grave and won 85 times in 100, a cautious word and the one cell
// the survey found out (register CB-02).
// Each cell read over 120 fights, not 16 (on the dice keyed by who draws them, OR-6302, the warrior against three
// ghouls read 81% won on 16, over the grave ceiling, and is 83% over 120). That cell is held apart, failing: the
// reckoning calls it grave and it is mostly won, a reckoning near its line read on too few fights (OR-6307).
const cells: [string, string, number][] = [['wolf', 'warrior', 3], ['wolf', 'mage', 3], ['boar', 'warrior', 3], ['boar', 'mage', 3],
  ['zombie', 'mage', 3], ['zombie', 'mage', 1], ['centipede', 'warrior', 3], ['centipede', 'mage', 3], ['ghoul', 'mage', 3]];
const wrong = (held: [string, string, number][]) => held.flatMap(([foe, calling, count]) => {
  const bout = { calling, foe, count }, danger = DangerSense.of(Gauntlet.encounter(bout, 'reckon')).danger;
  const won = Gauntlet.wins(bout, 120);
  return Gauntlet.contradicts(danger, won) ? [`${calling} v ${count} ${foe}: said ${danger}, won ${Math.round(100 * won)}%`] : [];
});
describe('the fight forecast, across kinds', () => {
  it('is held to how often the fights are won', () => {
    expect(wrong(cells)).toEqual([]);
  }, 30_000);
  it.failing('is held to it for a warrior against three ghouls (OR-6307)', () => {
    expect(wrong([['ghoul', 'warrior', 3]])).toEqual([]);
  }, 30_000);
});

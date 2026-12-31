import { describe, expect, it } from 'bun:test';
import { GoldRounds, type Life } from './support/gold-rounds';
import { HonestPlayer } from './support/honest-player';
import { LedWatch } from './support/led-watch';

// The corpus entered (OR-8125, the census's third count beside test/small/adventure-census's): whether a life followed
// by the page's leads alone is drawn into an adventure of the hex within a hundred and twenty moves of open ground
// (Toward), gone into, a place of its own stood in, not its way in alone. The first hour is the barrow's, and the town
// leads on from the first homecoming.
// Eight heroes on s0 and s4 are held to it by the night's led lives (test/led-lives), which are walked already for what
// they meet. Two are walked here that those are not: a commoner, who takes no calling, and a hero of the third country
// the corpus is counted on. (Till 31 December, twelve: on each of the three a warrior, a thief, a mage and a commoner.)
// Each is held to the gold's contract on its way too (GoldWatch). On s4 the commoner was in by move 63 and on s7 the
// thief by move 34 (31 December).
const lives: Life[] = [{ seed: 's4', standing: 'commoner', calling: '' }, { seed: 's7', standing: 'hero', calling: 'thief' }];
describe('the corpus entered by lives that nobody else walks', () => {
  for (const life of lives) {
    it(`a ${life.standing}${life.calling && ` ${life.calling}`} on ${life.seed} is in an adventure within 120 moves`, async () => {
      const { host, life: name } = await GoldRounds.begun(life);
      const { broken, toward: t } = await new LedWatch(new HonestPlayer(host.played!)).entered();
      const far = `${name}: ${t.step} at move ${t.since}, ${t.fell ? 'fell' : 'last'} at ${t.at}, move ${t.moves}`;
      console.log(far);
      expect({ inside: !!t.inside, broken }, far).toEqual({ inside: true, broken: [] });
    }, 600000);
  }
});

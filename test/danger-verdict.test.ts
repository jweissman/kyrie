import { afterEach, describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { DangerSense } from '../src/presentation/danger-sense';
import { Keepers } from '../src/process/keepers';
import { EntityIndex } from 'kyr-lang';
import { GoldRounds } from './support/gold-rounds';
import { HonestPlayer } from './support/honest-player';

// Whether a fight is beyond the company, by as few fights as settle it (DangerSense.beyond, OR-145 (b)), is what the
// whole reckoning says of it (grave or deadly): the same fights, keyed alike, stopped only where the rest could not
// move the odds across the line. Asked first of each band, before any reckoning of it is kept, then reckoned whole.
describe('a fight beyond the company', () => {
  it('is said by the fewest fights as by the whole reckoning, band by band', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'a1', '--origin', 'order', '--as',
      'human/mage/Ilse']));
    const c = journey.session.campaign, w = c.world;
    const bands = EntityIndex.of(c.module.entities).typed('group').map(e => e.id)
      .filter(id => w.one('at', id)).slice(0, 8);
    expect(bands.length).toBeGreaterThan(3);
    const said = bands.map(id => [DangerSense.beyond(c, id), DangerSense.reckon(c, id)?.danger]);
    expect(said.every(([beyond, danger]) => beyond === DangerSense.grave.has(danger as never) || danger === undefined))
      .toBe(true);
    expect(said.some(([beyond]) => beyond)).toBe(true);
  }, 240000);
});

// Whether a fight asks before it is begun, by the fewest fights that settle it (DangerSense.asks, OR-10391), held to
// the whole reckoning of the same band at every asking of a walk that goes down into the barrow (s0's life 13): the
// robbers, the stair's spirits and the recess's dead, met whole, hurt and with a hand more (test/small/forecast-asks
// holds the rest). Read in passing: the whole is reckoned beside each answer, and changes nothing it is asked of.
// And whether the one who plays would fall in it (fells, OR-13221), the same way.
const { asks, fells } = DangerSense;
afterEach(() => { Object.assign(DangerSense, { asks, fells }); });
describe('a fight asked of on the way down', () => {
  it('is said as the whole reckoning says it, band by band', async () => {
    const said: { band: string; asked: boolean; whole: boolean }[] = [], bands = new Set<string>();
    const fallen: boolean[][] = [];
    DangerSense.fells = (campaign, group) => {
      const falls = fells.call(DangerSense, campaign, group);
      fallen.push([falls, !!DangerSense.there(campaign, group)?.mortal]);
      return falls;
    };
    DangerSense.asks = (campaign, group) => {
      const asked = asks.call(DangerSense, campaign, group), r = DangerSense.there(campaign, group);
      said.push({ band: group, asked, whole: !!r && (DangerSense.grave.has(r.danger) || !!r.mortal) });
      bands.add(group);
      return asked;
    };
    const { host } = await GoldRounds.begun({ seed: 's0', standing: 'prince', calling: 'monk',
      presenting: 'he' }), h = new HonestPlayer(host.played!);
    // Asked here of every band a way leads to, as it stands beside the company then: the page asks it of few, since a
    // company is led by how likely it is to win (DangerSense.shuns).
    const c = host.played!.campaign, met = new Set<string>();
    for (let n = 0; n < 50 && await h.step(); n++) {
      const { exits, party } = h.glanced.screen, stood = party.map(m => m.hp).join();
      for (const band of exits.flatMap(e => Keepers.bands(c, e.destination.id))) {
        if (met.has(`${band}|${stood}`)) { continue; }
        met.add(`${band}|${stood}`); DangerSense.asks(c, band); DangerSense.fells(c, band);
      }
    }
    expect(said.filter(s => s.asked !== s.whole)).toEqual([]);
    // (Three from a village: the foe under its church, and two of the barrow's below it.)
    expect(bands.size).toBeGreaterThan(2);
    expect(new Set(said.map(s => s.asked)).size).toBe(2);
    expect(fallen.filter(([falls, whole]) => falls !== whole)).toEqual([]);
    expect(new Set(fallen.map(([falls]) => falls)).size).toBe(2);
  }, 240000);
});

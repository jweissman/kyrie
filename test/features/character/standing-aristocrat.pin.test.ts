import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../../../src/cli/play-tool';
import { Runner, type Said } from '../../../src/cli/runner';
import { ModuleWriter } from 'kyr-lang';
import { Fighting } from '../../../src/rules/fighting';
import { Effects } from '../../../src/effects';
import { TalkWay } from '../../support/talk-way';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › The aristocrat starts rich, with a clock
// running (the owner, 29 November, evening: "aristocrat has plenty of money to buy things to test their use in a real
// game"; doc/design/direction-2026-11-29-standing.md (archived: docs-prune-2026-12-28); the feature map's
// standing-start). On s0, the reference town, an
// aristocrat sets out with ten thousand coin (the wealth chart: OR-7451), a name the town's three know, and the house's
// debt: a hundred, called on
// the fifth day. Plate bought off the dearer shelf and worn is what the fights strike at (the armour class a blow must
// beat). Hiring on is beneath a house. The debt met, the purse pays it and the house stands; spent past it, the
// creditor's man finds nothing, the house's name is lost, and the life is a commoner's, who can be taken on at the
// store.
const P = (x: string) => `region__s1_${x}`;
class Aristocrat {
  static async start() {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna',
      '--opening', 'none', '--standing', 'aristocrat']));
    const r = new Runner(journey.session), c = journey.session.campaign;
    let s = r.said('look');
    const log: string[] = [];
    const labels = () => TalkWay.rows(s).map(x => x.label);
    const act = async (words: string) => {
      const way = await TalkWay.find(r, s, x => new RegExp(words, 'i').test(x.label));
      s = way.said;
      if (!way.o) { throw new Error(`${words}: ${labels().join(' | ')}`); }
      const next = await r.ask(JSON.stringify({ act: way.o.id }));
      if ('error' in next) { throw new Error(`${words}: ${next.error}`); }
      s = next as Said;
      log.push(...s.scene.lines);
    };
    // A thing carried, done with as the pack offers it (Equip).
    const pack = async (label: string) => { await journey.step(label); s = r.said('look'); };
    const n = (name: string, ...args: string[]) => c.world.number(ModuleWriter.call(name, ...args));
    const holds = (name: string, ...args: string[]) => c.world.test(ModuleWriter.call(name, ...args));
    // The armour class the fights strike the protagonist at, as a blow is rolled against it (Fighting.attack).
    const ac = () => Fighting.armorClass(Effects.combatant(c.fighters[0]!));
    // Nights at the shrine, until the fifth day is come.
    const nights = async () => {
      while (n('watch', 'clock') < 576) { await act('^To the landing'); await act('^To the shrine'); await act('^Take a pallet'); }
      await act('^To the landing');
    };
    // The purse made so (Journey.coin): a house spent down past its debt, which the store's shelves no longer reach.
    const spent = (coin: number) => { journey.coin(coin); s = r.said('look'); };
    return { act, pack, n, holds, ac, nights, labels, spent, told: () => log.join(' ') };
  }
}
describe('Character › The aristocrat starts rich, with a clock running', () => {
  it('buys plate and wears it into the fights, is above hiring on, and meets the house\'s debt', async () => {
    const a = await Aristocrat.start();
    await a.act('^To the landing');
    expect([a.n('quantity', 'party', 'gold'), a.holds('stationOf', 'party', 'station_aristocrat'),
      a.n('standingWith', P('merchant'), 'party'), a.n('standingWith', P('priest'), 'party')]).toEqual([10_000, true, 1, 1]);
    await a.act("^To Levan's store");
    // Beneath a house: no hiring on.
    expect(a.labels().some(l => /^Hire on/.test(l))).toBe(false);
    const chain = a.ac();
    await a.act('plate mail');
    expect(a.n('quantity', 'party', 'gold')).toBe(9900);
    await a.pack('Plate mail: Equip');
    // Bought and worn, it is what every blow is struck at: two better than the calling's chain mail.
    expect(a.ac()).toBe(chain - 2);
    await a.nights();
    // The creditor's man paid from the purse: the house stands.
    expect(a.told()).toMatch(/You count a hundred coin into it/);
    expect(a.n('quantity', 'party', 'gold')).toBeLessThan(9900 - 99);
    expect(a.holds('stationOf', 'party', 'station_aristocrat')).toBe(true);
  }, 60_000);
  it('loses the house\'s name when the purse is spent past the debt, and can be taken on after', async () => {
    const a = await Aristocrat.start();
    await a.act('^To the landing'); await a.act("^To Levan's store");
    // At ten thousand coin no shelf spends a house down past its debt (the wealth chart, OR-7451; the debt's size is
    // OR-7517): the purse is made what three dear suits had left of three hundred.
    await a.act('plate mail'); a.spent(70);
    expect(a.n('quantity', 'party', 'gold')).toBe(70);
    await a.nights();
    expect(a.told()).toMatch(/your house is ruined/);
    expect([a.holds('stationOf', 'party', 'station_aristocrat'), a.holds('stationOf', 'party', 'station_commoner'),
      a.n('standingWith', P('merchant'), 'party')]).toEqual([false, true, 0]);
    await a.act("^To Levan's store");
    expect(a.labels().some(l => /^Hire on/.test(l))).toBe(true);
  }, 60_000);
});

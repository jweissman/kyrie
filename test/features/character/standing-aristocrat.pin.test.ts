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
// debt: nine thousand, called on the fifth day (a hundred until 26 December, which nobody with ten thousand could fail:
// OR-12062). Plate bought off the dearer shelf and worn is what the fights strike at (the armour class a blow must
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
    // Set in a room of the country's town, where the dear things are sold (DR-510), or back in the village.
    const go = async (room: string) => { await journey.play(`>${room}`); s = r.said('look'); };
    // Nights at the church, until the fifth day is come.
    const nights = async () => {
      await go('s1_shrine');
      while (n('watch', 'clock') < 576) { await act('^Rest six hours|^Wait until|^Wait an hour'); }
    };
    return { act, pack, go, n, holds, ac, nights, labels, told: () => log.join(' ') };
  }
}
describe('Character › The aristocrat starts rich, with a clock running', () => {
  it('buys plate and wears it into the fights, is above hiring on, and meets the house\'s debt', async () => {
    const a = await Aristocrat.start();
    await a.act('^To Streamhold green');
    expect([a.n('quantity', 'party', 'gold'), a.holds('stationOf', 'party', 'station_aristocrat'),
      a.n('standingWith', P('merchant'), 'party'), a.n('standingWith', P('priest'), 'party')]).toEqual([10_000, true, 1, 1]);
    await a.act('^To the gate of Streamhold');
    // Beneath a house: no hiring on.
    expect(a.labels().some(l => /^Hire on/.test(l))).toBe(false);
    const chain = a.ac();
    await a.go('s3_shop');
    await a.act('plate mail');
    expect(a.n('quantity', 'party', 'gold')).toBe(9900);
    await a.pack('Plate mail: Equip');
    // Bought and worn, it is what every blow is struck at: two better than the calling's chain mail.
    expect(a.ac()).toBe(chain - 2);
    await a.nights();
    // The creditor's man paid from the purse: the house stands.
    expect(a.told()).toMatch(/You count out nine thousand coin/);
    expect(a.n('quantity', 'party', 'gold')).toBeLessThanOrEqual(900);
    expect(a.holds('stationOf', 'party', 'station_aristocrat')).toBe(true);
  }, 60_000);
  it('loses the house\'s name when the purse is spent past the debt, and can be taken on after', async () => {
    const a = await Aristocrat.start();
    await a.go('s3_taproom');
    // One belt off the dearest shelf is enough.
    await a.act('belt of giant strength');
    expect(a.n('quantity', 'party', 'gold')).toBeLessThan(9000);
    await a.nights();
    expect(a.told()).toMatch(/your house is ruined/);
    expect([a.holds('stationOf', 'party', 'station_aristocrat'), a.holds('stationOf', 'party', 'station_commoner'),
      a.n('standingWith', P('merchant'), 'party')]).toEqual([false, true, 0]);
    await a.go('s1_shop');
    expect(a.labels().some(l => /^Hire on/.test(l))).toBe(true);
  }, 60_000);
});

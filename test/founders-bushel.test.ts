import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../src/campaign/overlay-bundle-source';
import { StagedSituations } from '../src/campaign/staged-situations';
import type { Tiny } from './support/tiny';
import { TinyCrypt } from './support/tiny-crypt';

// The silver tub from under the village's church (OR-8158; data/situations/founders-bushel, staged by the village's own
// Kyr where that silver is drawn): one person tells what everybody has told of it; another finds it short, and is
// doubted before it is; and a woman who heard neither pays her sack in, and has the rest of it. Who has heard what, and
// what they believe after it, is belief.kyr's throughout: no mark of the script's own says anybody was told.
const script = StagedSituations.script('founders-bushel'), full = 'tvbushel__full_measure', priest = 't__v_priest';
class Tub {
  // Come up out of the crypt with it, and nothing else.
  static async start(edit?: (scene: string) => string): Promise<Tiny> {
    const source = NodeBundleSource.shared;
    const base = edit && new OverlayBundleSource(source, { [script]: edit(await source.read(source.resolve(script))) });
    return TinyCrypt.start({ foe: 'rat', silver: 'tithe' }, ['warrior'], `${TinyCrypt.errand}
      Rule carried_up when at(party, road) once { Give v_crypt_a to party. }
      Place howe "the howe" is room outdoors. Passage howe_way "the way to the howe" is path between road and howe taking 1 minutes.
      Initially Assert peril(howe).`, base && { base });
  }
  static readonly poured = ['To the green', 'To the church', 'To the green', 'To the gate', 'To the green'];
  static readonly night = ['Wait until dark', 'Wait until first light'];
  static note(t: Tiny, words: string) {
    const k = t.screen.knowledge.find(x => x.text.includes(words));
    return k && [k.kind, k.how.split(', Day')[0]];
  }
  static async said(t: Tiny, ...steps: string[]): Promise<string> {
    const from = t.journey.taken.length;
    await t.play(...steps);
    return t.journey.taken.slice(from).map(x => x.told ?? '').join(' ');
  }
  static offers(t: Tiny, words: RegExp): boolean { return t.journey.choices().some(c => words.test(c.label)); }
  static holds(t: Tiny, name: string, ...args: string[]): boolean {
    return t.world.test(ModuleWriter.call(name, ...args));
  }
  static sure(t: Tiny): number { return t.world.number(ModuleWriter.call('conviction', priest, full)); }
}
describe('the founder\'s bushel', () => {
  it('is told of by its keeper as told, filled at the gate, and the telling kept as one that was mistaken', async () => {
    const t = await Tub.start();
    expect(await Tub.said(t, 'To the green', 'To the church')).toMatch(/'The founder's bushel!' says Aiden, seeing the tub/);
    expect(Tub.note(t, 'a full bushel of seed')).toEqual(['reported', 'Aiden, a priest, told you']);
    expect(Tub.offers(t, /a hand short/)).toBe(false);
    expect(await Tub.said(t, 'To the green', 'To the gate')).toMatch(/'Good silver,' says Osgar\. 'A bad bushel\.'/);
    expect(Tub.note(t, 'a full bushel of seed')).toEqual(['mistaken', 'Aiden, a priest, told you, and was wrong']);
  });
  it('told short to its keeper, is doubted, and borne out next day by one who had heard nothing of it', async () => {
    const t = await Tub.start();
    await t.play(...Tub.poured, 'To the church');
    expect(await Tub.said(t, '^Tell Aiden the founder')).toMatch(/'Then Osgar's is a hand long,' says Aiden\. 'Ask the farms/);
    expect([Tub.sure(t), Tub.holds(t, 'believes', priest, full)]).toEqual([1, true]);
    expect(await Tub.said(t, ...Tub.night)).toMatch(/A woman waits with one sack/);
    expect(await Tub.said(t, '^Tell her how much')).toMatch(/'Nine farms\. Every harvest\.'/);
    expect([Tub.sure(t), Tub.holds(t, 'believes', priest, full)]).toEqual([0, false]);
    expect(await Tub.said(t, ...Tub.night)).toMatch(/'I have been round all nine farms with Osgar's bushel,'/);
    expect(Tub.holds(t, 'onTheHouse', priest, 'party')).toBe(true);
    expect(Tub.offers(t, /woman/)).toBe(false);
  });
  // Theirs to put, or a company that only sleeps there never says it; and it may be kept from them.
  it('is asked after by its keeper, and may be kept back, and told her later all the same', async () => {
    const t = await Tub.start();
    await t.play(...Tub.poured);
    expect(await Tub.said(t, 'To the church')).toMatch(/'They tell me Osgar filled the founder's bushel/);
    expect(await Tub.said(t, '^Talk to Aiden')).toMatch(/'What did Osgar say of our bushel\?'/);
    expect(await Tub.said(t, '^Say it is good silver')).toMatch(/'It would be,' says Aiden\. 'The founder never stinted\.'/);
    expect([Tub.sure(t), Tub.holds(t, 'heardOf', priest, 'tvbushel__short')]).toEqual([2, false]);
    await t.play('?^Take your leave', 'To the green', 'To the church', '^Tell Aiden the founder');
    expect([Tub.sure(t), Tub.holds(t, 'heardOf', priest, 'tvbushel__short')]).toEqual([1, true]);
  });
  it('told to the woman alone, is carried by her to the keeper, whom nobody else has told', async () => {
    const heard = async (edit?: (scene: string) => string) => {
      const t = await Tub.start(edit);
      await t.play(...Tub.poured, ...Tub.night, 'To the church', '^Tell her how much');
      return [Tub.holds(t, 'heardOf', priest, 'tvbushel__short'), Tub.sure(t)];
    };
    expect(await heard()).toEqual([true, 0]);
    // Broken: her word carried to nobody; and what her farm wrote down telling against nothing.
    expect(await heard(s => s.replace(' (the farmer carries word to {keeper})', ''))).toEqual([false, 2]);
    expect(await heard(s => s.replace('a bushel less a hand.; refutes the full measure', 'a bushel less a hand.')))
      .toEqual([true, 1]);
  });
  it('told to nobody, is paid by for as long as it is believed in, a sack a day and none after dark', async () => {
    const t = await Tub.start(), there = () => Tub.holds(t, 'at', 'tvbushel__farmer', 't__v_shrine');
    await t.play(...Tub.poured, 'To the church');
    const seen = [there()];
    for (const step of [...Tub.night, ...Tub.night]) { await t.play(step); seen.push(there()); }
    expect(seen).toEqual([false, false, true, false, true]);
    expect([Tub.sure(t), Tub.holds(t, 'onTheHouse', priest, 'party')]).toEqual([2, false]);
  });
  // In the barrow, s0's warrior had been led out to say it, and again to ask the woman, with the barrow half seen.
  it('is an aim of the village\'s, and leads nobody out of a place where something means them harm', async () => {
    const t = await Tub.start(), aim = () => (t.screen.aims ?? []).some(a => a.text.includes('how much the founder'));
    await t.play(...Tub.poured);
    const held = [aim()];
    for (const step of ['To the road', 'To the howe', 'To the road']) { await t.play(step); held.push(aim()); }
    expect(held).toEqual([true, true, false, true]);
  });
  // Sold before she has seen it, what it was is still hers to say, and the rest follows.
  it('sold at the gate before the keeper has seen it, is asked about by what it was', async () => {
    const t = await Tub.start();
    await t.play('To the green', 'To the gate', '?^Talk to Osgar', '^Sell a silver corn-measure', '?^Take your leave',
      'To the green', 'To the church');
    expect(await Tub.said(t, '^Ask Aiden what the silver tub was for')).toMatch(/'The founder's own bushel/);
    expect(Tub.offers(t, /^Tell Aiden the founder's bushel is a hand short/)).toBe(true);
  });
});

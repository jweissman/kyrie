import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { MillAlone } from '../support/mill-alone';
import { MillEnds } from '../support/mill-ends';
import { Wounded } from '../support/wounded';

// The mill bought back, slipped out of, or left with someone still bound in it (DR-390, OR-11019; its other ends:
// test/small/mill-endings).
const { id, bound, kellTaken } = MillEnds, cellar = 'To the wheel cellar', stones = 'Up to the grinding floor';
const yard = 'To the mill yard';

describe('the mill bought, slipped out of, and left', () => {
  it('given the silver, he pays his six and goes, and nothing is paid for it', async () => {
    const t = await MillAlone.lit();
    await t.play(...bound, cellar, 'Cut Aled', stones, 'To the sack loft', 'To the sluice bank', 'Wind the sluice shut',
      'To the wheel-pit');
    Wounded.at(t.campaign, id('rats'));
    for (let n = 0; n < 12 && t.journey.offers('Attack'); n++) { await t.play('Attack'); }
    await t.play('Lift the loose flag', 'the toll-silver: Take', cellar, stones, yard);
    const before = MillEnds.paid(t);
    await t.play('Give Morrow the toll-silver');
    expect([MillEnds.kept(t, before), MillEnds.won(t)]).toEqual([{ knows: 'sold', morrow: 'gone', backer: false, pays: false },
      [false, true]]);
    // Aled was loose already: the Hales are done with whoever paid him. And Wenna, whom he never promised, goes with
    // him as far as the road.
    expect([t.journey.latest, t.journey.holds('travelsWith', id('miller'), 'party')])
      .toEqual([expect.stringMatching(/They bring Wenna up/), false]);
    expect(t.journey.latest).toMatch(/You['’]d no call to pay him/);
    await t.play('To the road below the mill');
    expect(t.journey.latest).toContain('He never said untied');
  }, 20_000);
  it('slipped out of, it is Morrow\'s still, and Aled hangs', async () => {
    const { t, kept: k } = await MillEnds.by([...bound, cellar, 'Gather up', 'To the wheel-pit'], 'Slip out by the wheel-slot');
    expect([k.pays, MillEnds.won(t)]).toEqual([false, [true, false]]);
    for (let n = 0; n < 5; n++) { await t.play('Wait an hour'); }
    expect(t.where(id('miller'))).toBeUndefined();
  });
  // The Hales freed had come out to the road without a word, and Morrow and his silver were gone unsaid (OR-11204).
  it('slipped out of with both the Hales and the silver, it is told as it is left, and the silver is shared', async () => {
    const t = await MillAlone.freed(), held = t.campaign, flag = id('flagslab');
    held.commitWorld(held.world.apply([{ kind: 'retract', call: ModuleWriter.call('state', flag, id('down')) },
      { kind: 'assert', call: ModuleWriter.call('state', flag, id('up')) },
      { kind: 'assert', call: ModuleWriter.call('at', id('tollsack'), id('wheelpit')) }]));
    await t.play('the toll-silver: Take', 'Slip out by the wheel-slot');
    expect(t.journey.latest).toMatch(/whistling stops.*nobody left to hang.*Half is yours.*Both of us, out/s);
  });
  it('leaves Kell to be untied, and Wenna to her father', async () => {
    const { t } = await MillEnds.by([...kellTaken, 'Ask Kell what Morrow pays', cellar, 'Cut Aled', stones, yard],
      'Tell Morrow there is no pay');
    await t.play('Down to the wheel cellar', 'To the oubliette', 'Untie Kell');
    expect(t.where(id('kell'))).toBeUndefined();
    await t.play(cellar, 'Up to the mill yard', 'To the road below the mill');
    expect([t.journey.latest, t.where(id('wenna'))]).toEqual([expect.stringContaining('goes in to get his girl out'), id('yard')]);
  });
});

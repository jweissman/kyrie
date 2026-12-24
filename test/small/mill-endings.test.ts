import { describe, expect, it } from 'bun:test';
import type { Tiny } from '../support/tiny';
import { MillAlone } from '../support/mill-alone';
import { Wounded } from '../support/wounded';

// How the mill at the ford ends (DR-390, OR-11019): sold, turned, read to, penned, fought, slipped out of or thrown
// back into; each asks for something learned or won below, each is paid by what it resolved, and each leaves the
// mill, the Hales, the captain and his paymaster as it found them to be.
const id = (name: string) => `oubliette__${name}`, captain = id('captain');
const bound = ['Say nothing', 'Take his word'], cellar = 'To the wheel cellar', stones = 'Up to the grinding floor';
const kellTaken = ['Say nothing', 'Tell him to find it himself', 'Ask Wenna how to get out', 'Bank the fire', 'Take Kell'];
const loft = [stones, 'To the sack loft', 'Look in Morrow'], yard = 'To the mill yard';
const paid = (t: Tiny) => t.campaign.readout.creatures.find(c => t.campaign.readout.partyIds.includes(c.id))!
  .state.experience;
interface Kept { knows: string; morrow: string; backer: boolean; pays: boolean }
const kept = (t: Tiny, before: number): Kept => ({
  knows: ['turned', 'sold', 'reeve'].filter(f => t.journey.holds('knows', 'party', id(f))).join(' '),
  morrow: t.where(captain)?.replace('oubliette__', '') ?? 'gone',
  backer: t.journey.holds('refusesService', id('storekeeper'), 'party'), pays: paid(t) > before });
const ends = async (steps: string[], last: string) => {
  const t = await MillAlone.lit();
  t.journey.roll('pass');
  await t.play(...steps);
  const before = paid(t);
  await t.play(last);
  return { t, kept: kept(t, before), told: t.journey.latest };
};
const won = (t: Tiny) => [t.journey.holds('holds', captain, id('yard')), t.journey.holds('knows', 'party', id('freed_mill'))];

describe('the ways the mill ends', () => {
  it('turned by what he owes, he rides before his six wake', async () => {
    const { t, kept: k, told } = await ends([...bound, cellar, 'Cut Aled', ...loft, 'To the grinding floor', yard],
      'Tell Morrow there is no pay');
    expect(told).toMatch(/The six find no captain and no pay/);
    expect([k, won(t)]).toEqual([{ knows: 'turned', morrow: 'gone', backer: false, pays: true }, [false, true]]);
  });
  it('told to his six once they are up, they go and he goes after them', async () => {
    const { t, kept: k, told } = await ends([...bound, cellar, 'Ask Kell what Morrow pays', 'Up to the mill yard'],
      'Tell the six there is no silver');
    expect(told).toMatch(/goes for the horses/);
    expect([k, won(t)]).toEqual([{ knows: 'turned', morrow: 'gone', backer: false, pays: true }, [false, true]]);
  });
  it('read his charter by a clerk who knows the mark, he rides from the lord\'s men', async () => {
    const { t, kept: k } = await ends(['Say you are the lord', 'Take his word', cellar, 'Ask Aled about the lord',
      stones, yard], 'Read Morrow his charter');
    expect([k, won(t)]).toEqual([{ knows: 'reeve', morrow: 'gone', backer: false, pays: true }, [false, true]]);
  });
  it('told Kell is at the silver, he goes below the last step, and the bolt is shot', async () => {
    const { t, kept: k } = await ends([...kellTaken, 'Ask Kell what Morrow pays', cellar, stones, yard],
      'Tell Morrow Kell has gone down');
    expect([k, won(t)]).toEqual([{ knows: '', morrow: 'pit', backer: true, pays: true }, [false, true]]);
    expect(t.journey.holds('state', id('pitgrate'), id('rebolted'))).toBe(true);
  });
  it('given the silver, he pays his six and goes, and nothing is paid for it', async () => {
    const t = await MillAlone.lit();
    await t.play(...bound, cellar, 'Cut Aled', stones, 'To the sack loft', 'To the sluice bank', 'Wind the sluice shut',
      'To the wheel-pit');
    Wounded.at(t.campaign, id('rats'));
    for (let n = 0; n < 12 && t.journey.offers('Attack'); n++) { await t.play('Attack'); }
    await t.play('Lift the loose flag', 'the toll-silver: Take', cellar, stones, yard);
    const before = paid(t);
    await t.play('Give Morrow the toll-silver');
    expect([kept(t, before), won(t)]).toEqual([{ knows: 'sold', morrow: 'gone', backer: false, pays: false },
      [false, true]]);
    // Aled was loose already: the Hales are done with whoever paid him. And Wenna, whom he never promised, goes with
    // him as far as the road.
    expect([t.journey.latest, t.journey.holds('travelsWith', id('miller'), 'party')])
      .toEqual([expect.stringMatching(/They bring Wenna up/), false]);
    expect(t.journey.latest).toMatch(/You['’]d no call to pay him/);
    await t.play('To the road below the mill');
    expect(t.journey.latest).toContain('He never said untied');
  }, 20_000);
  it('fought and beaten, he is named to his paymaster', async () => {
    const t = await MillAlone.lit();
    t.journey.roll('pass');
    await t.play(...kellTaken, cellar, 'Gather up', 'Cut Aled', stones, yard);
    Wounded.at(t.campaign, captain);
    const before = paid(t);
    for (let n = 0; n < 12 && t.journey.offers('Attack'); n++) { await t.play('Attack'); }
    expect([kept(t, before), won(t)]).toEqual([{ knows: '', morrow: 'gone', backer: true, pays: true }, [false, true]]);
  }, 20_000);
  it('slipped out of, it is Morrow\'s still, and Aled hangs', async () => {
    const { t, kept: k } = await ends([...bound, cellar, 'Gather up', 'To the wheel-pit'], 'Slip out by the wheel-slot');
    expect([k.pays, won(t)]).toEqual([false, [true, false]]);
    for (let n = 0; n < 5; n++) { await t.play('Wait an hour'); }
    expect(t.where(id('miller'))).toBeUndefined();
  });
  // Nobody is left bound under a mill its captain has gone from.
  it('leaves Kell to be untied, and Wenna to her father', async () => {
    const { t } = await ends([...kellTaken, 'Ask Kell what Morrow pays', cellar, 'Cut Aled', stones, yard],
      'Tell Morrow there is no pay');
    await t.play('Down to the wheel cellar', 'To the oubliette', 'Untie Kell');
    expect(t.where(id('kell'))).toBeUndefined();
    await t.play(cellar, 'Up to the mill yard', 'To the road below the mill');
    expect([t.journey.latest, t.where(id('wenna'))]).toEqual([expect.stringContaining('goes in to get his girl out'), id('yard')]);
  });
});

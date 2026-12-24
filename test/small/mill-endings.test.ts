import { describe, expect, it } from 'bun:test';
import { MillAlone } from '../support/mill-alone';
import { MillEnds } from '../support/mill-ends';
import { Wounded } from '../support/wounded';

// How the mill at the ford ends (DR-390, OR-11019): sold, turned, read to, penned, fought, slipped out of or thrown
// back into; each asks for something learned or won below, each is paid by what it resolved, and each leaves the
// mill, the Hales, the captain and his paymaster as it found them to be. Bought, slipped out of, and what is left to do
// after: test/small/mill-after.
const { id, bound, kellTaken } = MillEnds, cellar = 'To the wheel cellar', stones = 'Up to the grinding floor';
const loft = [stones, 'To the sack loft', 'Look in Morrow'], captain = id('captain'), yard = 'To the mill yard';

describe('the ways the mill ends', () => {
  it('turned by what he owes, he rides before his six wake', async () => {
    const { t, kept: k, told } = await MillEnds.by([...bound, cellar, 'Cut Aled', ...loft, 'To the grinding floor', yard],
      'Tell Morrow there is no pay');
    expect(told).toMatch(/The six find no captain and no pay/);
    expect([k, MillEnds.won(t)]).toEqual([{ knows: 'turned', morrow: 'gone', backer: false, pays: true }, [false, true]]);
  });
  it('told to his six once they are up, they go and he goes after them', async () => {
    const { t, kept: k, told } = await MillEnds.by([...bound, cellar, 'Ask Kell what Morrow pays', 'Up to the mill yard'],
      'Tell the six there is no silver');
    expect(told).toMatch(/goes for the horses/);
    expect([k, MillEnds.won(t)]).toEqual([{ knows: 'turned', morrow: 'gone', backer: false, pays: true }, [false, true]]);
  });
  it('read his charter by a clerk who knows the mark, he rides from the lord\'s men', async () => {
    const { t, kept: k } = await MillEnds.by(['Say you are the lord', 'Take his word', cellar, 'Ask Aled about the lord',
      stones, yard], 'Read Morrow his charter');
    expect([k, MillEnds.won(t)]).toEqual([{ knows: 'reeve', morrow: 'gone', backer: false, pays: true }, [false, true]]);
  });
  it('told Kell is at the silver, he goes below the last step, and the bolt is shot', async () => {
    const { t, kept: k } = await MillEnds.by([...kellTaken, 'Ask Kell what Morrow pays', cellar, stones, yard],
      'Tell Morrow Kell has gone down');
    expect([k, MillEnds.won(t)]).toEqual([{ knows: '', morrow: 'pit', backer: true, pays: true }, [false, true]]);
    expect(t.journey.holds('state', id('pitgrate'), id('rebolted'))).toBe(true);
  });
  it('fought and beaten, he is named to his paymaster', async () => {
    const t = await MillAlone.lit();
    t.journey.roll('pass');
    await t.play(...kellTaken, cellar, 'Gather up', 'Cut Aled', stones, yard);
    Wounded.at(t.campaign, captain);
    const before = MillEnds.paid(t);
    for (let n = 0; n < 12 && t.journey.offers('Attack'); n++) { await t.play('Attack'); }
    expect([MillEnds.kept(t, before), MillEnds.won(t)]).toEqual([{ knows: '', morrow: 'gone', backer: true, pays: true }, [false, true]]);
  }, 20_000);
  // Nobody is left bound under a mill its captain has gone from.
});

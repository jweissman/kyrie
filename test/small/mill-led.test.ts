import { describe, expect, it } from 'bun:test';
import { KnownWays } from '../../src/presentation/known-ways';
import { MillAlone } from '../support/mill-alone';
import { Wounded } from '../support/wounded';

// Where the mill's page leads, played on the mill alone (MillAlone): the gold on the act that serves the aim, plain
// where that act could be lost, and no plan made by a way that Morrow shuts.
describe('where the mill leads', () => {
  // A plan heard and not led is the first fault a player meets (the lead, 28 December).
  it('leads into Wenna\'s plan once she has told it', async () => {
    const t = await MillAlone.lit();
    await t.play('Say nothing', 'Tell him to find it himself', 'Ask Wenna how to get out');
    expect(t.gold.map(a => a.label)).toEqual([expect.stringMatching(/^Bank the fire/)]);
  });
  // The step at Kell's ladder can be lost, so no gold is on it; the page had said nothing there bore on the aim
  // (OR-11083).
  it('says the step at the ladder is its aim\'s way at a risk, and draws no gold on it', async () => {
    const t = await MillAlone.lit();
    await t.play('Say nothing', 'Tell him to find it himself', 'Ask Wenna how to get out', 'Bank the fire');
    expect([t.gold, t.leaf.glance!.continuance]).toEqual([[], expect.objectContaining({ kind: 'led',
      said: 'Take Kell as he steps off the ladder: your aim\'s way, at a risk.' })]);
  });
  // The silver in the pack and his debt known, the aim to tell him of it leads to that, and not to paying him
  // (OR-11083). And coming up before him with the Hales and all there is to tell of it, his question is put on the page
  // it is asked.
  it('leads to what the aim waits on before what else can be done with him, and puts his question', async () => {
    const t = await MillAlone.lit();
    await t.play('Say nothing', 'Take his word', 'To the wheel cellar', 'Gather up', 'Ask Kell what', 'Cut Aled',
      'Up to the grinding floor', 'To the sack loft', 'To the sluice bank', 'Wind the sluice shut', 'To the wheel-pit');
    Wounded.at(t.campaign, 'oubliette__rats');
    for (let n = 0; n < 12 && t.journey.offers('Attack'); n++) { await t.play('Attack'); }
    // With Wenna still under it, the aim to lift her grating led to selling the silver too, which would have brought
    // her up.
    await t.play('Lift the loose flag', 'the toll-silver: Take', 'To the wheel cellar', 'Up to the grinding floor', 'To the mill yard');
    expect(t.journey.latest).toMatch(/Where['’]s my silver\?/);
    expect(t.gold.map(a => a.label)).toEqual(['To the grinding floor']);
    await t.play('To the grinding floor', 'To the wheel cellar', 'To the wheel-pit', "Lift Wenna's grating", 'To the wheel cellar',
      'Up to the grinding floor', 'To the mill yard');
    // Nor told where the silver lies by one who sees it in their hands, nor bidden to give it for a man already loose.
    expect(t.journey.latest).not.toMatch(/under the loose flag|keeps Father off/);
    expect(t.journey.offers('Give Morrow the toll-silver')).toBe(true);
    expect(t.gold.map(a => a.label)).toEqual([expect.stringMatching(/^Tell Morrow there is no pay/)]);
  }, 20_000);
  // The road's gate was read where the company stood, so from anywhere below the yard a journey was planned out by it
  // past Morrow, who shuts it (OR-10090).
  it('plans no way out by the ford road from below while Morrow holds the yard, and one once he is gone', async () => {
    const t = await MillAlone.freed({ given: ['knows(party, debt)'] }), at = (room: string) => `oubliette__${room}`;
    const out = () => KnownWays.places(t.campaign, at('cellar'), at('road'), { able: true });
    await t.play('To the wheel cellar', 'Up to the grinding floor', 'To the mill yard', 'To the grinding floor',
      'To the wheel cellar');
    expect(out()).toEqual([]);
    await t.play('Up to the grinding floor', 'To the mill yard');
    t.journey.roll('pass');
    await t.play('Tell the six there is no silver');
    expect(out()).toEqual([at('cellar'), at('yard'), at('road')]);
  });
});

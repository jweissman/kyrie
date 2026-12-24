import { describe, expect, it } from 'bun:test';
import type { Tiny } from '../support/tiny';
import { MillAlone } from '../support/mill-alone';

// Captain Morrow's round (DR-390, OR-11019): at the half of every hour he comes down to ask Aled where the silver is,
// and stops on the cellar's last step, for he will go no lower. The company is hidden there, or found; on his word he
// asks for his silver, and refused to his face he wakes his six.
const captain = 'oubliette__captain', id = (name: string) => `oubliette__${name}`;
const here = (t: Tiny, who = 'party') => t.where(who)!.replace('oubliette__', '');
const hour = 'Wait an hour';
// In the cellar at the first whistle: on his word, or having refused it and taken Kell off his ladder.
const onHisWord = ['Say nothing', 'Take his word', 'To the wheel cellar', hour];
const onNone = ['Say nothing', 'Tell him to find it himself', 'Ask Wenna how to get out', 'Bank the fire', 'Take Kell',
  'To the wheel cellar', hour];
const heard = async (steps: string[]) => {
  const t = await MillAlone.lit();
  t.journey.roll('pass');
  await t.play(...steps);
  expect(t.journey.latest).toContain('comes whistling toward the steps');
  return t;
};
const talks = (t: Tiny) => t.session.focus.kind === 'talk' && t.session.focus.with === captain;

describe("Morrow's round", () => {
  it('is heard first, and lain hidden from, and what he owes is overheard', async () => {
    const t = await heard(onNone);
    expect(t.gold.map(a => a.label)).toEqual([expect.stringMatching(/^Get down behind the wheel-shaft/)]);
    await t.play('Get down behind', 'Lie still');
    expect(t.journey.latest).toMatch(/looks at the open grate.*a winter's pay by noon/s);
    expect(t.journey.holds('knows', 'party', id('debt'))).toBe(true);
    // Gone back up, and nobody the wiser.
    expect([here(t, captain), t.journey.holds('state', id('bellrope'), id('rung'))]).toEqual(['yard', false]);
  });
  it('finds a company in the open, which refuses him and wakes his six', async () => {
    const t = await heard(onNone);
    await t.play(hour);
    expect([here(t, captain), talks(t)]).toEqual(['cellar', true]);
    await t.play('Refuse him to his face');
    expect(t.journey.latest).toMatch(/Then tell it to my six/);
    expect([here(t, captain), t.journey.holds('state', id('bellrope'), id('rung'))]).toEqual(['yard', true]);
  });
  it('asks for his silver on his word, each hour until he has it, and takes nothing for an answer', async () => {
    const t = await heard(onHisWord);
    await t.play(hour);
    expect([talks(t), t.journey.latest]).toEqual([true, expect.stringMatching(/Where['’]s my silver\?/)]);
    await t.play('Say you have found nothing');
    expect([here(t, captain), t.journey.holds('admits', captain, 'party')]).toEqual(['yard', true]);
    await t.play(hour, hour);
    expect([here(t, captain), talks(t)]).toEqual(['cellar', true]);
  });
  // The yard is empty while he is down: one way out of the mill for a company that has let him go by, past six men
  // asleep. It is a roll, as every way out behind his back is (DR-174), and never a road walked down.
  it.each(['pass', 'fail'] as const)('leaves the ford gate to be tried while he is below (%s)', async roll => {
    const t = await MillAlone.lit();
    await t.play('Say nothing', 'Take his word', 'To the wheel cellar', 'Up to the grinding floor', 'To the sack loft',
      'To the sluice bank', 'Draw the gate-bolt', 'Wind the sluice shut');
    expect(t.journey.latest).toContain('Boots go down to see why');
    await t.play('To the mill yard');
    expect(t.journey.offers('To the road below the mill')).toBe(false);
    t.journey.roll(roll);
    await t.play('Walk out by the ford gate');
    expect([here(t), t.journey.holds('holds', captain, id('yard')), t.journey.holds('at', id('riders'), id('yard'))])
      .toEqual(roll === 'pass' ? ['road', true, false] : ['yard', true, true]);
  });
});
describe('noon', () => {
  const noon = async (...steps: string[]) => {
    const t = await MillAlone.lit();
    t.journey.roll('pass');
    await t.play(...steps);
    for (let n = 0; n < 24 && !t.journey.latest.includes('rings noon'); n++) { await t.play(hour); }
    return t;
  };
  it.each([
    ['his word taken', ['Say nothing', 'Take his word'], 'I said you walk. I never said the miller.'],
    ['his word for two', ['Say nothing', 'Take it, if Wenna walks too'], 'Two, I said. I never said three.'],
  ])('answers his bargain to the letter (%s)', async (_, steps, said) => {
    const t = await noon(...steps);
    expect(t.journey.latest).toContain(said);
    expect([t.journey.holds('admits', captain, 'party'), here(t, id('miller'))]).toEqual([false, 'yard']);
  });
  it('comes to a company that gave him none, his six awake and no word for it', async () => {
    const t = await noon('Say nothing', 'Tell him to find it himself');
    expect(t.journey.latest).toMatch(/six men come out of the barn.*drag Aled Hale up to his wheel/s);
    expect(t.journey.latest).not.toMatch(/I never said/);
  });
});

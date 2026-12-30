import { describe, expect, it } from 'bun:test';
import { GraveTable } from './support/grave-table';
import { Knowing } from '../src/presentation/knowing';
import type { Tiny } from './support/tiny';

// Somebody came after you (data/situations/came-after; OR-13789, DR-628): a rescue that is too late. He dies whatever
// the company does, and it is said at the first sight of him; what it chooses is who he dies with and what is told of
// him above, and both are met again in the crypt's floor.
const stage = `Stage u "what waits under the church" of came-after at v_crypt_vault {
  floor bound to v_crypt. neighbour bound to v_smith. }`;
const has = (t: Tiny, relation: string, ...of: string[]) => t.journey.holds(relation, ...of);
const dead = (t: Tiny) => has(t, 'tu__gone', 'tu__boy') && t.where('tu__boy') === undefined;
const down = async (calling = 'warrior'): Promise<Tiny> => {
  const t = await GraveTable.start(stage, { callings: [calling] });
  return t.play(...GraveTable.down);
};
const night = ['Wait until dark', 'Wait until first light'];
// Up to the smith's, who kept his supper, and asked; and the crypt's floor, a night or three later.
const asked = ['To the smithy', 'Answer Nan Pell'];
const seen = async (t: Tiny, nights = 1): Promise<string> => {
  await t.play('To the green', ...Array.from({ length: nights }, () => night).flat(), 'To the church', 'Down to the crypt');
  if (t.journey.offers('Light a candle')) { await t.play('Light a candle'); }
  return t.journey.seen();
};

describe('somebody who came after the company', () => {
  it('is past mending, and said to be so at the first sight of him; nothing the page offers is a rescue', async () => {
    for (const calling of ['warrior', 'cleric']) {
      const t = await down(calling), told = t.journey.latest;
      expect(told).toContain('No hand could mend it now, and no prayer. He knows that.');
      const his = () => t.campaign.offered().map(o => o.id).filter(id => id.includes('tu__')).map(id => id.split('(')[0]).sort();
      expect(his()).toEqual(['talk_to', 'tu__asks']);
      expect(GraveTable.rows(t)).toEqual(expect.arrayContaining(['To the ledge', 'Out to the church']));
      await t.play('Sit down by');
      // No jest, and no word of praise (bonds.kyr's noWords).
      expect(his()).toEqual(['take_leave', 'tu__asks_again', 'tu__carries_him', 'tu__goes_on', 'tu__stays']);
      expect(t.campaign.offered().map(o => o.id).some(id => id.startsWith('go(') && id.includes('t__deep'))).toBe(true);
    }
  });
  // Three of four led lives that held the errand never did it: "Nobody has told you where Pernel Marsh is."
  it('is said to live with somebody the company then knows where to find, though it has never been there', async () => {
    const t = await GraveTable.start(stage), at = () => Knowing.toldAt(t.campaign, 't__v_smith');
    expect(at()).toBeUndefined();
    await t.play(...GraveTable.down);
    expect(at()).toBe('t__v_smithy');
  });
  it('dies with the company by him, an hour on, and the truth of it is kept in the floor', async () => {
    const t = await down(), before = t.campaign.tickState.current.elapsed;
    await t.play('Sit down by', 'Stay with');
    expect([dead(t), t.campaign.tickState.current.elapsed - before >= 6]).toEqual([true, true]);
    await t.play(...GraveTable.up, ...asked, 'Say that he went down after the silver');
    expect(t.journey.latest).toContain('You say that you were, and that he talked about');
    expect(await seen(t)).toContain('Somebody has laid a silver spoon on it');
  });
  it('carried, dies in the air at the foot of the steps; and a kindness is cut there as it was told', async () => {
    const t = await down();
    await t.play('Sit down by', 'Carry');
    expect([dead(t), t.where()]).toEqual([true, 't__v_crypt']);
    await t.play('church', 'To the green', ...asked, 'Say that he went down to see');
    expect(t.journey.latest).toContain('He never liked a shut door');
    expect(await seen(t)).toContain('who went down to see that others were safe');
  });
  it('is left a light by a company that goes on, and is dead by it when the company comes back', async () => {
    const t = await down();
    await t.play('Sit down by', 'a light, and go on', 'ledge', 'vault', 'Light a torch');
    expect([dead(t), t.journey.seen().includes('The lantern by him has burned dry')]).toEqual([true, true]);
  });
  it('gone by, dies alone; and where nobody is told, whoever kept his supper goes down and finds him', async () => {
    const t = await down();
    await t.play('ledge', 'vault');
    expect(dead(t)).toBe(true);
    await t.play(...GraveTable.up, ...asked, 'Say that you have not seen him');
    expect(await seen(t, 3)).toContain('The dust round it is gone, where somebody kneels');
    await t.play('church', 'To the green', 'To the smithy');
    expect(t.journey.latest).toContain('I went down for him myself');
  });
});

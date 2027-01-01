import { describe, expect, it } from 'bun:test';
import { GraveTable } from './support/grave-table';
import { MenuTree } from '../src/frame/menu-tree';
import type { PlaceAsked } from '../src/frame/place-question';
import { JustTold } from '../src/frame/just-told';
import { WaysRow } from '../src/frame/ways-row';
import { Knowing } from '../src/presentation/knowing';
import type { Tiny } from './support/tiny';

// Somebody came after you (data/situations/came-after; OR-13789, DR-628): a rescue that is too late. He dies whatever
// the company does, and it is said at the first sight of him; what it chooses is who he dies with and what is told of
// him above, and both are met again in the crypt's floor.
const stage = `Stage u "what waits under the church" of came-after at v_crypt_vault {
  floor bound to v_crypt. neighbour bound to v_smith. }`;
const has = (t: Tiny, relation: string, ...of: string[]) => t.journey.holds(relation, ...of);
const here = (t: Tiny) => (t.leaf.presence ?? []).join(' ');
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

// The page as every client has it: the place's own rows, or those that one of them asks for.
class Asked {
  static place(t: Tiny, asking?: string): PlaceAsked & { told: string } {
    const framed = MenuTree.framed({ entries: [], screen: t.screen, leaf: t.leaf } as never);
    const { place, told } = MenuTree.question(framed, { kind: 'place', ...asking ? { asking } : {} });
    return { ...place!, told: JustTold.words(told ?? []) };
  }
}

describe('somebody who came after the company', () => {
  it('is past mending, and said to be so at the first sight of him; nothing the page offers is a rescue', async () => {
    for (const calling of ['warrior', 'cleric']) {
      const t = await down(calling), told = t.journey.latest;
      expect(told).toContain('No hand could mend it now, and no prayer.');
      // The voice is his, so that the row that answers him stays in sight under any lens (TalkingWith.spoke): a player
      // come by the list of ways had six pages with no row for him (OR-14241).
      const spoke = t.campaign.history.at(-1)!.perceptions ?? [];
      expect(spoke.flatMap(p => p.lines ?? []).flatMap(l => l.by ?? [])).toContain('tu__boy');
      const his = () => t.campaign.offered().map(o => o.id).filter(id => id.includes('tu__')).map(id => id.split('(')[0]).sort();
      expect(his()).toEqual(['talk_to', 'tu__asks']);
      expect(GraveTable.rows(t)).toEqual(expect.arrayContaining(['To the ledge', 'Out to the church']));
      if (t.journey.offers('Light a candle')) { await t.play('Light a candle'); }
      // Said of him for as long as he is there, after the first sight of him too (bonds.kyr's dying).
      expect(here(t)).toContain('lies here under a stone of the broken wall, and has not long.');
      await t.play('Sit down by');
      // While he waits on an answer every one has a row, and the ways are behind the fourth.
      const four = Asked.place(t);
      expect(four.rows.map(r => r.label.replace(/^(Leave|Stay with|Carry) \S+/, '$1'))).toEqual(expect.arrayContaining(
        ['Leave a light, and go on', 'Stay with until it is over', 'Carry up to die in the air',
          'More ways…']));
      expect([four.rows.length, four.rows.at(-1)!.label]).toEqual([4, 'More ways…']);
      expect(Asked.place(t, WaysRow.id).rows.map(r => r.label)).toEqual(expect.arrayContaining(['To the bone-house']));
      // How he lies is said over them, and he does not turn round; asked again, the row does not say how they know.
      expect(four.told).toContain('lies here under a stone of the broken wall, and has not long.');
      expect(t.journey.latest).not.toContain('turns to you');
      expect(t.screen.people.flatMap(p => p.acts).filter(a => a.again).map(a => a.ground)).toEqual([undefined]);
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
    await t.play(...GraveTable.up, ...asked, 'Say that he died looking for silver');
    expect(t.journey.latest).toContain("'Was anybody with him?' says Nan Pell.");
    await t.play('Say that you were by him');
    expect(t.journey.latest).toMatch(/'About an? .+,' says Nan Pell\. 'He would\.'/);
    expect(await seen(t)).toContain('Somebody has laid a silver spoon on it');
  });
  it('carried, dies in the air at the foot of the steps; and a kindness is cut there as it was told', async () => {
    const t = await down();
    await t.play('Sit down by', 'Carry');
    expect([dead(t), t.where()]).toEqual([true, 't__v_crypt']);
    await t.play('church', 'To the green', ...asked, 'Say that he died looking for you', 'Say that you carried him');
    expect(t.journey.latest).toContain('He never liked a shut door');
    expect(await seen(t)).toContain('who went down to see that others were safe');
  });
  it('is left a light by a company that goes on, and is dead by it when the company comes back', async () => {
    const t = await down();
    await t.play('Sit down by', 'a light, and go on', 'ledge', 'vault', 'Light a torch');
    expect([dead(t), t.journey.seen().includes('The lantern by him has burned dry')]).toEqual([true, true]);
  });
  // "Say that he went down to see that you were safe" had been answered with "when you say that you carried him as far
  // as the air", which nobody had said, and none of the three rows told that he was dead (OR-14235): the truth has a
  // row beside the kind lie, whatever the company did below, and how he died is told only as the company says it.
  it('is told of in the company\'s own words: that he died, the truth or a kindness, and who was with him', async () => {
    const ends: [string[], string, string][] = [[['Sit down by', 'Stay with'], 'looking for silver', 'you were by him'],
      [['Sit down by', 'Carry', 'church'], 'looking for silver', 'you carried him'],
      [['Sit down by', 'a light, and go on', 'bone-house'], 'looking for silver', 'you left him a light'],
      [['bone-house'], 'under the church', 'nobody was']];
    for (const [did, truth, was] of ends) {
      const t = await down(), rows = () => t.journey.choices().map(c => c.label).filter(l => l.startsWith('Say that'));
      await t.play(...did);
      if (t.where() !== 't__v_shrine') { await t.play(...t.where() === 't__v_crypt_vault' ? ['bone-house'] : [], 'To the crypt', 'church'); }
      await t.play('To the green', asked[0]!);
      // Whatever it did below, and whether he said anything or not, it is led to tell (OR-14245).
      expect(t.glance.acts.find(x => x.continues)?.label).toBe('Talk to Nan Pell');
      await t.play(asked[1]!);
      expect(rows()).toEqual([`Say that he died ${truth}`, 'Say that he died looking for you', 'Say that you have not seen him']);
      await t.play('Say that he died looking for you');
      expect(t.journey.latest).not.toMatch(/\byou (?:say|have no good answer)/);
      expect(rows()).toEqual([expect.stringContaining(`Say that ${was}`), 'Say that it was quick']);
    }
  });
  // Marian Brook had put the hammer down with something to ask, and it was never put (OR-14234): her talk of him over,
  // she is there to be talked to, and asks it.
  it('leaves whoever kept his supper to ask what else they had to, with the row for it first', async () => {
    const t = await GraveTable.start(`${stage}
      Stage k "the word" of unkept-word at v_smithy { home bound to v_smithy. green bound to v_green. far bound to v_crypt.
        out bound to v_crypt_bones. giver bound to v_smith. owed bound to v_innkeeper. hearer bound to v_priest.
        word bound to v_word. answered bound to v_answered. }`, { more: `Entity v_answered: fact "A light was answered.".
      Topic spare with v_smith "Ask about iron" when true { Says "'Dear,' says Nan Pell.". }` });
    await t.play(...GraveTable.down, 'Sit down by', 'Carry', 'church', 'To the green', ...asked, 'Say that he died looking for you', 'Say that it was quick');
    expect(t.screen.aims?.map(a => a.text)).toEqual(['Hear what Nan Pell has to ask.']);
    expect(GraveTable.rows(t)[0]).toBe('Talk to Nan Pell');
    await t.play('Talk to Nan Pell');
    expect(t.journey.latest).toContain('Will you set it down there for me?');
  });
  it('gone by, dies alone; and where nobody is told, whoever kept his supper goes down and finds him', async () => {
    const t = await down();
    await t.play('ledge');
    expect(t.journey.latest).toContain('you are too far off to hear what it was');
    await t.play('vault');
    expect(dead(t)).toBe(true);
    await t.play(...GraveTable.up, ...asked, 'Say that you have not seen him');
    expect(await seen(t, 3)).toContain('The dust round it is gone, where somebody kneels');
    await t.play('church', 'To the green', 'To the smithy');
    expect(t.journey.latest).toContain('I went down for him myself');
  });
});

import { describe, expect, it } from 'bun:test';
import { TallyTown as T } from './support/tally-town';
import type { Tiny } from './support/tiny';

// The Company's people in the first town are a family, each a companion with a story of their own (OR-7452; the
// owner, 4 December: "always have at least a few stories … a paragon quest that grants a perk, a turn in a personal
// arc quest, a dramatic death or exit from the stage — although if you intervene they can live a quiet life"). Proved
// on data/generation/town/notice.kyrt's returnarc, as TownReturn writes it for the tally's fragment: Swein Pendle, the
// overdue delver; Juliana Pendle, the tally-hand; Old Pendle, their mother, the Company's old hand.
const down = ['>t__oak_green', '>t__oak_ud', '>t__oak_ud_a', '>t__oak_ud_b', '>t__oak_ud_c'];
const up = ['>t__oak_ud_b', '>t__oak_ud_a', '>t__oak_ud', '>t__oak_green', '>t__oak_taproom'];
const knows = (t: Tiny, fact: string) => T.holds(t, 'knows', 'party', `t__oak_${fact}`);
const pd = (t: Tiny, name: string, who: string) => T.holds(t, `t__oak_pd_${name}`, 'party', `t__${who}`);
const traits = (t: Tiny, name: string): string[] => {
  const store = (t.campaign as unknown as { tickState: { creatures: { peek(id: string): { name?: string;
    traits?: string[] } }; definition: { actors: { id: string; members: string[] }[] } } }).tickState;
  const members = store.definition.actors.find(a => a.id === 'party')!.members.map(id => store.creatures.peek(id));
  return members.find(m => m.name === name)?.traits ?? [];
};

describe('the Pendles, the Company\'s people', () => {
  it('Juliana tells three stories, reads the old tally for a perk, and goes in after her brother\'s party', async () => {
    for (const stay of [false, true]) {
      const t = await T.pendles();
      await t.play('Ask Finnan after Swein Pendle', 'Ask Juliana Pendle to go down with you, on the Company',
        'Ask Juliana Pendle about the tally', 'Ask Juliana Pendle where the tally began',
        'Ask Juliana Pendle about her brother');
      for (const n of [1, 2, 3]) { expect(knows(t, `ju_story${n}`)).toBe(true); }
      await t.play(...down, 'Read the old tally on the wall with Juliana Pendle');
      expect(traits(t, 'Juliana Pendle')).toContain('pattern_seer');
      // Her brother not brought up by the company, she means to count his party, and at the mouth of the workings
      // goes in, unless talked out of it.
      await t.play('Ask Juliana Pendle what she means to do now');
      expect([pd(t, 'deep', 'oak_cohand'), pd(t, 'parting', 'oak_cohand')]).toEqual([true, true]);
      if (stay) {
        await t.play('Talk Juliana Pendle out of going in');
        expect([pd(t, 'settled', 'oak_cohand'), t.where('t__oak_cohand')]).toEqual([true, 't__oak_taproom']);
      } else {
        await t.play('Wait an hour');
        expect([pd(t, 'gone', 'oak_cohand'), t.where('t__oak_cohand')]).toEqual([true, 't__oak_ud_one_beyond']);
      }
      expect(T.holds(t, 'travelsWith', 't__oak_cohand', 'party')).toBe(false);
    }
  }, 60000);

  it('Old Pendle tells three stories, lights the lamp for a perk, and goes in after her daughter', async () => {
    const t = await T.pendles(['Initially Assert oak_pd_gone(party, oak_cohand).']);
    await t.play('Wait a while', 'Ask Old Pendle whether she would go down with you', 'Ask Old Pendle to join',
      'Ask Old Pendle about the first party', 'Ask Old Pendle what she did for luck below',
      'Ask Old Pendle about the children\'s father');
    for (const n of [1, 2, 3]) { expect(knows(t, `op_story${n}`)).toBe(true); }
    await t.play(...down, '>t__oak_ud_d', 'Light the lamp in the niche with Old Pendle');
    expect(traits(t, 'Old Pendle')).toContain('omen_reader');
    await t.play('Ask Old Pendle what she means to do now', '>t__oak_ud_c', 'Wait an hour');
    expect([pd(t, 'deep', 'oak_veteran'), pd(t, 'gone', 'oak_veteran')]).toEqual([true, true]);
    expect(t.where('t__oak_veteran')).toBe('t__oak_ud_one_beyond');
  }, 60000);

  it('Swein tells three stories, finds his mother\'s camp for a perk, and keeps the Company\'s fire', async () => {
    // The first, of where the others went on to, he told as he was set down at the Company's house (OR-12371;
    // test/small/second-expedition).
    const t = await T.pendles(['Initially Assert oak_saved(party).', 'Initially Assert willing(oak_overdue, party).',
      'Initially Assert established(oak_sw_story1). Initially Assert knows(party, oak_sw_story1).']);
    await t.play(...down, '>t__oak_ud_d', 'Ask Swein Pendle to join', 'Ask Swein Pendle who led his party on',
      'Ask Swein Pendle about his leg');
    for (const n of [2, 3]) { expect(knows(t, `sw_story${n}`)).toBe(true); }
    await t.play('>t__oak_ud_e', 'Look for the three nicks with Swein Pendle');
    expect(traits(t, 'Swein Pendle')).toContain('bearing');
    // His mother not gone in, he turns for home, and at the Company's house keeps a quiet life.
    await t.play('Ask Swein Pendle what he means to do now');
    expect(pd(t, 'home', 'oak_overdue')).toBe(true);
    await t.play('>t__oak_ud_d', '>t__oak_ud_c', ...up);
    expect([pd(t, 'settled', 'oak_overdue'), t.where('t__oak_overdue')]).toEqual([true, 't__oak_taproom']);
  }, 60000);
});

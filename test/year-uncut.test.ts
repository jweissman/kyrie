import { describe, expect, it } from 'bun:test';
import { TableDraws } from '../src/campaign/table-draws';
import { GraveTable } from './support/grave-table';
import type { Tiny } from './support/tiny';

// The year not cut (data/situations/year-uncut; OR-13790, DR-628, DR-650): two in the right over a promise that the
// world has kept from before. It is drawn for a company that knows of the promise while it is owed, and for no other;
// and the wall it stands by says afterwards how it was left.
const bound = 'floor bound to v_crypt. leader bound to v_keeper. neighbour bound to v_smith. '
  + 'far bound to road. giver bound to v_smith. owed bound to v_innkeeper. word bound to v_word.';
const has = (t: Tiny, relation: string, ...of: string[]) => t.journey.holds(relation, ...of);
const again = ['To the church', 'Down to the crypt', 'bone-house', 'vault'];

describe('a story that carries on a thread', () => {
  // As the village stages it: any that stands on the vault's ground, once the company has been below and come home.
  const drawn = async (...heard: string[]) => {
    const t = await GraveTable.start(`Stage u "u" of any situation at v_crypt_vault when v_homes(party) >= 1 and at(party, v_crypt) { ${bound} }
      Action v_off "Say that the smith is let off" at v_green { Requires not letGo(v_word). Time 1.
        On success { Assert letGo(v_word). } Result "It is said." . }`);
    await t.play(...GraveTable.down, ...GraveTable.up, ...heard, 'To the church', 'Down to the crypt');
    return TableDraws.drawn(t.campaign)[0]!;
  };
  it('is drawn where the company knows of it and it is still owed, and left out, with why, where not', async () => {
    const known = await drawn('Hear what the smith promised'), unknown = await drawn();
    const over = await drawn('Hear what the smith promised', 'Say that the smith is let off');
    expect(known.of).toBe('year-uncut');
    expect(new Set(Object.values(known.why))).toEqual(new Set(['year-uncut carries on a thread the company has met']));
    expect([unknown.of, over.of].includes('year-uncut')).toBe(false);
    expect(unknown.why['year-uncut']).toBe('the company has not met the thread it carries on (word)');
    expect(over.why['year-uncut']).toBe('it needs stillOwed(word), and nothing here is so');
  });
  it('is, with every other story of a grave, none of those that a river may have', async () => {
    await expect(GraveTable.start(`Stage u "u" of any situation on river at v_crypt_vault when at(party, v_crypt) { ${bound} }`))
      .rejects.toThrow(/none fits/);
  });
});

describe('the year not cut', () => {
  const heard = async (...then: string[]) => {
    const t = await GraveTable.start(`Stage u "u" of year-uncut at v_crypt_vault {
      far bound to road. giver bound to v_smith. owed bound to v_innkeeper. word bound to v_word. }`);
    await t.play(...GraveTable.down);
    expect([t.where(GraveTable.healer), GraveTable.rows(t).includes('To the ledge')]).toEqual(['t__v_crypt_vault', true]);
    return t.play('Light a torch', 'Hear Ede Marl out', ...then);
  };
  const owes = (t: Tiny) => t.world.test({ kind: 'call', name: 'stillOwed', args: ['t__v_word'] });
  it('cut, lets the smith off, and she who cut it goes home and lays one plate', async () => {
    const t = await heard('Say to cut the year');
    expect([owes(t), t.journey.seen().includes('The cuts are still white')]).toEqual([false, true]);
    await t.play(...GraveTable.up, 'healer');
    expect([t.where(GraveTable.healer), t.journey.latest.includes('I laid one plate')]).toEqual(['t__v_taproom', true]);
  });
  it('is asked for as long as it is owed: she goes home of an evening, and comes down again the next day', async () => {
    const t = await GraveTable.start(`Stage u "u" of year-uncut at v_crypt_vault {
      far bound to road. giver bound to v_smith. owed bound to v_innkeeper. word bound to v_word. }`);
    expect(t.where(GraveTable.healer)).toBe('t__v_crypt_vault');
    await t.play('Wait until dark');
    expect(t.where(GraveTable.healer)).toBe('t__v_taproom');
    await t.play('Wait until first light', ...GraveTable.down);
    expect(t.where(GraveTable.healer)).toBe('t__v_crypt_vault');
    await t.play('Light a torch', 'Hear Ede Marl out', 'Say to cut the year', ...GraveTable.up);
    for (let n = 0; n < 2; n++) { await t.play('Wait until dark', 'Wait until first light'); }
    expect(t.where(GraveTable.healer)).toBe('t__v_taproom');
  });
  it('left open, keeps him owing; and told by the company, he is let off, and she knows who told', async () => {
    const t = await heard('Say to leave it open');
    expect([owes(t), t.journey.seen().includes('A candle has been set on the floor')]).toEqual([true, true]);
    await t.play(...GraveTable.up, 'To the smithy', 'Tell Nan Pell that she did not knock', 'To the green', 'healer');
    expect([owes(t), t.journey.latest.includes('That was mine to tell')]).toEqual([false, true]);
    await t.play('To the green', ...again);
    expect(t.journey.seen()).toContain('It is cut in two hands');
    expect(t.journey.seen()).not.toContain('and a space');
  });
  it('taken on by the company, is kept by a light after dark, and the year is cut when it is seen', async () => {
    const t = await heard('word on yourself');
    expect([owes(t), has(t, 'owedFor', 'tu__ours')]).toEqual([false, true]);
    await t.play(...GraveTable.up, 'To the road');
    expect(t.journey.offers('Make a light on the lowest stone')).toBe(false);
    await t.play('Wait until dark', 'Make a light on the lowest stone', 'To the green', 'healer');
    expect([has(t, 'owedFor', 'tu__ours'), t.journey.latest.includes('until it went out')]).toEqual([false, true]);
    await t.play('To the green', ...again);
    expect(t.journey.seen()).toContain('under it a small flame');
  });
  it('taken on and not kept, is said to the company\'s face, and three stubs of candle stand by the name', async () => {
    const t = await heard('word on yourself', ...GraveTable.up);
    for (let n = 0; n < 4; n++) { await t.play('Wait until dark', 'Wait until first light'); }
    await t.play('healer');
    expect(t.journey.latest).toContain('I watched for three nights');
    await t.play('To the green', ...again);
    expect(t.journey.seen()).toContain('three stubs of candle');
  });
});

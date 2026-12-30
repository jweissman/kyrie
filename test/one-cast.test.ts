import { describe, expect, it } from 'bun:test';
import type { Tiny } from './support/tiny';
import { OneCast as C } from './support/one-cast';

// Three stories of the first village over one set of people (OR-13720, DR-616;
// doc/design/2026-12-30-three-stories-one-cast.md): the smith is in the bell's, the bushel's and the glass room's, and
// in one of her own, a promise she made the healer three years ago and did not keep. It is an act the world holds; each
// of the others reads whether it is still owed for, and none of them asks which story it was of.
const { smith, healer, priest, trader } = C.people;
const ask = async (t: Tiny, who: string, at: string, row: RegExp) => {
  await t.play('?^Take your leave', `>t__v_${at}`, `^Talk to ${who}`);
  const label = C.offers(t).find(l => row.test(l));
  return label ? C.said(t, `^${label}`) : undefined;
};
// What each of the four has to say of the promise, or that they have nothing.
const words = async (t: Tiny) => [await ask(t, 'Finnan', 'taproom', /^Ask Finnan about Pernel/),
  await ask(t, 'Aiden', 'shrine', /^Ask Aiden about (?:Pernel|the light)/),
  await ask(t, 'Osgar', 'shop', /^(?:Ask|Tell) .*(?:Pernel|promise|lantern|stones)/)];
const taken = ['>t__v_smithy', '^Talk to Pernel', '^Take the lantern', '^Take your leave'];
const lit = ['>t__v_wood_stones', '^Light Pernel\'s lantern', '>t__v_green'];

describe('one cast for three stories', () => {
  it('holds the promise as an act: who made it, to whom, how long ago, and who was by', async () => {
    const t = await C.start();
    expect([C.holds(t, 'doneBy', C.word, smith), C.holds(t, 'doneTo', C.word, healer), C.holds(t, 'witnessed', priest, C.word)])
      .toEqual([true, true, true]);
    expect([smith, healer, priest, trader].map(who => C.holds(t, 'remembers', who, C.word))).toEqual([true, true, true, false]);
    expect([C.owes(t), C.holds(t, 'standsOwing', smith), C.holds(t, 'standsOwing', healer)]).toEqual([true, true, false]);
  });
  it('is asked of a company the second time it comes home, and leads it out to the stones', async () => {
    const t = await C.start(), aims = () => (t.screen.aims ?? []).map(a => a.text);
    expect(await C.said(t, ...C.once, 'Wait a while')).not.toContain('Pernel');
    expect(await C.said(t, ...C.again, 'Wait a while')).toContain('Pernel calls to you from the forge. \'Twice you have gone down there');
    expect(aims()).toContain('Hear what Pernel, a smith at Ley, has to ask.');
    expect(await C.said(t, ...taken)).toContain('\'When Finnan\'s mother went out to the stones, I had promised to go with her,\'');
    expect(aims()).toContainEqual(expect.stringMatching(/^Light Pernel.*'s lantern at the stones\.$/));
  });
  it('is said otherwise by all three once the light is seen, and never by the trader, who was not by', async () => {
    const t = await C.start();
    await t.play(...C.once, ...C.again, ...taken);
    const [owed, heard, not] = await words(t);
    expect([owed, heard, not]).toEqual([expect.stringContaining('I have not been in that forge for three years'),
      expect.stringContaining('\'I was there when it was given,\''), undefined]);
    // Lit by day, it is seen from the village only once it is dark.
    await t.play('?^Take your leave', ...lit);
    expect(C.owes(t)).toBe(true);
    await t.play('Wait until dark');
    expect([C.owes(t), C.holds(t, 'heardOf', trader, 'tvunkept__light_seen')]).toEqual([false, false]);
    expect(await C.said(t, '>t__v_smithy')).toContain('\'Finnan saw the light, and came and knocked,\' says Pernel');
    expect(C.holds(t, 'grateful', smith, 'party')).toBe(true);
    expect(await words(t)).toEqual([expect.stringContaining('\'We stood on the green and looked at it'),
      expect.stringContaining('\'I saw it from the church door,\''), undefined]);
  });
  it('is let go in the bell\'s story, by what the bell shows', async () => {
    const t = await C.start();
    await t.play(...C.once, ...C.again, 'Look closely', '>t__v_taproom', '^Talk to Finnan', '^Tell Finnan how the clapper');
    expect(await C.said(t, '^Take your leave', 'Wait a while')).toContain('She never knocked there either.');
    expect(C.owes(t)).toBe(false);
    expect(await C.said(t, '>t__v_smithy')).toContain('\'She never knocked for me,\' says Pernel');
  });
  // While it is owed for she does not come into the church; made good, she brings the ninth sack in of a morning.
  it('says where the bushel\'s ninth farm is to be met', async () => {
    const t = await C.start(), there = () => C.holds(t, 'at', smith, 't__v_shrine');
    await t.play(...C.short);
    expect(await C.said(t, ...C.night)).toContain('\'Pernel has the ninth farm, and has not come in here since the last keeper went,\'');
    await t.play('Wait an hour', 'Wait an hour', 'Wait an hour');
    expect(there()).toBe(false);
    await t.play('>t__v_smithy', '^Tell Pernel how much', '>t__v_shrine');
    expect(await C.said(t, '^Tell Aiden what is written')).toContain('\'Nine farms. Every harvest.\'');
    const good = await C.start('one', 'Rule made_good when been(party, v_shop) once { Retract owedFor(v_word). }');
    await good.play(...C.short, ...C.night, 'Wait an hour', 'Wait an hour', 'Wait an hour');
    expect([C.holds(good, 'at', smith, 't__v_shrine'), C.holds(good, 'at', 'tvbushel__farmer', 't__v_shrine')]).toEqual([true, false]);
    await good.play('Wait an hour', 'Wait an hour', 'Wait an hour');
    expect(C.holds(good, 'at', smith, 't__v_smithy')).toBe(true);
  });
  // Told that the promise was hers, she goes herself, and the bushel's keeper has another farm to send the company to.
  it('takes her out of the village when it is left to her, and the bushel goes on without her', async () => {
    const t = await C.start();
    await t.play(...C.once, ...C.again, '>t__v_shop', '>t__v_shrine', '^Tell Aiden the founder', '^Take your leave',
      '>t__v_smithy', '^Talk to Pernel', '^Say that the promise was not yours', '^Take your leave');
    expect(await C.said(t, 'Wait until dark')).toContain('Pernel takes the lantern down, lights it, and goes out');
    expect(C.holds(t, 'at', smith, 't__v_wood_stones')).toBe(true);
    await t.play('Wait until first light');
    expect(await C.said(t, '>t__v_shrine')).toContain('\'Pernel is gone from the forge, and I cannot say when that sack will come,\'');
    expect(await C.said(t, '^Tell her how much')).toContain('\'Nine farms. Every harvest.\'');
    await t.play('>t__v_wood_stones', '^Tell Pernel that it is time to go home', '>t__v_smithy');
    expect([C.holds(t, 'at', smith, 't__v_smithy'), C.owes(t), C.holds(t, 'grateful', smith, 'party')]).toEqual([true, false, false]);
  });
  it('is said by whoever heard it, and can be kept for her, when she is dead', async () => {
    const t = await C.start('one', 'Rule struck when at(party, v_shop) once { Slay v_smith. }');
    await t.play(...C.once, ...C.again, '>t__v_shop');
    expect(await C.said(t, '>t__v_shrine')).toContain('\'Now nobody can. The lantern for it is still on its hook.\'');
    await t.play('>t__v_smithy', '^Take$', ...lit, 'Wait until dark');
    expect(C.owes(t)).toBe(false);
    await t.play('Wait until first light', '>t__v_shrine', '^Tell Aiden the founder', '^Take your leave', ...C.night);
    expect(C.holds(t, 'at', 'tvbushel__farmer', 't__v_shrine')).toBe(true);
  });
  // A drawing of the room in her field is bought by the healer alone while the two do not speak, and by both after.
  it('sets what is paid for a drawing of the room in her field', async () => {
    const paid = async (more: string) => {
      const t = await C.start('one', more);
      await t.play(...C.once, ...C.again, '>t__v_smithy', '^Talk to Pernel', '^Ask Pernel .* the glass room', '^Take your leave',
        '>tvgrows__glass_room', '^Draw the glass room', '>t__v_taproom');
      const before = C.coin(t);
      await t.play('^Give Finnan your drawing');
      return C.coin(t) - before;
    };
    expect([await paid(''), await paid('Rule made_good when been(party, v_crypt_bones) once { Retract owedFor(v_word). }')])
      .toEqual([2, 4]);
  });
  it('is no part of the three where they are staged with nobody bound to it', async () => {
    const t = await C.start('three');
    expect(await C.said(t, ...C.once, ...C.again, '>t__v_shop', '>t__v_shrine', '^Tell Aiden the founder', '^Take your leave', ...C.night))
      .not.toContain('Pernel');
    expect([C.holds(t, 'at', 'tvbushel__farmer', 't__v_shrine'), C.offers(t).some(l => /woman/.test(l))]).toEqual([true, true]);
  });
});

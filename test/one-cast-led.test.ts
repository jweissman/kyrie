import { describe, expect, it } from 'bun:test';
import { OneCast as C } from './support/one-cast';

// Toward the smith of three stories (test/one-cast), by a company that has never been where she works: told in words
// where that is, it is led there (OR-13721). Its aims stand by what it was told, and the page says no more than that.
const { smith } = C.people;

describe('a company told where somebody works', () => {
  // Told in words where she was and taught no place, a company was given nothing toward either aim (OR-13721).
  it('is led to where the calling came from, by a company that has never been in the forge', async () => {
    const t = await C.start(), gold = () => t.gold.map(a => a.label);
    await t.play(...C.once, ...C.again, 'Wait a while');
    C.follow(t, 'tvunkept__hear');
    expect([t.world.one('at', smith), gold()]).toEqual(['t__v_smithy', ['To the smithy']]);
    await t.play('>t__v_wood_edge');
    expect([gold(), t.glance.continuance?.said]).toEqual([['Enter Ley'], undefined]);
  });
  // Whose the ninth farm is, is the keeper's to say, and where to ask; from there the page leads to her (OR-13721).
  it('leads to the keeper for whose farm it is, and from him to the forge, owing or not', async () => {
    const led = async (more: string, said: string) => {
      const t = await C.start('one', more), gold = () => t.gold.map(a => a.label);
      await t.play(...C.short, 'Wait until dark', '>t__v_green', 'Wait until first light');
      expect(t.screen.aims?.map(a => a.text)).toEqual(['Hear from Aiden which farm is still to pay in.']);
      C.follow(t, 'tvbushel__ask_who');
      expect(gold()).toEqual(['To the church']);
      expect(await C.said(t, '>t__v_shrine')).toContain(said);
      C.follow(t, 'tvbushel__ask_ninth');
      expect(gold()).toEqual(['To the green']);
      await t.play('>t__v_green');
      expect(gold()).toEqual(['To the smithy']);
    };
    await led('', 'and has not come in here since the last keeper went,');
    await led('Rule made_good when been(party, v_shop) once { Retract owedFor(v_word). }', 'and brings its sack in of a morning,');
  });
});

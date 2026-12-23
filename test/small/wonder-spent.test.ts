import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A marvel bears wonder while meeting it may give the company something, and not once it would give nothing more
// (OR-2431, DR-369), by what its act does: a try made before that writes nothing of its own and teaches nothing not
// known.
const start = (thing: string) => Tiny.start(`
  Place fallen "the fallen stones" is room at 0, 0 outdoors.
  Place lane "the lane" is room at 1, 0 outdoors.
  Passage gate "the gate" is path between fallen and lane.
  Company party "You" of 1 at fallen.
  ${thing}
  Goal false.`, { horizon: ['probing'] });
const lit = (t: Tiny) => t.glance.acts.filter(a => a.aspects.includes('wonder')).map(a => a.command);

describe('a marvel met', () => {
  it('is violet until listened at, and not when it can be listened at again for the same', async () => {
    const t = await start(`
      Thing stone "a humming stone" at fallen { Marvel. State still "It hums, very low.". Tries listening. }
      Entity mark: fact "The mark is a door-mark".
      Observe stone_heard at fallen of stone when tried(stone, listening) "It hums the door-mark." teaches mark.`);
    expect(lit(t)).toEqual(['listen(t__stone)']);
    await t.perform('listen(t__stone)');
    await t.play('the lane', 'the fallen stones');
    const again = [...t.glance.offer!.primary, ...t.glance.offer!.rest].find(o => o.command === 'listen(t__stone)');
    expect(again?.aspects).toEqual([]);
  });
  it('is violet still where meeting it again would change it', async () => {
    const t = await start(`
      Thing stone "a humming stone" at fallen {
        Marvel.
        State still "It hums, very low.".
        State woken "It is quiet.".
        Change wake "Lay a hand on it" from still to woken.
        Tries listening.
      }`);
    await t.perform('listen(t__stone)');
    await t.play('the lane', 'the fallen stones');
    expect(lit(t)).toEqual(['change_thing(t__stone_wake)']);
  });
});

import { describe, expect, it } from 'bun:test';
import { TinyCrypt } from './support/tiny-crypt';

// A life's calling is said to its face, unasked, before its first descent (OR-13508): three tellers of three, given the
// record of a cleric, called him "a traveller". Whoever keeps the church calls every life over from its door, the
// first time it stands on the green (data/generation/town/village.kyrt, crypt).
class Hail {
  static async told(...callings: string[]): Promise<string> {
    const t = await TinyCrypt.start({ foe: 'rat' }, callings, TinyCrypt.errand);
    await t.play('To the green');
    return t.journey.taken.map(x => x.told ?? '').join(' ');
  }
}
const asked = /Clear it out and keep all you can carry/g;

describe('a life greeted by its calling', () => {
  it('is called over by whoever keeps the church as what it is, each calling in words of its own', async () => {
    const heard = new Set<string>();
    for (const calling of ['warrior', 'mage', 'thief', 'cleric', 'ranger', 'monk', 'bard', 'mystic']) {
      const told = await Hail.told(calling), said = new RegExp(`calls you over to its door\\. '(A ${calling}! [^.]+\\.) `).exec(told);
      expect([calling, said?.[1], told.match(asked)?.length]).toEqual([calling, expect.any(String), 1]);
      heard.add(said![1]!);
    }
    expect(heard.size).toBe(8);
  }, 30000);
  it('is called over once, of two who set out together', async () => {
    const told = await Hail.told('thief', 'mage');
    expect([told.match(/calls you over/g)?.length, told.match(asked)?.length]).toEqual([1, 1]);
  });
  it('is called over without it, of a calling nobody here has a word for', async () => {
    const told = await Hail.told('noble');
    expect([/calls you over to its door\. '/.test(told), told.match(asked)?.length]).toEqual([true, 1]);
  });
  // No page has said the name yet, so who it is goes with it (OR-13473): said so once, and lost again from the words of
  // a calling nobody has a word for.
  it('is told who calls, with the name, whatever its calling', async () => {
    for (const calling of ['warrior', 'noble']) {
      expect([calling, (await Hail.told(calling)).match(/Aiden[^']* calls you over/)?.[0]])
        .toEqual([calling, 'Aiden, who keeps the church, calls you over']);
    }
  });
});

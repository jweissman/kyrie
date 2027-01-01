import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A device's warning in words a device has (OR-1863): a1's crossing had told of a blasting charge "is watching you. In
// 10 minutes it will be on you", a beast's words. A device goes off; a beast comes on, and that it watches is said
// once, by its warning (careful-reader-v3-11, P112).
const crossing = (who: string) => `
  Place yard "the crossing" is room.
  Place lane "the lane" is room.
  Passage arch "the arch" is path between lane and yard.
  Company party "You" of 1 at lane.
  ${who}
  Goal false.`;
const told = async (who: string) => {
  const t = await Tiny.start(crossing(who), { horizon: ['inhabitants'], unread: true });
  await t.perform('go(t__arch,t__yard)');
  return (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ');
};
describe('a warning', () => {
  it('by a device says when it goes off, never that it watches', async () => {
    const said = await told('Person charge "a blasting charge" at yard { Role "a charge". Device bomb. Level 1. Temperament obedient. Lair yard. }');
    expect(said).toContain('Stay, and in 10 minutes the blasting charge will go off.');
    expect(said).not.toMatch(/watching you|will be on you/);
  });
  it('by a beast says once that it watches, and when it comes on', async () => {
    const said = await told('Person boar "the boar" at yard { Role "a boar". Species boar. Level 1. Temperament territorial. Lair yard. }');
    expect(said).toMatch(/Stay, and in 10 minutes it will be on you\./);
    expect(said.match(/watch/g)).toHaveLength(1);
  });
});

import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import type { Frame } from '../../src/creation/protocol';
import type { CreatureStore } from '../../src/creature-store';

// Hurt below ground, a player went fourteen presses for a poultice, by the pack's three pages: the row that uses it was
// on the person lens, past the asking of each companion to stay behind (impatient-presser-v3-14, P131; OR-13687).
const cave = `
  Place cave "the cave" is room underground.
  Place shaft "the shaft" is room underground.
  Passage arch "the arch" is path between cave and shaft.
  Item pad "a prepared yarrow poultice" is yarrow_poultice at cave.
  Company party "You" of 3 at cave.
  Goal false.`;
const own = (t: Tiny) => {
  const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
  const page = (n: number) => MenuTree.question(framed, { kind: 'place', page: n }).place!;
  return page(page(0).page.own!).rows.map(r => r.label);
};
describe('the person lens', () => {
  it('has what mends the one who plays before anything else, while they are hurt and carry it', async () => {
    const t = await Tiny.start(cave, { horizon: ['services', 'needs', 'belongings', 'probing', 'care'],
      party: ['Agnes', 'Goda', 'Giles'].map(name => ({ name, raceId: 'human' as const, classId: 'warrior' as const })), unread: true });
    await t.perform('take_item(t__pad,t__member_party_1)');
    const store = (t.campaign as unknown as { creatures: CreatureStore }).creatures;
    const lease = store.acquire([t.campaign.readout.partyIds[0]!]);
    try {
      lease.creatures[0]!.state.hp -= 3;
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    await t.perform('wait');
    expect(own(t).slice(0, 2)).toEqual(['Tend yourself: use a prepared yarrow poultice', 'Your character']);
  });
});

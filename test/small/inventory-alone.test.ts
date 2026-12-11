import { describe, expect, it } from 'bun:test';
import { InventoryMwe } from '../support/inventory-mwe';

// The inventory alone (OR-8572, a minimal working example: test/support/inventory-mwe): a warrior and a mage on a yard
// with only the rules of belongings, each move the page offers on a thing pressed made as the page makes it, and the
// body plan and the pack read back as the character page reads them.
describe('the inventory alone', () => {
  it('wears a second ring in the second ring\'s cell, out of the pack', async () => {
    const m = await InventoryMwe.start();
    expect(m.worn('Averil').ring).toBe('Ring of Minor Protection');
    await m.make(m.moves('Averil', /minor strength/).find(x => x.label === 'Equip'));
    expect([m.worn('Averil').ring, m.worn('Averil')['ring-2']]).toEqual(['Ring of Minor Protection',
      'Ring of Minor Strength']);
    expect(m.carried('Averil')).not.toContain('a ring of minor strength');
  });
  it('gives a thing carried to the other, into her pack', async () => {
    const m = await InventoryMwe.start();
    await m.make(m.moves('Averil', /torch/).find(x => x.label === 'Give to Iseut'));
    expect([m.carried('Averil').includes('a torch'), m.carried('Iseut').includes('a torch')]).toEqual([false, true]);
  });
  it('sets a thing down, out of the pack', async () => {
    const m = await InventoryMwe.start();
    await m.make(m.moves('Averil', /rope/).find(x => x.label === 'Set down here'));
    expect(m.carried('Averil')).not.toContain('a coil of rope');
  });
  it('offers to wear only what is not worn', async () => {
    const m = await InventoryMwe.start();
    expect(m.moves('Averil', /minor protection/).map(x => x.label)).not.toContain('Equip');
    expect(m.moves('Averil', /minor strength/).map(x => x.label)).toContain('Equip');
  });
  it('takes off what is worn, back into the pack, to be worn again (OR-8578)', async () => {
    const m = await InventoryMwe.start();
    await m.make(m.moves('Averil', /minor protection/).find(x => x.label === 'Remove'));
    expect(m.worn('Averil').ring).toBeUndefined();
    expect(m.carried('Averil')).toContain('a ring of minor protection');
    expect(m.moves('Averil', /minor protection/).map(x => x.label)).toContain('Equip');
  });
});

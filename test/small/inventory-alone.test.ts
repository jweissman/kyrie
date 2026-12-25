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
  // The wanderer of 24 December (wanderer-v3-1, P77 to P80): the Wick put on took off Aphrodite, the card her life had
  // been made with, and nothing on any page said so (OR-11207).
  it('says what a thing would take off before it is put on, and what it took off after', async () => {
    const m = await InventoryMwe.start([{ name: 'Averil', raceId: 'human', classId: 'warrior',
      gear: ['aphrodite', 'the_wick', 'ring_of_minor_protection'] }]);
    const wick = m.moves('Averil', /Wick/).find(x => x.command.startsWith('equip_item'));
    expect([m.worn('Averil').charm, wick?.label]).toEqual(['Aphrodite', 'Equip in place of Aphrodite']);
    await m.make(wick);
    expect([m.worn('Averil').charm, m.carried('Averil').includes('Aphrodite')]).toEqual(['the Wick', true]);
    expect(m.told()).toEqual(['You ready the Wick.', 'Aphrodite goes back into the pack.']);
    await m.make(m.moves('Averil', /Wick/).find(x => x.label === 'Remove'));
    expect(m.told().join(' ')).not.toContain('back into the pack');
    // Nothing worn there: nothing to say.
    expect(m.moves('Averil', /Aphrodite/).map(x => x.label)).toContain('Equip');
  });
  it('says on a card what it gives and what it takes, worn or only carried', async () => {
    const m = await InventoryMwe.start([{ name: 'Averil', raceId: 'human', classId: 'warrior', gear: ['aphrodite'] }]);
    const said = m.t.screen.items.find(i => i.kind === 'aphrodite')?.description;
    expect(said).toContain('What it gives, worn or only carried: No one you have met stays angry');
    expect(said).toContain('What it takes: She is jealous');
    expect(said).toContain('Both end once it is given away or put down.');
  });
});

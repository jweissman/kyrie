import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A command's checkpoint copies the record of who is in each group, not each list in it (OR-9142): the lists are
// replaced whenever who is in a group changes, never changed where they lie (Membership), so the checkpoint shares
// them. Held here with every list frozen as the checkpoint is taken: someone hired into the company changes no list in
// place, and the company taken back to the mark has the very lists it had. scripts/performance/asks-oracle.ts held
// the walks' record byte for byte with every list frozen at each of 692 checkpoints.
const world = `
  Place taproom "the taproom" is room.
  Company party "You" of 1 at taproom.
  Person hired "the sellswords" at taproom { Role "swords for hire". Ancestry human. Calling warrior. Peaceable. Numbers 2. }
  Initially Assert willing(hired, party). Initially Set hire(hired) to 2. Initially Set quantity(party, gold) to 10.`;
interface Held { current: { inhabitants: Record<string, string[]>; partyIds: string[] } }
describe('a command\'s checkpoint of who is in each group (OR-9142)', () => {
  it('shares the lists, which a hire replaces and never changes, and takes the company back to them', async () => {
    const t = await Tiny.start(world, { horizon: [], party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }] });
    const held = t.campaign as unknown as Held, before = held.current.inhabitants;
    const lists = { ...before };
    for (const l of Object.values(lists)) { Object.freeze(l); }
    const mark = t.campaign.mark();
    expect(mark.current.inhabitants).not.toBe(before);
    expect(mark.current.inhabitants).toEqual(lists);
    for (const [g, l] of Object.entries(lists)) { expect(mark.current.inhabitants[g]).toBe(l); }
    await t.perform(t.campaign.offered().find(o => o.id.startsWith('recruit(party,t__hired,'))!.id);
    expect(t.campaign.readout.partyIds).toHaveLength(3);
    t.campaign.undo(mark);
    expect(t.campaign.readout.partyIds).toHaveLength(1);
    for (const [g, l] of Object.entries(lists)) { expect(held.current.inhabitants[g]).toBe(l); }
  });
  // So with what the country holds back and what waits to be staged (OR-13587): each list is replaced, never changed.
  it('shares what is held back and what waits to be staged, each taken back with the mark', async () => {
    const t = await Tiny.start(world, { horizon: [], party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }] });
    const { current } = t.campaign.tickState;
    const held = Object.freeze([Object.freeze({ id: 'far', requests: [], places: [] })]) as unknown as typeof current.held;
    const awaited = Object.freeze([]) as unknown as typeof current.awaited;
    current.held = held; current.awaited = awaited;
    const mark = t.campaign.mark();
    expect([mark.current.held, mark.current.awaited]).toEqual([held, awaited]);
    expect(mark.current.held).toBe(held!); expect(mark.current.awaited).toBe(awaited!);
    current.held = []; delete current.awaited;
    t.campaign.undo(mark);
    expect(t.campaign.tickState.current.held).toBe(held!); expect(t.campaign.tickState.current.awaited).toBe(awaited!);
  });
});

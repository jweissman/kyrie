import { describe, expect, it } from 'bun:test';
import { MenuTree } from '../../src/frame/menu-tree';
import type { PlaceAsked } from '../../src/frame/place-question';
import { Tiny } from '../support/tiny';

// All that can be done to one barred door is behind one row that names it (OR-13762): in Porthalen's market street,
// "Wrench the padlock's hasp out of the old door" and "Push and pull at the corn-store padlock" were two of the four.
const yard = (changes: string, aim = '') => `
  Place yard "the yard" is room outdoors. Place store "the corn-store" is room indoors.
  Place lane "the lane" is room outdoors.
  Passage door "the store door" is door between yard and store. Passage path "the path" is path between yard and lane.
  Thing lock "the padlock" on door { State fastened blocking "". State open "The padlock hangs open.". ${changes} }
  Observe shut_up near lock of lock when state(lock, fastened) "a padlock hangs on the store door.".
  Company party "You" of 1 at yard. ${aim}
  Goal false.`;
const ways = `Change wrench "Wrench the hasp out of the door" from fastened to open.
  Change pick "Pick the padlock" from fastened to open. Change cut "Cut the padlock's bow" from fastened to open.`;
class Yard {
  static async asked(kyr: string, ask?: (rows: PlaceAsked) => string | undefined): Promise<PlaceAsked> {
    const t = await Tiny.start(kyr, { horizon: ['probing'] });
    const framed = MenuTree.framed({ entries: [], screen: t.screen, leaf: t.leaf } as never);
    const of = (at: { asking?: string }): PlaceAsked => MenuTree.question(framed, { kind: 'place', ...at }).place!;
    const first = of({}), asking = ask?.(first);
    return asking ? of({ asking }) : first;
  }
  static labels(p: PlaceAsked): string[] { return p.rows.map(r => r.label); }
  static lock(p: PlaceAsked): string | undefined { return p.rows.find(r => r.id.startsWith('place:lock:'))?.id; }
}

describe('one lock', () => {
  it('has one row, which names its door, and asks for each way of getting it open at one press', async () => {
    const page = await Yard.asked(yard(ways)), labels = Yard.labels(page);
    expect(labels).toContain('The store door…');
    expect(labels.filter(l => /hasp|padlock/.test(l) || l.includes('corn-store'))).toEqual([]);
    const asked = await Yard.asked(yard(ways), Yard.lock);
    expect(asked.says).toBe('A padlock hangs on the store door.');
    expect(asked.rows.map(r => r.command)).toEqual(['wrench', 'pick', 'cut'].map(c => `change_thing(t__lock_${c})`));
  });
  it('leaves the aim its own row for the way it goes on by', async () => {
    const aim = 'Objective in when true until at(party, store) toward store "Get into the corn-store.".';
    const page = await Yard.asked(yard(ways, aim));
    expect([Yard.labels(page).filter(l => l === 'Set out to get into the corn-store').length, page.rows.length <= 4]).toEqual([1, true]);
    const asked = await Yard.asked(yard(ways, aim), Yard.lock);
    expect(asked.rows.map(r => r.command)).toEqual(['pick', 'cut'].map(c => `change_thing(t__lock_${c})`));
  });
});

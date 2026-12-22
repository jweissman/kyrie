import type { Predicate } from 'kyr-lang';
import type { Plan, Slot } from '../src';

// SPIKE. A keep, as its author says it: levels, rooms and closets, from templates, slots and weighted tables.
const call = (name: string, ...args: string[]) => ({ kind: 'call' as const, name, args });
const spare = (who: string): Predicate => ({ kind: 'compare', operator: '>', left: call('spare', who), right: { kind: 'number', value: 0 } });
// Any room of the level (?parent) with a wall to spare; the landing by preference.
const here = { is: call('fills', '?host', '?parent', '?s'), requires: [spare('?host')],
  prefers: [{ when: call('fills', '?host', '?parent', 'slot_landing'), weight: 1 }] };
const chamber = (least: number, most: number, of: Slot['of']): Slot => ({ id: 'chamber', of, least, most, chance: 0.5,
  join: { by: 'opening', host: here, way: 'a low door' } });
// One condition, not three: the binder asks each requirement by itself, so that ?l in one is any level in the next.
const landingOf = (level: string) => ({ is: [call('fills', '?host', '?l', 'slot_landing'), call('made_of', '?l', `template_${level}`),
  call('fills', '?l', '?parent', '?s')].reduce<Predicate>((left, right) => ({ kind: 'and', left, right }), { kind: 'boolean', value: true }),
requires: [spare('?host')] });
const rooms = [{ template: 'bedchamber', weight: 4 }, { template: 'solar', weight: 1 }, { template: 'store', weight: 2 }];
export class Keep {
  static plan(over: Partial<Plan> = {}): Plan {
    return { id: 'keep', seed: 's0', root: 'keep', budget: { places: 40, depth: 6 }, templates: {
      keep: { kind: 'building', names: ['the keep', 'the old tower'], slots: [
        { id: 'ground', of: 'ground', required: true },
        { id: 'upper', of: 'upper', required: true, join: { by: 'stair', host: landingOf('ground'), way: 'a winding stair' } },
        { id: 'cellar', of: 'cellar', chance: 0.7, join: { by: 'stair', host: landingOf('ground'), way: 'the cellar steps' } }] },
      ground: { kind: 'level', names: ['the ground floor'], storey: 0, slots: [{ id: 'landing', of: 'hall', required: true },
        chamber(2, 5, [{ template: 'kitchen', weight: 3 }, { template: 'store', weight: 2 }, { template: 'chapel', weight: 1 }])] },
      upper: { kind: 'level', names: ['the upper floor'], storey: 1, slots: [{ id: 'landing', of: 'gallery', required: true }, chamber(2, 4, rooms)] },
      cellar: { kind: 'level', names: ['the cellar'], storey: -1, slots: [{ id: 'landing', of: 'vault', required: true }, chamber(0, 2, 'store')] },
      hall: { kind: 'room', names: ['the great hall'], ways: 8 }, gallery: { kind: 'room', names: ['the gallery'], ways: 6 },
      vault: { kind: 'room', names: ['the vault'], ways: 4 }, kitchen: { kind: 'room', names: ['the kitchen'], ways: 3 },
      store: { kind: 'room', names: ['a store', 'a lumber room'], ways: 1 }, chapel: { kind: 'room', names: ['the chapel'], ways: 2 },
      solar: { kind: 'room', names: ['the solar'], ways: 2 },
      // A room within a room, recursively composed.
      bedchamber: { kind: 'room', names: ['a bedchamber'], ways: 3, slots: [{ id: 'closet', of: 'store', chance: 0.4,
        join: { by: 'opening', way: 'a jib door' } }] },
    }, ...over };
  }
}

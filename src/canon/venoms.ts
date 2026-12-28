import type { Effect } from 'kyr-lang';
import type { Condition, Overlay, Source } from '../rules/catalog-schema';

interface Venom { weapon: string; status: string; dc: number; loss: string }
type Breed = Overlay & { venom?: Venom; source?: Source };

// Expand a dose into ordinary strike and expiry effects. Only the condition id goes into a save.
// Each wound leaves another dose, even when the first saving throw succeeds.
export class Venoms {
  static compile(breeds: Record<string, Breed>, known: Record<string, unknown>) {
    const conditions: Record<string, Condition> = {}, variations: Record<string, Overlay> = {};
    for (const [id, { venom, ...breed }] of Object.entries(breeds)) {
      variations[id] = breed;
      if (!venom) { continue; }
      const dose = id + '_venom', { weapon, status, dc, loss } = venom;
      if (Object.keys(venom).some(k => !['weapon', 'status', 'dc', 'loss'].includes(k))
        || !breed.attacks?.includes(weapon) || !Object.hasOwn(known, status) || Object.hasOwn(known, dose)
        || !Number.isSafeInteger(dc) || dc < 1 || !/^(?:[1-9]\d*d)?[1-9]\d*$/.test(loss)) {
        throw new Error(`Invalid venom for ${id}`);
      }
      const harm: Effect = { kind: 'apply', target: 'enemy', duration: 144, clock: 'world-time', status,
        amount: { kind: 'deem', expression: loss },
        save: { kind: 'poison', difficulty: { kind: 'literal', value: dc } } };
      breed.riders = { ...breed.riders, [weapon]: [...breed.riders?.[weapon] ?? [], harm,
        { kind: 'apply', status: dose, duration: 1, clock: 'world-time', target: 'enemy' }] };
      conditions[dose] = { name: 'Venom working',
        description: `The wound throbs. The ${id.replaceAll('_', ' ')}’s venom may take hold again within a watch.`,
        lifetime: 'persistent', modifiers: {}, saveKind: 'poison', stacking: 'independent',
        begins: 'The wound on {target} throbs.', ends: 'The venom in {target} has run its course.',
        hooks: { onExpire: [{ ...harm, target: 'self' }] }, source: breed.source ?? { kyr: true } };
    }
    return { conditions, variations };
  }
}

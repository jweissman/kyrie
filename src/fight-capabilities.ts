import type { Capability, CapabilityResult, World } from 'kyr-lang';
import { Effects } from './effects';
import type { EffectContext } from './effect-context';
import type { Fighter } from './model';

// The fantasy rules' operations as Kyr's transitions invoke them
// (packages/kyr-lang/doc/design/ground-up-kyr.md (archived: docs-prune-2026-12-28), §4.3
// and §4.4; the proving case of §19): each a capability that reads the World and gives back the changes to make and the
// events to emit, never a world or a fighter it has changed. What a body keeps besides the World's measures (the most
// health it can have) is read from the bodies it is installed with. Its meaning is the fight's own (Effects), run on a
// copy, so that a heal through a transition and a heal in a fight are the same heal.
export interface Body { maxHp: number }
export class FightCapabilities {
  static of(bodies: (id: string) => Body): Record<string, Capability> {
    return { heal: this.heal.bind(this, bodies) };
  }
  // Hit points given back to the target, by the amount rolled: none to the dead or the whole (Effects.apply's heal),
  // the rest as an increase of its hp, with the fight's own heal event.
  private static heal(bodies: (id: string) => Body, world: World, args: Record<string, string | number>):
    CapabilityResult {
    const target = String(args.target), hp = world.number({ kind: 'call', name: 'hp', args: [target] });
    const body = { ...bodies(target), id: target, hp, statuses: [] } as unknown as Fighter;
    const context = { source: { id: 'transition', kind: 'ability' }, events: [], turn: 0 } as unknown as EffectContext;
    Effects.apply({ kind: 'heal', amount: { kind: 'literal', value: Number(args.amount) }, target: 'ally' }, body,
      Number(args.amount), context);
    const given = body.hp - hp;
    return { changes: given ? [{ kind: 'increase', call: { kind: 'call', name: 'hp', args: [target] },
      value: { kind: 'number', value: given } }] : [],
    events: context.events.map(e => ({ kind: e.type, detail: Object.fromEntries(Object.entries(e)
      .filter(([k, v]) => k !== 'type' && (typeof v === 'number' || typeof v === 'string'))) as Record<string, number> })) };
  }
}

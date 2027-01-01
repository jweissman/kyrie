import { ModuleWriter, type Change, type World } from 'kyr-lang';
import type { Creature } from '../../creature';
import type { Body } from './body';
import type { Band } from './source';

// The changes a source gives, in the few shapes they have.
export class Written {
  static held(name: string, holds: boolean, ...args: string[]): Change {
    return { kind: holds ? 'assert' : 'retract', call: ModuleWriter.call(name, ...args) };
  }
  static measured(name: string, value: number, ...args: string[]): Change {
    return { kind: 'set', call: ModuleWriter.call(name, ...args), value: ModuleWriter.number(value) };
  }
  // A relation from one of them to many things, written as the whole set: what holds now, and the end of what held and
  // no longer does. first: where the thing is the relation's first argument, and they its second (ownedItem).
  static whole({ band, reference }: Body, name: string, now: string[], first = false): Change[] {
    const want = new Set(now), { world } = band.scope, [one, other] = first ? [1, 0] : [0, 1];
    // What holds now of this member, read by the member's place among the relation's arguments.
    const held = first ? world.relatedTo(name, reference) : world.related(name, reference);
    const gone = [...new Set(held.map(r => r.args[other]!))].filter(x => !want.has(x));
    return [...[...want].map(x => [x, true] as const), ...gone.map(x => [x, false] as const)]
      .map(([x, holds]) => this.held(name, holds, ...one ? [x, reference] : [reference, x]));
  }
  // What is open to each of a band to choose (a feat, a perk, a skill), written as the whole set.
  static open({ members, scope }: Band, name: string, of: (c: Creature) => string[]): Change[] {
    return this.rows(scope.world, name, members.map(c => scope.references.get(c.id)!),
      members.flatMap(c => of(c).map(id => [scope.references.get(c.id)!, id])));
  }
  // A relation's rows of these members, whatever they are of, written as the whole set.
  static rows(world: World, name: string, members: readonly string[], rows: readonly string[][]): Change[] {
    const want = new Map(rows.map(args => [args.join('|'), args]));
    return [...[...new Set(members)].flatMap(m => world.related(name, m)).filter(r => !want.has(r.args.join('|')))
      .map(r => this.held(name, false, ...r.args)), ...[...want.values()].map(args => this.held(name, true, ...args))];
  }
}

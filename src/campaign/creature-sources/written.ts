import { ModuleWriter, type Change, type World } from 'kyr-lang';
import type { Creature } from '../creature-rules';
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
  // A relation from one of them to many things, written as the whole set: those that do not hold yet, and the end of
  // what held and no longer does. first: where the thing is the relation's first argument, and they its second
  // (ownedItem).
  static whole({ band, reference }: Body, name: string, now: string[], first = false): Change[] {
    const want = new Set(now), { world } = band.scope, out: Change[] = [];
    // What holds now of this member, read by the member's place among the relation's arguments.
    const held = new Set((first ? world.relatedTo(name, reference) : world.related(name, reference))
      .map(r => r.args[first ? 0 : 1]!));
    for (const x of new Set([...want, ...held])) {
      if (want.has(x) === held.has(x)) { continue; }
      out.push(this.held(name, want.has(x), ...first ? [x, reference] : [reference, x]));
    }
    return out;
  }
  // What is open to each of a band to choose (a feat, a perk, a skill), written as the whole set.
  static open({ members, scope }: Band, name: string, of: (c: Creature) => string[]): Change[] {
    return this.rows(scope.world, name, members.map(c => scope.references.get(c.id)!),
      members.flatMap(c => of(c).map(id => [scope.references.get(c.id)!, id])));
  }
  // A relation's rows of these members, whatever they are of, written as the whole set.
  static rows(world: World, name: string, members: readonly string[], rows: readonly string[][]): Change[] {
    const want = new Map(rows.map(args => [args.join('|'), args])), held = new Map([...new Set(members)]
      .flatMap(m => world.related(name, m)).map(r => [r.args.join('|'), r.args]));
    return [...[...held].filter(([k]) => !want.has(k)).map(([, args]) => this.held(name, false, ...args)),
      ...[...want].filter(([k]) => !held.has(k)).map(([, args]) => this.held(name, true, ...args))];
  }
}

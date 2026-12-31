import type { Call } from 'kyr-lang';
import type { Part } from './placement-writes';

// What a manifest says its placement has settled beforehand (KitManifest.settles, ScenarioManifest.settles): facts,
// each name in them one of its modules' own (`$keepers.keepers`, `drover.missing`), one lent to it (`?post`, `@road`),
// or one the whole world knows.
export class Settled {
  constructor(private readonly facts: readonly string[]) {}
  has(part: Part, call: Call): boolean {
    return this.facts.some(fact => {
      const [, name, inside] = /^(\w+)\((.*)\)$/.exec(fact)!, args = inside!.split(/,\s*/);
      return name === call.name && args.every((a, i) => Settled.is(a, part, call.args[i]!));
    });
  }
  private static is(name: string, part: Part, said: string): boolean {
    const [, of, what] = /^\$?(\w+)\.(\w+)$/.exec(name) ?? [];
    if (of) { return part.name === of && said === `${part.id}__${what}`; }
    return /^[?@]/.test(name) ? part.lent.has(said) : name === said;
  }
}

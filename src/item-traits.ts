import type { ItemCatalog } from './item-catalog';
import { ModuleWriter, type Module } from 'kyr-lang';

// What the rules need to know of each kind of thing a module holds: worn, used up, a light, a light's fuel, food
// (eaten, not used: OR-9162), and what burns what. Asserted once for every kind present, when the module is composed
// and again when a company's gear is declared into it (a candle carried by everyone from the start was never a light:
// no kind in the module had been one). A kind the module only gives later (`Give antidote to actor.`) is one of its
// kinds too: the undertown's antidote for the spiders' bite had been no remedy, never offered for the companion it was
// given for (review A's T91: T24-17).
export class ItemTraits {
  static assert(module: Module, catalog: ItemCatalog) {
    const kinds = new Set([...module.initial.filter(c => c.kind === 'assert' && c.call.name === 'itemKind')
      .map(c => c.call.args[1]!), ...module.entities.filter(e => e.type === 'itemkind' && catalog.has(e.id))
      .map(e => e.id)]);
    // Each looked up once (each had been looked for among every kind, and every fact of the module, for each kind:
    // a tenth of a second of a crossing's composing, OR-5320).
    const fuels = new Set([...kinds].map(k => catalog.get(k).fuel)), at = this.held(module);
    for (const kind of kinds) {
      const definition = catalog.get(kind);
      for (const name of [...(definition.slot ? ['wearable'] : []), ...(definition.use ? ['consumable'] : []),
        ...(/^Apply (torchlit|candlelit) to self/.test(definition.use ?? '') ? ['lightsUp'] : []),
        ...fuels.has(kind) ? ['fuel'] : [], ...definition.food ? ['food'] : []]) {
        this.trait(module, at, name, kind);
      }
      if (definition.fuel && kinds.has(definition.fuel)) { this.trait(module, at, 'burns', kind, definition.fuel); }
    }
  }
  private static readonly traits = ['wearable', 'consumable', 'lightsUp', 'fuel', 'burns', 'food'];
  // The traits the module can say, and what it says of them already.
  private static held(module: Module) {
    const relations = new Set(module.relations.filter(r => this.traits.includes(r.name)).map(r => r.name));
    const said = new Set(module.initial.filter(c => c.kind === 'assert' && relations.has(c.call.name))
      .map(c => [c.call.name, ...c.call.args].join('\u0000')));
    return { relations, said };
  }
  private static trait(module: Module, at: { relations: Set<string>; said: Set<string> }, name: string,
    ...args: string[]) {
    const key = [name, ...args].join('\u0000');
    if (at.relations.has(name) && !at.said.has(key)) {
      at.said.add(key); module.initial.push({ kind: 'assert', call: ModuleWriter.call(name, ...args) });
    }
  }
}

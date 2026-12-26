import { Canon } from './canon';

export class CatalogSymbols {
  private static readonly families = { ability: Canon.abilities, item: Canon.items, calling: Canon.classes,
    ancestry: Canon.ancestries, skill: Canon.skills, trait: Canon.traits, condition: Canon.conditions,
    background: Canon.backgrounds };
  static info(symbol: string) {
    const colon = symbol.indexOf(':'), id = symbol.slice(colon + 1);
    const matches = Object.entries(this.families).filter(([type, table]) =>
      (colon < 0 || symbol.startsWith(`${type}:`)) && Object.hasOwn(table, id));
    if (!matches.length) { throw new Error(`No catalog definition for ${symbol}`); }
    if (matches.length > 1) { throw new Error(`Choose ${matches.map(([t]) => `${t}:${id}`).join(' or ')}`); }
    const [type, table] = matches[0]!, key = `${type}:${id}`;
    const definition = (table as Record<string, unknown>)[id];
    return { kind: 'definition', type, id, key, definition };
  }
  static abilities() { return Object.entries(Canon.abilities).map(([id, a]) => ({ id, name: a.name, kind: a.kind })); }
}

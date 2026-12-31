import type { Module } from 'kyr-lang';
import { Asker } from './asker';

// A country with the shared rules, which says whom of its own it lends (given: a town's by its number alike,
// `s#_innkeeper`).
export class CountryAsker extends Asker {
  constructor(module: Module, private readonly own: string, private readonly given: ReadonlySet<string>) {
    super('a country and the shared rules', module, { types: new Map(module.entities.map(e => [e.id, e.type])),
      words: new Set([...module.relations, ...module.measures, ...module.queries].map(w => w.name)
        .filter(w => !w.startsWith(own))) });
  }
  // Whether this is one of the country's own names, and not of the shared rules.
  its(id: string): boolean { return id.startsWith(this.own); }
  override shared(name: string): boolean { return !this.its(name); }
  static alike(name: string): string { return name.replace(/\d+/g, '#'); }
  override lends(id: string): boolean {
    return !this.its(id) || this.given.has(CountryAsker.alike(id.slice(this.own.length)));
  }
}

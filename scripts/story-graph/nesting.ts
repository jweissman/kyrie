import type { Entity, Module } from 'kyr-lang';

// What each place is within, from itself up.
export class Nesting {
  private readonly byId: ReadonlyMap<string, Entity>;
  private readonly known = new Map<string, readonly string[]>();
  constructor(module: Module) { this.byId = new Map(module.entities.map(e => [e.id, e])); }
  of(place: string): readonly string[] {
    const had = this.known.get(place);
    if (had) { return had; }
    const up: string[] = [];
    for (let e = this.byId.get(place); e?.space && !up.includes(e.id); e = this.byId.get(e.space.parent ?? '')) {
      up.push(e.id);
    }
    this.known.set(place, up);
    return up;
  }
  holds(area: string, place: string): boolean { return this.of(place).includes(area); }
}

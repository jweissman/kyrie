import type { Entity } from './world-definition';
// What a command changed in the world, as values (OR-9505; the owner's architecture review of 24 December,
// asks/2026-12-17-arch-review.md §2): each fact or measure come (+) or gone (-), by its relation's name, its arguments
// and, for a measure, its value; with the relations, the entities and the measures it touched. Made once, where the
// world is compared (World.delta), and carried live with the command (Commanded.delta) to everyone who reads what an
// act did. Its text ("+ knows(party, adit__seam__wonder)", "- carried(region__member_party_1) = 12") is written only
// for the durable history and for diagnostics (lines), and read back only where a history is restored
// (WorldChange.delta): no reader within the engine or the player parses it again.
export interface Changed {
  readonly sign: '+' | '-'; readonly name: string; readonly args: readonly string[]; readonly value?: number;
}
export interface WorldDelta {
  readonly changes: readonly Changed[];
  // The relations whose facts came or went, the measures whose values moved, and every entity named among them.
  readonly relations: ReadonlySet<string>; readonly entities: ReadonlySet<string>;
  readonly measures: ReadonlySet<string>;
  // The installations that came into the world with it, where any did: whose entities, facts and ways are their own.
  readonly installed?: readonly string[];
  // Who and what came into the world with it as itself, brought by no installation (World.introduce): what no fact
  // says of it, its kind, its name and the place it is within; a way opened among them, its two ends its facts'.
  readonly introduced?: readonly Entity[];
}
export class Delta {
  static made(changes: readonly Changed[], introduced: readonly Entity[] = []): WorldDelta {
    const relations = new Set<string>(), entities = new Set(introduced.map(e => e.id)), measures = new Set<string>();
    for (const c of changes) {
      (c.value === undefined ? relations : measures).add(c.name);
      for (const a of c.args) { if (a) { entities.add(a); } }
    }
    return { changes, relations, entities, measures, ...introduced.length ? { introduced } : {} };
  }
  static readonly none: WorldDelta = Delta.made([]);
  // One after another, as one command's (its act, then what was learned by it, then a fight's flight).
  static joined(...deltas: readonly WorldDelta[]): WorldDelta {
    const some = deltas.filter(d => d.changes.length || d.introduced);
    return some.length > 1 ? Delta.made(some.flatMap(d => d.changes), some.flatMap(d => d.introduced ?? []))
      : some[0] ?? Delta.none;
  }
  // The changes of one relation or measure come (or gone).
  static named(delta: WorldDelta, name: string, sign?: '+' | '-'): Changed[] {
    if (!delta.relations.has(name) && !delta.measures.has(name)) { return []; }
    return delta.changes.filter(c => c.name === name && (!sign || c.sign === sign));
  }
  // The facts of one relation come (or gone), each by its arguments.
  static facts(delta: WorldDelta, name: string, sign: '+' | '-' = '+'): (readonly string[])[] {
    return Delta.named(delta, name, sign).map(c => c.args);
  }
  // Whether this very fact came (or went).
  static has(delta: WorldDelta, sign: '+' | '-', name: string, args: readonly string[]): boolean {
    return Delta.named(delta, name, sign).some(c => c.value === undefined && c.args.length === args.length
      && c.args.every((a, i) => a === args[i]));
  }
  // One change as the history writes it, which is also its identity among a history's changes.
  static line(c: Changed): string {
    return `${c.sign} ${c.name}(${c.args.join(', ')})${c.value === undefined ? '' : ` = ${c.value}`}`;
  }
  // The delta's changes as the durable history keeps them (CampaignEvent.changes): their text, at the persistence
  // boundary. Who and what was introduced is no line of it: the history keeps them as they are.
  static lines(delta: WorldDelta): string[] { return delta.changes.map(Delta.line); }
}

import type { Change, Entity, PlaceKind, Signature } from './world-definition';

// What follows of a place from what it is within, said the one way whether it was there from the start (Spatial, as a
// module is assembled) or was made in play (WorldMade): what kinds of place may be within what, and the facts a rule
// can test. Of an entity by its id, wherever the one who asks has it.
export type Placed = (id: string) => Entity | undefined;
export class PlaceFacts {
  private static readonly within: Record<PlaceKind, readonly PlaceKind[]> = {
    plane: [], region: ['plane', 'region'], settlement: ['region'], wilderness: ['region'],
    site: ['region', 'settlement', 'wilderness'], building: ['settlement', 'site', 'wilderness'],
    level: ['settlement', 'wilderness', 'site', 'building', 'level'],
    room: ['settlement', 'wilderness', 'site', 'building', 'level', 'room'],
  };
  static holds(parent: PlaceKind, kind: PlaceKind): boolean { return this.within[kind].includes(parent); }
  // The place and what it is within, from itself up.
  static ancestry(find: Placed, id: string): Entity[] {
    const rows: Entity[] = [], seen = new Set<string>(); let e = find(id);
    while (e?.space && !seen.has(e.id)) {
      rows.push(e); seen.add(e.id); e = e.space.parent ? find(e.space.parent) : undefined;
    }
    return rows;
  }
  // A level of a town or of the hills, not of a building or a site: a terrace, open to the sky, walked onto rather than
  // entered (Low Water's 16: Ammerlin's terraces had to be written as steps, a level sitting only in a site).
  static terrace(level: Entity, find: Placed): boolean {
    const parent = level.space?.parent ? find(level.space.parent) : undefined;
    return level.space?.kind === 'level' && ['settlement', 'wilderness'].includes(parent?.space?.kind ?? '');
  }
  // Containment facts a rule can test: inside a building or dungeon level, unless the place says it is outdoors (a
  // forecourt open to the sky in front of a barrow's door), or a place that says it is indoors; within a settlement.
  // None where the module declares no such thing.
  static of(relations: readonly Signature[], place: Entity, find: Placed): Change[] {
    if (!place.space || !relations.some(r => r.name === 'indoors')) { return []; }
    const line = this.ancestry(find, place.id).slice(1);
    // The nearest that says: the place's own shelter, else the nearest above it that declares one or encloses it (a
    // building, a level not a terrace), as the page reads it (Narrator.shelter): a level declared outdoors had
    // been indoors to the rules and outdoors to the page (LOR-16). Elsewhere above (a book's country) says nothing.
    const near = [place, ...line].find(e => e.space!.shelter && (e === place || e.space!.shelter !== 'elsewhere')
      || e.space!.kind === 'building' || e.space!.kind === 'level' && !this.terrace(e, find));
    const inside = near?.space!.shelter ? near.space.shelter !== 'outdoors' : !!near && near !== place;
    return [...inside ? ['indoors'] : [], ...line.some(e => e.space!.kind === 'settlement') ? ['settled'] : []]
      .map(name => ({ kind: 'assert', call: { kind: 'call', name, args: [place.id] } }));
  }
}

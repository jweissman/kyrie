import type { Call, Entity, Signature, WorldSchema } from 'kyr-lang';

// SPIKE. What a built structure is said in, whatever setting it stands in: its containment is its entities' own (space.
// parent, as every place of Kyr's has); its ways are the facts any world's ways are (connects); and what a building
// needs besides, a wall two rooms share, an opening in a wall, a stair and the storey a level stands at.
export class Structure {
  static readonly relations: Signature[] = [
    // The way, from, to: the shared rules' own relation, so that what is built is walked as any way is.
    { name: 'connects', types: ['passage', 'place', 'place'], exclusive: false },
    { name: 'wall', types: ['boundary', 'place', 'place'], exclusive: false },
    { name: 'opening', types: ['passage', 'boundary'], exclusive: false },
    { name: 'stair', types: ['passage'], exclusive: false },
    { name: 'entrance', types: ['place', 'place'], exclusive: false },
    // What fills which slot of what: the plan's own commitment, by which a slot is filled once and found again.
    { name: 'fills', types: ['place', 'place', 'slot'], exclusive: false },
    { name: 'made_of', types: ['place', 'template'], exclusive: true },
  ];
  static readonly measures: Signature[] = [
    { name: 'storey', types: ['place'], exclusive: false },
    // How many more ways a room's walls will take.
    { name: 'spare', types: ['place'], exclusive: false },
  ];
  static readonly kinds = ['place', 'passage', 'boundary', 'slot', 'template'];
  static schema(entities: Entity[] = []): WorldSchema {
    return { entities, relations: this.relations, measures: this.measures, queries: [] };
  }
  // A world's own schema with the structure's words added, those it declares already kept as it declares them.
  static among(schema: WorldSchema): WorldSchema {
    const has = new Set([...schema.relations, ...schema.measures].map(s => s.name));
    const relations = this.relations.filter(r => !has.has(r.name)), measures = this.measures.filter(m => !has.has(m.name));
    if (!relations.length && !measures.length) { return schema; }
    // (A Kyr module's kinds too: the world reads none, but its compiler checks every signature and thing by them.)
    const { kinds } = schema as { kinds?: string[] };
    return { ...schema, relations: [...schema.relations, ...relations], measures: [...schema.measures, ...measures],
      ...kinds ? { kinds: [...new Set([...kinds, ...this.kinds])] } : {} };
  }
  static call(name: string, ...args: string[]): Call { return { kind: 'call', name, args }; }
}

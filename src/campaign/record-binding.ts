import { ModuleWriter, WorldReceipts, type Call, type Predicate, type SemanticRecord, type RecordNames } from 'kyr-lang';

export class RecordBinding {
  // The same binding for a new installation and a restored one. Keep just the names the record
  // actually refers to, never a copy of the entire installation's vocabulary for every record.
  static bind(r: SemanticRecord, at: RecordNames): SemanticRecord {
    return new RecordBinding(at).bind(r);
  }
  private readonly entities: Record<string, string> = Object.create(null);
  private readonly functions: Record<string, string> = Object.create(null);
  private constructor(private readonly at: RecordNames) {}
  private entity(id: string) {
    const names = this.at.entities;
    if (Object.hasOwn(names, id) && names[id] !== id) { this.entities[id] = names[id]!; return names[id]!; }
    return id;
  }
  private fn(id: string) {
    const names = this.at.functions;
    if (Object.hasOwn(names, id) && names[id] !== id) { this.functions[id] = names[id]!; return names[id]!; }
    return id;
  }
  private call(c: Call): Call {
    if (WorldReceipts.is(c)) {
      const id = WorldReceipts.identity(c.args[0]!);
      return { ...c, args: [id && id.installation === this.at.module
        ? WorldReceipts.key(this.at.installation, id.declaration) : c.args[0]!] };
    }
    return { ...c, name: this.fn(c.name), args: c.args.map(id => this.entity(id)) };
  }
  private predicate(p: Predicate) { return ModuleWriter.conditionCalls(p, c => this.call(c)); }
  private bind(r: SemanticRecord): SemanticRecord {
    const { at, entities, functions } = this, scope = `${at.installation}__`;
    return { ...r, id: `${r.kind}:${at.installation}/${r.name}`, names: { ...at, entities, functions },
      participants: r.participants.map(p => ({ ...p, id: this.entity(p.id) })),
      phases: r.phases.map(ph => ({ ...ph, holds: this.predicate(ph.holds) })),
      requires: r.requires.map(p => this.predicate(p)), effects: r.effects.map(c => {
        const next = { ...c, call: this.call(c.call) };
        if ('value' in next) { next.value = ModuleWriter.calls(next.value, item => this.call(item)); }
        if (next.when) { next.when = this.predicate(next.when); }
        return next;
      }),
      lowered: { rules: r.lowered.rules.map(id => at.shared.includes(id) ? id : scope + id),
        pursuits: [...r.lowered.pursuits], objectives: r.lowered.objectives.map(o => scope + o),
        entities: r.lowered.entities.map(id => this.entity(id)) },
      reads: r.reads.map(id => this.fn(id)), writes: r.writes.map(id => this.fn(id)),
      serves: r.serves.map(c => this.call(c)) };
  }
}

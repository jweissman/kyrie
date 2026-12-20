import type { Module, Operator, Phase, SemanticRecord, World } from 'kyr-lang';

// What a command was within what its authors wrote (OR-9742; the owner's architecture review of 24 December,
// asks/2026-12-24-arch-review.md): who it bound; the incidents of a Situation it was found to serve (Phase.serves: it
// writes what their resolution reads, OR-9506); those it resolved; and each declaration whose phase it moved, from and
// to. Kept in the history by stable identities alone (a record's id, its phases' and incidents' authored ids), so that
// one causal spine runs from the Kyr to the command and on into the history; where each was written is resolved against
// the installed module and its sources by whoever asks (inspect --why command), never kept.
export interface Lineage {
  bound?: Record<string, string>;
  served?: { record: string; incident: string }[];
  resolved?: { record: string; incident: string }[];
  advanced?: { record: string; from: string; to: string }[];
}
export class CommandLineage {
  // The lineage of an act done between two worlds, or none where it served, resolved and moved nothing it can name.
  static of(module: Module, action: Operator, before: World, after: World): Lineage | undefined {
    const bound = action.bindings && Object.keys(action.bindings).length ? { bound: { ...action.bindings } } : {};
    const served: Lineage['served'] = [], resolved: Lineage['resolved'] = [], advanced: Lineage['advanced'] = [];
    for (const record of module.semantic ?? []) {
      if (record.input.kind === 'situation') {
        // The lowerer keeps each resolution in the original incident order, even when core phases come first.
        for (const [n, { id }] of record.input.spec.incidents.entries()) {
          const phase = record.phases.find(p => p.id === id);
          if (this.serves(phase, record, action)) { served.push({ record: record.id, incident: id }); }
          const r = record.requires[n]!;
          if (!before.test(r) && after.test(r)) { resolved.push({ record: record.id, incident: id }); }
        }
      }
      if (!record.phases.length) { continue; }
      const from = this.phase(before, record), to = this.phase(after, record);
      if (from !== to) { advanced.push({ record: record.id, from: from ?? 'no phase', to: to ?? 'no phase' }); }
    }
    const lineage = { ...bound, ...served.length ? { served } : {}, ...resolved.length ? { resolved } : {},
      ...advanced.length ? { advanced } : {} };
    return Object.keys(lineage).length ? lineage : undefined;
  }
  // The phase that holds, the first (WhyProcess.phase's reading, of a world).
  static phase(world: World, record: SemanticRecord): string | undefined {
    return record.phases.find(p => world.test(p.holds))?.id;
  }
  // An act serves a phase it is named in, by its declaration's name, of the record's own installation where the record
  // names one.
  private static serves(phase: Phase | undefined, record: SemanticRecord, action: Operator): boolean {
    const installation = record.names?.installation;
    if (installation && action.identity && action.identity.installation !== installation) { return false; }
    const names = new Set([action.id, action.schema, action.identity?.declaration].filter(Boolean));
    return !!phase?.serves?.some(s => names.has(s));
  }
}

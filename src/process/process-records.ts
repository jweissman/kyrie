import { EntityIndex, type Module, type Objective, type SemanticRecord, SemanticRecords } from 'kyr-lang';
import { CommandLineage } from '../campaign/command-lineage';
import type { ProcessEntry, ProcessIncident, ProcessSource } from './process-view';

// What the authors' own declarations (the semantic records kept beside the rules they were lowered to) say of a
// process: the record that made it, the situations it is part of, what is open in them, and what was done to them.
export class ProcessRecords {
  // The record an aim was lowered from (a Promise's), or none: an aim declared as itself.
  static own(module: Module, id: string): SemanticRecord | undefined {
    return module.semantic?.find(r => r.lowered.objectives.includes(id));
  }
  // The situations of the story an aim was written in, by its id's own namespace (oubliette__); every one, for an aim
  // of no installation's.
  static beside(module: Module, id: string): SemanticRecord[] {
    const own = id.includes('__') ? `${id.split('__')[0]}__` : '';
    return (module.semantic ?? []).filter(r => r.input.kind === 'situation' && (!own || (r.names
      ? own === `${r.names.installation}__`
      : r.name.startsWith(own) || r.participants.some(p => p.id.startsWith(own)))));
  }
  // The phase that holds, by its authored id; where none does, said as the record of commands says it.
  static phase(at: ProcessSource, r: SemanticRecord): string { return CommandLineage.phase(at.world, r) ?? 'no phase'; }
  // A situation as an aim is read: toward whoever and wherever it is of, waiting on each incident not yet resolved and
  // on its own being done, as the world stands (its id says which, so that what is found of it is found again).
  static aim(at: ProcessSource, r: SemanticRecord): Objective {
    const spec = r.input.kind === 'situation' ? r.input.spec : undefined;
    const ends = [...r.requires.slice(0, spec?.incidents.length ?? 0), ...r.phases.filter(p => p.id === 'done')
      .map(p => p.holds)].map((when, n) => ({ when, n })).filter(x => !at.world.test(x.when));
    return { id: `${r.id}|${ends.map(x => x.n).join(',')}`, text: '', toward: [...new Set(r.participants.map(p => p.id))],
      when: ends.length ? SemanticRecords.all(...ends.map(x => x.when)) : { kind: 'boolean', value: true } };
  }
  // The incidents still open, their record's phases holding each open or resolved over the facts its declarations
  // keep; whom each is of by the names they are installed under.
  static open(at: ProcessSource, records: readonly SemanticRecord[]): ProcessIncident[] {
    const byId = EntityIndex.of(at.module.entities).byId;
    return records.flatMap(r => r.input.kind !== 'situation' ? [] : r.input.spec.incidents.flatMap(i => {
      const phase = r.phases.find(p => p.id === i.id);
      if (!phase || !at.world.test(phase.holds)) { return []; }
      const of = i.of.map(local => r.names?.entities[local] ?? local)
        .map(id => byId.has(id) || !r.names ? id : `${r.names.installation}__${id}`);
      return [{ record: r.id, id: i.id, said: i.text, core: i.core, of }];
    }));
  }
  // The commands of the record that served, resolved or moved any of them.
  static history(told: ProcessSource['history'], records: readonly SemanticRecord[]): ProcessEntry[] {
    const ours = new Set(records.map(r => r.id));
    return told.flatMap(e => {
      const { served = [], resolved = [], advanced = [] } = e.lineage ?? {};
      const entry = { command: e.action, elapsed: e.elapsed,
        served: served.filter(s => ours.has(s.record)).map(s => s.incident),
        resolved: resolved.filter(s => ours.has(s.record)).map(s => s.incident),
        moved: advanced.filter(a => ours.has(a.record)).map(({ from, to }) => ({ from, to })) };
      return entry.served.length || entry.resolved.length || entry.moved.length ? [entry] : [];
    });
  }
}

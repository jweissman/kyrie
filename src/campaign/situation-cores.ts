import { EntityIndex, ModuleWriter, type Module, type World } from 'kyr-lang';

// The bands at the core of a situation still open (a Situation's Core incident, unresolved: the oubliette's captain
// in the yard), of the installation an aim is of (its id's own namespace, oubliette__), each still able: the fight the
// aim builds toward (Outmatched.culmination, OR-7728). Read off the situation's semantic record, whose phases hold
// each incident open or resolved over the facts its declarations keep.
export class SituationCores {
  static open(campaign: { module: Module; world: World }, aim: string): string[] {
    const { module, world: w } = campaign, own = aim.includes('__') ? `${aim.split('__')[0]}__` : '';
    const byId = EntityIndex.of(module.entities).byId;
    const cores: string[] = [];
    for (const record of module.semantic ?? []) {
      if (record.input.kind !== 'situation') { continue; }
      if (own && record.names && own !== `${record.names.installation}__`) { continue; }
      if (own && !record.names && !record.name.startsWith(own)
        && !record.participants.some(p => p.id.startsWith(own))) { continue; }
      for (const incident of record.input.spec.incidents) {
        if (!incident.core) { continue; }
        const phase = record.phases.find(p => p.id === incident.id);
        if (!phase || !w.test(phase.holds)) { continue; }
        for (const local of incident.of) {
          const id = record.names?.entities[local] ?? local;
          cores.push(byId.has(id) ? id : `${own}${id}`);
        }
      }
    }
    return [...new Set(cores)].filter(id => byId.get(id)?.type === 'group' && w.test(ModuleWriter.call('able', id)));
  }
}

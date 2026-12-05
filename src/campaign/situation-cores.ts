import { EntityIndex, ModuleWriter, type Module, type World } from 'kyr-lang';

// The bands at the core of a situation still open (a Situation's Core incident, unresolved: the oubliette's captain
// in the yard), of the installation an aim is of (its id's own namespace, oubliette__), each still able: the fight the
// aim builds toward (Outmatched.culmination, OR-7728). Read off the situation's semantic record, whose phases hold
// each incident open or resolved over the facts its declarations keep.
export class SituationCores {
  static open(campaign: { module: Module; world: World }, aim: string): string[] {
    const { module, world: w } = campaign, own = aim.includes('__') ? `${aim.split('__')[0]}__` : '';
    const byId = EntityIndex.of(module.entities).byId;
    const records = (module.semantic ?? []).filter(r => r.kind === 'situation'
      && (!own || r.name.startsWith(own) || r.participants.some(x => x.id.startsWith(own)))
      && !r.phases.some(p => p.id === 'done' && w.test(p.holds)));
    const cores = records.flatMap(r => r.phases.filter(p => p.said.startsWith('core:') && w.test(p.holds))
      .flatMap(p => r.participants.filter(x => x.role === `in ${p.id}`)
        .map(x => byId.has(x.id) ? x.id : `${own}${x.id}`)));
    return [...new Set(cores)].filter(id => byId.get(id)?.type === 'group' && w.test(ModuleWriter.call('able', id)));
  }
}

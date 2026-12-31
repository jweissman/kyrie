import '../src/boot/preload';
import { ModuleParser, SemanticRecords, type Module, type Predicate } from 'kyr-lang';
import { CanonVocabulary } from '../src/canon/canon-vocabulary';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PersonaLint } from '../src/cli/persona-lint';
import { StockOpenings } from '../src/world/stock-openings';

// OR-10218. Count missing author identities and private conditions in incident resolutions independently.
// Follow queries too. A private read calls for review even when the same act also writes a public fact. That a question
// put to the company has been answered (answered_<question>) is the language's own memory of a talk (PutQuestions), as
// acquaintance is, and no latch of the script's.
export class OpeningSpine {
  static async module(id: string): Promise<Module> {
    const o = await StockOpenings.load(NodeBundleSource.shared, id);
    const text = PersonaLint.filled(`data/openings/${id}`, o.source);
    return ModuleParser.parseWithin(CanonVocabulary.context(), text);
  }
  private static latch(r: { name: string; private?: boolean }): boolean {
    return !!r.private && !r.name.startsWith('answered_');
  }
  private static flags(m: Module, predicate: Predicate): string[] {
    const names = new Set<string>();
    SemanticRecords.called(predicate, names);
    for (const name of names) {
      const query = m.queries.find(q => q.name === name);
      if (query) { SemanticRecords.called(query.body, names); }
    }
    return [...m.relations, ...m.measures].filter(r => this.latch(r) && names.has(r.name)).map(r => r.name);
  }
  static async census(id: string, m: Module) {
    const origins = await StockOpenings.written(NodeBundleSource.shared, id, m.actions);
    const unsourced = m.actions.filter(a => !a.identity || a.identity.installation !== id
      || !origins[`${id}__${a.identity.declaration}`]).map(a => a.id);
    const incidents = (m.semantic ?? []).flatMap(r => r.input.kind === 'situation'
      ? r.input.spec.incidents.map(i => ({ incident: `${r.name}/${i.id}`, flags: this.flags(m, i.resolved),
        source: origins[`situation:${id}/${r.name}:${i.id}`] })) : []);
    // A public incident resolution can still hide an act gated by a private latch. Include
    // repeat dialogue here too, so its memory remains visible until it has a semantic record.
    const requirements = m.actions.flatMap(a => this.flags(m, a.requires).map(flag => ({ flag, action: a.id })));
    const privateRequirements = [...new Set(requirements.map(r => r.flag))].sort().map(flag => ({ flag,
      actions: requirements.filter(r => r.flag === flag).map(r => r.action) }));
    const kept = new Set([...m.relations, ...m.measures].filter(r => this.latch(r)).map(r => r.name));
    const privateWrites = m.actions.flatMap(a => [...a.success, ...a.failure].filter(c => kept.has(c.call.name))
      .map(c => ({ action: a.id, flag: c.call.name })));
    return { actions: m.actions.length, unsourced, privateRequirements, privateWrites, privateState: [...kept].sort(),
      incidents: incidents.length,
      missing: incidents.filter(i => !i.source).map(i => i.incident),
      privateReads: incidents.filter(i => i.flags.length) };
  }
}

if (import.meta.main) {
  const id = process.argv[2] ?? 'oubliette';
  console.log(JSON.stringify(await OpeningSpine.census(id, await OpeningSpine.module(id)), null, 2));
}

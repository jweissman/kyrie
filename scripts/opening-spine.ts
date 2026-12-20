import { ModuleParser, SemanticRecords, type Module, type Predicate } from 'kyr-lang';
import { CanonVocabulary } from '../src/canon/canon-vocabulary';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PersonaLint } from '../src/cli/persona-lint';
import { StockOpenings } from '../src/world/stock-openings';

// OR-10218. Count missing author identities and private conditions in incident resolutions independently.
// Follow queries too. A private read calls for review even when the same act also writes a public fact.
export class OpeningSpine {
  static async module(id: string): Promise<Module> {
    const o = await StockOpenings.load(NodeBundleSource.shared, id);
    const text = PersonaLint.filled(`data/openings/${id}`, o.source);
    return ModuleParser.parseWithin(CanonVocabulary.context(), text);
  }
  private static flags(m: Module, predicate: Predicate): string[] {
    const names = new Set<string>();
    SemanticRecords.called(predicate, names);
    for (const name of names) {
      const query = m.queries.find(q => q.name === name);
      if (query) { SemanticRecords.called(query.body, names); }
    }
    return [...m.relations, ...m.measures].filter(r => r.private && names.has(r.name)).map(r => r.name);
  }
  static async census(id: string, m: Module) {
    const origins = await StockOpenings.written(NodeBundleSource.shared, id, m.actions);
    const unsourced = m.actions.filter(a => !a.identity || a.identity.installation !== id
      || !origins[`${id}__${a.identity.declaration}`]).map(a => a.id);
    const incidents = (m.semantic ?? []).flatMap(r => r.input.kind === 'situation'
      ? r.input.spec.incidents.map(i => ({ incident: `${r.name}/${i.id}`, flags: this.flags(m, i.resolved),
        source: origins[`situation:${id}/${r.name}:${i.id}`] })) : []);
    return { actions: m.actions.length, unsourced, incidents: incidents.length,
      missing: incidents.filter(i => !i.source).map(i => i.incident),
      privateReads: incidents.filter(i => i.flags.length) };
  }
}

if (import.meta.main) {
  const id = process.argv[2] ?? 'oubliette';
  console.log(JSON.stringify(await OpeningSpine.census(id, await OpeningSpine.module(id)), null, 2));
}

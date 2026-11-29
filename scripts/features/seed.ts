import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Glob } from 'bun';
import { FeatureMap } from '../feature-map';
import { FeatureCoverage } from './coverage';
import type { Block } from './text';

// A capability's feature file seeded from the pins feature-map.json names for it (its pins: describes of the feature
// pins under test/features and of the experience families' specs): a met scenario for each of a describe's plain
// cases (Spec, In, Test), and a wanted one, toward its spec, for each case declared it.failing or it.todo.
interface Declared { spec: string; describe: string; name: string; state: 'met' | 'missing' | 'unwritten' }

export class FeatureSeed {
  private static specs?: Declared[];
  static declared(root: string): Declared[] {
    if (this.specs) { return this.specs; }
    const atlas = JSON.parse(readFileSync(join(root, 'doc/architecture/features.json'), 'utf8')) as
      { experience: { specs: Record<string, string> }[] };
    const files = [...[...new Glob('test/features/*/*.pin.test.ts').scanSync(root)].sort(),
      ...atlas.experience.flatMap(e => Object.keys(e.specs).map(f => `${f}.test.ts`))];
    return this.specs = [...new Set(files)].flatMap(spec => this.raw(join(root, spec)).map(d => ({ spec, ...d })));
  }
  // A spec's cases as declared, each under the describe last opened before it (FeatureMap.declared's reading), with
  // its name as written (a "missing:" or "unwritten:" lead kept, as the test is named).
  static raw(path: string): Omit<Declared, 'spec'>[] {
    const out: Omit<Declared, 'spec'>[] = [];
    let describe = '';
    for (const c of FeatureCoverage.calls(readFileSync(path, 'utf8'))) {
      if (c.call === 'describe') { describe = c.words; continue; }
      if (c.call !== 'it' || !['it', 'todo', 'failing'].includes(c.how)) { continue; }
      out.push({ describe, name: c.words, state: c.how === 'todo' ? 'unwritten' : c.how === 'failing' ? 'missing' : 'met' });
    }
    return out;
  }
  // The blocks a capability's pins give, in the order its pins name them.
  static blocks(root: string, pins: string[]): Block[] {
    const all = this.declared(root);
    return pins.flatMap(p => all.filter(d => d.describe === p)).map(d => d.state === 'met' && !d.name.includes('${')
      ? { title: d.name, tags: [], fields: [['Spec', d.spec], ['In', d.describe], ['Test', d.name]] }
      : { title: d.name.replace(/^(missing|unwritten): /, ''), tags: [],
        fields: [['Wanted', d.name.replace(/^(missing|unwritten): /, '')],
          ['Toward', `${d.spec} (${d.describe}: ${d.state === 'missing' ? 'it.failing' : 'it.todo'})`]] });
  }
  static pins(capability: string): string[] {
    return FeatureMap.capabilities().find(c => c.id === capability)?.pins ?? [];
  }
}

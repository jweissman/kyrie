import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// A feature file (doc/architecture/registers.md): a capability's words, then its proof. Plain text, Gherkin-like: a
// Feature and its about, a Background apart, and scenarios, each met (a Spec, its In chain of describes, a Test) or
// wanted (no Spec: Wanted, How, Status, Toward). Tags before a Scenario apply to it (@OR-123 @P1 @requirement
// @deferred); the file's name is its capability's id. A line indented further than its key's continues it. Read
// only; nothing here imports the instruments, so the register's reader can read the files too.
export type Kind = 'defect' | 'requirement' | 'direction';
export interface Proof { spec: string; within: string[]; test?: string }
export interface Scenario {
  title: string; tags: string[]; line: number;
  id?: string; pri?: string; kind?: Kind; deferred: boolean;
  spec?: string; within: string[]; test?: string;
  // The proofs named before the last one, where a scenario names several; read them all with FeatureFiles.proofs.
  earlier?: Proof[];
  fields: Record<string, string>;
}
export interface FeatureFile {
  path: string; capability: string; title: string; about: string; background: string[]; scenarios: Scenario[];
}

export class FeatureFiles {
  static readonly dir = 'doc/features';
  static readonly keys = ['Spec', 'In', 'Test', 'Wanted', 'How', 'Status', 'Sources', 'Toward', 'When', 'Note'];
  static readonly aspects: Record<string, string> = { I: 'I-play', II: 'II-world', III: 'III-simulation',
    IV: 'IV-experience', V: 'V-language', VI: 'VI-platform' };
  static path(aspect: string, capability: string): string {
    return `${this.dir}/${this.aspects[aspect] ?? aspect}/${capability}.feature`;
  }
  // Every feature file under doc/features, parsed, in path order.
  static all(root: string): FeatureFile[] {
    const base = join(root, this.dir);
    if (!existsSync(base)) { return []; }
    return readdirSync(base, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort()
      .flatMap(dir => readdirSync(join(base, dir)).filter(f => f.endsWith('.feature')).sort()
        .map(f => this.parse(readFileSync(join(base, dir, f), 'utf8'), `${this.dir}/${dir}/${f}`)));
  }
  static parse(text: string, path: string): FeatureFile {
    const out: FeatureFile = { path, capability: '', title: '', about: '', background: [], scenarios: [] };
    let tags: string[] = [], mode: 'head' | 'about' | 'background' | 'scenario' = 'head';
    let field: { key: string; indent: number } | undefined;
    const about: string[] = [];
    text.split('\n').forEach((raw, i) => {
      const line = raw.trim(), indent = raw.length - raw.trimStart().length;
      // A comment, a tag line and a head stand at the margin or a scenario's (two); deeper, a line is a field's.
      if (!line || raw.startsWith('#')) { field = undefined; return; }
      if (indent <= 2 && line.startsWith('@')) { tags.push(...line.split(/\s+/).filter(t => t.startsWith('@'))); return; }
      const head = indent <= 2 ? /^(Feature|Background|Scenario):\s*(.*)$/.exec(line) : null;
      if (head) {
        field = undefined;
        if (head[1] === 'Feature') {
          out.title = head[2]!;
          out.capability = path.replace(/^.*\//, '').replace(/\.feature$/, '');
          mode = 'about';
        } else if (head[1] === 'Background') { mode = 'background'; } else {
          out.scenarios.push(this.scenario(head[2]!, tags, i + 1));
          mode = 'scenario';
        }
        tags = [];
        return;
      }
      if (mode === 'about') { about.push(line); return; }
      if (mode === 'background') { out.background.push(line); return; }
      if (mode !== 'scenario') { return; }
      field = this.body(out.scenarios.at(-1)!, line, indent, field);
    });
    out.about = about.join(' ');
    return out;
  }
  // One line of a scenario's body: a key's first line, or a continuation of the key above it.
  private static body(s: Scenario, line: string, indent: number, field?: { key: string; indent: number }):
  { key: string; indent: number } | undefined {
    const keyed = /^([A-Z][a-z]+):\s*(.*)$/.exec(line);
    if (keyed && this.keys.includes(keyed[1]!) && !(field && indent > field.indent)) {
      const [key, value] = [keyed[1]!, keyed[2]!];
      // A Spec, In or Test after a whole proof begins another. A Test alone shares the Spec and the chain before it.
      // A Spec after one left with no Test begins another too: the one left is kept, and does not hold.
      if (['Spec', 'In', 'Test'].includes(key) && s.spec && s.test) {
        (s.earlier ??= []).push({ spec: s.spec, within: s.within, test: s.test });
        s.within = key === 'Test' ? [...s.within] : [];
        delete s.test;
      } else if (key === 'Spec' && s.spec) {
        (s.earlier ??= []).push({ spec: s.spec, within: s.within });
        s.within = [];
      }
      if (key === 'In') { s.within.push(value); } else { s.fields[key] = value; }
      if (key === 'Spec') { s.spec = value; }
      if (key === 'Test') { s.test = value; }
      return { key, indent };
    }
    if (field && field.key !== 'In') {
      s.fields[field.key] = `${s.fields[field.key] ?? ''} ${line}`.trim();
      if (field.key === 'Test') { s.test = s.fields.Test; }
      return field;
    }
    s.fields.Note = `${s.fields.Note ?? ''} ${line}`.trim();
    return undefined;
  }
  private static scenario(title: string, tags: string[], line: number): Scenario {
    const id = tags.map(t => t.slice(1)).find(t => /^[A-Z][A-Z0-9]*-[0-9A-Za-z-]+$/.test(t) && !/^P\d$/.test(t));
    const pri = tags.map(t => t.slice(1)).find(t => /^P\d$/.test(t));
    const kind = (['requirement', 'direction', 'defect'] as Kind[]).find(k => tags.includes(`@${k}`));
    return { title, tags: [...tags], line, ...id ? { id } : {}, ...pri ? { pri } : {}, ...kind ? { kind } : {},
      deferred: tags.includes('@deferred'), within: [], fields: {} };
  }
  static met(s: Scenario): boolean { return !!s.earlier || (!!s.spec && !!s.test); }
  // Each proof of a met scenario, as a scenario of that proof alone, in the order written. One begun and left with no
  // Test is among them, so that it fails and is not passed over.
  static proofs(s: Scenario): Scenario[] {
    const { earlier = [], ...last } = s;
    return [...earlier.map(p => ({ ...last, test: undefined, ...p })), last];
  }
  // The pattern bun test is given for a met scenario: its describes and its name, at the end of the full name.
  static pattern(s: Scenario): string {
    return `(^| )${[...s.within, s.test!].map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join(' ')}$`;
  }
  // The full name bun reports a test under (its describes, outermost first, and its name), for matching a report.
  static named(s: Scenario): string { return [...s.within, s.test!].join(' '); }
}

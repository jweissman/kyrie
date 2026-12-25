// The things of the catalog through their pipeline (the owner, 24 December: "a content pipeline … (a) defined, (b)
// usable, (c) aligned, (d) placed, (e) useful, (f) closely-integrated"; asks/2026-12-17-gear.md, OR-9860): each kind
// of thing in data/catalog/items read, without a world, for how far along it is.
//   defined    in the catalog;
//   usable     the rules can do something with it: a field they read (worn, a weapon, armour, used up, a light's fuel,
//              an aid to a check, a capability granted, a charm, what it carries), or a condition of the world's own
//              Kyr or scripts that asks for it by name;
//   aligned    usable, and what its description promises is what it does: a description that says what it is for
//              ("for starting fires", "to slow down pursuers") with no mechanic behind it is not;
//   placed     a life can come by it: named in a shop's stock, a kit, a table drawn from, or a story's own data;
//   useful     placed, and something asks for it: a condition names it, or a fight, a check or a body reads it;
//   integrated useful, and named by three or more stories, places or tables.
// Each count is held by a ratchet that only rises (ratchets.json's item-pipeline.<stage>; test/small/item-pipeline).
//   bun scripts/census/item-pipeline.ts [--items] [--file gear]
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

export type Stage = 'defined' | 'usable' | 'aligned' | 'placed' | 'useful' | 'integrated';
export interface ItemReading {
  id: string; file: string; name: string; stages: Stage[]; asked: string[]; named: string[]; promise?: string;
}
export class ItemPipeline {
  static readonly root = resolve(import.meta.dir, '..', '..');
  static readonly stages: Stage[] = ['defined', 'usable', 'aligned', 'placed', 'useful', 'integrated'];
  // The fields of a record the rules read (ItemTraits, the fight, the body, checks, perks).
  static readonly working = ['slot', 'weapon', 'armor', 'use', 'modifiers', 'charm', 'grants', 'hooks', 'tool', 'aids',
    'fuel', 'carries', 'charges', 'food'];
  // Of those, what a fight, a check or the body reads whatever the story: a worn thing that changes nothing is not.
  static readonly telling = ['weapon', 'armor', 'use', 'modifiers', 'charm', 'grants', 'aids', 'tool', 'fuel', 'carries',
    'food'];
  static readonly treasure = ['gems', 'valuables'];
  // Where a thing is named without a life coming by it: the catalog itself, its pictures, Orsino's source, and specs.
  static readonly unplaced = [/^catalog\/items\//, /^catalog\/orsino\//, /^paintings\//, /\/specs\//, /^sources\//];
  // A description that says what the thing is for.
  static readonly promises = new RegExp(String.raw`\b(?:for|to) ([a-z]+ing\b[^.,;]*|[a-z]+ (?:down|up|out|off)\b[^.,;]*)`
    + String.raw`|\bcan be ([a-z]+ed\b[^.,;]*)`);
  // A line of Kyr or a script that asks for a thing: a condition, not a placing.
  static readonly asking = /\b(?:Requires|when|unless|if|needs?|holding|carries|carrying|has|have|wields?|wearing)\b/;
  static records(): { id: string; file: string; record: Record<string, unknown> }[] {
    const dir = join(this.root, 'data', 'catalog', 'items');
    return readdirSync(dir).filter(f => f.endsWith('.json')).sort().flatMap(f => {
      const items = (JSON.parse(readFileSync(join(dir, f), 'utf8')) as { items: Record<string, Record<string, unknown>> }).items;
      return Object.entries(items).map(([id, record]) => ({ id, file: f.replace(/\.json$/, ''), record }));
    });
  }
  // Every file of data/ a life can come by things through, with its text.
  static texts(dir = join(this.root, 'data'), out: { path: string; text: string }[] = []): { path: string; text: string }[] {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name), path = relative(join(this.root, 'data'), full);
      if (statSync(full).isDirectory()) { this.texts(full, out); continue; }
      if (!/\.(json|kyr|kyrt|scene)$/.test(name) || this.unplaced.some(r => r.test(path))) { continue; }
      out.push({ path, text: readFileSync(full, 'utf8') });
    }
    return out;
  }
  // A line of Kyr less its quoted text and its comment.
  static kyr(line: string): string { return line.replace(/\/\/.*$/, '').replace(/"(?:[^"\\]|\\.)*"/g, '""'); }
  // What of a file names things as code, not as words in prose or speech: Kyr less its quoted text and comments; of
  // JSON, each string that is an id or a Kyr statement (never a description); of a script, its conditions in brackets,
  // its facts in parentheses and its fenced Kyr.
  static code(path: string, text: string): string[] {
    if (path.endsWith('.json')) {
      return [...text.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map(m => m[1]!)
        .filter(v => !/\s/.test(v) || /^(?:Give|Sells|Buys|Requires|Assert|Retract)\b|\b[a-z][A-Za-z]*\(/.test(v));
    }
    if (/\.kyrt?$/.test(path)) { return text.split('\n').map(l => this.kyr(l)); }
    const out: string[] = [];
    let fenced = false;
    for (const line of text.split('\n')) {
      if (/^\s*```/.test(line)) { fenced = !fenced; continue; }
      if (fenced) { out.push(this.kyr(line)); continue; }
      out.push(...[...line.matchAll(/\[([^\]]*)\]|\(([^()]*)\)/g)].map(m => m[1] ?? m[2]!));
    }
    return out;
  }
  // Each word of code in each file, once: where it is named, and where a condition names it. A kind is an argument or a
  // value, never a relation of the same name (sallowfield's caltrops(party), a flag).
  static index(): { namedIn: Map<string, Set<string>>; askedIn: Map<string, Set<string>> } {
    const namedIn = new Map<string, Set<string>>(), askedIn = new Map<string, Set<string>>();
    for (const t of this.texts()) {
      for (const line of this.code(t.path, t.text)) {
        const asks = this.asking.test(line);
        for (const m of line.matchAll(/[A-Za-z0-9_]+(?![A-Za-z0-9_(])/g)) {
          this.note(namedIn, m[0], t.path);
          if (asks) { this.note(askedIn, m[0], t.path); }
        }
      }
    }
    return { namedIn, askedIn };
  }
  private static note(index: Map<string, Set<string>>, word: string, path: string) {
    if (!index.has(word)) { index.set(word, new Set()); }
    index.get(word)!.add(path);
  }
  static read(): ItemReading[] {
    const { namedIn, askedIn } = this.index();
    return this.records().map(({ id, file, record }) => {
      const named = [...namedIn.get(id) ?? []], asked = [...askedIn.get(id) ?? []];
      // A treasure's use is its price: a gem or a valuable is for selling.
      const sold = this.treasure.includes(file) && typeof record.value === 'number';
      const works = sold || this.working.some(f => record[f] !== undefined);
      const tells = sold || this.telling.some(f => record[f] !== undefined);
      const m = this.promises.exec(String(record.description ?? '')), promise = m ? (m[1] ?? m[2])!.trim() : undefined;
      const usable = works || asked.length > 0;
      // A promise kept: a mechanic that tells, or the world asking for it by name; a thing that promises nothing and
      // works is aligned too (a sword is for nothing but its weapon).
      const aligned = usable && (!promise || tells || asked.length > 0);
      const placed = named.length > 0, useful = placed && (tells || asked.length > 0);
      const stages: Stage[] = ['defined', ...usable ? ['usable' as const] : [], ...aligned ? ['aligned' as const] : [],
        ...placed ? ['placed' as const] : [], ...useful ? ['useful' as const] : [],
        ...useful && named.length >= 3 ? ['integrated' as const] : []];
      return { id, file, name: String(record.name ?? id), stages, asked, named, ...promise ? { promise } : {} };
    });
  }
  static counts(readings = this.read()): Record<Stage, number> {
    return Object.fromEntries(this.stages.map(s => [s, readings.filter(r => r.stages.includes(s)).length])) as
      Record<Stage, number>;
  }
  // Each stage's count, as ratchets that only rise (ratchets.json's item-pipeline.<stage>).
  static rising(): Record<string, { direction: 'max'; value: number }> {
    return Object.fromEntries(Object.entries(this.counts()).map(([stage, value]) =>
      [`item-pipeline.${stage}`, { direction: 'max' as const, value }]));
  }
  static table(readings: ItemReading[]): string {
    const files = [...new Set(readings.map(r => r.file))];
    return [`${''.padEnd(12)} ${'defined'.padStart(4)}  ${this.stages.slice(1).map(s => s.padStart(11)).join('')}`,
      ...files.map(f => this.row(f, readings.filter(r => r.file === f))), this.row('all', readings)].join('\n');
  }
  private static row(label: string, rs: ItemReading[]): string {
    return `${label.padEnd(12)} ${String(rs.length).padStart(4)}  `
      + this.stages.slice(1).map(s => String(rs.filter(r => r.stages.includes(s)).length).padStart(11)).join('');
  }
}

if (import.meta.main) {
  const args = process.argv.slice(2), readings = ItemPipeline.read();
  console.log(ItemPipeline.table(readings));
  if (args.includes('--items')) {
    const only = args.includes('--file') ? args[args.indexOf('--file') + 1] : undefined;
    for (const r of readings.filter(r => !only || r.file === only)) {
      const last = r.stages.at(-1)!;
      console.log(`${r.file.padEnd(12)} ${r.id.padEnd(24)} ${last.padEnd(10)} named ${String(r.named.length).padStart(3)}`
        + ` asked ${String(r.asked.length).padStart(2)}${r.promise ? `  promises "${r.promise}"` : ''}`);
    }
  }
}

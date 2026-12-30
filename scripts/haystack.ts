#!/usr/bin/env bun
// Haystack is the file-backed control plane for Kyrie's issues. Markdown remains authoritative; this command
// composes the register, feature files, executable proofs, planning views and health instruments behind one API.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { FeatureCoverage } from './features/coverage';
import { FeatureFiles, type Kind, type Scenario } from './features/file';
import { FeatureRunner } from './features/run';
import { Features } from './features';
import { PlanningInstruments } from './planning-instruments';
import { PlanningViews } from './planning-views';
import { RegisterKinds } from './register-kinds';
import { RegisterTickets, type Row } from './register-tickets';

type Format = 'text' | 'json';
interface Options { values: Map<string, string>; flags: Set<string>; words: string[] }
interface Bronze {
  rows: Row[]; files: ReturnType<typeof FeatureFiles.all>; capabilities: ReturnType<typeof FeatureCoverage.map>;
  ratchets: RatchetSource[];
}
interface RatchetSource { path: string; family: string; values: number; valid: boolean; error?: string }
interface Silver {
  bronze: Bronze; covered: ReturnType<typeof Features.covered>; planningFaults: string[]; duplicateIds: string[];
}
interface Verification {
  dimensions: { planning: number; proofs: number; census: number; ratchets: number };
  failures: string[]; stats: Record<string, number>;
}

export class Haystack {
  // Bronze is authored or measured evidence; silver is normalized facts; gold is a consumer-specific verdict.
  // Nothing gold is written back as a second source of truth.
  static bronze(): Bronze {
    return { rows: this.rows(), files: FeatureFiles.all(RegisterTickets.root),
      capabilities: FeatureCoverage.map(RegisterTickets.root), ratchets: this.ratchetSources() };
  }
  static silver(bronze = this.bronze()): Silver {
    const ids = new Map<string, number>();
    for (const r of bronze.rows) { ids.set(r.id, (ids.get(r.id) ?? 0) + 1); }
    return { bronze, covered: Features.covered(), planningFaults: PlanningViews.faults(),
      duplicateIds: [...ids].filter(([, n]) => n > 1).map(([id]) => id) };
  }
  static gold(silver = this.silver()): Verification {
    const proofFailures = silver.covered.flatMap(c => c.failing.map(f => `${c.id}: ${f.why}`));
    const kept = Features.kept() ?? [], lacking = silver.covered.filter(c => !c.represented).map(c => c.id);
    const census = [...lacking.filter(id => !kept.includes(id)).map(id => `${id}: newly lacks a representative`),
      ...kept.filter(id => !lacking.includes(id)).map(id => `${id}: census still lists a represented capability`)];
    const ratchets = silver.bronze.ratchets.filter(r => !r.valid).map(r => `${r.path}: ${r.error}`);
    const planning = [...silver.planningFaults, ...silver.duplicateIds.map(id => `duplicate issue id ${id}`)];
    const scenarios = silver.bronze.files.flatMap(f => f.scenarios), met = scenarios.filter(FeatureFiles.met);
    return { dimensions: { planning: planning.length, proofs: proofFailures.length, census: census.length,
      ratchets: ratchets.length }, failures: [...planning.map(x => `planning: ${x}`),
        ...proofFailures.map(x => `proof: ${x}`), ...census.map(x => `census: ${x}`),
        ...ratchets.map(x => `ratchet: ${x}`)], stats: { issues: silver.bronze.rows.length,
        capabilities: silver.bronze.capabilities.length, featureFiles: silver.bronze.files.length,
        scenarios: scenarios.length, met: met.length, wanted: scenarios.length - met.length,
        represented: silver.covered.filter(c => c.represented).length, ratchetSources: silver.bronze.ratchets.length,
        ratchetValues: silver.bronze.ratchets.reduce((n, r) => n + r.values, 0) } };
  }
  static options(args: string[]): Options {
    const values = new Map<string, string>(), flags = new Set<string>(), words: string[] = [];
    for (let i = 0; i < args.length; i += 1) {
      const a = args[i]!;
      if (!a.startsWith('--')) { words.push(a); continue; }
      const [key, inline] = a.slice(2).split('=', 2);
      if (inline !== undefined) { values.set(key!, inline); continue; }
      if (args[i + 1] && !args[i + 1]!.startsWith('--')) { values.set(key!, args[++i]!); } else { flags.add(key!); }
    }
    return { values, flags, words };
  }
  static value(o: Options, key: string, required = false): string {
    const value = o.values.get(key) ?? '';
    if (required && !value.trim()) { throw new Error(`--${key} is required`); }
    return value;
  }
  static rows(): Row[] { return RegisterTickets.every(); }
  private static kinds?: ReturnType<typeof RegisterKinds.read>;
  static kind(row: Row): Kind {
    return row.kind ?? RegisterKinds.kind(row.id, this.kinds ??= RegisterKinds.read());
  }
  static selected(o: Options): Row[] {
    const state = this.value(o, 'state'), kind = this.value(o, 'kind'), cap = this.value(o, 'capability');
    return this.rows().filter(r => (!state || r.state === state) && (!kind || this.kind(r) === kind)
      && (!cap || r.capability === cap || r.feature === cap));
  }
  static issueLine(r: Row): string {
    return `${r.id.padEnd(9)} ${r.pri.padEnd(3)} ${this.kind(r).padEnd(11)} ${r.state.padEnd(10)} `
      + `${(r.capability ?? r.feature).padEnd(26)} ${r.what}`;
  }
  static issues(o: Options): number {
    const rows = this.selected(o);
    if (o.flags.has('json')) { console.log(JSON.stringify(rows, null, 2)); }
    else { console.log(rows.map(r => this.issueLine(r)).join('\n')); console.log(`${rows.length} issues`); }
    return 0;
  }
  static show(id: string, format: Format): number {
    const row = this.rows().find(r => r.id === id);
    if (!row) { console.error(`no issue ${id}`); return 2; }
    const proof = this.proofs(row);
    if (format === 'json') { console.log(JSON.stringify({ ...row, kind: this.kind(row), proof }, null, 2)); return 0; }
    console.log([this.issueLine(row), `status: ${row.status}`, `source: ${row.wanted ?? RegisterTickets.bugs}`,
      ...proof.flatMap(FeatureFiles.proofs).map(p => `proof: ${p.spec} :: ${FeatureFiles.named(p)}`)].join('\n'));
    return 0;
  }
  static proofs(row: Row): Scenario[] {
    return FeatureFiles.all(RegisterTickets.root).flatMap(f => f.scenarios
      .filter(s => FeatureFiles.met(s) && (s.id === row.id || (!!row.capability && row.capability === f.capability))));
  }
  static validate(target: string): number {
    const files = FeatureFiles.all(RegisterTickets.root);
    if (target === 'all' || files.some(f => f.capability === target)) { return Features.run(target); }
    const row = this.rows().find(r => r.id === target);
    if (!row) { console.error(`no issue or capability ${target}`); return 2; }
    const exact = files.some(f => f.scenarios.some(s => s.id === target && FeatureFiles.met(s)));
    const chosen = files.map(f => ({ ...f, scenarios: f.scenarios.filter(s => FeatureFiles.met(s)
      && (exact ? s.id === target : f.capability === row.capability)) }))
      .filter(f => f.scenarios.length);
    if (!chosen.length) {
      console.error(`${target} has no executable scenario; add Spec, In and Test to its feature scenario`);
      return 1;
    }
    const ran = FeatureRunner.run(RegisterTickets.root, chosen);
    console.log(FeatureRunner.said(ran).join('\n'));
    return ran.some(r => r.result === 'fail' || r.result === 'pending') ? 1 : 0;
  }
  static async report(name: string, o: Options): Promise<number> {
    if (name === 'coverage') { console.log(Features.said().join('\n')); return 0; }
    if (name === 'views') { return PlanningViews.main(); }
    if (['defects', 'atlas', 'roadmap', 'trend', 'next', 'health', 'exit'].includes(name)) {
      return PlanningInstruments.run([name, ...o.flags.has('full') ? ['--full'] : [], '--no-record']);
    }
    if (name === 'overview') {
      console.log(PlanningViews.said().join('\n'));
      console.log(''); console.log(Features.said().join('\n'));
      return PlanningViews.faults().length ? 1 : 0;
    }
    console.error(`unknown report ${name}`); return 2;
  }
  static gate(): number {
    return this.verify(false);
  }
  static verify(json: boolean): number {
    FeatureCoverage.forget();
    const result = this.gold();
    if (json) { console.log(JSON.stringify(result, null, 2)); return result.failures.length ? 1 : 0; }
    for (const failure of result.failures) { console.error(failure); }
    console.log(`haystack: ${Object.entries(result.dimensions).map(([k, n]) => `${n} ${k}`).join(' · ')}`);
    console.log(`verified quasi-statically: ${result.stats.met} met feature pins across `
      + `${result.stats.capabilities} capabilities; ${result.stats.ratchetValues} held values in `
      + `${result.stats.ratchetSources} ratchet sources`);
    return result.failures.length ? 1 : 0;
  }
  static ratchetSources(): RatchetSource[] {
    const roots = ['doc/architecture', 'doc/lookbook', 'scripts', 'test'];
    const paths = [join(RegisterTickets.root, 'ratchets.json'), ...roots.flatMap(root => this.walk(join(RegisterTickets.root, root)))]
      .filter(path => /(?:baseline|ratchets?|census)\.json$/.test(path))
      .filter(path => !path.endsWith('/scripts/quality/baseline.json') && !path.endsWith('/scripts/quantity/baseline.json'))
      .filter(path => !path.endsWith('/doc/lookbook/frame-census.json'))
      .map(path => path.slice(RegisterTickets.root.length + 1)).sort();
    return paths.map(path => {
      try {
        const value = JSON.parse(readFileSync(join(RegisterTickets.root, path), 'utf8')) as unknown;
        return { path, family: this.ratchetFamily(path), values: this.numericLeaves(value), valid: true };
      } catch (error) {
        return { path, family: this.ratchetFamily(path), values: 0, valid: false,
          error: error instanceof Error ? error.message : String(error) };
      }
    });
  }
  static walk(path: string): string[] {
    if (!existsSync(path)) { return []; }
    return readdirSync(path, { withFileTypes: true }).flatMap(entry => {
      const child = join(path, entry.name);
      return entry.isDirectory() ? this.walk(child) : [child];
    });
  }
  static numericLeaves(value: unknown): number {
    if (typeof value === 'number') { return 1; }
    if (Array.isArray(value)) { return value.reduce((n, child) => n + this.numericLeaves(child), 0); }
    if (value && typeof value === 'object') {
      return Object.values(value).reduce((n: number, child) => n + this.numericLeaves(child), 0);
    }
    return 0;
  }
  static ratchetFamily(path: string): string {
    if (path === Features.census) { return 'feature-census'; }
    if (path.includes('/quality/')) { return 'quality'; }
    if (path.includes('/quantity/')) { return 'quantity'; }
    if (path.startsWith('test/')) { return 'test'; }
    return 'architecture';
  }
  static ratchets(json: boolean): number {
    const sources = this.ratchetSources();
    if (json) { console.log(JSON.stringify(sources, null, 2)); }
    else {
      for (const r of sources) { console.log(`${r.valid ? '✓' : '✗'} ${r.family.padEnd(16)} `
        + `${String(r.values).padStart(4)}  ${r.path}${r.error ? ` — ${r.error}` : ''}`); }
      console.log(`${sources.length} ratchet sources, ${sources.reduce((n, r) => n + r.values, 0)} numeric held values`);
    }
    return sources.some(r => !r.valid) ? 1 : 0;
  }
  static mutation(action: 'add' | 'remove', o: Options): number {
    if (action === 'remove') { return this.remove(this.value(o, 'id', true), o.flags.has('apply')); }
    const kind = this.value(o, 'kind', true) as Kind;
    if (!(['defect', 'requirement', 'direction'] as string[]).includes(kind)) {
      throw new Error('--kind must be defect, requirement or direction');
    }
    return kind === 'defect' ? this.addDefect(o) : this.addWanted(kind, o);
  }
  static addDefect(o: Options): number {
    const id = this.value(o, 'id', true), what = this.value(o, 'what', true), pri = this.value(o, 'priority', true);
    const capability = this.value(o, 'capability', true), source = this.value(o, 'source') || 'haystack';
    if (this.rows().some(r => r.id === id)) { throw new Error(`${id} already exists`); }
    const mapped = FeatureCoverage.map(RegisterTickets.root).find(c => c.id === capability);
    if (!mapped) { throw new Error(`unknown capability ${capability}`); }
    const row = `| ${id} | ${what.replaceAll('|', '\\|')} | ${source.replaceAll('|', '\\|')} |  | open (`
      + `${new Date().toISOString().slice(0, 10)}) | ${pri} |  | ${capability} | |`;
    const path = join(RegisterTickets.root, RegisterTickets.bugs), text = readFileSync(path, 'utf8');
    const next = this.insertAspect(text, mapped.aspect, row);
    return this.write(path, next, row, o.flags.has('apply'));
  }
  static insertAspect(text: string, aspect: string, row: string): string {
    const n = ['I', 'II', 'III', 'IV', 'V', 'VI'].indexOf(aspect) + 1;
    if (!n) { throw new Error(`unknown aspect ${aspect}`); }
    const start = text.search(new RegExp(`^## ${n}\\.`, 'm'));
    if (start < 0) { throw new Error(`buglist has no aspect ${aspect}`); }
    const after = text.slice(start + 1).search(/^## /m), end = after < 0 ? text.length : start + 1 + after;
    const section = text.slice(start, end), rows = [...section.matchAll(/^\| [A-Z][A-Z0-9-]+ .*\|$/gm)];
    const last = rows.at(-1);
    if (!last) { throw new Error(`aspect ${aspect} has no bug table`); }
    const at = start + last.index! + last[0].length;
    return `${text.slice(0, at)}\n${row}${text.slice(at)}`;
  }
  static addWanted(kind: Kind, o: Options): number {
    const id = this.value(o, 'id', true), title = this.value(o, 'what', true), pri = this.value(o, 'priority', true);
    const capability = this.value(o, 'capability', true), how = this.value(o, 'how', true);
    if (this.rows().some(r => r.id === id)) { throw new Error(`${id} already exists`); }
    const file = FeatureFiles.all(RegisterTickets.root).find(f => f.capability === capability);
    if (!file) { throw new Error(`unknown capability ${capability}`); }
    const block = `  @${id} @${pri} @${kind}\n  Scenario: ${title}\n    Wanted: ${title}\n    Status: open (`
      + `${new Date().toISOString().slice(0, 10)})\n    How: ${how}\n`;
    const path = join(RegisterTickets.root, file.path), text = readFileSync(path, 'utf8').trimEnd();
    return this.write(path, `${text}\n\n${block}`, block.trimEnd(), o.flags.has('apply'));
  }
  static remove(id: string, apply: boolean): number {
    const row = this.rows().find(r => r.id === id);
    if (!row) { throw new Error(`no issue ${id}`); }
    const path = join(RegisterTickets.root, row.wanted ?? RegisterTickets.bugs), text = readFileSync(path, 'utf8');
    let next = text;
    if (!row.wanted) { next = text.split('\n').filter(line => !line.startsWith(`| ${id} |`)).join('\n'); }
    else {
      const lines = text.split('\n'), tag = lines.findIndex(line => line.trim().split(/\s+/).includes(`@${id}`));
      if (tag < 0) { throw new Error(`cannot locate ${id} in ${row.wanted}`); }
      let end = tag + 2;
      while (end < lines.length && !/^ {2}(?:@|Scenario:)/.test(lines[end]!)) { end += 1; }
      while (end > tag && lines[end - 1]!.trim() === '') { end -= 1; }
      next = [...lines.slice(0, tag), ...lines.slice(end)].join('\n');
    }
    return this.write(path, next, `remove ${id} from ${row.wanted ?? RegisterTickets.bugs}`, apply);
  }
  static write(path: string, text: string, description: string, apply: boolean): number {
    if (!apply) { console.log(`dry run: ${description}\nre-run with --apply`); return 0; }
    writeFileSync(path, text.endsWith('\n') ? text : `${text}\n`);
    console.log(description); return 0;
  }
  static help(): string {
    return `haystack — Markdown issues with executable proofs\n\n`
      + `  bun scripts/haystack.ts issues [--state open] [--kind defect] [--capability ID] [--json]\n`
      + `  bun scripts/haystack.ts show <ID> [--json]\n`
      + `  bun scripts/haystack.ts validate <ID|capability|aspect|all>\n`
      + `  bun scripts/haystack.ts verify [--json]       # cheap CI-first executable-doc gate\n`
      + `  bun scripts/haystack.ts ratchets [--json]     # every discovered held-value source\n`
      + `  bun scripts/haystack.ts report <overview|views|coverage|defects|atlas|roadmap|trend|next|health|exit>\n`
      + `  bun scripts/haystack.ts gate\n`
      + `  bun scripts/haystack.ts issue add --kind defect|requirement|direction --id ID --priority Pn\n`
      + `    --capability ID --what TEXT [--source TEXT | --how TEXT] [--apply]\n`
      + `  bun scripts/haystack.ts issue remove --id ID [--apply]`;
  }
  static async main(args: string[]): Promise<number> {
    const o = this.options(args), [command = 'help', noun = ''] = o.words;
    try {
      if (command === 'issues') { return this.issues(o); }
      if (command === 'show') { return this.show(noun, o.flags.has('json') ? 'json' : 'text'); }
      if (command === 'validate') { return this.validate(noun || 'all'); }
      if (command === 'verify') { return this.verify(o.flags.has('json')); }
      if (command === 'ratchets') { return this.ratchets(o.flags.has('json')); }
      if (command === 'report') { return this.report(noun || 'overview', o); }
      if (command === 'gate') { return this.gate(); }
      if (command === 'issue' && (noun === 'add' || noun === 'create' || noun === 'remove')) {
        return this.mutation(noun === 'remove' ? 'remove' : 'add', o);
      }
      console.log(this.help()); return command === 'help' ? 0 : 2;
    } catch (error) { console.error(`haystack: ${error instanceof Error ? error.message : String(error)}`); return 2; }
  }
}

if (import.meta.main) { process.exit(await Haystack.main(process.argv.slice(2))); }

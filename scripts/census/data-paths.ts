// A read-only census of data/'s layout (the data-layout proposal, doc/architecture/mission-22/beta/data-layout.md):
// for each top-level folder of data/, its files, and every place that names it by path: static imports, string
// literals and comments in src, scripts, test, web and bin; references from other data files (a manifest's relative
// bundle, a library's list); the docs; and the pins a move must keep (the semantic-id pin, the kept traces, the
// browser bundle's keys). Then which campaigns install modules from it.
//   bun scripts/census/data-paths.ts [--json]
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

type Row = Record<string, number>;

class DataPaths {
  static readonly root = resolve(import.meta.dir, '..', '..');
  static readonly code = ['src', 'scripts', 'test', 'web', 'bin'];
  static readonly cols = ['files', 'bundled', 'src.import', 'src.literal', 'src.comment', 'src.files',
    'scripts.import', 'scripts.literal', 'test.import', 'test.literal', 'test.files', 'web.import', 'web.literal',
    'bin.literal', 'fixture.refs', 'pin.semantic-ids', 'pin.traces', 'data.from-others', 'doc.lines'];
  readonly folders = readdirSync(join(DataPaths.root, 'data'))
    .filter(f => statSync(join(DataPaths.root, 'data', f)).isDirectory()).sort();
  readonly rows: Record<string, Row> = Object.fromEntries(this.folders.map(f => [f, {} as Row]));
  readonly installs: Record<string, string[]> = {};

  static walk(dir: string, keep: (p: string) => boolean): string[] {
    const out: string[] = [];
    for (const name of readdirSync(dir)) {
      if (name === 'node_modules' || name.startsWith('.')) { continue; }
      const p = join(dir, name);
      if (statSync(p).isDirectory()) { out.push(...DataPaths.walk(p, keep)); } else if (keep(p)) { out.push(p); }
    }
    return out;
  }
  static isCode(p: string): boolean { return /\.(ts|tsx|mts|js|sh|py)$/.test(p) || /\/bin\/[^/.]+$/.test(p); }

  bump(f: string, k: string, n = 1): void { this.rows[f]![k] = (this.rows[f]![k] ?? 0) + n; }
  // The folder a line names: data/<folder>, a relative ../<folder>/ (inside data/), or join(…'data', '<folder>').
  named(line: string, rel: boolean): string[] {
    const out = new Set<string>();
    for (const f of this.folders) {
      const esc = f.replace(/-/g, '\\-');
      if (new RegExp(`data/${esc}(/|['"\`]|$)`).test(line)) { out.add(f); }
      if (new RegExp(`['"]data['"]\\s*,\\s*['"]${esc}['"]`).test(line)) { out.add(f); }
      if (rel && new RegExp(`\\.\\./${esc}/`).test(line)) { out.add(f); }
    }
    return [...out];
  }

  inCode(): void {
    for (const area of DataPaths.code) {
      for (const file of DataPaths.walk(join(DataPaths.root, area), p => DataPaths.isCode(p))) {
        const files = new Set<string>();
        for (const line of readFileSync(file, 'utf8').split('\n')) {
          const t = line.trim(), hit = this.named(line, false);
          if (!hit.length) { continue; }
          const kind = /^(\/\/|\*|#)/.test(t) ? 'comment' : /\bfrom\s+['"]|import\(['"]/.test(line) ? 'import' : 'literal';
          for (const f of hit) { this.bump(f, `${area}.${kind}`); if (kind !== 'comment') { files.add(f); } }
        }
        for (const f of files) { this.bump(f, `${area}.files`); }
      }
    }
  }
  // Fixtures that name a data path (campaign manifests in test/fixtures, the semantic-id pin, the kept traces).
  inFixtures(): void {
    for (const file of DataPaths.walk(join(DataPaths.root, 'test', 'fixtures'), p => p.endsWith('.json'))) {
      const text = readFileSync(file, 'utf8'), at = relative(DataPaths.root, file);
      for (const f of this.folders) {
        const n = (text.match(new RegExp(`data/${f.replace(/-/g, '\\-')}/`, 'g')) ?? []).length;
        if (!n) { continue; }
        if (at === 'test/fixtures/semantic-ids.json') { this.bump(f, 'pin.semantic-ids', n); }
        else if (at.startsWith('test/fixtures/traces/')) { this.bump(f, 'pin.traces', n); }
        else { this.bump(f, 'fixture.refs', n); }
      }
    }
  }
  // Data files naming another folder (a manifest's bundle, a library's entries), by the folder named; and the docs.
  inDataAndDocs(): void {
    const data = join(DataPaths.root, 'data');
    for (const file of DataPaths.walk(data, p => /\.(json|kyr|kyrt)$/.test(p))) {
      const own = relative(data, file).split('/')[0]!;
      for (const line of readFileSync(file, 'utf8').split('\n')) {
        for (const f of this.named(line, true)) { if (f !== own) { this.bump(f, 'data.from-others'); } }
      }
    }
    for (const file of DataPaths.walk(join(DataPaths.root, 'doc'), p => p.endsWith('.md'))) {
      for (const line of readFileSync(file, 'utf8').split('\n')) {
        for (const f of this.named(line, false)) { this.bump(f, 'doc.lines'); }
      }
    }
  }
  // Each folder's files, and those the browser bundle carries; then which campaigns install from which folder.
  ownFiles(): void {
    for (const f of this.folders) {
      const all = DataPaths.walk(join(DataPaths.root, 'data', f), () => true);
      this.bump(f, 'files', all.length);
      this.bump(f, 'bundled', all.filter(p => /\.(json|kyr)$/.test(p) || /openings\/.*\.kyrt$/.test(p)).length
        * (/^(catalog|sources|paintings)$/.test(f) ? 0 : 1));
    }
    const data = join(DataPaths.root, 'data'), campaigns = join(data, 'campaigns');
    for (const file of DataPaths.walk(campaigns, p => p.endsWith('.campaign.json'))) {
      const m = JSON.parse(readFileSync(file, 'utf8')) as { modules: { bundle?: string; kit?: string }[] };
      const used = new Set(m.modules.map(e => relative(data, resolve(dirname(file), e.bundle ?? e.kit ?? ''))
        .split('/')[0]!));
      this.installs[relative(campaigns, file).replace('.campaign.json', '')] = [...used].sort();
    }
  }

  print(): void {
    const { folders, rows } = this, cols = DataPaths.cols;
    console.log(['folder', ...cols].join('\t'));
    for (const f of folders) { console.log([f, ...cols.map(c => rows[f]![c] ?? 0)].join('\t')); }
    console.log(['total', ...cols.map(c => folders.reduce((s, f) => s + (rows[f]![c] ?? 0), 0))].join('\t'));
    const by: Record<string, string[]> = {};
    for (const [c, used] of Object.entries(this.installs)) { for (const f of used) { (by[f] ??= []).push(c); } }
    console.log('\ncampaigns installing from each folder:');
    for (const [f, cs] of Object.entries(by).sort()) { console.log(`${f}\t${cs.length}\t${cs.join(', ')}`); }
  }
}

if (import.meta.main) {
  const census = new DataPaths();
  census.inCode(); census.inFixtures(); census.inDataAndDocs(); census.ownFiles();
  if (process.argv.includes('--json')) { console.log(JSON.stringify({ rows: census.rows, installs: census.installs }, null, 1)); }
  else { census.print(); }
}

#!/usr/bin/env bun
// What doc/ holds, generated so it stays true (the owner, 2 December: "1,373 docs to me sounds like one of the root
// problems ... audit and archive things selectively ... and understand what's there"). Every folder with its count,
// its size, its kind (reference, history, generated, adventure record, the current mission), when it was last touched
// and what cites it (code, specs, other documents); the headline counts; and the twenty largest image folders, each
// with a recommendation. Removing images is the owner's call: nothing here deletes.
//   bun scripts/doc-inventory.ts [--write]     (writes doc/INVENTORY.md; without it, prints)
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { AtomicFile } from '../src/cli/atomic-file';

interface Folder { path: string; md: number; files: number; bytes: number; images: number; imageBytes: number }
interface Citers { code: Set<string>; specs: Set<string>; docs: Set<string> }

export class DocInventory {
  static readonly out = 'doc/INVENTORY.md';
  static readonly depth = 3;
  static readonly image = /\.(png|jpe?g|gif|webp)$/i;
  // The kind of a folder, by its longest matching prefix. A folder a generator writes is found from the scripts.
  static readonly kinds: [string, string][] = [
    ['doc', 'reference'],
    ['doc/history', 'history'],
    ['doc/adventures', 'adventure record'],
    ['doc/cold-play', 'record (cold-play rounds)'],
    ['doc/handbook', 'generated'],
    ['doc/paintings', 'generated'],
    ['doc/lookbook', 'generated'],
    ['doc/playtests', 'record (owner plays, data)'],
    ['doc/features', 'register (features as files)'],
    ['doc/architecture/mission-22/beta', 'current mission'],
    ['doc/architecture/mission-22/gamma', 'commission (held)'],
    ['doc/architecture/mission-23', 'next mission (draft)'],
    ['doc/architecture/mission-21', 'generated, and the SRD rules notes specs cite (the record is in history)'],
    ['doc/architecture/mission-22', 'baselines and goldens (read by specs)'],
    ['doc/architecture/perf', 'measurements (dated)'],
    ['doc/architecture/rca', 'root-cause analyses'],
  ];

  static walk(dir: string): string[] {
    return readdirSync(dir).flatMap(f => {
      const p = join(dir, f);
      if (p === this.out) { return []; }
      if (f === 'node_modules' || f.startsWith('.') && f !== '.github') { return []; }
      return statSync(p).isDirectory() ? this.walk(p) : [p];
    });
  }
  static kind(path: string): string {
    return this.kinds.filter(([p]) => path === p || path.startsWith(`${p}/`))
      .sort((a, b) => b[0].length - a[0].length)[0]![1];
  }
  // The folder a file is counted in: its own, folded into its ancestor at the listing's depth.
  static folderOf(file: string): string {
    return dirname(file).split('/').slice(0, this.depth + 1).join('/');
  }
  static folders(files: string[]): Map<string, Folder> {
    const out = new Map<string, Folder>();
    for (const file of files) {
      const parts = dirname(file).split('/');
      for (let i = 1; i <= Math.min(parts.length, this.depth + 1); i++) {
        const path = parts.slice(0, i).join('/');
        const f = out.get(path) ?? { path, md: 0, files: 0, bytes: 0, images: 0, imageBytes: 0 };
        const size = statSync(file).size, img = this.image.test(file);
        f.md += file.endsWith('.md') ? 1 : 0; f.files++; f.bytes += size;
        f.images += img ? 1 : 0; f.imageBytes += img ? size : 0;
        out.set(path, f);
      }
    }
    return out;
  }
  // The newest commit date of each folder, from one pass over the log.
  static touched(): Map<string, string> {
    const log = execFileSync('git', ['log', '--format=@%cs', '--name-only', '--', 'doc'],
      { encoding: 'utf8', maxBuffer: 1 << 28 });
    const out = new Map<string, string>();
    let date = '';
    for (const line of log.split('\n')) {
      if (line.startsWith('@')) { date = line.slice(1); continue; }
      if (!line.startsWith('doc/')) { continue; }
      const parts = dirname(line).split('/');
      for (let i = 1; i <= Math.min(parts.length, this.depth + 1); i++) {
        const k = parts.slice(0, i).join('/');
        if (!out.has(k)) { out.set(k, date); }
      }
    }
    return out;
  }
  // Every doc/ target cited: by the code and scripts, by the specs, by Markdown links from other documents.
  static citations(): Map<string, Citers> {
    const out = new Map<string, Citers>();
    for (const file of this.codeFiles()) {
      for (const m of readFileSync(file, 'utf8').matchAll(/(?<![\w/.-])doc\/[\w./-]*[\w/]/g)) {
        this.cite(out, m[0], file, file.startsWith('test/') ? 'specs' : 'code');
      }
    }
    for (const file of this.markdown()) {
      for (const m of readFileSync(file, 'utf8').matchAll(/\]\(([^)\s#]+)/g)) {
        const target = normalize(join(dirname(file), m[1]!));
        if (target.startsWith('doc/')) { this.cite(out, target, file, 'docs'); }
      }
    }
    return out;
  }
  // A citation counts for the folder it names and each folder above it, never from within that folder.
  static cite(out: Map<string, Citers>, target: string, file: string, kind: keyof Citers): void {
    const parts = target.split('/');
    for (let i = 1; i <= Math.min(parts.length, this.depth + 1); i++) {
      const k = parts.slice(0, i).join('/');
      if (file.startsWith(`${k}/`)) { continue; }
      const c = out.get(k) ?? { code: new Set(), specs: new Set(), docs: new Set() };
      c[kind].add(file);
      out.set(k, c);
    }
  }
  static codeFiles(): string[] {
    return ['packages', 'src', 'web', 'test', 'scripts', 'bin', '.github', 'data'].filter(existsSync)
      .flatMap(d => this.walk(d)).filter(f => /\.(ts|tsx|js|yml|json|kyr|sh|mercy)$/.test(f));
  }
  static markdown(): string[] {
    return ['README.md', 'AGENTS.md', 'data/README.md', ...this.walk('doc'), ...this.walk('packages')]
      .filter(f => f.endsWith('.md') && existsSync(f));
  }
  static size(bytes: number): string {
    if (bytes >= 1 << 20) { return `${(bytes / (1 << 20)).toFixed(1)} MB`; }
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  // An image folder's recommendation: evidence in the records goes to a CI artifact with an index left behind; a
  // record kept beside its adventure or in the reference is kept, made into thumbnails where its images are large.
  static recommend(f: Folder, cited: number): string {
    const mean = f.imageBytes / Math.max(1, f.images);
    if (f.path.startsWith('doc/history/')) {
      return f.imageBytes > 4 << 20 ? 'link to a CI artifact (keep a contact index)' : 'keep';
    }
    if (mean > 400 << 10) { return cited ? 'thumbnail (cited: keep the names)' : 'thumbnail, or link to a CI artifact'; }
    return 'keep';
  }
  static render(): string {
    const files = this.walk('doc');
    const folders = this.folders(files), touched = this.touched(), cites = this.citations();
    const md = files.filter(f => f.endsWith('.md'));
    const all = folders.get('doc')!;
    const top = files.filter(f => dirname(f) === 'doc');
    const reference = md.filter(f => /^(reference|current mission)/.test(this.kind(dirname(f))));
    const lines = [
      '# What doc/ holds',
      '',
      'Generated by `bun scripts/doc-inventory.ts --write`: do not edit by hand. Each folder is listed to a depth of',
      `${this.depth} below doc/, its deeper folders folded into it. *Cited by* counts distinct files outside the folder:`,
      'code and scripts, specs, and documents linking in. [README.md](README.md) says what each part is for.',
      '',
      '## The headline',
      '',
      `- ${md.length} Markdown files, ${files.length} files in all, ${this.size(all.bytes)};`,
      `- ${top.length} files at the top of doc/; ${reference.length} Markdown files in the reference layer` +
        ' (reference folders and the current mission);',
      `- ${md.filter(f => f.startsWith('doc/history/')).length} in the history, ` +
        `${md.filter(f => f.startsWith('doc/adventures/')).length} in the adventures' records;`,
      `- ${all.images} images, ${this.size(all.imageBytes)}.`,
      '',
      ...this.table(folders, touched, cites),
      '',
      ...this.imageTable(cites),
    ];
    return `${lines.join('\n')}\n`;
  }
  static table(folders: Map<string, Folder>, touched: Map<string, string>, cites: Map<string, Citers>): string[] {
    const rows = [...folders.values()].sort((a, b) => a.path.localeCompare(b.path)).map(f => {
      const c = cites.get(f.path);
      const deep = f.path.split('/').length - 1;
      const name = `${'&nbsp;'.repeat(deep * 2)}${f.path === 'doc' ? 'doc/' : `${f.path.split('/').pop()}/`}`;
      return `| ${name} | ${f.md} | ${f.files} | ${this.size(f.bytes)} | ${this.kind(f.path)} | ` +
        `${touched.get(f.path) ?? ''} | ${c?.code.size ?? 0} | ${c?.specs.size ?? 0} | ${c?.docs.size ?? 0} |`;
    });
    return ['## Every folder', '',
      '| Folder | .md | Files | Size | Kind | Last touched | Cited by code | by specs | by docs |',
      '|---|--:|--:|--:|---|---|--:|--:|--:|', ...rows];
  }
  static imageTable(cites: Map<string, Citers>): string[] {
    const own = new Map<string, Folder>();
    for (const file of this.walk('doc').filter(f => this.image.test(f))) {
      const path = dirname(file);
      const f = own.get(path) ?? { path, md: 0, files: 0, bytes: 0, images: 0, imageBytes: 0 };
      f.images++; f.imageBytes += statSync(file).size;
      own.set(path, f);
    }
    const rows = [...own.values()].sort((a, b) => b.imageBytes - a.imageBytes).slice(0, 20).map(f => {
      const c = cites.get(this.folderOf(`${f.path}/x`));
      const n = (c?.code.size ?? 0) + (c?.specs.size ?? 0);
      return `| ${f.path} | ${f.images} | ${this.size(f.imageBytes)} | ${this.recommend(f, n)} |`;
    });
    return ['## The twenty largest image folders', '',
      'Images are never deleted here; what is done with them is the owner\'s call. *Link to a CI artifact* means the',
      'evidence is uploaded once and the folder keeps an index of what it held; *thumbnail* means a reduced copy',
      'replaces each image under the same name.', '',
      '| Folder (its own images) | Images | Size | Recommendation |', '|---|--:|--:|---|', ...rows];
  }
  static main(args: string[]): number {
    const text = this.render();
    if (args.includes('--write')) { AtomicFile.writeSync(this.out, text); console.log(`wrote ${this.out}`); return 0; }
    console.log(text);
    return 0;
  }
}
if (import.meta.main) { process.exit(DocInventory.main(process.argv.slice(2))); }

#!/usr/bin/env bun
// Documents moved, and every link and citation that names them repaired in the same step (the owner, 2 December:
// "audit and archive things selectively, make sure links aren't broken"). A plan names what moves where, one
// "<from>\t<to>" per line (a folder moves whole), and "!<path>" for what stays behind inside a moving folder. Moving a
// file repairs: each Markdown link to it, or from it when the file itself moves, anywhere in doc/, the READMEs,
// AGENTS.md and the packages' documents; each doc/ path the code, specs, scripts and data cite; and plain doc/ paths in
// the reference documents (a record under doc/history is never edited but for its links). What a file other builders
// are editing cites (the buglist, the feature files) is held in place unless --allow-held, which edits them too.
//   bun scripts/doc-move.ts <plan.tsv> [--apply] [--allow-held]
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, normalize, relative } from 'node:path';

interface Move { src: string; dst: string }

export class DocMove {
  static readonly held = /^doc\/architecture\/bugs\.md$|^doc\/features\//;
  static readonly docPath = /(?<![\w/.-])doc\/[\w./-]*[\w/]/g;
  static readonly link = /(\]\()([^)\s]+)(\))|(^\[[^\]]+\]:\s*)(\S+)()/gm;
  moves: Move[] = [];

  static walk(dir: string, re = /./): string[] {
    if (!existsSync(dir)) { return []; }
    return readdirSync(dir).flatMap(f => {
      const p = join(dir, f);
      if (f === 'node_modules' || f.startsWith('.') && f !== '.github') { return []; }
      return statSync(p).isDirectory() ? DocMove.walk(p, re) : re.test(f) ? [p] : [];
    });
  }
  // Every path under doc/ that the held files name, by its tail from any folder down.
  static heldPaths(): Set<string> {
    const files = DocMove.walk('doc/features').concat('doc/architecture/bugs.md').filter(existsSync);
    const text = files.map(f => readFileSync(f, 'utf8')).join('\n');
    const tokens = new Set([...text.matchAll(/[\w./-]*[\w/]/g)].map(m => m[0].replace(/\/$/, '')));
    const out = new Set<string>();
    for (const p of DocMove.walk('doc')) {
      const parts = p.split('/');
      for (let i = 1; i < parts.length - 1; i++) {
        if (DocMove.names(tokens, parts, i)) { out.add(p); break; }
      }
    }
    return out;
  }
  // Whether the tokens name this file, or a folder holding it at least three deep in doc/, by a tail from part i.
  static names(tokens: Set<string>, parts: string[], i: number): boolean {
    for (let j = Math.max(i + 2, 4); j <= parts.length; j++) {
      const tail = parts.slice(i, j).join('/');
      if (tokens.has(tail) || tokens.has(`doc/${tail}`)) { return true; }
    }
    return false;
  }
  // The plan, expanded to single files: a folder's files each move, except what is kept or held.
  plan(file: string, allowHeld: boolean): string[] {
    const lines = readFileSync(file, 'utf8').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
    const keep = lines.filter(l => l.startsWith('!')).map(l => normalize(l.slice(1)));
    const held = allowHeld ? new Set<string>() : DocMove.heldPaths();
    const kept: string[] = [];
    for (const [src, dst] of lines.filter(l => !l.startsWith('!')).map(l => l.split('\t').map(normalize))) {
      if (!existsSync(src!)) { throw new Error(`no such path: ${src}`); }
      const files = statSync(src!).isDirectory() ? DocMove.walk(src!) : [src!];
      for (const f of files) {
        if (held.has(f) || keep.some(k => f === k || f.startsWith(`${k}/`))) { kept.push(f); continue; }
        const to = dst! + f.slice(src!.length);
        if (existsSync(to)) { throw new Error(`already there: ${to}`); }
        this.moves.push({ src: f, dst: to });
      }
    }
    return kept;
  }
  // Where a path is after the plan: a file's destination, or a folder's when every file in it moves together.
  where(path: string): string {
    const p = path.replace(/\/$/, ''), slash = path.endsWith('/') ? '/' : '';
    const m = this.moves.find(x => x.src === p);
    if (m) { return m.dst; }
    const inside = this.moves.filter(x => x.src.startsWith(`${p}/`));
    if (!inside.length || inside.length !== DocMove.walk(p).length) { return path; }
    const first = inside[0]!, to = first.dst.slice(0, first.dst.length - (first.src.length - p.length));
    return inside.every(x => x.dst === to + x.src.slice(p.length)) ? to + slash : path;
  }
  // A Markdown link rewritten for where its file and its target now are; untouched when neither moved.
  relink(file: string, link: string): string {
    if (/^[a-z]+:/i.test(link) || link.startsWith('/') || link.startsWith('#')) { return link; }
    const [path, ...hash] = link.split('#');
    let decoded: string;
    try { decoded = decodeURI(path!); } catch { return link; }
    if (!decoded) { return link; }
    let target = normalize(join(dirname(file), decoded));
    if (!existsSync(target) && existsSync(normalize(decoded))) { target = normalize(decoded); }
    if (!existsSync(target)) { return link; }
    const to = this.where(target), from = this.where(file);
    if (to === target && from === file) { return link; }
    let rel = relative(dirname(from), to) || '.';
    if (decoded.endsWith('/') && !rel.endsWith('/')) { rel += '/'; }
    return rel.replace(/ /g, '%20') + (hash.length ? `#${hash.join('#')}` : '');
  }
  rewrite(file: string, text: string, plain: boolean): string {
    let out = file.endsWith('.md')
      ? text.replace(DocMove.link, (whole: string, ...g: (string | undefined)[]) => {
        const link = g[1] ?? g[4]!, to = this.relink(file, link);
        return to === link ? whole : `${g[0] ?? g[3]}${to}${g[2] ?? ''}`;
      })
      : text;
    if (plain) { out = out.replace(DocMove.docPath, m => this.where(m)); }
    return out;
  }
  edits(allowHeld: boolean): Map<string, string> {
    const md = ['README.md', 'AGENTS.md', 'data/README.md'].filter(existsSync)
      .concat(DocMove.walk('doc', /\.md$/), DocMove.walk('packages', /\.md$/));
    const code = ['packages', 'src', 'web', 'test', 'scripts', 'bin', '.github', 'data']
      .flatMap(d => DocMove.walk(d, /\.(ts|tsx|js|yml|yaml|json|kyr|sh|mercy|py|html|css|md)$/))
      .filter(f => !md.includes(f));
    const features = allowHeld ? DocMove.walk('doc/features') : [];
    const out = new Map<string, string>();
    for (const file of [...md, ...code, ...features]) {
      const text = readFileSync(file, 'utf8');
      const record = file.startsWith('doc/history/') || this.where(file).startsWith('doc/history/');
      const next = this.rewrite(file, text, !record || !file.endsWith('.md'));
      if (next !== text) { out.set(file, next); }
    }
    return out;
  }
  // The code lines a repair takes past the lint's 120 columns (a longer path in a comment): to be wrapped by hand.
  static long(edits: Map<string, string>): string[] {
    return [...edits].filter(([f]) => /\.(ts|tsx|js)$/.test(f)).flatMap(([f, t]) => t.split('\n')
      .map((l, i) => l.length > 120 && !readFileSync(f, 'utf8').split('\n').includes(l) ? `${f}:${i + 1}` : '')
      .filter(Boolean));
  }
  static main(args: string[]): number {
    const [file] = args.filter(a => !a.startsWith('--'));
    const allowHeld = args.includes('--allow-held'), self = new DocMove();
    const kept = self.plan(file!, allowHeld);
    const edits = self.edits(allowHeld);
    const touched = [...edits.keys()].filter(f => DocMove.held.test(f));
    console.log(`${self.moves.length} files move; ${kept.length} stay; ${edits.size} files repaired`);
    for (const f of kept) { console.log(`  stays ${f}`); }
    for (const f of [...edits.keys()].sort()) { console.log(`  repairs ${f}`); }
    for (const l of DocMove.long(edits)) { console.log(`  wrap past 120 columns: ${l}`); }
    if (touched.length && !allowHeld) { console.log(`held files would change: ${touched.join(', ')}`); return 3; }
    if (!args.includes('--apply')) { return 0; }
    for (const [f, t] of edits) { writeFileSync(f, t); }
    for (const m of self.moves) {
      mkdirSync(dirname(m.dst), { recursive: true });
      execFileSync('git', ['mv', m.src, m.dst]);
    }
    return 0;
  }
}
if (import.meta.main) { process.exit(DocMove.main(process.argv.slice(2))); }

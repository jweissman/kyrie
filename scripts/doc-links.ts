#!/usr/bin/env bun
// The documentation's links, checked: every relative link in a Markdown file under doc/ (and the READMEs) that names
// a file in the repository must name one that is there, and every path into doc/ that the code, specs and scripts
// cite in their comments must be there too. What a move of the documents leaves broken is found here, not by a
// reader (the owner, 14 November: the docs' housecleaning). External links and anchors are not checked. A document
// taken out of the tree is cited as `<path> (archived: docs-archive-2026-12-28)` and holds when doc/ARCHIVE.md lists it
// (scripts/doc-archive.ts; the owner, 28 December: the docs pruned, archived at a tag).
//   bun scripts/doc-links.ts [--list]
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import generated from './generated-outputs.json';
import { DocArchive } from './doc-archive';

export interface Broken { file: string; link: string }
export class DocLinks {
  static readonly roots = ['README.md', 'data/README.md', 'doc'];
  static readonly cited = ['packages', 'src', 'web', 'test', 'scripts', 'bin', '.github'];
  static markdown(): string[] {
    return this.roots.flatMap(r => statSync(r).isDirectory() ? this.walk(r, /\.md$/) : [r]);
  }
  // Every relative link in a Markdown file that names something in the repository and finds nothing there.
  static broken(files = this.markdown()): Broken[] {
    return files.flatMap(file => [...readFileSync(file, 'utf8').matchAll(/\]\(([^)\s]+)\)/g)]
      .map(m => decodeURI(m[1]!.split('#')[0]!))
      .filter(link => link && !/^[a-z]+:/i.test(link) && !link.startsWith('/') && /^[\w./-]+$/.test(link))
      .filter(link => !existsSync(normalize(join(dirname(file), link)))
        && !this.review(file, link) && !this.record(file, link)
        && !this.generated(normalize(join(dirname(file), link)))
        && !(file.startsWith('doc/architecture/reviews/') && this.generated(link)))
      .map(link => ({ file, link })));
  }
  // Every path into doc/ that the code cites and finds nothing at: the repository's, or a package's own
  // (packages/kyr-lang/doc/…), cited from the root.
  static uncited(): Broken[] {
    return this.cited.filter(existsSync).flatMap(d => this.walk(d, /\.(ts|tsx|js|yml|json|kyr|sh)$/))
      .flatMap(file => [...readFileSync(file, 'utf8').matchAll(/(?:\bpackages\/[\w-]+\/|\b)doc\/[\w./-]*[\w/]/g)]
        .filter(m => !DocArchive.noted(m.input!, m.index + m[0].length) || !DocArchive.has(m[0]))
        .map(m => m[0].replace(/[.]$/, ''))
        .filter(link => !link.includes('<') && !existsSync(link) && !this.output(file, link))
        .map(link => ({ file, link })));
  }
  // Every archived citation in the documents that the manifest does not list, and every archived path written bare
  // (as plain text: a link to one is broken by the first check). The manifest itself lists them so.
  static unarchived(files = this.markdown()): Broken[] {
    return files.filter(file => file !== DocArchive.manifest).flatMap(file => {
      const text = readFileSync(file, 'utf8');
      return [...text.matchAll(/\bdoc\/[\w./-]*[\w/]/g)]
        .filter(m => DocArchive.noted(text, m.index + m[0].length) ? !DocArchive.has(m[0])
          : DocArchive.has(m[0]) && !existsSync(m[0].replace(/[.]$/, '')))
        .map(m => ({ file, link: m[0] }));
    });
  }
  // A review made outside the repository and checked in byte for byte (doc/architecture/reviews) may write its paths
  // from the repository's root: each is found there, or it is broken.
  // A record (doc/history) is kept as it was written: only its links within the documentation are held.
  private static record(file: string, link: string): boolean {
    return file.startsWith('doc/history/') && !normalize(join(dirname(file), link)).startsWith('doc/');
  }
  private static review(file: string, link: string): boolean {
    return file.startsWith('doc/architecture/reviews/') && existsSync(link.replace(/#.*$/, ''));
  }
  // A script's own output: a directory it writes, in a place that is there.
  private static output(file: string, link: string): boolean {
    return this.generated(link) || file.startsWith('scripts/') && !/\.\w+$/.test(link) && existsSync(dirname(link));
  }
  private static generated(path: string): boolean {
    return generated.outputs.some(output => output.when === 'on-demand' && output.path === path && existsSync(output.producer));
  }
  static main(args: string[]): number {
    const broken = [...this.broken(), ...this.uncited(), ...this.unarchived()];
    if (args.includes('--list')) { for (const b of broken) { console.log(`${b.file}: ${b.link}`); } }
    console.log(`${broken.length} broken of the documentation's links`);
    return broken.length ? 1 : 0;
  }
  private static walk(dir: string, re: RegExp): string[] {
    return readdirSync(dir).flatMap(f => {
      const p = join(dir, f);
      if (f === 'node_modules' || f.startsWith('.') && f !== '.github') { return []; }
      return statSync(p).isDirectory() ? this.walk(p, re) : re.test(f) ? [p] : [];
    });
  }
}
if (import.meta.main) { process.exit(DocLinks.main(process.argv.slice(2))); }

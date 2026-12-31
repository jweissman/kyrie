#!/usr/bin/env bun
import '../../src/boot/preload';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { SceneNames } from 'kyr-lang';
import { KyrDeclarations as K } from '../scene-raise/kyr-declarations';
import { RaisedPages } from '../scene-raise/raised-pages';
import { KyrCorpus } from './corpus';

// How much of each adventure the scene raiser lifts today (packages/kyr-lang/doc/reviews/2026-12-01-corpus-anatomy.md,
// cut 2): each of its .kyr (its specs aside) cut into declarations as the raiser cuts them (scripts/scene-raise.ts),
// each raised to a page's lines (the Kyr a page still keeps in place counted) or kept as Kyr in a fence, as the
// raiser's --speech census counts it (naming nothing outside the module); and the scene scripts already written beside
// them. bun scripts/kyr-corpus/raised.ts [--top=20]
export interface Lifted {
  decls: number; raised: number; lines: number; raisedLines: number; spoken: number; scenes: number; kyrInPages: number;
}
export class Raised {
  static adventure(dir: string): Lifted {
    const texts = KyrCorpus.files(dir, /\.kyr$/).filter(f => !f.includes('/specs/')).map(f => readFileSync(f, 'utf8'));
    const scenes = KyrCorpus.files(dir, /\.scene$/).reduce((n, f) => n + KyrCorpus.lines(readFileSync(f, 'utf8')), 0);
    const names = SceneNames.of([{ file: 'all', front: {}, pages: [],
      lead: [{ kind: 'fence', text: texts.join('\n'), line: 0, lines: 0 }] }]);
    const out: Lifted = { decls: 0, raised: 0, lines: 0, raisedLines: 0, spoken: 0, scenes, kyrInPages: 0 };
    for (const text of texts) {
      let split;
      try { split = K.split(text); } catch { continue; }
      for (const d of split.declarations) {
        const n = d.text.split('\n').length;
        out.decls++; out.lines += n;
        let page;
        try { page = RaisedPages.raise(d, names); } catch { page = undefined; }
        if (page) { out.raised++; out.raisedLines += n; out.spoken += page.spoken; out.kyrInPages += page.kyr; }
      }
    }
    return out;
  }
  static share(l: Lifted): number { return Math.round(100 * l.raisedLines / Math.max(1, l.lines)); }
  static all(): Record<string, Lifted> {
    const root = join(KyrCorpus.root, 'data/adventures');
    return Object.fromEntries(readdirSync(root).filter(d => statSync(join(root, d)).isDirectory())
      .map(d => [d, this.adventure(join(root, d))]));
  }
  static main(args: string[]): number {
    const all = this.all(), top = Number(args.find(a => a.startsWith('--top='))?.slice(6) ?? 20);
    const sum = Object.values(all).reduce((s, l) => ({ decls: s.decls + l.decls, raised: s.raised + l.raised,
      lines: s.lines + l.lines, raisedLines: s.raisedLines + l.raisedLines, spoken: s.spoken + l.spoken,
      scenes: s.scenes + l.scenes, kyrInPages: s.kyrInPages + l.kyrInPages }));
    const ranked = Object.entries(all).filter(([, l]) => l.lines).sort((a, b) => b[1].lines - a[1].lines);
    console.log(JSON.stringify({ adventures: ranked.length, ...sum, share: Raised.share(sum),
      largest: Object.fromEntries(ranked.slice(0, top).map(([k, l]) => [k, { ...l, share: Raised.share(l) }])),
      least: Object.fromEntries([...ranked].sort((a, b) => Raised.share(a[1]) - Raised.share(b[1])).slice(0, 8)
        .map(([k, l]) => [k, { lines: l.lines, share: Raised.share(l) }])) }, null, 1));
    return 0;
  }
}
if (import.meta.main) { process.exit(Raised.main(process.argv.slice(2))); }

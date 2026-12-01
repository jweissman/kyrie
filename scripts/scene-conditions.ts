#!/usr/bin/env bun
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { MercyPhrases, SceneHeads, SceneModules, SceneNames, SceneScript, type ConditionWhere,
  type SceneFile } from 'kyr-lang';
import { RaisedConditions } from './scene-raise/raised-conditions';

// A module's guards raised to Mercy's conditions (OR-5980; data/rules/scene.mercy): every page's `when` and every
// `[when …]` of its scene scripts, each conjunct the words of the condition that lowers to it again exactly
// (RaisedConditions), the rest kept as Kyr; `[when true]` is `[always]`. It prints the lines carrying a condition,
// before and after, and how many of them still write Kyr; --write rewrites the scripts. The module compiles the same.
//   bun scripts/scene-conditions.ts data/adventures/leaven [--write]
interface Counted { lines: number; kyrBefore: number; kyrAfter: number; conjuncts: number; raised: number }
export class SceneConditionsRaise {
  static main(args: string[]): number {
    const dir = args.find(a => !a.startsWith('--'));
    if (!dir) { console.error('usage: bun scripts/scene-conditions.ts <adventure dir> [--write]'); return 1; }
    const paths = readdirSync(dir).filter(f => SceneModules.is(f)).sort().map(f => join(dir, f));
    const texts = paths.map(p => readFileSync(p, 'utf8')), files = paths.map((p, i) => SceneScript.read(texts[i]!, p));
    const names = SceneNames.of(files);
    const phrases = MercyPhrases.library(readFileSync(SceneModules.phrasesPath, 'utf8'), SceneModules.phrasesPath);
    const counted: Counted = { lines: 0, kyrBefore: 0, kyrAfter: 0, conjuncts: 0, raised: 0 };
    const out = files.map((f, i) => this.file(f, texts[i]!, { names, phrases }, counted));
    console.log(JSON.stringify(counted, null, 1));
    if (args.includes('--write')) { paths.forEach((p, i) => { writeFileSync(p, out[i]!); }); }
    return 0;
  }
  private static file(f: SceneFile, text: string, by: Pick<ConditionWhere, 'names' | 'phrases'>, counted: Counted):
    string {
    const lines = text.split('\n');
    for (const page of f.pages) {
      const head = SceneHeads.read(page, f.front, { file: f.file, names: by.names, phrases: by.phrases, seams: [],
        counts: { guards: {} } });
      const party: ConditionWhere = { file: f.file, ...by, who: 'party', here: head.at,
        with: head.with ?? (page.kind === 'PERSON' ? page.id : undefined) };
      const when = /(\swhen\s+)(.*)$/.exec(lines[page.line - 1]!);
      if (when && !/^after\s/.test(when[2]!)) {
        const raised = this.raise(when[2]!, party, counted);
        lines[page.line - 1] = lines[page.line - 1]!.slice(0, when.index) + when[1]! + raised;
      }
      for (const b of page.beats) {
        if (!('guards' in b)) { continue; }
        const at = b.kind === 'choice' && page.kind === 'SITUATION' ? { ...party, who: 'actor', here: 'site' } : party;
        for (const g of b.guards.filter(x => /^when\s/.test(x) && !/^when\s+after\s/.test(x))) {
          const raised = g.trim() === 'when true' ? 'always' : `when ${this.raise(g.slice(5), at, counted)}`;
          if (raised === 'always') { counted.lines++; counted.kyrBefore++; }
          lines[b.line - 1] = lines[b.line - 1]!.replace(`[${g}]`, `[${raised}]`);
        }
      }
    }
    return lines.join('\n');
  }
  private static raise(kyr: string, at: ConditionWhere, counted: Counted): string {
    const r = RaisedConditions.raise(kyr, at);
    counted.lines++; counted.kyrBefore++; counted.conjuncts += r.raised + r.kept; counted.raised += r.raised;
    if (r.kept) { counted.kyrAfter++; }
    return r.text;
  }
}
if (import.meta.main) { process.exit(SceneConditionsRaise.main(process.argv.slice(2))); }

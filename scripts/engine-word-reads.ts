#!/usr/bin/env bun
// The engine's reads of meaning from words (OR-9547; the owner's architecture review of 24 December, §4): every place
// in the folders below (the player's four; the campaign, the rules, the session and the processes since 28 December,
// DR-359, and the counting of words, src/counted.ts) that the page's census (test/small/text-inference-ratchet: a
// regex or a startsWith over a label, a name, a text; an id's spelling) catches, or that is a read by its form (wide,
// below), each classed by what it is:
//   semantic     something of play decided from words, a name or an id's spelling, where the layer that knows it could
//                say it in a field (the reads to migrate, family by family; their count only falls)
//   formatting   grammatical formatting only: an article, a case, a stop, agreement, the engine's own words cut or
//                joined for saying; nothing of play is decided by it
//   diagnostics  deliberately about words: a review of the voice tables, a lint of prose, whether words are readable
//   catalog      a domain's classification by the words its own catalog or data gives (a table's own words, a rule's
//                pattern written in data), read where that catalog is the authority
// and, named outside the four with why:
//   protocol     the engine's own grammar of requests and row ids (travel:, follow:, focus:, view:, exit/…), read in
//                the layer that writes it (ChoiceIds, OR-5200, is its one reader on the page's side)
//   query        no read of words at all: a world query by a relation's name, a list of ids, a pattern the census
//                catches by its shape alone
// Each classification is by file and the read's own text (never by line number), with the family it belongs to and why;
// a read the census catches that none names fails test/small/engine-word-reads, as does a classification that names no
// read any more.
//   bun scripts/engine-word-reads.ts [--list | --doc]
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { EngineWordFamilies, type Family, type WordReadClass } from './engine-word-families';

export interface WordRead { at: string; line: string; family?: string; class?: WordReadClass }

export class EngineWordReads {
  static readonly folders = ['src/presentation', 'src/narrative', 'src/frame', 'src/ui',
    'src/campaign', 'src/rules', 'src/session', 'src/process', 'src/record', 'src/time',
    'src/counted.ts'];
  // The page's census's patterns (test/small/text-inference-ratchet), the same: a read of words, or an id's spelling.
  private static readonly field = '(label|text|note|notes|said|name|title|about|alone|aside|says|words|response|line'
    + '|stage|progress|told|seen|place)';
  static readonly words = [new RegExp(`\\.(test|exec)\\(\\s*[^)]*\\b${EngineWordReads.field}\\b`),
    new RegExp(`\\.${EngineWordReads.field}\\??\\)?\\s*\\??\\.(startsWith|endsWith|includes|match|search|indexOf)\\(`),
    /\.(test|exec)\(\s*n\s*\)/, /SpeechTurns\.spans\(|\.matchAll\(quote\)/];
  // OR-10293. Count escaped heads separately so extending coverage gives no room back to other reads.
  static readonly escaped =
    /\/\^?[a-z_]+\\[:#(_][^/\n]*\/[gimsuy]*\.(test|exec)\([^)]*\b(id|command|choice|act|does)\b/;
  static readonly ids = [EngineWordReads.escaped,
    /\.(id|command|choice|act|does)\??\.(startsWith|endsWith|includes)\(/,
    /\/\^?[a-z_]+[:#(_][^/\n]*\/[gimsuy]*\.(test|exec)\([^)]*\b(id|command|choice|act|does)\b/];
  // The patterns above know a read by the name of what is read. These know it by its form, whatever it is read of: a
  // regex tested on anything, a string asked how it begins or ends, an installation's mark (__) cut out of an id, a
  // name made up to be looked for. Counted apart (limits' wide), so that seeing further gives no room to the rest.
  static readonly wide = [
    /\/(?![/*])(?:\\.|\[(?:\\.|[^\]])*\]|[^/\n\\])+\/[gimsuy]*\.(test|exec)\(/,
    /\.(startsWith|endsWith)\(/,
    /\.(matchAll|match|replace)\(\/[^/]*__\)?\/|\.split\('__'\)/, /\[`[^\]]*`\]\.includes\(/, /=== `\$\{[^}]*\}__/];
  static caught(line: string): boolean { return this.named(line) || this.wide.some(r => r.test(line)); }
  private static named(line: string): boolean { return [...this.words, ...this.ids].some(r => r.test(line)); }
  static reads(root = '.'): WordRead[] {
    const out: WordRead[] = [];
    for (const dir of this.folders) {
      for (const f of [...new Glob(dir.endsWith('.ts') ? dir : `${dir}/**/*.ts`).scanSync(root)].sort()) {
        readFileSync(join(root, f), 'utf8').split('\n').forEach((text, i) => {
          const line = text.trim();
          if (line.startsWith('//') || !this.caught(line)) { return; }
          const named = EngineWordFamilies.named(f, line);
          out.push({ at: `${f}:${i + 1}`, line, ...named ? { family: named.family, class: named.class } : {} });
        });
      }
    }
    return out;
  }
  static limits(root = '.') {
    const reads = this.reads(root).filter(r => r.class === 'semantic');
    const named = reads.filter(r => this.named(r.line)), escaped = named.filter(r => this.escaped.test(r.line)).length;
    return { semantic: named.length - escaped, escaped, wide: reads.length - named.length };
  }
  static count(root = '.'): Record<WordReadClass | 'unclassified', number> {
    const out = { semantic: 0, formatting: 0, diagnostics: 0, catalog: 0, protocol: 0, query: 0, unclassified: 0 };
    for (const r of this.reads(root)) { out[r.class ?? 'unclassified']++; }
    return out;
  }
  // The census as the doc keeps it (doc/architecture/mission-22/beta/engine-word-reads.md's tables): by class, then
  // each family with its why, and the semantic ones with their reads (every other's by --list).
  static doc(): string {
    const count = this.count(), families = [...this.families()];
    const order: WordReadClass[] = ['semantic', 'formatting', 'diagnostics', 'catalog', 'protocol', 'query'];
    const out = ['| class | reads |', '|---|---|', ...order.map(c => `| ${c} | ${count[c]} |`), ''];
    for (const c of order) {
      for (const [name, { family, reads }] of families.filter(([, f]) => f.family.class === c)) {
        out.push(`### ${c}: ${name} (${reads.length})`, '', family.why, '');
        if (c === 'semantic') { out.push(...reads.map(r => `- ${r.at}: \`${r.line.replace(/`/g, "'").slice(0, 110)}\``), ''); }
      }
    }
    return out.join('\n');
  }
  // By family, in the census's order: how many reads each holds.
  static families(root = '.'): Map<string, { family: Family; reads: WordRead[] }> {
    const out = new Map<string, { family: Family; reads: WordRead[] }>();
    for (const r of this.reads(root)) {
      if (!r.family) { continue; }
      const had = out.get(r.family) ?? { family: EngineWordFamilies.families[r.family]!, reads: [] };
      had.reads.push(r); out.set(r.family, had);
    }
    return out;
  }
}

if (import.meta.main) {
  if (process.argv.includes('--doc')) { console.log(EngineWordReads.doc()); process.exit(0); }
  if (process.argv.includes('--list')) {
    for (const r of EngineWordReads.reads()) { console.log(`${r.class ?? '?'}\t${r.family ?? '?'}\t${r.at}\t${r.line}`); }
  }
  console.log(EngineWordReads.count());
}

#!/usr/bin/env bun
// The ratchet census (OR-8479, the owner's "ratchet zero" party, 13 December): every ratchet in ratchets.json (the
// quality and quantity baselines among them), by family, with its value and its gap to zero; and the ratchets held as
// constants in specs, found by what holds them. What zero would take is the census's write-up
// (doc/architecture/mission-22/beta/ratchet-census-2026-12-10.md (archived: docs-prune-2026-12-28)); this is its
// numbers, read again whenever asked.
//   bun scripts/ratchet-census.ts [--each] [--under=<n>]
// --each: every ratchet not at zero; --under: those at or under n.
import { readFileSync } from 'node:fs';
import { Ratchets } from './ratchet-ledger';

interface Family { name: string; entries: number; falling: number; open: number; sum: number; rising: number }
export class RatchetCensus {
  // The ratchets a spec holds as a constant: where, the pattern its number stands in, and what it counts. One driven
  // to zero is held as an equality with nothing, and its pattern has no number: it reads as 0.
  static readonly inline: { file: string; at: RegExp; what: string }[] = [
    { file: 'test/small/onclick-ratchet.test.ts', at: /count\)\.toBeLessThanOrEqual\((\d+)\)/, what: 'the page\'s own click handlers' },
    { file: 'test/small/text-inference-ratchet.test.ts', at: /expect\(w\)\.toEqual\(\[\]\)/, what: 'the page\'s reads of words' },
    { file: 'test/small/text-inference-ratchet.test.ts', at: /expect\(d\)\.toEqual\(\[\]\)/, what: 'the page\'s reads of id spellings' },
    { file: 'test/small/scene-fences.test.ts', at: /const kept = (\d+);/, what: 'Kyr fences allowed in scene scripts' },
    { file: 'test/small/start-crossings.test.ts', at: /const open = (\d+);/, what: 'the start\'s crossings still open (who comes)' },
    { file: 'test/casting-audit.test.ts', at: /'bare'\)\.length\)\.toBeLessThanOrEqual\((\d+)\)/, what: 'consequential acts with no named means' },
    { file: 'test/small/kyr-coverage.test.ts', at: /const hostOnly = (\d+);/, what: 'Kyr fields the host alone executes' },
    { file: 'test/small/map-draws-knowledge.test.ts', at: /chart-model\.ts'\] \?\? \{\} \}\)\)\.toBeLessThanOrEqual\((\d+)\)/, what: 'the chart\'s world reads' },
    { file: 'test/small/map-draws-knowledge.test.ts', at: /itinerary\.ts'\] \?\? \{\} \}\)\)\.toBeLessThanOrEqual\((\d+)\)/, what: 'the itineraries\' world reads' }];
  static families(ledger = Ratchets.read('ratchets.json')): Family[] {
    const by = new Map<string, Family>();
    for (const [key, r] of Object.entries(ledger)) {
      const name = key.split('.')[0]!, f = by.get(name) ?? { name, entries: 0, falling: 0, open: 0, sum: 0, rising: 0 };
      f.entries++;
      if (r.direction === 'min') { f.falling++; if (r.value) { f.open++; f.sum += r.value; } } else { f.rising++; }
      by.set(name, f);
    }
    return [...by.values()].sort((a, b) => b.open - a.open || a.name.localeCompare(b.name));
  }
  // Each constant ratchet as its spec holds it now (undefined where its pattern is gone: the census wants a look).
  static constants(): { file: string; what: string; value?: number }[] {
    return this.inline.map(({ file, at, what }) => {
      const m = at.exec(readFileSync(file, 'utf8'));
      return { file, what, ...m ? { value: Number(m[1] ?? 0) } : {} };
    });
  }
  // The two kept as lists: capabilities with no representative, Kyr modules the corpus census refuses.
  static listed(): { file: string; what: string; value: number }[] {
    const features = JSON.parse(readFileSync('doc/architecture/feature-census.json', 'utf8')) as { unrepresented: string[] };
    const corpus = JSON.parse(readFileSync('doc/architecture/kyr-corpus-census.json', 'utf8')) as { refused: string[] };
    return [{ file: 'doc/architecture/feature-census.json', what: 'capabilities with no representative',
      value: features.unrepresented.length },
    { file: 'doc/architecture/kyr-corpus-census.json', what: 'Kyr modules refused', value: corpus.refused.length }];
  }
  static report(args: string[]): string[] {
    const ledger = Ratchets.read('ratchets.json'), under = Number(args.find(a => a.startsWith('--under='))?.slice(8));
    const families = this.families(ledger);
    const lines = ['| Family | ratchets | falling | not at zero | their sum | rising |', '|---|---|---|---|---|---|',
      ...families.map(f => `| ${f.name} | ${f.entries} | ${f.falling} | ${f.open} | ${+f.sum.toFixed(2)} | ${f.rising} |`),
      '', '| Held in a spec | counts | value |', '|---|---|---|',
      ...[...this.constants(), ...this.listed()].map(c => `| ${c.file} | ${c.what} | ${c.value ?? 'its pattern is gone'} |`)];
    if (args.includes('--each') || under) {
      lines.push('', ...Object.entries(ledger).filter(([, r]) => r.direction === 'min' && r.value
        && (!under || r.value <= under)).map(([k, r]) => `${k}\t${r.value}`));
    }
    return lines;
  }
}
if (import.meta.main) { console.log(RatchetCensus.report(process.argv.slice(2)).join('\n')); }

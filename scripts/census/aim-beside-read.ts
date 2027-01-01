import '../../src/boot/preload';
import { readFileSync } from 'node:fs';
import { AimBeside, type Beside } from './aim-beside';

// What the pages kept by AimBeside come to: how many of each kind of difference, by the source of the old lead and by
// what decided the search; an example of each; and what a page cost, both ways.
//   bun scripts/census/aim-beside-read.ts <file>
export class AimBesideRead {
  // What decided it: nothing else than hope, a fight, or what stopped the search.
  static by({ found, now, threw }: Beside): string {
    if (threw) { return 'threw'; }
    if (now === AimBeside.none) { return [...new Set(found!.stopped.map(s => s.kind))].sort().join('+'); }
    const { price, step } = found!;
    return price![1] ? 'hope' : price![2] ? 'at a risk' : step!.act ?? (step!.seller ? 'sold' : 'thing');
  }
  static times(all: readonly number[]): string {
    const sorted = all.toSorted((a, b) => a - b);
    const [middle, most, last] = [0.5, 0.95, 1].map(q => (sorted[Math.floor(q * (sorted.length - 1))] ?? 0).toFixed(1));
    return `middle ${middle} ms, ninety-five in a hundred under ${most}, most ${last}`;
  }
  static main([file]: readonly string[]): void {
    const rows = readFileSync(file!, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l) as Beside);
    const pages = [...new Map(rows.map(r => [`${r.aim}|${r.here}|${r.next.join()}|${r.now}|${r.old}`, r])).values()];
    console.log(`${rows.length} pages, ${pages.length} unlike each other; the search: ${this.times(rows.map(r => r.ms))}; `
      + `the lead: ${this.times(rows.map(r => r.was))}`);
    const kinds = Map.groupBy(pages, r => (r.kind === 'same' ? 'same' : `${r.kind} | ${r.source} | ${this.by(r)}`));
    for (const [kind, of] of [...kinds].toSorted((a, b) => b[1].length - a[1].length)) {
      const { aim, here, old, now, found } = of[0]!;
      console.log(`${of.length}\t${kind}${kind === 'same' ? '' : `\n\t\t${aim} at ${here}: old ${old}, now ${now} ${
        JSON.stringify(found?.step ?? found?.stopped.slice(0, 2) ?? of[0]!.threw)}`}`);
    }
  }
}
if (import.meta.main) { AimBesideRead.main(process.argv.slice(2)); process.exit(0); }

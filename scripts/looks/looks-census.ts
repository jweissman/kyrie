#!/usr/bin/env bun
import '../../src/boot/preload';
import { SiteBuild } from '../../src/cli/site-build';
import { MonoBrowser } from '../../test/support/mono-browser';
import { Ratchets } from '../ratchet-ledger';
import { Looks, type Looked } from './looks';
import { LookedPages } from './looked-pages';

// What there is to look at on a page, counted in every dress and set side by side (DR-631, OR-13797): a place at rest,
// a talk, a counter, a fight and the character, painted and in the Spectrum, at a desk and on a phone, each read from
// the page itself (PageRead) and counted (Looks). `twice` and `idle` are named under the table. `wait` is the time from
// the first of the new words in the page until all of them can be read, to the nearest tenth of a second above: what
// the page's own fades and unrolling cost, not the engine's time or the machine's, which is said beside it (press).
// Each is held by a ratchet (looks.<dress>.<page>.<what>), the worse of the two sizes, which only falls.
//   bun scripts/looks/looks-census.ts [--site=<a site built>] [--shots=<directory>] [--list] [--update]
export class LooksCensus {
  static table(all: readonly Looked[]): string {
    const lines = [`${'page'.padEnd(11)}${'size'.padEnd(10)}${Looks.held.map(h => h.padStart(16)).join('')}${'press'.padStart(16)}`,
      `${' '.repeat(21)}${[...Looks.held, 'press'].map(() => 'paint / zx'.padStart(16)).join('')}`];
    for (const page of LookedPages.pages) {
      for (const size of LookedPages.sizes.map(s => LookedPages.size(s))) {
        const of = LookedPages.dresses.map(d => all.find(l => l.page === page && l.dress === d && l.size === size)!);
        const counted = of.map(l => Looks.counted(l));
        const press = of.map(l => l.wait?.read ?? '-').join(' / ');
        lines.push(`${page.padEnd(11)}${size.padEnd(10)}${Looks.held.map(what =>
          counted.map(c => String(c[what])).join(' / ').padStart(16)).join('')}${press.padStart(16)}`);
      }
    }
    return lines.join('\n');
  }
  static named(all: readonly Looked[]): string[] {
    return all.flatMap(l => {
      const twice = Looks.twice(l.lines, l.facts), idle = Looks.idle(l.lines, l.facts);
      return twice.length + idle.length ? [`${l.page}, ${l.dress}, ${l.size}: ${[
        ...twice.length ? [`twice ${twice.join('; ')}`] : [], ...idle.length ? [`idle ${idle.join('; ')}`] : []].join(' | ')}`] : [];
    });
  }
  static async read(site?: string, shots?: string): Promise<Looked[]> {
    if (!site) { await SiteBuild.site('out/site', {}); }
    const browser = await MonoBrowser.launch(MonoBrowser.pictures);
    try { return await LookedPages.all(browser, site ?? `${process.cwd()}/out/site`, shots); } finally { await browser.close(); }
  }
  private static asked(argv: string[], name: string): string | undefined {
    return argv.find(a => a.startsWith(`--${name}=`))?.split('=')[1];
  }
  static async main(argv: string[]): Promise<number> {
    const all = await this.read(this.asked(argv, 'site'), this.asked(argv, 'shots')), counts = Looks.counts(all);
    console.log([this.table(all), '', ...this.named(all)].join('\n'));
    if (argv.includes('--list')) {
      for (const l of all) {
        console.log(`\n${l.page}, ${l.dress}, ${l.size}: letters ${Looks.sizes(l.lines).join(', ')}`);
        for (const b of Looks.boxes(l.lines)) { console.log(`  box ${b.map(Math.round).join(',')}`); }
        console.log(`  said: ${Looks.labels(l.lines).join(' | ')}`);
        console.log(`  rows: ${[...new Set(l.lines.filter(x => x.row).map(x => x.text))].join(' | ')}`);
      }
    }
    if (argv.includes('--update')) { Ratchets.update(Ratchets.falling('looks', counts)); return 0; }
    const over = Looks.over(counts, Ratchets.group('looks'));
    if (over.length) { console.error(over.join('\n')); }
    return over.length ? 1 : 0;
  }
}
if (import.meta.main) { process.exit(await LooksCensus.main(process.argv.slice(2))); }

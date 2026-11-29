#!/usr/bin/env bun
// The symbol table's declared reads, read over a started world (OR-1370, OR-1371; doc/architecture/mission-22-beta/
// hexes-on-approach.md, the design's third step: a hex's part is held back only when nothing installed reads it). The
// world's installed module is read into one symbol table (SymbolTable.reads: what each element reads, bound); every
// element of the country (region__…) is placed by the farthest hex it stands at or reads (a place by its land's cell, a
// thing or someone by where they are, as scripts/performance/hex-census.ts places them), and each declaration two hexes
// or more from the company's first is counted by who reads it: nothing, only what is as far, or something nearer (what
// would have to be installed with it, or keep it from being held back). And beside it, the reads held to the
// compiler's: for each act, rule and observation the compiler checked, the kinds, functions and entities its check
// looked up (CheckedActions.noted) against those the table says it reads.
//   scripts/machine/heavy.sh bun scripts/performance/hex-reads.ts [s0] [--json]
import type { SymbolDeclaration } from 'kyr-lang';
import { SymbolReads, type ReadsParity } from './symbol-reads';
import { PlayTool } from '../../src/cli/play-tool';
import { Crossing } from '../../src/campaign/crossing';
import type { Campaign } from '../../src/campaign/campaign';

type Reach = 'country' | 'here' | 'near' | 'beyond';
export interface HexReading {
  elements: number; far: number; farUnread: number; farReadFar: number; farPinned: number;
  pinnedBy: Record<string, number>; farBy: Record<string, number>;
  parity: ReadsParity['out'];
}
export class HexReads {
  private static hexes(campaign: Campaign, start: string, id: string, memo: Map<string, number | undefined>):
    number | undefined {
    if (memo.has(id)) { return memo.get(id); }
    const module = campaign.module;
    const d = Crossing.hexes(module, start, [id]) ?? Crossing.hexes(module, start, [campaign.world.one('at', id) ?? '']);
    memo.set(id, d);
    return d;
  }
  // How far an element lies: the farthest hex among what it is and what it reads.
  private static reach(at: { campaign: Campaign; start: string; memo: Map<string, number | undefined>;
    reads: ReadonlyMap<string, readonly SymbolDeclaration[]> }, d: Pick<SymbolDeclaration, 'id' | 'namespace' | 'name'>):
    Reach {
    const { campaign, start, reads, memo } = at;
    const ids = [...d.namespace === 'entity' ? [d.name] : [], ...(reads.get(d.id) ?? [])
      .filter(r => r.namespace === 'entity').map(r => r.name)];
    let far: number | undefined;
    for (const id of ids) {
      const h = this.hexes(campaign, start, id, memo);
      if (h !== undefined) { far = Math.max(far ?? 0, h); }
    }
    return far === undefined ? 'country' : far === 0 ? 'here' : far <= 1 ? 'near' : 'beyond';
  }
  static async read(seed: string): Promise<HexReading> {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', seed, '--as', 'human/warrior/Wenna']));
    const campaign = journey.session.campaign, module = campaign.module, table = SymbolReads.table(module);
    const reads = table.reads('world'), start = campaign.world.one('at', 'party') ?? '', memo = new Map();
    const region = table.declarations('world').filter(d => d.name.startsWith('region__'));
    const at = { campaign, start, reads, memo };
    const reach = new Map(region.map(d => [d.id, this.reach(at, d)]));
    const readers = new Map<string, string[]>();
    for (const [element, read] of reads) {
      for (const r of read) { readers.set(r.id, [...readers.get(r.id) ?? [], element]); }
      // A fact the module begins with goes with the farthest of what it names, as a declaration does.
      if (element.startsWith('world:fact ')) {
        reach.set(element, this.reach(at, { id: element, namespace: 'fact' as never, name: element }));
      }
    }
    const out: HexReading = { elements: region.length, far: 0, farUnread: 0, farReadFar: 0, farPinned: 0, pinnedBy: {},
      farBy: {}, parity: SymbolReads.parity(module, reads) };
    for (const d of region.filter(x => reach.get(x.id) === 'beyond')) {
      out.far++; out.farBy[d.namespace] = (out.farBy[d.namespace] ?? 0) + 1;
      const by = (readers.get(d.id) ?? []).filter(r => r !== d.id);
      const near = by.filter(r => (reach.get(r) ?? 'country') !== 'beyond');
      if (!by.length) { out.farUnread++; }
      else if (!near.length) { out.farReadFar++; }
      else {
        out.farPinned++;
        for (const r of near) {
          const ns = r.split(':')[1]!.replace(/ \d+$/, '');
          out.pinnedBy[ns] = (out.pinnedBy[ns] ?? 0) + 1;
        }
      }
    }
    return out;
  }
  static said(r: HexReading): string[] {
    const p = r.parity;
    return [`${r.elements} elements of the country; ${r.far} two hexes or more from the start `
      + `(${Object.entries(r.farBy).map(([k, v]) => `${k} ${v}`).join(', ')})`,
    `  read by nothing ${r.farUnread}; only by what is as far ${r.farReadFar}; by something nearer ${r.farPinned}`
      + ` (readers: ${Object.entries(r.pinnedBy).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')})`,
    `the table's reads against the compiler's: ${p.same} of ${p.compared} the same; the table reads more in `
      + `${p.tableOnly}, the compiler looked up more in ${p.compilerOnly}`, ...p.examples.map(e => `  ${e}`)];
  }
}
if (import.meta.main) {
  const args = process.argv.slice(2), read = await HexReads.read(args.find(a => !a.startsWith('--')) ?? 's0');
  console.log(args.includes('--json') ? JSON.stringify(read) : HexReads.said(read).join('\n'));
}

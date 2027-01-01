import '../src/boot/preload';
import type { Laid } from '../src/topology/arenas/arena-types';
import { Arenas } from '../src/topology/arenas/arenas';
import { type StoreyFault, StoreysCounted } from '../src/topology/city/storeys-counted';
import { ArenaBook } from './arenas/arena-book';
import named from './storeys-named.json';

// What is counted from the plan of every place with more than one storey (DR-738, OR-14372): `bun
// scripts/storeys-counted.ts` tells each with what it fails in, and ends with 1 where one fails that is not named
// (storeys-named.json), or one that is named fails no longer and is to be taken out. No name is ever added.
export class StoreysTold {
  static readonly named: readonly string[] = named;
  // Every place, by the kind of its lowest storey.
  static places(): { name: string; laid: readonly Laid[] }[] {
    const all = new Map<string, readonly Laid[]>();
    for (const kind of [...Arenas.kinds, ...Arenas.others]) {
      const of = ArenaBook.all.laid(kind, 'one').storeyed?.all ?? [];
      if (of.length > 1 && !all.has(of[0]!.arena)) {
        all.set(of[0]!.arena, of.map(s => ArenaBook.all.laid(s.arena, 'one')));
      }
    }
    return [...all].map(([name, laid]) => ({ name, laid }));
  }
  static faults(): (StoreyFault & { place: string })[] {
    return this.places().flatMap(
      ({ name, laid }) => new StoreysCounted(laid).faults().map(fault => ({ place: name, ...fault })));
  }
  static told({ place, rule, layer }: StoreyFault & { place: string }): string { return `${place} ${layer} ${rule}`; }
  // Those that fail and are not named, and those that are named and do not.
  static wrong(): { fresh: string[]; mended: string[] } {
    const now = this.faults().map(f => this.told(f)), { named } = this;
    return { fresh: now.filter(f => !named.includes(f)), mended: named.filter(f => !now.includes(f)) };
  }
  static run(): number {
    const faults = this.faults(), { fresh, mended } = this.wrong();
    for (const { name, laid } of this.places()) {
      const own = faults.filter(f => f.place === name);
      console.log(`${name}: ${laid.length} storeys, ${own.length ? `${own.length} faults` : 'nothing wrong'}`);
      for (const { rule, layer, why } of own) { console.log(`  ${rule} ${StoreysCounted.rules[rule]}: ${layer}, ${why}`); }
    }
    for (const f of fresh) { console.log(`New: ${f}`); }
    for (const f of mended) { console.log(`Mended, and to be taken out of those named: ${f}`); }
    return fresh.length + mended.length ? 1 : 0;
  }
}
if (import.meta.main) { process.exit(StoreysTold.run()); }

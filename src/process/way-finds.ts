import { type World, ModuleWriter } from 'kyr-lang';
import { Acts } from './acts';

// A thing of a kind that would open a way, that the world holds: where it lies; or, hidden until a fact is known, who
// tells that fact, by which act, and where they stand.
export interface WayFind {
  readonly item: string; readonly at: string;
  readonly teller?: string; readonly telling?: string; readonly fact?: string;
}
export class WayFinds {
  // Each of these kinds, in the world's order: none the company has, nor one on a shelf for sale (who sells it is said
  // apart). Whether the company has been where it is, or where its teller stands, is the player's.
  static of({ world: w }: { world: World }, party: string, kinds: readonly string[]): WayFind[] {
    const items = w.relates('itemKind') ? w.related('itemKind')
      .filter(r => kinds.includes(r.args[1]!)).map(r => r.args[0]!) : [];
    const out: WayFind[] = [], tellings = Acts.tellings(w.module);
    for (const item of items.filter(i => !w.test(ModuleWriter.call('forSale', i)))) {
      const fact = w.relates('revealedBy') ? w.one('revealedBy', item) : undefined, at = w.one('at', item);
      if (!at || at === party) { continue; }
      if (!fact || w.test(ModuleWriter.call('knows', party, fact))) { out.push({ item, at }); continue; }
      const telling = tellings.get(fact);
      const teller = telling?.success?.flatMap(c => c.call?.name === 'toldBy' ? [c.call.args[1]!] : [])[0];
      const stands = teller && w.one('at', teller);
      if (stands) { out.push({ item, at: stands, teller, telling: telling!.id, fact }); }
    }
    return out;
  }
}

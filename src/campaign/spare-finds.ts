import { Caches, EntityIndex, ModuleWriter, Spatial, type Call, type Module, type Predicate, type World } from 'kyr-lang';

// A thing found that a buyer will take, and what they give for it.
export interface Find { item: string; kind: string; coin: number }
interface Named { of: WeakRef<Module>; things: ReadonlySet<string> }

// What the company found and has no more use for, that one buyer takes in one act (belongings.kyr's sell_finds, whose
// `foundSpare` says which things those are; OR-13283): dearest first, as far as the coin in the buyer's house goes.
// Never what an aim the company holds asks after, by the thing or its kind, nor what whoever it is toward wants or
// buys; nor a thing a story asks for by name; nor one somebody else of the same town has named a better price for.
// Each is still sold by itself. Read by the row, which says how many they are and the coin, and by the act (FindsSold),
// so that what is said is what is sold.
export class SpareFinds {
  static of(at: { module: Module; world: World }, company: string, buyer: string): Find[] {
    const { world: w } = at, call = ModuleWriter.call;
    if (!w.relates('sellsUp') || !w.relates('recovered')) { return []; }
    const spare = w.related('recovered').map(r => r.args[0]!).filter(i => w.test(call('foundSpare', i, company, buyer)));
    if (!spare.length) { return []; }
    const asked = this.asked(at, buyer), rivals = this.rivals(w, buyer), storied = this.storied(at.module);
    let purse = w.number(call('quantity', buyer, 'gold'));
    return spare.map(item => ({ item, kind: w.one('itemKind', item) ?? item }))
      .map(f => ({ ...f, coin: this.price(w, buyer, f.kind) }))
      .filter(f => !asked.has(f.item) && !asked.has(f.kind) && !storied.has(f.item) && !storied.has(f.kind))
      .filter(f => !rivals.some(o => w.number(call('pays', o, f.kind)) > f.coin))
      .sort((a, b) => b.coin - a.coin || (a.item < b.item ? -1 : 1))
      .filter(f => { const sold = f.coin <= purse; if (sold) { purse -= f.coin; } return sold; });
  }
  private static price(w: World, buyer: string, kind: string): number {
    const named = w.number(ModuleWriter.call('pays', buyer, kind));
    return named >= 1 ? named : w.number(ModuleWriter.call('dealerPays', kind));
  }
  private static asked({ module, world: w }: { module: Module; world: World }, buyer: string): ReadonlySet<string> {
    const asked = new Set<string>(), whom = new Set<string>();
    for (const o of (module.objectives ?? []).filter(x => w.test(x.when))) {
      ModuleWriter.conditionCalls(o.when, c => { c.args.forEach(x => asked.add(x)); return c; });
      o.toward?.forEach(t => whom.add(t));
    }
    whom.delete(buyer);
    for (const r of whom.size ? w.related('wants') : []) { if (whom.has(r.args[0]!)) { asked.add(r.args[1]!); } }
    for (const m of whom.size ? w.measured('pays') : []) {
      if (m.value >= 1 && whom.has(m.call.args[0]!)) { asked.add(m.call.args[1]!); }
    }
    return asked;
  }
  // Each thing and kind that an act asks for by name (a chain to be hung again in its shrine, a spoon somebody would
  // know): whatever a story still has a use for, whether or not an aim says so. Kept for the module last asked of, and
  // no hold on it: going through a country's two thousand acts is five milliseconds, and a buyer's page asks each time.
  // Not what it asks to be in somebody's keeping already, which is there once it is sold: where the rest of the
  // star-iron went is asked of a merchant who has had a lump of it, and a thief had sold him five one at a time.
  static storied(module: Module): ReadonlySet<string> {
    const kept = this.kept.get('last');
    if (kept?.of.deref() === module) { return kept.things; }
    const { byId } = EntityIndex.of(module.entities), named = new Set<string>();
    for (const a of module.actions) {
      const calls = this.calls(a.requires), had = new Set(calls.filter(c => c.name === 'keeps').map(c => c.args[1]));
      calls.filter(c => c.name !== 'keeps' && !(c.name === 'itemKind' && had.has(c.args[0])))
        .forEach(c => c.args.forEach(x => named.add(x)));
    }
    const things = new Set([...named].filter(x => ['item', 'itemkind'].includes(byId.get(x)?.type ?? '')));
    this.kept.set('last', { of: new WeakRef(module), things });
    return things;
  }
  private static calls(p: Predicate): Call[] {
    const calls: Call[] = [];
    ModuleWriter.conditionCalls(p, c => { calls.push(c); return c; });
    return calls;
  }
  private static weighed(this: void, _: string, { things }: Named): number { return 64 * things.size; }
  private static readonly kept = Caches.make<string, Named>({ name: 'things an act asks for by name', layer: 'runtime',
    scope: 'process', weigh: this.weighed, most: 1 });
  // Whoever else of the buyer's town would name a price.
  private static rivals(w: World, buyer: string): string[] {
    const town = this.town(w, buyer);
    return !town ? [] : [...new Set(w.measured('pays').map(m => m.call.args[0]!))].filter(o => o !== buyer
      && w.test(ModuleWriter.call('able', o)) && this.town(w, o) === town);
  }
  private static town(w: World, who: string): string | undefined {
    const { byId } = EntityIndex.of(w.module.entities), place = w.one('at', who);
    return place ? Spatial.ancestry(byId, place).find(p => p.space?.kind === 'settlement')?.id : undefined;
  }
}

import { EntityIndex, ModuleWriter, Spatial, type Module, type World } from 'kyr-lang';

// A thing found that a buyer will take, and what they give for it.
export interface Find { item: string; kind: string; coin: number }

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
      .sort((a, b) => b.coin - a.coin || a.item.localeCompare(b.item))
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
  // know): whatever a story still has a use for, whether or not an aim says so.
  private static storied(module: Module): ReadonlySet<string> {
    const kept = this.named.get(module);
    if (kept) { return kept; }
    const { byId } = EntityIndex.of(module.entities), named = new Set<string>();
    for (const a of module.actions) {
      ModuleWriter.conditionCalls(a.requires, c => { c.args.forEach(x => named.add(x)); return c; });
    }
    const things = new Set([...named].filter(x => ['item', 'itemkind'].includes(byId.get(x)?.type ?? '')));
    this.named.set(module, things);
    return things;
  }
  private static readonly named = new WeakMap<Module, ReadonlySet<string>>();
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

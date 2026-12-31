import type { Choice } from '../presentation/choice-list';
import type { Counter } from '../presentation/trade-model';
import { Attending } from '../presentation/attending';

// What someone has for sale, each thing with the choice that buys it: a seller's wares had been a run-on line above
// what could be said, and buying a list opened inside the replies (the owner's interim report; play 7). A thing with
// no choice to buy it is still shown, as what is on the counter.
// list: the words of the list its buying stands in ("Buy"), where it is one of several there, named by itself alone
// ("A ration"). lot: as many of it at once as the company lacks, before one of it (OR-13425).
export interface Ware {
  name: string; price: number; stock: number; kind: string; good?: true; use?: string; buy?: Choice; list?: string;
  lot?: true;
}
export class Wares {
  static readonly food = 'rations';
  private static readonly lots = ['buy_lot', 'buy_lights'];
  // Each thing on the counter with the choice that buys it, matched by what it is (the kind the choice is done with),
  // never by its words (the architecture review's P0); a choice that buys for each of the company in turn is one.
  static of(counter: Counter | undefined, replies: Choice[]): { wares: Ware[]; rest: Choice[] } {
    if (!counter?.sells.length) { return { wares: [], rest: replies }; }
    const kinds = new Set(counter.sells.map(g => g.kind));
    const containers = replies.filter(c => !c.does && !!c.children?.length
      && Attending.all(c.children).filter(k => !k.children?.length).every(Attending.ware));
    const candidates = [...containers.flatMap(c => c.children!), ...replies.filter(c => !containers.includes(c))];
    const lists = new Map(containers.flatMap(c => c.children!.map(k => [k, c.label] as const)));
    const lots = candidates.filter(c => Wares.lots.includes(c.does ?? ''));
    const wares = counter.sells.flatMap(g => [...lots.filter(c => (c.binds?.form ?? Wares.food) === g.kind)
      .map(c => Wares.several(g, c, lists)),
      Wares.had(g, candidates.find(c => !lots.includes(c) && Wares.bought(c, kinds) === g.kind), lists)]);
    const used = new Set(wares.flatMap(w => w.buy ? [w.buy.id] : []));
    return { wares, rest: replies.filter(c => !containers.includes(c) && !used.has(c.id)) };
  }
  private static had(g: Counter['sells'][number], buy: Choice | undefined, lists: ReadonlyMap<Choice, string>): Ware {
    const list = buy && lists.get(buy);
    return { ...g, ...buy ? { buy } : {}, ...list ? { list } : {} };
  }
  private static several(g: Counter['sells'][number], c: Choice, lists: ReadonlyMap<Choice, string>): Ware {
    return { ...this.had(g, c, lists), price: c.priced?.coin ?? g.price, lot: true };
  }
  // The kind a choice buys: its own, or that of each of its buys (one for each of the company).
  private static bought(c: Choice, kinds: Set<string>): string | undefined {
    if (Attending.ware(c)) { return Wares.kind(c, kinds); }
    const each = !c.does && !!c.children?.length && c.children.every(Attending.ware);
    return each ? Wares.kind(c.children![0]!, kinds) : undefined;
  }
  private static kind(c: Choice, kinds: Set<string>): string | undefined { return c.targets?.find(t => kinds.has(t)); }
}

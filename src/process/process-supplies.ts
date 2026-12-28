import { type Call, type Module, type Objective, type Wanted, EntityIndex, ModuleWriter, Spatial, WorldMade } from 'kyr-lang';
import { ProcessMemo } from './process-memo';
import { ProcessNeeds } from './process-needs';
import type { ProcessSource, ProcessSupply } from './process-view';
import { Writers } from './writers';

// What a process waits on someone keeping (the herbs, willow bark or feverwort the fevered child's mother wants), and
// where the world has it; what is to be handed to whoever it is toward; and the facts that lead to a place.
export class ProcessSupplies {
  static of(from: ProcessSource, id: string, calls: readonly Wanted[]): ProcessSupply {
    return ProcessMemo.once(from, `${id}|${from.playerActor ?? 'party'}|supply`, () => {
      const kinds = this.kinds(from, calls), had = kinds.size > 0 && this.had(from, kinds);
      return { kinds, grown: had ? [] : this.grown(from, kinds), sold: had ? [] : this.sold(from, kinds) };
    });
  }
  // Neither gathered nor bought while the company has any of it.
  private static had({ world: w, playerActor }: ProcessSource, kinds: ReadonlySet<string>): boolean {
    return w.relates('ownedItem') && w.related('ownedItem').some(r => kinds.has(w.one('itemKind', r.args[0]!) ?? '')
      && w.test(ModuleWriter.call('memberOf', r.args[1]!, playerActor ?? 'party')));
  }
  // The kinds of thing whoever it waits on keeping something wants, and those the company itself is to have in hand and
  // has not yet: a rope for the shaft in the Dowager's back, Moult's to sell at a coin, had led nowhere in his own
  // rope-walk (OR-13210), and rye, water and peat for the Mother were led to as far as the rye.
  private static kinds({ world: w, playerActor }: ProcessSource, calls: readonly Wanted[]): ReadonlySet<string> {
    const keepers = new Set(calls.filter(c => c.name === 'keeps' && !c.args[0]!.startsWith('?')).map(c => c.args[0]!));
    const held = calls.filter(c => c.name === 'holding' && c.way === 'up' && c.args[0] === (playerActor ?? 'party')
      && !c.args[1]!.startsWith('?') && !w.test(ModuleWriter.call('holding', ...c.args))).map(c => c.args[1]!);
    return new Set([...held, ...keepers.size && w.relates('wants')
      ? w.related('wants').filter(r => keepers.has(r.args[0]!)).map(r => r.args[1]!) : []]);
  }
  private static grown({ world: w, module }: ProcessSource, kinds: ReadonlySet<string>): string[] {
    if (!kinds.size || !w.relates('crop')) { return []; }
    const byId = EntityIndex.of(module.entities).byId;
    return w.related('crop').filter(r => kinds.has(w.one('itemKind', r.args[0]!) ?? ''))
      .flatMap(r => Spatial.ancestry(byId, w.one('at', r.args[1]!) ?? '').map(e => e.id));
  }
  private static sold({ world: w }: ProcessSource, kinds: ReadonlySet<string>): ProcessSupply['sold'] {
    if (!kinds.size || !w.relates('forSale')) { return []; }
    return w.related('forSale').map(r => r.args[0]!).filter(i => kinds.has(w.one('itemKind', i) ?? ''))
      .map(thing => { const by = w.one('soldBy', thing); return { thing, ...by ? { by } : {} }; });
  }
  // Where what is to be handed to whoever an aim is toward is said to be had, while the company has none of it: the
  // first place the company has not been of those that what it was told leads to, else the last. The levy's clerk
  // would pay for the torc of the king of the howe, and the aim led to the clerk, who had said so, and to him again
  // from every door of the town: twenty-nine moves of two lives' first hundred (OR-11102). None where nothing told
  // leads anywhere: the aim is then its giver's, as it was.
  static fetched({ world: w, module, playerActor }: ProcessSource, o: Objective, calls: readonly Call[]): string[] {
    const kinds = ProcessMemo.of(module, `handed|${o.id}`, () => this.handed(module, o, calls));
    const who = playerActor ?? 'party';
    if (!kinds.length || !w.relates('leadsTo') || kinds.some(k => w.test(ModuleWriter.call('holding', who, k)))) {
      return [];
    }
    const said = ProcessNeeds.atoms(module, o.when).filter(c => c.name === 'knows' && w.test(c))
      .flatMap(c => w.related('leadsTo', c.args[1]!).map(l => l.args[1]!));
    const next = said.find(p => !w.test(ModuleWriter.call('been', who, p))) ?? said.at(-1);
    return next ? [next] : [];
  }
  // The kinds of thing that the acts done with them ask to have in hand, of those that would bring the aim about; none
  // where one of those asks for nothing in hand.
  private static handed(module: Module, o: Objective, calls: readonly Call[]): string[] {
    const byId = EntityIndex.of(module.entities).byId, who = o.toward?.filter(id => !byId.get(id)?.space) ?? [];
    const asked = who.length ? Writers.acts(module, calls.map(c => c.name))
      .filter(a => WorldMade.written(a.success ?? []).some(c => !!c.call && calls.some(x => x.name === c.call!.name)))
      .map(a => ProcessNeeds.atoms(module, a.requires))
      .filter(needs => needs.some(c => c.name === 'at' && who.includes(c.args[0]!)))
      .map(needs => needs.filter(c => c.name === 'holding').map(c => c.args[1]!)) : [];
    return asked.every(kinds => kinds.length) ? [...new Set(asked.flat())] : [];
  }
  // The facts that lead to any of these places and the company does not know yet.
  static leads({ world: w, playerActor }: ProcessSource, places: Iterable<string>): string[] {
    if (!w.relates('leadsTo')) { return []; }
    return [...new Set([...new Set(places)].flatMap(place => w.relatedTo('leadsTo', place).map(l => l.args[0]!)))]
      .filter(f => !w.test(ModuleWriter.call('knows', playerActor ?? 'party', f)));
  }
}

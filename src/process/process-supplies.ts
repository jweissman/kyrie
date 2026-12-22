import { type Call, EntityIndex, ModuleWriter, Spatial } from 'kyr-lang';
import { ProcessMemo } from './process-memo';
import type { ProcessSource, ProcessSupply } from './process-view';

// What a process waits on someone keeping (the herbs, willow bark or feverwort the fevered child's mother wants), and
// where the world has it; and the facts that lead to a place.
export class ProcessSupplies {
  static of(from: ProcessSource, id: string, calls: readonly Call[]): ProcessSupply {
    return ProcessMemo.once(from, `${id}|${from.playerActor ?? 'party'}|supply`, () => {
      const kinds = this.kinds(from, calls);
      return { kinds, grown: this.grown(from, kinds), sold: this.sold(from, kinds) };
    });
  }
  // The kinds of thing whoever it waits on keeping something wants.
  private static kinds({ world: w }: ProcessSource, calls: readonly Call[]): ReadonlySet<string> {
    const keepers = new Set(calls.filter(c => c.name === 'keeps' && !c.args[0]!.startsWith('?')).map(c => c.args[0]!));
    return new Set(keepers.size && w.relates('wants')
      ? w.related('wants').filter(r => keepers.has(r.args[0]!)).map(r => r.args[1]!) : []);
  }
  private static grown({ world: w, module }: ProcessSource, kinds: ReadonlySet<string>): string[] {
    if (!kinds.size || !w.relates('crop')) { return []; }
    const byId = EntityIndex.of(module.entities).byId;
    return w.related('crop').filter(r => kinds.has(w.one('itemKind', r.args[0]!) ?? ''))
      .flatMap(r => Spatial.ancestry(byId, w.one('at', r.args[1]!) ?? '').map(e => e.id));
  }
  // None while the company has any of it.
  private static sold({ world: w, playerActor }: ProcessSource, kinds: ReadonlySet<string>): ProcessSupply['sold'] {
    if (!kinds.size || !w.relates('forSale')) { return []; }
    const had = w.related('ownedItem').some(r => kinds.has(w.one('itemKind', r.args[0]!) ?? '')
      && w.test(ModuleWriter.call('memberOf', r.args[1]!, playerActor ?? 'party')));
    return had ? [] : w.related('forSale').map(r => r.args[0]!).filter(i => kinds.has(w.one('itemKind', i) ?? ''))
      .map(thing => { const by = w.one('soldBy', thing); return { thing, ...by ? { by } : {} }; });
  }
  // The facts that lead to any of these places and the company does not know yet.
  static leads({ world: w, playerActor }: ProcessSource, places: Iterable<string>): string[] {
    if (!w.relates('leadsTo')) { return []; }
    return [...new Set([...new Set(places)].flatMap(place => w.relatedTo('leadsTo', place).map(l => l.args[0]!)))]
      .filter(f => !w.test(ModuleWriter.call('knows', playerActor ?? 'party', f)));
  }
}

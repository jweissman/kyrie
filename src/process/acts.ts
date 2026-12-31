import { type Module, type Operator, type Predicate, ModuleLine, ModuleWriter } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import { ActionTime } from '../time/action-time';
import { FictionalTime } from '../time/fictional-time';
import { ProcessMemo } from './process-memo';
import type { ProcessSource } from './process-view';

// What the acts of a module ask and bring, read of their own declarations (OR-10374): what one the company cannot do
// yet waits on, those that teach or tell, and those it could do somewhere, were it there. Whether the company knows of
// any of it is the player's to say.
type At = Pick<ProcessSource, 'world' | 'module' | 'playerActor'>;
export class Acts {
  // Whoever an act waits on being dealt with, a step or two back: a fact of the company's it does not hold yet, which
  // another act asserts, that waits on someone still up (not able(…)). Orla Pennick tells where the old press key
  // hangs once her cellar is clear (OR-172): asking her waits on the cellar told clear, and telling it on her rats,
  // still up. Never a plan of the whole module: a few steps back, the first such one found.
  static waiting(from: At, act: Operator, depth = 2): string | undefined {
    for (const leaf of this.leaves(act.requires)) {
      const foe = leaf.kind === 'not' && leaf.value.kind === 'call' && leaf.value.name === 'able'
        ? leaf.value.args[0]! : undefined;
      if (foe !== undefined) {
        if (this.constant(foe) && from.world.test(ModuleWriter.call('able', foe))) { return foe; }
        continue;
      }
      for (const o of this.bringing(from, leaf, depth)) {
        const back = this.waiting(from, o, depth - 1);
        if (back) { return back; }
      }
    }
    return undefined;
  }
  // The acts that bring one about, by their ids, itself first: each that asserts a fact of the company's it asks for
  // and does not hold yet, a few steps back (asking Orla about the press; telling her the cellar is clear first).
  static before(from: At, act: Operator, depth = 2): string[] {
    return [act.id, ...this.leaves(act.requires)
      .flatMap(leaf => this.bringing(from, leaf, depth).flatMap(o => this.before(from, o, depth - 1)))];
  }
  // The acts that assert a relation asked for, where what is asked names no unknown and is not so yet.
  private static bringing(from: At, leaf: Predicate, depth: number): readonly Operator[] {
    if (leaf.kind !== 'call' || depth < 1 || !leaf.args.every(a => a === 'actor' || this.constant(a))) { return []; }
    const party = from.playerActor ?? 'party';
    if (from.world.test(ModuleWriter.call(leaf.name, ...leaf.args.map(a => (a === 'actor' ? party : a))))) { return []; }
    return from.module.actions.filter(x => this.asserts(x, leaf.name));
  }
  // Whether an act goes on with one begun (OR-13284): it asks for a fact of the company's that another act of its
  // author's has made so (the wax scraped up, once the stove was stoked under it), and is over once it is done. Never
  // something said to somebody, whose talk leads for it (Anew), nor what a fact lets the company do again and again.
  static begun(from: At, act: Operator): boolean {
    if (act.speaker || !act.success.length) { return false; }
    const leaves = this.leaves(act.requires), party = from.playerActor ?? 'party';
    const so = leaves.flatMap(l => (l.kind === 'call' && l.name.includes('__')
      && l.args.some(a => a === 'actor' || a === party)
      && from.world.test(ModuleWriter.call(l.name, ...l.args.map(a => (a === 'actor' ? party : a)))) ? [l.name] : []));
    const over = act.success.some(c => c.call && (c.kind === 'retract' ? so.includes(c.call.name) : c.kind === 'assert'
      && leaves.some(l => l.kind === 'not' && l.value.kind === 'call' && l.value.name === c.call!.name)));
    return over && so.some(name => from.module.actions.some(x => x.id !== (act.schema ?? act.id)
      && this.asserts(x, name)));
  }
  // How long an act would take, in minutes, begun so many minutes from now: a sleep until morning is the shorter for a
  // walk to it (ActionTime.begun).
  static takes({ world, elapsed, minutes }: CampaignView, act: Operator, after = 0): number {
    const at = Math.floor(elapsed + ((minutes ?? 0) + after) / FictionalTime.minutesPerTick);
    return ActionTime.begun(act, world, at);
  }
  private static asserts(act: Operator, name: string): boolean {
    return (act.success ?? []).some(c => c.kind === 'assert' && c.call.name === name);
  }
  private static constant(a: string): boolean { return a !== 'actor' && a !== 'site' && !a.startsWith('?'); }
  // The conditions it asks for together (the parts of an and), each as it is written.
  private static leaves(p: Predicate | undefined): Predicate[] {
    if (!p) { return []; }
    return p.kind === 'and' ? [...this.leaves(p.left), ...this.leaves(p.right)] : [p];
  }
  // Those that end what a condition asks to be so only until (its `not` of a fact): each that makes one of these facts
  // so, by their ids (the acts that answer a meeting on the road, told until it is answered).
  static answering(module: Pick<Module, 'actions'>, when: Predicate): ReadonlySet<string> {
    const until = new Set(this.leaves(when)
      .flatMap(p => p.kind === 'not' && p.value.kind === 'call' ? [p.value.name] : []));
    return new Set(module.actions.filter(a => a.success.some(c => c.kind === 'assert' && until.has(c.call.name)))
      .map(a => a.id));
  }
  // Those that teach (assert knows), by their ids; and the first that tells each fact (asserts toldBy of someone
  // named). Each found once a module, and of one joined from another, with the acts the join appended.
  static teaching(module: Module): readonly string[] {
    return this.carried<readonly string[]>(module, 'teaching', [],
      (was, acts) => [...was, ...acts.filter(a => this.asserts(a, 'knows')).map(a => a.id)]);
  }
  static tellings(module: Module): ReadonlyMap<string, Operator> {
    return this.carried<ReadonlyMap<string, Operator>>(module, 'tellings', new Map(), (was, acts) => {
      const by = new Map(was);
      for (const o of acts) {
        for (const c of o.success ?? []) {
          const fact = c.call?.name === 'toldBy' && !c.call.args[1]!.startsWith('?') ? c.call.args[2] : undefined;
          if (fact !== undefined && !by.has(fact)) { by.set(fact, o); }
        }
      }
      return by;
    });
  }
  // Carried only where the join appended (added): the first act that tells a fact is the first in the module's order.
  private static carried<T>(module: Module, part: string, none: T, read: (was: T, acts: readonly Operator[]) => T): T {
    return ProcessMemo.of(module, part, () => {
      const near = ModuleLine.nearest(module, m => ProcessMemo.had<T>(m, part));
      const added = near && ModuleLine.added(near.from.actions, module.actions);
      return near && added ? read(near.was, added) : read(none, module.actions);
    });
  }
  // Whether an act's own changes put coin in someone's purse, and take none out of it: not a service had of someone (a
  // bed, a song for supper), nor a reckoning paid to them, which the a1 debt's gold at the inn had been.
  static pays(act: Operator, whose: string): boolean {
    const purse = (act.success ?? []).filter(c => c.call?.name === 'quantity' && c.call.args[0] === whose
      && c.call.args[1] === 'gold').map(c => c.kind);
    return !act.bindings?.service && purse.includes('increase') && !purse.includes('decrease');
  }
  // The acts of these kinds the company could do at a place, were it standing there as it is now.
  static at(from: At & Pick<CampaignView, 'operators'>, place: string, kinds: ReadonlySet<string>): Operator[] {
    const w = from.world, actor = from.playerActor ?? 'party', here = from.playerActor && w.one('at', actor);
    const moved = !here || here === place ? w : w.apply([{ kind: 'retract', call: ModuleWriter.call('at', actor, here) },
      { kind: 'assert', call: ModuleWriter.call('at', actor, place) }]);
    return from.operators.applicable(moved, actor, kinds);
  }
}

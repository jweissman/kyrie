import { RuleConstants } from '../ports/rule-constants';
import { Expressions } from '../rules/expressions';
import { RandomStreams } from '../rules/random-streams';
import { EntityIndex, ModuleWriter, ItemNames, ObservationText, type Call, type Change, type Entity, type World } from 'kyr-lang';
import { Items } from './items';
import { FindsSold } from './finds-sold';
import { Searches } from './searches';
import { StateKinds } from './state-kinds';
import { Effects } from '../effects';
import type { Creature } from '../creature';
import type { CombatEvent } from '../model';
import type { TickHost } from './campaign-tick';

// What the world does to bodies. A fact that a hazard strikes a company (a trap sprung, a stone that falls) is
// turned on one of its members, chosen by the seeded stream, and then forgotten; one that strikes a member of it
// strikes that one (the Book of Faces' BOF-37: a lesson taught by a hazard had gone to whichever member the stream
// chose, the warrior as soon as the mage).
export class Consequences {
  static strike(host: TickHost, combat: CombatEvent[]): boolean {
    const struck = host.world.related('strikes');
    if (!struck.length) { return false; }
    const { definition, creatures, current } = host.tickState, dice = current.luck ?? current.seed;
    const standing = new Set(creatures.live.filter(c => c.state.hp > 0).map(c => c.id));
    for (const [hazard, group] of struck.map(r => r.args as [string, string])) {
      const one = host.module.entities.find(e => e.id === group)?.creatureId;
      const members = (one ? [one] : definition.actors.find(a => a.id === group)?.members ?? [])
        .filter(id => standing.has(id));
      if (!members.length) { continue; }
      const roll = new Expressions(RandomStreams.key(dice, 'strike', hazard, String(current.elapsed)));
      const target = members[roll.number(`1d${members.length}`) - 1]!;
      combat.push(...Items.expose(creatures, { target, ability: hazard, source: hazard, entities: host.module.entities,
        seed: RandomStreams.key(dice, 'strike', hazard, target, String(current.elapsed)) }));
    }
    host.commitWorld(host.world.apply(struck.map(r => ({ kind: 'retract' as const, call: ModuleWriter.call(r.name, ...r.args) }))));
    host.refreshProjection();
    return true;
  }
  // Whoever a rule or an act makes whole ("Restore ?g." in what it does) is whole again: every hit point, no
  // condition, risen if they had fallen or died; and the fact is forgotten. The Lull's law that hired harm heals at
  // sunset could not be written, nor a raising or a regeneration of a module's own (its F1, LUL-01).
  // What a world holds of a relation the shared rules' care or belongings declare, none where it declares it not (a
  // world of the kernel alone: BX-02).
  private static held(world: TickHost['world'], name: string) { return world.relates(name) ? world.related(name) : []; }
  // The bodies of whoever is named: a group's; and theirs among the company's, of one who has joined it, whose own
  // group is left empty (Membership.enlist): struck dead or made whole, a companion had been neither (OR-11135).
  private static bodies(host: TickHost, named: readonly { args: string[] }[]): string[] {
    const { definition } = host.tickState, of = EntityIndex.of(host.module.entities).byId;
    return [...new Set(named.flatMap(({ args: [group] }) => [
      ...definition.actors.find(a => a.id === group)?.members ?? [],
      ...Consequences.held(host.world, 'joinedAs').filter(r => r.args[1] === group)
        .flatMap(r => of.get(r.args[0]!)?.creatureId ?? [])]))];
  }
  static restore(host: TickHost): boolean {
    const whole = Consequences.held(host.world, 'madeWhole');
    if (!whole.length) { return false; }
    const { creatures } = host.tickState;
    const lease = creatures.acquire(this.bodies(host, whole));
    try {
      for (const c of lease.creatures) { c.state.hp = c.base.maxHp; c.state.conditions = []; }
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    host.commitWorld(host.world.apply(whole.map(r => this.retract(r))));
    host.refreshProjection();
    return true;
  }
  // Whoever a rule or an act strikes dead ("Slay ?g." in what it does) is dead in the story and in the body: no hit
  // point left, and slain for good, as one who dies of their wounds is; and the fact is forgotten. A Second killed in
  // the night could not be said to be dead, `dead` being the engine's (the Book of Faces' hill 8, BOF-25).
  static slay(host: TickHost): boolean {
    const doomed = Consequences.held(host.world, 'struckDead');
    if (!doomed.length) { return false; }
    const { creatures } = host.tickState, slain = RuleConstants.combat.ids.slain;
    const lease = creatures.acquire(this.bodies(host, doomed));
    try {
      for (const c of lease.creatures) {
        c.state.hp = 0;
        if (!c.state.conditions.some(s => s.id === slain)) { c.state.conditions.push({ id: slain, remaining: 1, clock: 'until-removed' }); }
      }
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    host.commitWorld(host.world.apply(doomed.map(r => this.retract(r))));
    host.refreshProjection();
    return true;
  }
  // A thing handed to a company ("Give coat to party.") goes to the first of it who is up, out of whoever's hands
  // held it or from wherever it lay; one of a kind a company spends ("Spend weight_stone from actor.") is given up by
  // the first of it who carries one, and is gone. Tessary's Nan had to set Davy's coat down to be taken, and Low
  // Water's pan took a weight-stone only by a container and a rule on what was put in it.
  static hand(host: TickHost, combat: CombatEvent[]): boolean {
    // What a thing is by its state is so before it changes hands (OR-10601).
    StateKinds.settle(host);
    Searches.done(host); FindsSold.done(host);
    const world = host.world, handed = Consequences.held(world, 'handed'), spent = Consequences.held(world, 'usesUp');
    const counted = world.module.measures.some(m => m.name === 'gifts')
      ? world.measured('gifts').filter(m => m.value > 0) : [];
    if (!handed.length && !spent.length && !counted.length) { return false; }
    const { definition, creatures } = host.tickState, changes = [...handed, ...spent].map(r => this.retract(r));
    changes.push(...counted.map(m => ({ kind: 'set' as const, call: m.call, value: ModuleWriter.number(0) })));
    const gifts = [...handed.map(r => r.args as [string, string]),
      ...counted.flatMap(m => Array.from({ length: m.value }, () => m.call.args as [string, string]))];
    const from = combat.length, came: Entity[] = [];
    for (const [given, group] of gifts) {
      const members = definition.actors.find(a => a.id === group)?.members ?? [];
      // A kind given is a new one of it (Give wonders_list_kind to actor: the circus's friction 13, Half the Hive's 5,
      // the Third Night's 16), with nothing to park in a room first.
      const made = this.made(world, given, creatures, changes), item = made?.id ?? given;
      const own = this.takenOff(world, item, members.filter(id => this.up(creatures.get(id))));
      const kind = made?.kind ?? world.one('itemKind', item), taker = own ?? members.find(id => this.up(creatures.get(id)));
      const owner = creatures.live.find(c => c.state.inventory?.some(i => i.id === item))?.id;
      if (!kind || !taker || (owner && members.includes(owner))) { continue; }
      const label = made ? world.module.entities.find(e => e.id === given)?.name ?? given
        : ObservationText.label(world, item);
      const moved = owner ? Items.transfer(creatures, { id: item, label, worn: !!own }, owner, taker)
        : Items.take(creatures, taker, { id: item, definition: kind, label }, !!own);
      // Searched or given back, all of it is told at once by what came of it (ToldConsequences), not a thing at a time.
      const searched = Consequences.held(world, 'takenOff').filter(r => r.args[0] === item);
      for (const e of searched.length ? [] : moved) { combat.push(e); }
      for (const r of own ? searched : []) { changes.push(this.retract(r)); }
      // A thing made as it is given is a thing of the world as a kit's is, of its kind: held, it opens what needs its
      // kind (a key given with a job had opened nothing: the owner's town quests, 3 November). It comes into the world
      // with the facts of it, by the command that gives it, and is gone from it with that command undone (OR-10482).
      // Named as a kit's own things are ("a lantern", not "Lantern"): the review's lantern was filled twice over, the
      // act's words and its telling naming it two ways (T24-17).
      if (made) {
        came.push({ id: made.id, type: 'item', name: ItemNames.called(label) });
        changes.push(this.fact('itemKind', made.id, kind));
      }
      changes.push(...[...world.related('at', item), ...world.related('inside', item)].map(r => this.retract(r)));
      // A thing given is the company's: whoever owned it no longer says "That is mine" of it (M19-178).
      if (world.relates('owns')) {
        changes.push(...world.related('owns').filter(r => r.args[1] === item && r.args[0] !== group && !members.includes(r.args[0]!))
          .map(r => this.retract(r)));
      }
    }
    this.together(combat, from);
    for (const [group, what] of spent.map(r => r.args as [string, string])) {
      const carriers = (definition.actors.find(a => a.id === group)?.members ?? []).map(id => creatures.get(id));
      const [carrier, thing] = this.spendable(carriers, what, 'id') ?? this.spendable(carriers, what, 'definition') ?? [];
      if (carrier && thing) { Items.drop(creatures, carrier.id, thing.id, 'spend'); }
    }
    host.commitWorld(world.introduce(came, changes));
    host.refreshProjection();
    return true;
  }
  // Two of a kind given at once are said as two ("Aud gains 2 Flask of lamp oil"), not one said twice and told once.
  private static together(events: CombatEvent[], from: number) {
    const given = events.splice(from), said: CombatEvent[] = [];
    for (const e of given) {
      const same = e.type === 'gain' && e.amount !== undefined ? said.find(o => o.type === 'gain' && o.target === e.target
        && o.detail === e.detail && o.amount !== undefined) : undefined;
      if (same?.type === 'gain' && e.type === 'gain') { same.amount = same.amount! + e.amount!; } else { said.push(e); }
    }
    events.push(...said);
  }
  // Whose a thing was before it was taken off them, given back to their company: theirs again, and worn (OR-10876).
  private static takenOff(world: World, item: string, up: readonly string[]): string | undefined {
    const { byId } = EntityIndex.of(world.module.entities);
    return Consequences.held(world, 'takenOff').filter(r => r.args[0] === item)
      .map(r => byId.get(r.args[1]!)?.creatureId ?? r.args[1]!).find(id => up.includes(id));
  }
  private static fact(name: string, ...args: string[]): Change {
    return { kind: 'assert', call: ModuleWriter.call(name, ...args) };
  }
  // A new one of a kind given, named for its kind, with an id of its own.
  // Two of a kind given at once are two (a priest's two draughts had been one): the ids made already in this giving,
  // whose kinds are among its changes, are taken too. And an id is one thing's for good, wherever that thing is now:
  // told by what people carried alone, a second lantern given took the name of the first, set down, which was gone from
  // where it lay (OR-10493).
  private static made(world: World, given: string, creatures: { live: readonly Creature[] }, changes: Change[]) {
    const { byId } = EntityIndex.of(world.module.entities);
    if (byId.get(given)?.type !== 'itemkind') { return undefined; }
    const ids = new Set([...creatures.live.flatMap(c => (c.state.inventory ?? []).map(i => i.id)),
      ...changes.filter(c => c.kind === 'assert' && c.call.name === 'itemKind').map(c => c.call.args[0]!)]);
    let n = 1;
    while (ids.has(`${given}_given${n}`) || byId.has(`${given}_given${n}`)) { n++; }
    return { id: `${given}_given${n}`, kind: given };
  }
  // The thing a company gives up: the one of that name (a particular ribbon, not any of its kind: LUL-04), or one of
  // a kind, unworn before worn, from the first of it who carries one.
  private static spendable(carriers: Creature[], what: string, by: 'id' | 'definition'): [Creature, { id: string }] | undefined {
    for (const c of carriers) {
      const kept = c.state.inventory?.filter(i => i[by] === what) ?? [], thing = kept.find(i => !i.equipped) ?? kept[0];
      if (thing) { return [c, thing]; }
    }
    return undefined;
  }
  private static up(c: Creature): boolean {
    return c.state.hp > 0 && !c.state.conditions.some(s => Effects.skips(s.id));
  }
  private static retract(r: Call): Change { return { kind: 'retract', call: ModuleWriter.call(r.name, ...r.args) }; }
}

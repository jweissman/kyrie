import { EntityIndex, ModuleWriter, ObservationText, type Change, type Module, type Operator, Reads,
  type World } from 'kyr-lang';
import { QuietWatches } from './quiet-watches';

// effects: what the command does besides moving the company (the ice a risk breaks), by which the way is judged.
// risked: what a risk taken on the way dared, which does not turn back the company that dared it.
export interface Leg { actor: string; origin: string; destination: string; way?: string; followers: string[];
  effects: Change[]; risked?: string }
// What a journey needs of the campaign it is made in.
export interface JourneyHost {
  readonly world: World;
  commitWorld(world: World): void; applyAction(action: Operator, success?: boolean): void; refreshProjection(): void;
}

// A command that takes the company from where it stands to somewhere else, and takes more than one watch to do it.
// The company sets out at once, with whoever is following it, and is on the way while the time passes: nothing at
// either end can reach it, and the world goes on. It arrives for the last watch, so whoever is there meets it as it
// comes. A way that stops being passable while the company is on it turns the company back to where it set out:
// judged as the command will leave it, so that a risk taken stays taken (The Road the Star Came Down's B1, where a
// twelve-hour climb with ice on it always turned the company back).
export class Journey {
  static of(world: World, action: Operator, player: string | undefined, watches: number): Leg | undefined {
    if (!player || watches < 2) { return undefined; }
    const origin = world.one('at', player);
    const destination = action.success.find(c => c.kind === 'assert' && c.call.name === 'at'
      && c.call.args[0] === player)?.call.args[1];
    if (!origin || !destination || destination === origin) { return undefined; }
    // Its way found by the module's index of its entities, not by a walk of every one of them for each binding (about
    // 0.35 ms a leg of 12,000 entities: OR-8443's journey-parts).
    const byId = EntityIndex.of(world.module.entities).byId;
    const way = Object.values(action.bindings ?? {}).find(id => byId.get(id)?.type === 'passage');
    const moved = new Set(action.success.filter(c => c.kind === 'assert' && c.call.name === 'at')
      .map(c => c.call.args[0]!));
    const followers = world.related('following').filter(r => r.args[1] === player && !moved.has(r.args[0]!)
      && world.related('at', r.args[0]).some(a => a.args[1] === origin)).map(r => r.args[0]!);
    const effects = action.success.filter(c => (c.kind === 'assert' || c.kind === 'retract') && c.call.name !== 'at');
    const risked = action.schema === 'risk' ? action.bindings?.trap : undefined;
    return { actor: player, origin, destination, ...way ? { way } : {}, followers, effects,
      ...risked ? { risked } : {} };
  }
  // A move too short to be a journey still takes along whoever is following the company from where it stood, and
  // follows it still (not the bear put back in her pen as the company is thrown out into the lane: Gosse's Company).
  static along(before: World, after: World, player: string | undefined): World {
    const from = player && this.where(before, player), to = player && this.where(after, player);
    if (!player || !from || !to || from === to) { return after; }
    const followers = before.related('following').filter(r => r.args[1] === player
      && after.test(ModuleWriter.call('following', r.args[0]!, player))
      && this.where(before, r.args[0]!) === from && this.where(after, r.args[0]!) === from).map(r => r.args[0]!);
    return followers.length
      ? after.apply(followers.flatMap(g => [this.at('retract', g, from), this.at('assert', g, to)])) : after;
  }
  private static where(world: World, group: string): string | undefined {
    return world.one('at', group);
  }
  static depart(world: World, leg: Leg): World {
    return world.apply([...[leg.actor, ...leg.followers].map(g => this.at('retract', g, leg.origin)),
      ...this.travelling(world, leg, 'assert')]);
  }
  // Whether the way is still passable for the company, were it back where it set out and had done what it set out
  // to do to the way. What it risked does not turn it back, though it stays as dangerous as it was: foul air in a
  // shaft, met on every crossing, had turned back every company that braved it (Quittance's bg 7, QTC-A08).
  // Judged again only where something it reads, or that the way's judging writes, has been written since it was last
  // judged on this leg: a watch on a route had made a world of the company back where it set out, every watch, to ask
  // of it what nothing since had changed (OR-721).
  static open(world: World, leg: Leg): boolean {
    if (!leg.way || !world.module.queries.some(q => q.name === 'passable')) { return true; }
    const was = this.judged.get(leg);
    if (was && !QuietWatches.afresh && was.module === world.module && world.agrees(was.reads, was.stamped)) {
      // Under the oracle (test/quiet-watches), judged again all the same, and held to the same answer.
      if (QuietWatches.witness && this.judge(world, leg) !== was.open) { throw new Error(`Journey: ${leg.way} judged`); }
      return was.open;
    }
    const open = this.judge(world, leg), passable = ModuleWriter.call('passable', leg.way, leg.actor);
    const reads = was?.module === world.module ? was.reads
      : [...new Set([...Reads.names(world.module, [passable]), 'at', 'harmsWhen', ...leg.effects.map(c => c.call.name)])];
    this.judged.set(leg, { module: world.module, reads, stamped: world.stamped(reads), open });
    return open;
  }
  private static judge(world: World, leg: Leg): boolean {
    const dared = leg.risked ? world.related('harmsWhen', leg.risked).map(r => ({ kind: 'retract' as const,
      call: ModuleWriter.call('harmsWhen', ...r.args) })) : [];
    return world.apply([this.at('assert', leg.actor, leg.origin), ...leg.effects, ...dared])
      .test(ModuleWriter.call('passable', leg.way!, leg.actor));
  }
  private static readonly judged = new WeakMap<Leg, { module: Module; reads: string[]; stamped: number[];
    open: boolean }>();
  static back(world: World, leg: Leg): World {
    return world.apply([...this.travelling(world, leg, 'retract'),
      ...[leg.actor, ...leg.followers].map(g => this.at('assert', g, leg.origin))]);
  }
  static arrived(world: World, leg: Leg): World {
    return world.apply([...this.travelling(world, leg, 'retract'),
      ...leg.followers.map(g => this.at('assert', g, leg.destination))]);
  }
  private static at(kind: 'assert' | 'retract', group: string, place: string): Change {
    return { kind, call: ModuleWriter.call('at', group, place) };
  }
  // Rules can see a company on the way: enRoute(company, passage), on the still lake or in the basket.
  private static travelling(world: World, leg: Leg, kind: 'assert' | 'retract'): Change[] {
    return leg.way && world.module.relations.some(r => r.name === 'enRoute')
      ? [{ kind, call: ModuleWriter.call('enRoute', leg.actor, leg.way) }] : [];
  }
  // The company comes where it was going, with its followers, and the command takes effect.
  static arrive(host: JourneyHost, action: Operator, leg: Leg) {
    host.commitWorld(this.arrived(host.world, leg));
    host.applyAction(action, true);
    host.refreshProjection();
  }
  // A journey turned back did not arrive; one cut short by anything else ends where it was going.
  static landed(host: JourneyHost, action: Operator, leg: Leg, turned: boolean): boolean {
    if (turned) { return false; }
    if (!host.world.related('at', leg.actor).length) {
      this.arrive(host, action, leg);
    }
    return true;
  }
  static told(world: World, leg: Leg): string {
    const name = ObservationText.label(world, leg.origin);
    return `The way is no longer open. You turn back to ${name}.`;
  }
}

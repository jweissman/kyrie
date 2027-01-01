import { LineIndex, DeclaredReads, type Operator, type World } from 'kyr-lang';
import { Conjuncts } from '../campaign/conjuncts';
import { Demands } from './demands';
import { Ways } from './ways';

// Whom a failure sets on the company, and whether they come at once, or once their patience with it runs out.
export interface Failing { band: string; now: boolean }
// The one an action's success sets on whoever does it (a challenge to single combat sets the knight on the one who
// calls it out; what is drawn out of the next room comes to be met where the company waits for it): the fight the
// action begins by the company's own choice, if it begins one.
export class Provocation {
  // The acts that draw a band out of the next room to where the company waits (inhabitants.kyr): the place's, and a
  // field marshal's.
  static readonly draws: ReadonlySet<string> = new Set(['draw_out', 'rouse']);
  static of(action: Operator): string | undefined {
    const actor = action.bindings?.actor;
    return action.success.find(c => c.kind === 'assert' && c.call.name === 'assails' && c.call.args[1] === actor)
      ?.call.args[0] ?? action.success.find(c => c.kind === 'assert' && c.call.name === 'awaits'
      && c.call.args[0] === actor)?.call.args[1];
  }
  // The one an action's failure sets on whoever does it, where only failing it begins a fight (words to a band that
  // talks: a lie seen through, a warning that goes the wrong way, talk that gets nowhere and leaves no more patience):
  // the band, and whether it comes at once (else once its patience runs out, unless the company is gone). OR-2091: the
  // robbers' captain's parley had been led at an even chance, and failed, she killed a thief at one blow.
  // Or one it brings the company in among, in a place the act names, or whose leave to be there it loses, where the
  // world is given (caught, unwelcome): "Steal through the hall of six" had said how likely it was, and nothing of the
  // six (wanderer-v3-2, P34; OR-14109).
  static failing(action: Operator, world?: World): Failing | undefined {
    const actor = action.bindings?.actor;
    if (!action.resolve || this.of(action)) { return undefined; }
    const now = this.set(action, 'assails', actor) ?? (world && this.caught(action, world));
    const later = now ? undefined : this.set(action, 'warned', actor) ?? (world && this.unwelcome(action, world));
    return now ? { band: now, now: true } : later ? { band: later, now: false } : undefined;
  }
  // Who falls on the company where a failure leaves it, a place among those the act is about.
  private static caught(action: Operator, world: World): string | undefined {
    const b = action.bindings ?? {}, to = action.failure.find(c => c.kind === 'assert' && c.call.name === 'at'
      && c.call.args[0] === b.actor)?.call.args[1];
    if (!to || !Object.values(b).includes(to)) { return undefined; }
    return world.relatedTo('at', to).map(r => r.args[0]!).find(g => g !== b.actor && this.holds(world, 'able', g)
      && !this.holds(world, 'routed', g) && this.holds(world, 'temperament', g, 'temper_savage')
      && !this.lets(world, g, b.actor));
  }
  // Who lets the company be here no longer once it has failed, and warns it off: one that keeps its ground.
  private static unwelcome(action: Operator, world: World): string | undefined {
    const actor = action.bindings?.actor, here = actor && world.one('at', actor);
    const lost = action.failure.find(c => c.kind === 'retract' && c.call.name === 'tolerates' && c.call.args[1] === actor)
      ?.call.args[0];
    const comes = !!lost && action.failure.some(c => c.kind === 'assert' && c.call.name === 'at'
      && c.call.args[0] === lost && c.call.args[1] === here);
    return lost && this.holds(world, 'able', lost) && this.holds(world, 'temperament', lost, 'temper_territorial')
      && (comes || world.one('at', lost) === here) ? lost : undefined;
  }
  // The band a way's going leads into that falls on whoever comes in (a savage one), heard from where the company
  // stands now (its sound told here: DeepSounds' heard, which holds while the band is able and in the room it is heard
  // in), not routed, and tolerating nobody of the company: what the company walks into by its own choice, as surely as
  // a challenge taken up. OR-2662: the halls' restless dead, heard at the back-stone ("a breath let out, and out, and
  // never drawn in"), could not be drawn up the climb over the portal stone, so the way down to them was reckoned by
  // nothing, and a lone seer was led down into them and died.
  // Or one that lies in wait and would spring on a company with no keen eyes to see it first (inhabitants.kyr's
  // temper_springs): the pump-room's spiders, heard from the haulage way, fell on a commoner and ended her, the way in
  // reckoned by nothing (OR-8981). Whether or not it can be drawn out: one that only lies in wait cannot, and s4's
  // thief and her friend were led in gold to the spider in the ore bin, its sign on the row, its fight on none
  // (OR-11151).
  // Or one that keeps its ground and can be heard there: it warns before it falls on the company, but a way in to a
  // fight that would end it is said before it is gone in at (OR-10761: a wyvern in its ring-room, up a broken wall it
  // could not be drawn down). Whether or not a noise would draw it out: whoever has its lair there keeps it, and the
  // keeper of a deep place's last hall was told of by nothing, the way in to it gold with no word on it, and four of
  // the second level were led in and fell (OR-13021).
  static arrival(action: Operator, world: World | undefined): string | undefined {
    const b = action.bindings ?? {}, to = action.movement?.destination ?? b.destination, here = b.origin;
    if (!world || !to || !here || !['go', 'walk'].includes(action.schema ?? action.id)) { return undefined; }
    const lurks = ['lurks', 'liesLow'].flatMap(r => DeclaredReads.optional(world, r));
    const waits = new Set(lurks.map(f => f.args[0]));
    // One that lies in wait in its own lair is known by its sign alone: in the dark nothing tells of it.
    const kept = [...DeclaredReads.optional(world, 'drawable'),
      ...DeclaredReads.optional(world, 'lair').filter(f => f.args[1] === to && !waits.has(f.args[0]))];
    const bands = this.signed(action, world) ? [...kept, ...lurks] : kept;
    return bands.map(f => f.args[0]!).find(g => world.one('at', g) === to
      && this.heard(world, g, here) && !this.holds(world, 'routed', g)
      && this.falls(world, g, b.actor) && !this.lets(world, g, b.actor));
  }
  // Whether a band falls on whoever comes in to it (arrival), told of somewhere the company may stand, from wherever it
  // stands now: what a room is weighed by before the page leads toward it (Guarded.dreading, OR-12837).
  static comes(world: World, band: string, actor?: string): boolean {
    return (['drawable', 'lurks', 'liesLow'].some(r => DeclaredReads.optional(world, r, band).length > 0)
      || DeclaredReads.optional(world, 'lair', band).some(f => world.one('at', band) === f.args[1]))
      && this.heard(world, band) && !this.holds(world, 'routed', band) && this.falls(world, band, actor)
      && !this.lets(world, band, actor);
  }
  // Whether it lets the company be, or would go back from what the company brings.
  private static lets(world: World, band: string, actor?: string): boolean {
    return !!actor && (Demands.tolerated({ world, playerActor: actor }, band)
      || Demands.cows({ world, playerActor: actor }, band));
  }
  // Whether what a way's going leads into lies in wait there, its sign showing at the way (Ways.lurking).
  private static signed(action: Operator, world: World): boolean {
    const { actor, origin, destination } = action.bindings ?? {}, to = action.movement?.destination ?? destination;
    return !!actor && !!origin && !!to && Ways.lurking(world, actor, origin, to);
  }
  private static falls(world: World, band: string, actor?: string): boolean {
    return this.holds(world, 'temperament', band, 'temper_savage')
      || this.holds(world, 'temperament', band, 'temper_territorial') || (!!actor
      && this.holds(world, 'temperament', band, 'temper_ambush') && !this.holds(world, 'capable', actor, 'perception')
      && !this.holds(world, 'warned', band, actor));
  }
  // Whether the band is told of where the company stands: what it gives off is come there (gives, strongAt: a sound, a
  // smell), or there is a sound or a sign there while the band is where it is (what lies in wait, or an author's own;
  // OR-9547: never known by the observation's name). Or told of anywhere, where no place is given.
  private static heard(world: World, band: string, here?: string): boolean {
    const told = world.module.observations, given = DeclaredReads.optional(world, 'gives', band).map(f => f.args[1]!);
    if (given.some(e => !here || world.number({ kind: 'call', name: 'strongAt', args: [band, e, here] }) >= 1)) {
      return true;
    }
    return (here ? LineIndex.of(told).placed(here) : told ?? []).some(o => (o.aspect === 'sound' || o.aspect === 'sign')
      && Conjuncts.asks(o.when, 'at', band) && world.test(o.when));
  }
  private static holds(world: World, name: string, ...args: string[]): boolean {
    return world.test({ kind: 'call', name, args });
  }
  // All three, for one who reads what an act would bring on (ChoiceFight): the arrival read in the world it is given.
  static read(action: Operator, at: { world?: World } = {}): { foe?: string; failing?: Failing;
    arrival?: string; signed?: boolean } {
    const foe = this.of(action), failing = foe ? undefined : this.failing(action, at.world);
    const arrival = foe || failing ? undefined : this.arrival(action, at.world);
    return { ...foe ? { foe } : {}, ...failing ? { failing } : {}, ...arrival
      ? { arrival, signed: this.signed(action, at.world!) } : {} };
  }
  // Who a failure asserts holds so toward the actor (assails, warned).
  private static set(action: Operator, name: string, actor?: string): string | undefined {
    return action.failure.find(c => c.kind === 'assert' && c.call.name === name && c.call.args[1] === actor)
      ?.call.args[0];
  }
}

import type { Operator } from '../lang/module';
import type { World } from '../lang';

// The one an action's success sets on whoever does it (a challenge to single combat sets the knight on the one who
// calls it out; what is drawn out of the next room comes to be met where the company waits for it): the fight the
// action begins by the company's own choice, if it begins one.
export class Provocation {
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
  static failing(action: Operator): { band: string; now: boolean } | undefined {
    const actor = action.bindings?.actor;
    if (!action.resolve || this.of(action)) { return undefined; }
    const now = this.set(action, 'assails', actor), later = now ? undefined : this.set(action, 'warned', actor);
    return now ? { band: now, now: true } : later ? { band: later, now: false } : undefined;
  }
  // The band a way's going leads into that falls on whoever comes in (a savage one), heard from where the company
  // stands now (its sound told here: DeepSounds' heard, which holds while the band is able and in the room it is heard
  // in), not routed, and tolerating nobody of the company: what the company walks into by its own choice, as surely as
  // a challenge taken up. OR-2662: the halls' restless dead, heard at the back-stone ("a breath let out, and out, and
  // never drawn in"), could not be drawn up the climb over the portal stone, so the way down to them was reckoned by
  // nothing, and a lone seer was led down into them and died.
  static arrival(action: Operator, world: World | undefined): string | undefined {
    const b = action.bindings ?? {}, to = action.movement?.destination ?? b.destination, here = b.origin;
    if (!world?.relates('drawable') || !to || !here || !['go', 'walk'].includes(action.schema ?? action.id)) {
      return undefined;
    }
    return world.related('drawable').map(f => f.args[0]!).find(g => world.one('at', g) === to
      && this.heard(world, g, here) && !this.holds(world, 'routed', g)
      && this.holds(world, 'temperament', g, 'temper_savage') && !(b.actor && this.holds(world, 'tolerates', g, b.actor)));
  }
  // Whether the band's sound is told where the company stands (its heard observation there holds).
  private static heard(world: World, band: string, here: string): boolean {
    return (world.module.observations ?? []).some(o => o.place === here && o.id.startsWith(`${band}_heard_`)
      && world.test(o.when));
  }
  private static holds(world: World, name: string, ...args: string[]): boolean {
    return world.test({ kind: 'call', name, args });
  }
  // All three, for one who reads what an act would bring on (ChoiceFight): the arrival read in the world it is given.
  static read(action: Operator, at: { world?: World } = {}): { foe?: string; failing?: { band: string; now: boolean };
    arrival?: string } {
    const foe = this.of(action), failing = foe ? undefined : this.failing(action);
    const arrival = foe || failing ? undefined : this.arrival(action, at.world);
    return { ...foe ? { foe } : {}, ...failing ? { failing } : {}, ...arrival ? { arrival } : {} };
  }
  // Who a failure asserts holds so toward the actor (assails, warned).
  private static set(action: Operator, name: string, actor?: string): string | undefined {
    return action.failure.find(c => c.kind === 'assert' && c.call.name === name && c.call.args[1] === actor)
      ?.call.args[0];
  }
}

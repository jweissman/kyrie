import type { Module, Predicate, World } from 'kyr-lang';
import { Conjuncts } from './conjuncts';

// Those not yet there who would come to stand beside a band were the company to come to it (a Person's `Arrives at …
// when …`, beside the band: the oubliette's rider, woken by the bell while its rope is uncut): by their coming's own
// condition, the company's being there aside, as the world stands now. A fight reckoned ahead is reckoned with them,
// so that a knot left untied reads in the forecast (OR-7763: the yard had been reckoned with Morrow alone, the rider
// the bell would bring left out, and the forecast read kinder than the fight). A coming is known by what its rule does:
// it puts one in a place who, it asks, stands nowhere (OR-9547: never by the rule's name).
export class ArrivingBeside {
  static of(campaign: { module: Module; world: World }, group: string): string[] {
    const { module, world } = campaign, place = world.one('at', group);
    if (!place || !world.relates('beside')) { return []; }
    const beside = new Set(world.related('beside').flatMap(r => r.args[0] === group ? [r.args[1]!]
      : r.args[1] === group ? [r.args[0]!] : []).filter(who => !world.one('at', who)));
    // Nobody beside it is still to come: no rule of the world's need be read (every one had been, for each fight
    // weighed, a tenth of a led life's whole time: the profile of 26 December).
    if (!beside.size) { return []; }
    return (module.rules ?? []).flatMap(r => {
      const to = r.effects.find(e => e.kind === 'assert' && e.call.name === 'at')?.call.args;
      const who = to?.[0];
      if (!who || to[1] !== place || !beside.has(who) || !Conjuncts.nowhere(r.when, who, place)) { return []; }
      return world.test(this.there(r.when, who, place)) ? [who] : [];
    });
  }
  // The condition, anyone but the one coming being at the place taken to hold.
  private static there(p: Predicate, who: string, place: string): Predicate {
    if (p.kind === 'call') {
      return p.name === 'at' && p.args[1] === place && p.args[0] !== who ? { kind: 'boolean', value: true } : p;
    }
    if (p.kind === 'not') { return { kind: 'not', value: this.there(p.value, who, place) }; }
    return p.kind === 'and' || p.kind === 'or'
      ? { ...p, left: this.there(p.left, who, place), right: this.there(p.right, who, place) } : p;
  }
}

import { ModuleWriter, type World, type Operator } from 'kyr-lang';
import { Exposure } from './exposure';
import { Witnesses } from './witnesses';
import type { CombatEvent } from '../model';

// What a committed command leaves behind in the world: who saw an attack, which elements it let loose where, and
// whether an opponent fled the fight.
export class Aftermath {
  static record(before: World, after: World, action: Operator, events: CombatEvent[]): World {
    const seen = Exposure.record(before, Witnesses.record(before, after, action, events), action, events);
    return this.wordBroken(this.ranFrom(this.felled(this.rout(seen, action, events), action, events), action, events),
      action);
  }
  // A band the company ran from has sent it back (the shared rules' sentBack(group, group), conflict.kyr).
  static ranFrom(world: World, action: Operator, events: CombatEvent[]): World {
    const opponent = action.resolve?.name === 'combat' ? action.resolve.args[0] : undefined;
    const end = events.find(e => e.type === 'end');
    return opponent && action.actor && end?.type === 'end' && end.outcome === 'escaped' && end.fled?.team !== 'goblins'
      && world.relates('sentBack')
      ? world.apply([{ kind: 'assert', call: ModuleWriter.call('sentBack', action.actor, opponent) }]) : world;
  }
  // A blow struck at one who had given their word to let the company by is the end of the word, however the fight goes
  // (inhabitants' admits): fled from, or lost to, Morrow had kept his for a company that had drawn on him (OR-11081).
  // Struck at one who only answers to them, it stands until they come to know of it.
  static wordBroken(world: World, action: Operator): World {
    const opponent = action.resolve?.name === 'combat' ? action.resolve.args[0] : undefined;
    const word = opponent && action.actor && ModuleWriter.call('admits', opponent, action.actor);
    return word && world.relates('admits') && world.test(word) ? world.apply([{ kind: 'retract', call: word }]) : world;
  }
  // Who brought a band down (the shared rules' felled(group, group), conflict.kyr): the world's record of a fight the
  // company won to the last of its foes, and never of a band that died by anything else (a Slay, a trap, another's
  // fight), so that a deed is claimed by the fight that did it, not by a trophy picked up (CR-01, the hunter's
  // career: "the world's record of what actually happened").
  static felled(world: World, action: Operator, events: CombatEvent[]): World {
    const opponent = action.resolve?.name === 'combat' ? action.resolve.args[0] : undefined;
    const end = events.find(e => e.type === 'end'), company = action.actor;
    if (!opponent || !company || end?.type !== 'end' || end.outcome !== 'fighters' || end.reason !== 'elimination') {
      return world;
    }
    return world.relates('felled')
      ? world.apply([{ kind: 'assert', call: ModuleWriter.call('felled', company, opponent) }]) : world;
  }
  // An opponent that flees is routed: it gives up any blocking stance, so it no longer holds a passage, and what was
  // conditioned on that stance (its description, its growl) ends with it. So is one beaten in a bout, or broken (see
  // Morale); a company beaten in a bout has yielded to it.
  static rout(world: World, action: Operator, events: CombatEvent[]): World {
    const opponent = action.resolve?.name === 'combat' ? action.resolve.args[0] : undefined;
    const end = events.find(e => e.type === 'end');
    if (!opponent || end?.type !== 'end') { return world; }
    if (end.reason === 'yielded' && end.outcome === 'goblins') { return this.yielded(world, action.actor, opponent); }
    const beaten = end.fled?.team === 'goblins' || (['yielded', 'routed'].includes(end.reason) && end.outcome === 'fighters');
    if (!beaten || !world.module.relations.some(r => r.name === 'routed')) { return world; }
    const stances = world.module.relations.some(r => r.name === 'blocksWhen')
      ? [...world.solve(ModuleWriter.call('state', opponent, '?s'), {})].map(b => b['?s']!)
        .filter(s => world.test(ModuleWriter.call('blocksWhen', opponent, s))) : [];
    return world.apply([{ kind: 'assert', call: ModuleWriter.call('routed', opponent) },
      ...stances.map(s => ({ kind: 'retract' as const, call: ModuleWriter.call('state', opponent, s) })),
      ...this.scattered(world, opponent, end.reason !== 'yielded' && Aftermath.disheartened(events))]);
  }
  // A band put to flight with nowhere further to fall back to (no refuge, or its refuge where the fight was) and
  // nothing to plead goes off, to its holes: it is no longer where the fight was. Two rats that got away had stood on
  // in their den, a hard fight still, after the fight was won (OR-1855: beasts lose heart at the first of them to
  // fall). One with a refuge elsewhere falls back to it, and may rally there (inhabitants.kyr). Not a bout's loser,
  // nor one that slipped off by a flight of its own. Where it stood is kept, for what it let fall as it went (shedAt).
  // Whether some of the band lost heart in the fight (Morale): broken, not slipped off by a flight of its own (a
  // hound that runs from a blow stands routed where it ran, the way it held given up).
  private static disheartened(events: CombatEvent[]): boolean {
    return events.some(e => e.type === 'save' && e.kind === 'morale' && !e.success);
  }
  private static scattered(world: World, opponent: string, fled: boolean) {
    const at = fled ? world.one('at', opponent) : undefined;
    const refuge = world.relates('refuge') ? world.one('refuge', opponent) : undefined;
    const pleads = world.relates('plea') && world.related('plea').some(x => x.args[0] === opponent);
    return at && !pleads && (!refuge || refuge === at)
      ? [{ kind: 'retract' as const, call: ModuleWriter.call('at', opponent, at) },
        ...world.relates('shedAt') ? [{ kind: 'assert' as const, call: ModuleWriter.call('shedAt', opponent, at) }] : []]
      : [];
  }
  private static yielded(world: World, company: string | undefined, opponent: string): World {
    if (!company || !world.relates('yielded')) { return world; }
    // The yield ends the fight: the warning given before it is spent with it, so that its patience run out does not
    // fall on the company again in the same act (the oubliette's yard told "You are beaten, and yield" twice, the
    // fight going on, then won).
    const spent = ['assails', 'warned', 'halts'].filter(r => world.relates(r))
      .map(r => ({ kind: 'retract' as const, call: ModuleWriter.call(r, opponent, company) }));
    return world.apply([{ kind: 'assert', call: ModuleWriter.call('yielded', company, opponent) }, ...spent]);
  }
}

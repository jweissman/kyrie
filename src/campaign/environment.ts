import { BandMatch } from '../rules/band-match';
import { type World, DeclaredReads, type Entity, ModuleWriter } from 'kyr-lang';
import type { Fighter, Terms } from '../model';
import { FallAwaited } from './fall-awaited';

// Orsino's environment for a combatant (a dungeon's terrain: urban, forest, cave, desert), read from where it stands:
// in a settlement, urban; in an unlit place, a cave; otherwise the terrain of the region it is in, if the region says.
// Every creature's facts are projected with it on every watch, so it reads the world by its indexes, never by going
// through every fact (Mission 15's profile found the scans a sixth of a long journey's time).
export class Environment {
  // What a fight where an actor stands is fought under: the ground (Orsino's environment), the place's laws,
  // whether the members fighting are weary, or ready for what they fight, and what it is for (see Terms).
  static encounter(world: World, actor: string | undefined, members: string[] = [], against?: string):
    { environment?: string; laws: string[]; weary?: string[]; ready?: string[]; dark?: string[]; terms?: Terms;
      ground?: string; match?: (fighters: Fighter[]) => Fighter[] } {
    const environment = Environment.of(world, actor), terms = Environment.terms(world, against);
    return { ...environment ? { environment } : {}, laws: Environment.laws(world, actor),
      ...Environment.weary(world, actor, members), ...Environment.ready(world, { actor, against }, members),
      ...Environment.dark(world, actor, members), ...Environment.ground(world, actor),
      ...terms ? { terms } : {}, ...Environment.matched(world, against) ? { match: BandMatch.matched } : {} };
  }
  // Whether the band fought is one the deep composed for a company of one (matchedBand, data/rules/inhabitants.kyr),
  // and so read against the company that comes (OR-7545); an author's fight, its boss or its brood, is as written.
  private static matched(world: World, against?: string): boolean {
    return !!against && world.relates('matchedBand') && world.test(ModuleWriter.call('matchedBand', against));
  }
  // The height of where an actor stands, a fight's one bit of ground to take (the owner, 29 November, night: the
  // fight stays abstract, one height, never a grid): the head or the foot of a stair, a ladder, a shaft, a climb or
  // an incline, read from the ways that meet there (passageKind), never a tag an author writes.
  static readonly heights = ['stair', 'steps', 'ladder', 'shaft', 'climb', 'incline'];
  static ground(world: World, actor: string | undefined): { ground?: string } {
    const here = actor ? world.one('at', actor) : undefined;
    if (!here || !world.relates('passageKind')) { return {}; }
    const kinds = world.relatedTo('connects', here).flatMap(c => world.related('passageKind', c.args[0]!))
      .map(r => r.args[1]!.replace(/^way_/, ''));
    const ground = this.heights.find(h => kinds.includes(h));
    return ground ? { ground } : {};
  }
  // A band its author says yields, or breaks (core.kyr), fights so. Any other may lose heart once half of it is down,
  // if it is a band that can (Morale.shaken: thinking creatures), unless its module waits on its fall (FallAwaited)
  // or its temper is to fight to the end (savage, obedient).
  static terms(world: World, against?: string): Terms | undefined {
    const yields = !!against && world.relates('yields') && world.test(ModuleWriter.call('yields', against));
    const breaks = !!against && world.relates('breaks') && world.test(ModuleWriter.call('breaks', against));
    if (yields || breaks) { return { ...yields ? { yields } : {}, ...breaks ? { breaks } : {} }; }
    const temper = against && world.relates('temperament') ? world.one('temperament', against) ?? '' : '';
    const fierce = /temper_(savage|obedient)$/.test(temper);
    // A wary band (rats that live on what the mound gives up) is quick to run: skittish (OR-1855).
    const skittish = /temper_wary$/.test(temper);
    const morale = !!against && !fierce && !FallAwaited.of(world.module, against);
    return morale ? { morale, ...skittish ? { skittish } : {} } : undefined;
  }
  // A company that drew out what it fights, and waited for it, or was told of it before it went to meet it
  // (forewarned: inhabitants.kyr): its members meet it ready.
  static ready(world: World, at: { actor?: string; against?: string }, members: string[]): { ready?: string[] } {
    const { actor, against } = at;
    return actor && against && ['awaits', 'forewarned'].some(name => DeclaredReads.optional(world, name, actor)
      .some(r => r.args[1] === against)) ? { ready: members } : {};
  }
  // A company weary for want of sleep, or hungry for want of food (needs.kyr): its members fight weary. Hunger had cost
  // nothing, so that a company waited a thousand watches without rations and lost nothing (M19-130). Only where the
  // world keeps food and sleep (a world of a fight's rules without them: BX-02's packages).
  // A company with no light where it fights fights in the dark: walking on and fighting there had cost nothing, and the
  // dark had said "easily won" of what nobody could see (Mission 20's third round, D 59–74).
  // The world as it would be were an actor where another stands (a band a step on, its fight reckoned ahead: OR-4540),
  // the light, the ground and the laws there read as if it were; the world itself where no other is named.
  static where(world: World, actor: string | undefined, other?: string): World {
    const there = other && actor ? world.one('at', other) : undefined;
    return there ? world.apply([{ kind: 'assert', call: ModuleWriter.call('at', actor!, there) }]) : world;
  }
  static dark(world: World, actor: string | undefined, members: string[]): { dark?: string[] } {
    return actor && world.declares('benighted') && world.test(ModuleWriter.call('benighted', actor)) ? { dark: members } : {};
  }
  static weary(world: World, actor: string | undefined, members: string[]): { weary?: string[] } {
    return actor && world.declares('weary')
      && (world.related('weary', actor).length || world.related('hungry', actor).length) ? { weary: members } : {};
  }
  // The laws of where an actor stands: every law of its place and of each place it is within (a plane's, a
  // temple's), as the catalog conditions they name.
  static laws(world: World, actor: string | undefined): string[] {
    const laws = this.chain(world, actor).flatMap(p => world.related('law', p).map(r => r.args[1]!));
    return [...new Set(laws)];
  }
  static of(world: World, actor: string | undefined): string | undefined {
    const chain = this.chain(world, actor), places = this.places(world.module.entities), here = chain[0];
    if (!here) { return undefined; }
    if (chain.some(id => places.get(id)?.space?.kind === 'settlement')) { return 'urban'; }
    if (world.related('unlit', here).length) { return 'cave'; }
    // The nearest place that says: the downs are hills though the valley is mountains.
    for (const p of chain) {
      const terrain = world.one('terrain', p);
      if (terrain) { return terrain; }
    }
    return undefined;
  }
  // Where an actor stands, and each place that is within, outward.
  private static chain(world: World, actor: string | undefined): string[] {
    const places = this.places(world.module.entities), chain: string[] = [];
    for (let p = actor ? world.one('at', actor) : undefined; p && !chain.includes(p); p = places.get(p)?.space?.parent) {
      chain.push(p);
    }
    return chain;
  }
  // A module's entities by id, kept while the list is the same list of the same length (a frontier adds to it).
  private static readonly indexed = new WeakMap<Entity[], { length: number; byId: Map<string, Entity> }>();
  private static places(entities: Entity[]): Map<string, Entity> {
    const kept = this.indexed.get(entities);
    if (kept?.length === entities.length) { return kept.byId; }
    const byId = new Map(entities.map(e => [e.id, e]));
    this.indexed.set(entities, { length: entities.length, byId });
    return byId;
  }
}

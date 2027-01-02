import type { Point } from 'kyr-cartographer';
import type { ArenaPerson } from './arena-person';
import { ArenaSomething } from './arena-something';
import type { Arena, Crystal, Errand, Held, Somebody, Standing, Way, WayTo } from './arena-types';

// What comes of an act, which the page names and hands out and never does itself (DR-691, DR-693): a way gone through;
// and somebody waking who had fallen. of: the thing that a row is done with. within: come into a part
// of the arena. thing: what was pressed, by its name. to: where that leads.
export type Act = { does: 'through'; thing: string; to: WayTo } | { does: 'wakes'; to: WayTo }
  | { does: 'become'; thing: string; of: string } | { does: 'keeps' } | { does: 'gives back' }
  | { does: 'read'; thing: string; held: Held }
  | { does: 'errand'; errand: Errand }
  | { does: 'speaks'; row: string; of?: { thing: string; title: string } }
  | { does: 'within'; part?: string };
// What can be done with a thing by whoever stands at it: the word for it, what is said of it before, and the act it is.
// Without an act it can only be looked at. more: what else can be done with it.
export interface Use { title?: string; verb?: string; lines: readonly string[]; act?: Act;
  more?: readonly { verb: string; act: Act }[] }

// Who asks, and what arenas there are to go to.
// stops: what stands hard against a place, by its name.
interface Asking { arenas: readonly Arena[]; person: ArenaPerson; stops?(at: Point): string | undefined }

// What is to be done with what stands in an arena, read from the arena's own record.
export class ArenaUses {
  static of(at: Standing, arena: Arena, asking: Asking): Use | undefined {
    const { spawns = [], crystals = [], held = {}, errands = [], holes = [], people = [] } = arena;
    const { person } = asking, somebody = people.find(p => p.id === at.name);
    if (somebody) { return this.somebody(somebody); }
    const something = ArenaSomething.of(arena, at);
    if (something) { return ArenaSomething.use(something, at.name); }
    for (const { thing, at: mouth, title, says, stopped, by } of holes) {
      const before = asking.stops?.(mouth);
      if (thing === at.name) { return { title, lines: [before ? stopped : says] }; }
      if (before === at.name) { return { lines: [by] }; }
    }
    const errand = errands.find(e => e.thing === at.name);
    if (errand && (errand.within || !(errand.does === 'takes' && person.did(errand)))) { return this.errand(errand, person); }
    const crystal = crystals.find(c => c.name === at.name);
    if (crystal) { return this.crystal(crystal, person); }
    const holds = held[at.name];
    if (holds) { return this.reads(at.name, holds); }
    const way = at.of === undefined ? undefined : spawns.find(w => w.id === at.of);
    return way && (way.key && !person.had(way.key) ? this.way({ ...way, shut: 'barred' }, at, asking)
      : this.way({ ...way, ...way.opens && { told: way.opens } }, at, asking));
  }
  // Who they are, as the life that they are in tells it.
  private static somebody({ name, note, row }: Somebody): Use {
    return { title: name, lines: note ? [`${note.charAt(0).toUpperCase()}${note.slice(1)}`] : [],
      ...row && { verb: 'Speak', act: { does: 'speaks', row } } };
  }
  // What it holds is told when it is looked into, and its first sentence before that.
  private static reads(thing: string, held: Held): Use {
    const verb = held.books ? 'Read the spines' : /^Cut in/.test(held.says[1] ?? '') ? 'Read the words' : 'Look inside';
    return { title: held.title, lines: held.says.slice(0, 1), verb, act: { does: 'read', thing, held } };
  }
  // What is taken from a thing is that thing's use until it is gone, and what is given there is so for good.
  private static errand(errand: Errand, person: ArenaPerson): Use {
    const { id, does, title, says, verb, after } = errand;
    if (person.did(errand)) { return { title, lines: after }; }
    return { title, lines: [says], ...(does === 'takes' || person.carries(id)) && { verb, act: { does: 'errand', errand } } };
  }
  // A crystal says whose it is; one asleep, that it is, and why; and one awake, what it brings. Its light can always
  // be given back.
  private static crystal({ name, of }: Crystal, person: ArenaPerson): Use {
    if (!person.can(of)) {
      const how = person.woken.has(of) ? 'It has woken.' : 'It is dark yet.';
      return { title: `The ${of}'s crystal`, lines: [`${how} No run is made yet for a ${of}.`] };
    }
    const says = person.rules[of]?.says;
    if (person.of === of && person.tried) {
      return { title: `Be a ${of}?`, verb: `Be a ${of}`, lines: says ? [says] : [], act: { does: 'keeps' } };
    }
    if (person.of === of) { return { title: `The ${of}'s crystal`, lines: ['Its light has gone into you.'],
      verb: 'Give it back', act: { does: 'gives back' } }; }
    return { title: `The ${of}'s crystal`, verb: 'Try its light', lines: says ? [says] : [], act: { does: 'become', thing: name, of } };
  }
  private static way({ to, shut, told, up }: Way, { what, name }: Standing, asking: Asking): Use | undefined {
    const { arenas, person } = asking;
    const title = told && { title: told.title };
    if (shut) { return { ...title, lines: [told?.says ?? 'It is barred.'] }; }
    if (!to) { return undefined; }
    const there = arenas.find(a => a.kind === to.arena);
    if (!there && told) { return { title: told.title, lines: told.says ? [told.says] : [] }; }
    if (!there) { return { lines: ['The way beyond has fallen in.'] }; }
    const verb = what !== 'stair' ? 'Go through' : up ? 'Go up' : 'Go down';
    const nobody = person.of === 'commoner' && told?.nobody;
    return { ...title, verb, lines: [told?.says ?? there.name.replace(/^The /, 'To the '), ...nobody ? [nobody] : []],
      act: { does: 'through', thing: name, to } };
  }
}

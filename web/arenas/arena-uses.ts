import type { Point } from 'kyr-cartographer';
import type { ArenaPerson } from './arena-person';
import { ArenaTalks } from './arena-talks';
import type { Arena, Crystal, Errand, Held, Messenger, Standing, Way, WayTo } from './arena-types';

// What comes of an act, which the page names and hands out and never does itself (DR-691, DR-693): a way gone through;
// and somebody waking who had fallen. thing: what was pressed, by its name. to: where that leads.
export type Act = { does: 'through'; thing: string; to: WayTo } | { does: 'wakes'; to: WayTo }
  | { does: 'become'; thing: string; of: string } | { does: 'read'; thing: string; held: Held }
  | { does: 'errand'; errand: Errand }
  // A letter given into somebody's hand, and the next had from it, or either alone; and what is said then (held).
  | { does: 'letter'; thing: string; gives?: string; takes?: string; held: Held };
// What can be done with a thing by whoever stands at it: the word for it, what is said of it before, and the act it is.
// Without an act it can only be looked at.
export interface Use { title?: string; verb?: string; lines: readonly string[]; act?: Act }

// Who asks, and what arenas there are to go to.
// stops: what stands hard against a place, by its name.
// game: of the king's messenger, what there is to carry.
interface Asking { arenas: readonly Arena[]; person: ArenaPerson; game?: Messenger | undefined;
  stops?(at: Point): string | undefined }

// What is to be done with what stands in an arena, read from the arena's own record.
export class ArenaUses {
  static of(at: Standing, { spawns = [], crystals = [], held = {}, errands = [], holes = [], people = [] }: Arena,
    asking: Asking): Use | undefined {
    const { arenas, person } = asking, who = at.kind === 'person' && people.find(p => at.name === `person/${p.id}`);
    if (who) { return ArenaTalks.of(who, person, asking.game); }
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
    return way && (way.key && !person.had(way.key) ? this.way({ ...way, shut: 'barred' }, at, arenas)
      : this.way({ ...way, ...way.opens && { told: way.opens } }, at, arenas));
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
  // A crystal says whose it is; one asleep, that it is; and one awake, what it brings.
  private static crystal({ name, of }: Crystal, person: ArenaPerson): Use {
    if (!person.can(of)) {
      return { title: `The ${of}'s crystal`, lines: [person.woken.has(of) ? 'It has woken.' : 'It is dark yet.'] };
    }
    const says = person.rules[of]?.says;
    if (person.of === of) { return { title: `The ${of}'s crystal`, lines: ['Its light has gone into you.'] }; }
    return { title: `The ${of}'s crystal`, verb: 'Take its light', lines: says ? [says] : [], act: { does: 'become', thing: name, of } };
  }
  private static way({ to, shut, told, up }: Way, { what, name }: Standing, arenas: readonly Arena[]): Use | undefined {
    const title = told && { title: told.title };
    if (shut) { return { ...title, lines: [told?.says ?? 'It is barred.'] }; }
    if (!to) { return undefined; }
    const there = arenas.find(a => a.kind === to.arena);
    if (!there) { return { lines: ['The way beyond has fallen in.'] }; }
    const verb = what !== 'stair' ? 'Go through' : up ? 'Go up' : 'Go down';
    return { ...title, verb, lines: [told?.says ?? there.name.replace(/^The /, 'To the ')], act: { does: 'through', thing: name, to } };
  }
}

import type { ArenaPerson } from './arena-person';
import type { Arena, Crystal, Standing, Way, WayTo } from './arena-types';

// What comes of an act, which the page names and hands out and never does itself (DR-691, DR-693): a way gone through;
// and somebody waking who had fallen. thing: what was pressed, by its name. to: where that leads.
export type Act = { does: 'through'; thing: string; to: WayTo } | { does: 'wakes'; to: WayTo }
  | { does: 'become'; thing: string; of: string };
// What can be done with a thing by whoever stands at it: the word for it, what is said of it before, and the act it is.
// Without an act it can only be looked at.
export interface Use { title?: string; verb?: string; lines: readonly string[]; act?: Act }

// Who asks, and what arenas there are to go to.
interface Asking { arenas: readonly Arena[]; person: ArenaPerson }

// What is to be done with what stands in an arena, read from the arena's own record.
export class ArenaUses {
  static of(at: Standing, { spawns = [], crystals = [] }: Arena, { arenas, person }: Asking): Use | undefined {
    const crystal = crystals.find(c => c.name === at.name);
    if (crystal) { return this.crystal(crystal, person); }
    const way = at.of === undefined ? undefined : spawns.find(w => w.id === at.of);
    return way && this.way(way, at, arenas);
  }
  // A crystal says whose it is; one asleep, that it is; and one awake, what it brings.
  private static crystal({ name, of }: Crystal, person: ArenaPerson): Use {
    if (!person.can(of)) { return { title: `The ${of}'s crystal`, lines: ['It is dark yet.'] }; }
    const says = person.rules[of]?.says;
    if (person.of === of) { return { title: `The ${of}'s crystal`, lines: ['Its light has gone into you.'] }; }
    return { title: `The ${of}'s crystal`, verb: 'Take its light', lines: says ? [says] : [], act: { does: 'become', thing: name, of } };
  }
  private static way({ id, to, shut }: Way, { what, name }: Standing, arenas: readonly Arena[]): Use | undefined {
    if (shut) { return { lines: ['It is barred.'] }; }
    if (!to) { return undefined; }
    const there = arenas.find(a => a.kind === to.arena);
    if (!there) { return { lines: ['The way beyond has fallen in.'] }; }
    const verb = what !== 'stair' ? 'Go through' : id === 'up' || to.way === 'down' ? 'Go up' : 'Go down';
    return { verb, lines: [there.name.replace(/^The /, 'To the ')], act: { does: 'through', thing: name, to } };
  }
}

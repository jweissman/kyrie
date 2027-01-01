import type { Arena, Standing, Way, WayTo } from './arena-types';

// What comes of an act, which the page names and hands out and never does itself (DR-691, DR-693): a way gone through,
// and somebody waking who had fallen. thing: what was pressed, by its name. to: where that leads.
export type Act = { does: 'through'; thing: string; to: WayTo } | { does: 'wakes'; to: WayTo };
// What can be done with a thing by whoever stands at it: the word for it, what is said of it before, and the act it is.
// Without an act it can only be looked at.
export interface Use { verb?: string; lines: readonly string[]; act?: Act }

// What is to be done with what stands in an arena, read from the arena's own record.
export class ArenaUses {
  static of(at: Standing, { spawns = [] }: Arena, arenas: readonly Arena[]): Use | undefined {
    const way = at.of === undefined ? undefined : spawns.find(w => w.id === at.of);
    return way && this.way(way, at, arenas);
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

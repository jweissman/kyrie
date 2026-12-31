import { Draw } from '../land/draw';
import { Parties } from '../parties';
import { DeepDanger } from './deep-danger';
import type { DeepLevel } from './deep-layout';
import type { DeepContent, DeepDwellers } from './deep-pacing';
import type { DeepGroup } from './deep-purposes';

// Whoever stands with a band of a deep's own and does something else in its fight (`beside`, OR-10327): small quick
// things, for the most part, beside one or two who gather a heavy blow. Met alone, the slow ones spent half their turns
// on a blow the company turned whole, and half of the first dungeon's fights cost it nothing.
// Joined to a level once its bands are dealt and stand where they will: one of those written for the band whose kind
// the level has not had, by the world's own draw, so that none is met twice there; a people is no kind. Nobody joins
// the first band on the way in that is no leader's, the one at the second door from outside, or one at the foot of a
// way down: a company comes on those as it stands.
export class DeepSeconds {
  static joined(contents: DeepContent[], level: DeepLevel,
    at: { path: Set<string>; feet: Set<string>; key: string }): DeepContent[] {
    const met = this.kinds(contents.map(c => c.dwellers));
    const first = contents.find(c => at.path.has(c.room.id) && c.dwellers && !c.dwellers.elite);
    const open = contents.filter(c => c.dwellers && c !== first && c.room.role !== 'vent' && !at.feet.has(c.room.id));
    // The leader at the gate has its choice before the rest.
    for (const { dwellers: d } of [...open.filter(c => c.dwellers!.holds), ...open.filter(c => !c.dwellers!.holds)]) {
      const group = d!.beside ? undefined : this.of(d!.group, met, `${at.key}:${d!.id}`);
      if (group) { d!.beside = { id: `${d!.id}_beside`, group, level: DeepDanger.least(level.index) }; }
    }
    return contents;
  }
  // Who of those written for a band stands with it, their kind counted among those met.
  static of(band: DeepGroup, met: Set<string>, key: string): DeepGroup | undefined {
    const free = (band.beside ?? []).filter(g => !g.species || !met.has(Parties.kind(g)));
    const group = free.length ? new Draw(`${key}:beside`).pick(free) : undefined;
    if (group?.species) { met.add(Parties.kind(group)); }
    return group;
  }
  static kinds(all: readonly (Pick<DeepDwellers, 'group' | 'beside'> | undefined)[]): Set<string> {
    return new Set(all.flatMap(d => [d?.group, d?.beside?.group]).flatMap(g => g?.species ? [Parties.kind(g)] : []));
  }
}

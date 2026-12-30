import { Challenge } from '../challenge';
import { Draw } from '../land/draw';
import type { DeepContent, DeepDwellers } from './deep-pacing';
import type { DeepLayout, DeepLevel } from './deep-layout';
import type { DeepGroup, DeepPurpose } from './deep-purposes';

// Who holds a level's gate: the band, and the room it stands in.
export interface GateHeld { room: string; dwellers: DeepDwellers }
// Each level of the makers' works has one of its own leaders at its way down (`holders`, by the names its purpose has
// for them, one drawn by the world and the level; never the same kind at two gates of one deep; OR-11176): the king's
// hound at the king's door, the shift-boss at the walled stair. Dealt out by the order of the rooms, the way down had
// whoever fell there, a rat or nobody, and none of 40 barrows had anyone of the king's at his door. The leader is
// always itself (no aspect, no canon party in its place), keeps its post, warns before it comes, and is of the
// level's own danger, so that a company that has come through the level can meet it. It takes the place of whoever was
// dealt there, and where nobody was, of the last band dealt on the level, but never its only one, so that no level but
// one of a single band has a fight more. The levels below the works have their wardens (DeepBelow).
// Nobody goes down by them while they stand (guards, data/rules/passages.kyr): fought, talked round, or gone round by
// another way down. A company had walked on past the burned men, whom its Book said held the way.
export class DeepGates {
  // How far past its level a holder's danger goes, as levels of a lone warrior (Challenge), shared by as many as they
  // are; and the most levels past it they may have, where the kind is a small one.
  static readonly danger = 2;
  static readonly most = 4;
  static of(purpose: DeepPurpose, layout: DeepLayout, level: DeepLevel, key: string): GateHeld | undefined {
    const room = this.gate(layout, level), group = this.holder(purpose, level.index, key);
    if (!group || !room) { return undefined; }
    const ways = this.downs(layout, level).filter(l => l.a === room)
      .flatMap(l => [l.id, ...l.mechanism === 'winch' ? [`${l.id}_chain`] : [],
        ...l.needs && purpose.mechanisms?.holds ? [`${l.id}_holds`] : []]);
    return { room, dwellers: { id: `${room}_dwellers`, level: this.rank(group, level.index), group, elite: true,
      holds: ways } };
  }
  // Who holds a level's gate, of those who may: never of a kind that holds one above it.
  private static holder(purpose: DeepPurpose, depth: number, key: string): DeepGroup | undefined {
    const above = Array.from({ length: depth }, (_, i) => this.holder(purpose, i, key))
      .map(g => g?.species ?? g?.ancestry);
    const own = (purpose.elites ?? []).find(e => e.depth === depth)?.groups ?? [];
    const may = own.filter(g => purpose.levels[depth]?.holders?.includes(g.label));
    const fresh = may.filter(g => !above.includes(g.species ?? g.ancestry)), of = fresh.length ? fresh : may;
    return of.length ? new Draw(`${key}:${depth}:holder`).pick(of) : undefined;
  }
  // The room a level's first way down leaves from: the one its gate bars. None at the bottom, which has only ways up.
  static gate(layout: DeepLayout, level: DeepLevel): string | undefined { return this.downs(layout, level)[0]?.a; }
  // Every way down from a level, the gate's first.
  static downs(layout: DeepLayout, level: DeepLevel): DeepLayout['links'] {
    const here = new Set(level.rooms.map(r => r.id));
    const lower = new Set(layout.levels.filter(l => l.index > level.index).flatMap(l => l.rooms.map(r => r.id)));
    return layout.links.filter(l => l.between && here.has(l.a) && lower.has(l.b));
  }
  private static rank(g: DeepGroup, depth: number): number {
    return Challenge.level(g.species ?? g.ancestry!, (depth + this.danger) / g.count, depth + this.most) ?? 1;
  }
  static held(contents: DeepContent[], gate: GateHeld): DeepContent[] {
    const at = contents.find(c => c.room.id === gate.room);
    if (!at) { return contents; }
    const others = contents.filter(c => c !== at && c.dwellers && !c.dwellers.elite);
    // Never the first band met, which is there to be met.
    if (!at.dwellers && others.length > 1) { delete others.at(-1)!.dwellers; }
    at.dwellers = gate.dwellers;
    return contents;
  }
}

import { Draw } from '../land/draw';
import type { DeepContent } from './deep-pacing';
import type { DeepGroup, DeepPurpose } from './deep-purposes';
import type { DeepLevel } from './deep-layout';

// A band that talks below the first level (OR-9120): a deep whose purpose names who works a level of it (talkers: the
// barrow's diggers, the captain's gang driving the robbers' tunnel under the king's door) holds one of them there, at
// the head of the way it tells of, which is where it dug. Met where it works, it can be fought, talked round, lied to
// or warned off (DeepParley), and talked round it tells of its way: a problem with more than one answer, on a level a
// company reaches on a later expedition, never on its first. Drawn among those that work that room by the room's own
// key, so that the rest of the level (its fights, traps, riddles and treasure) is as it was drawn; it stands in place
// of whoever was drawn for that room, at their level; never in a keeper's or a warden's room, nor where one of the
// level's leaders was drawn, which keeps its room (the ossuary's worst, drawn out to be met: what-it-takes).
export class DeepTalkers {
  static place(purpose: DeepPurpose, level: DeepLevel, contents: DeepContent[]): DeepContent[] {
    const spec = purpose.levels[level.index];
    const kept = new Set(['heart', purpose.keeper.refuge, spec?.warden, spec?.safe]);
    const groups = purpose.talkers?.find(t => t.depth === level.index)?.groups ?? [];
    const c = groups.map(g => this.head(g, level, contents))
      .find(x => x && !kept.has(x.room.role) && !x.dwellers?.elite);
    if (!c) { return contents; }
    const group = new Draw(`${c.room.id}:talkers`).pick(groups.filter(g => g.parley?.way[1] === c.room.role));
    c.dwellers = { id: `${c.room.id}_dwellers`, group, level: c.dwellers?.level ?? 2 + level.index };
    return contents;
  }
  // The room of this level its way leaves from (Parley.way: [level, role]).
  private static head(group: DeepGroup, level: DeepLevel, contents: DeepContent[]): DeepContent | undefined {
    const way = group.parley?.way;
    return way && level.id.endsWith(`_${way[0]}`)
      ? contents.find(c => c.room.level === level.index && c.room.role === way[1]) : undefined;
  }
}

import { KyrTemplates } from '../kyr-template';
import { DeepBelow } from './deep-below';
import { DeepCarried } from './deep-carried';
import type { DeepLayout } from './deep-layout';
import type { DeepContent } from './deep-pacing';
import type { DeepPurpose } from './deep-purposes';

// The first dungeon's two levels of serious resistance, each with a boss and a treasure cache (AGENTS.md's starting
// world; OR-8900: the hundred starts' census found 17 of 100 first levels holding less than a cache, the level a new
// life meets first often not one of the two it held). On each of a first dungeon's first two levels, the strongest band
// drawn there (by its level, a leader before a band of its own level, the first met from where the level is entered)
// keeps a cache rolled on Deem's `carried` template (DeepCarried, the `hoard` kind, its first tier, and a stone), never
// placed: seen behind it while it stands, set down where it falls. Drawn by keys of its own, so that the rest of the
// site is as it was.
export class DeepGuarded {
  // How many levels from the top: the two of serious resistance.
  static readonly levels = 2;
  static readonly said = 'The cache they kept is there for the taking.';
  // Of the hoard's first tier on both levels (Deem's `possessionTier`, d0: mostly negligible, now and then minor),
  // and a stone besides (Orsino's gemstone): a cache worth the trip, not a warden's hoard; a hoard of the second tier
  // had held a suit of galvorn mail and a belt of giant strength, the deep's worth at its top.
  static readonly depth = 0;
  // The boss of a level: the band drawn there that is strongest, or none where none is drawn.
  static boss(contents: readonly DeepContent[], level: number): DeepContent | undefined {
    const held = contents.filter(c => c.room.level === level && c.dwellers);
    return held.reduce<DeepContent | undefined>((best, c) => !best || this.rank(c) > this.rank(best) ? c : best,
      undefined);
  }
  // By its level (the stronger of a party's two kinds), a leader before a band of its own level.
  private static rank(c: DeepContent): number {
    return Math.max(c.dwellers!.level, c.dwellers!.beside?.level ?? 0) * 2 + (c.dwellers!.elite ? 1 : 0);
  }
  static lines(layout: DeepLayout, contents: readonly DeepContent[], at: { purpose: DeepPurpose; key: string }):
    string[] {
    return layout.levels.slice(0, this.levels).flatMap(level => {
      const c = this.boss(contents, level.index);
      if (!c) { return []; }
      const id = c.dwellers!.id, hoard = `${id}_hoard`;
      return [...KyrTemplates.group(DeepBelow.template, 'guarded', { id, room: c.room.id, hoard, within: level.id },
        'deep guarded'),
      ...DeepCarried.lines({ id, beyond: hoard, purpose: at.purpose, key: `${at.key}:guarded:${level.index}`,
        kind: 'hoard', depth: this.depth, said: this.said, stones: 1 })];
    });
  }
}

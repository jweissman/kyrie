import type { ArenaAbility } from 'kyr-lang';

// How far a spell reaches, as the SRD tells it: a word that grows with its caster, or so many feet of its own.
export class SpellRange {
  // So many feet, and so many more for each so many levels.
  private static readonly grows = { close: [25, 5, 2], medium: [100, 10, 1], long: [400, 40, 1] } as const;
  static readonly square = 5;
  // In feet. Nothing where it is not told, and none past a hand's reach for a touch.
  static feet({ spell }: Pick<ArenaAbility, 'spell'>, level: number): number | undefined {
    const range = spell?.range;
    if (range === undefined || typeof range === 'number') { return range; }
    if (range === 'touch' || range === 'personal') { return range === 'touch' ? SpellRange.square : 0; }
    const [feet, more, each] = this.grows[range];
    return feet + more * Math.floor(level / each);
  }
  static squares(ability: Pick<ArenaAbility, 'spell'>, level: number): number | undefined {
    const feet = this.feet(ability, level);
    return feet === undefined ? undefined : feet / SpellRange.square;
  }
}

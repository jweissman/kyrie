import type { CharacterClass } from './catalog-schema';

export class SaveProgression {
  static readonly kinds = ['fortitude', 'reflex', 'will'] as const;
  static readonly families: Record<string, typeof SaveProgression.kinds[number]> = {
    constitution: 'fortitude', strength: 'fortitude',
    dexterity: 'reflex', wisdom: 'will', intelligence: 'will', charisma: 'will' };
  // Only the first twenty levels use class tables. Epic levels add one every other level.
  static base(good: CharacterClass['goodSaves'], level: number, quality: string): number {
    const family = this.families[quality];
    if (!good || !family) { return level; }
    const n = Math.min(20, level);
    return (good.includes(family) ? 2 + Math.floor(n / 2) : Math.floor(n / 3)) + Math.floor((level - n) / 2);
  }
}

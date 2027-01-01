import { AbilityIndex } from './ability-index';
import { type ArenaAbility, type Change, ModuleWriter } from 'kyr-lang';

type Field = NonNullable<NonNullable<ArenaAbility['spell']>['field']>;

// Each delivery names the Kyr relation that admits the spell to its field action.
// A place can stand for an area in play. Keep it distinct from a measured radius.
export class FieldSpells {
  private static readonly shapes: Record<string, [string, string]> = {
    phaseSpell: ['one', 'One blocked passage'],
    doorSeal: ['one', 'One door or gate'], castWall: ['one', 'One passage'], stoneWall: ['one', 'One passage'],
    shapesStone: ['one', 'One stone wall'], tunnelSpell: ['one', 'One blocked passage'],
    runeSpell: ['one', 'One mark here'], readsMagic: ['self', 'Caster'], auraVision: ['self', 'Caster'],
    detectsMagic: ['site', 'Current place'], distantSensor: ['one', 'One adjacent place'],
    movingSensor: ['one', 'One mobile sensor'], briefSight: ['one', 'One willing acquaintance'],
    longSight: ['one', 'One willing acquaintance'], falseImage: ['site', 'Current place'],
    privacySpell: ['site', 'Current place'], travelWard: ['site', 'Current place'],
    eyeSpell: ['several', 'Open routes from here'], detectsSensor: ['site', 'Caster’s surroundings'],
    tracksPerson: ['one', 'One acquaintance'], locatesPerson: ['one', 'One acquaintance'],
    circleSpell: ['one', 'One circle here'],
  };
  static subject(field: Field) { return this.shapes[field.delivery]![1]; }
  static target(field: Field): string {
    if (!Object.hasOwn(this.shapes, field.delivery)) { throw new Error('Unknown spell delivery ' + field.delivery); }
    return this.shapes[field.delivery]![0];
  }
  // Project the span for known spells, including the last prepared copy as it is spent.
  static spans(list: ArenaAbility[], known: ReadonlySet<string>, member: string, level: number): Change[] {
    const changes: Change[] = [];
    for (const id of known) {
      const field = AbilityIndex.find(list, id)?.spell?.field;
      if (!field || typeof field.duration === 'string' && field.delivery !== 'doorSeal') { continue; }
      const uses = this.uses(field, level);
      changes.push({ kind: 'set', call: ModuleWriter.call(uses === undefined ? 'spellMinutes' : 'spellUses', member, id),
        value: ModuleWriter.number(uses ?? this.minutes(field, level)) });
    }
    return changes;
  }
  static uses({ duration }: Field, level: number) {
    if (typeof duration !== 'object' || !('levelsPerUse' in duration)) { return; }
    if (!Number.isSafeInteger(duration.levelsPerUse) || duration.levelsPerUse < 1) {
      throw new Error('Invalid spell use interval');
    }
    return Math.floor(level / duration.levelsPerUse);
  }
  // Whole minutes on the exploration clock. Round upward only after scaling by caster level.
  static minutes({ duration }: Field, level: number): number {
    if (typeof duration === 'string' || typeof duration === 'object' && 'levelsPerUse' in duration) { return 0; }
    const rounds = typeof duration === 'number' ? duration : duration.roundsPerLevel * level;
    if (!Number.isSafeInteger(rounds) || rounds <= 0) { throw new Error('Invalid field spell duration'); }
    return Math.ceil(rounds / 10);
  }
}

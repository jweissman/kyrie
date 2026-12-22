import type { Fighter } from '../model';
import type { BodyStatistics } from '../item-catalog';
import type { Defense } from './defenses';

export class FighterBody {
  // Its kind's defenses beside those fractions: immunity, flat resistance, reduction, regeneration.
  static defenses(fighter: Pick<Fighter, 'equipment'>): Defense[] {
    const own = FighterBody.of(fighter)?.defenses ?? [];
    return own.filter(d => !(d.kind === 'resistance' && d.mode === 'fraction'));
  }
  static alignment(fighter: Pick<Fighter, 'equipment' | 'alignment'>): import('./catalog-schema').Alignment | undefined {
    return fighter.alignment ?? FighterBody.of(fighter)?.alignment;
  }
  static of(fighter: Pick<Fighter, 'equipment'>): BodyStatistics | null {
    const body = fighter.equipment?.body;
    if (body === undefined) {
      throw new Error('A fighter requires its catalog body projection (null for no body)');
    }
    return body;
  }
}

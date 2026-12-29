import type { ItemCatalog } from '../item-catalog';
import type { Fighter } from '../model';
import { Advancement } from './advancement';

// Which of those against a company are great (DR-547: "The full height of the page is a great enemy's alone"): one that
// could end the company by itself, or that any country tells of. Read of who stands there as the fight began, the
// fallen among them, so that it holds still while the fight goes on; and only a hint of how it is shown (CombatantRow):
// how a fight would go is the forecast's (DangerSense).
export class GreatFoe {
  // From this challenge on, as levels of a lone warrior, a beast is told of wherever it lives and however strong they
  // are who meet it: a dragon, a titan, an angel, a behemoth.
  static readonly told = 12;
  static among({ catalog, state: { combatants } }: { catalog: ItemCatalog; state: { combatants: readonly Fighter[] } }):
    Set<string> {
    const ours = combatants.filter(f => f.team === 'fighters' && !f.summoner).map(f => f.level);
    return new Set(combatants.filter(f => f.team !== 'fighters' && this.of(catalog, f, ours)).map(f => f.id));
  }
  // A beast that is the company's match or more. Someone of a people is a warrior of their own level, and great only
  // past the company's match, or a duel between equals would be an ogre's; one of a large people counts as two.
  static of(catalog: ItemCatalog, foe: Pick<Fighter, 'raceId' | 'level'>, company: readonly number[]): boolean {
    const challenge = Advancement.challengeOf(catalog, foe.raceId, foe.level), match = this.match(company);
    if (catalog.isBody(foe.raceId)) { return challenge >= Math.min(match, this.told); }
    return challenge * (catalog.ancestry(foe.raceId)?.size === 'large' ? 2 : 1) > match;
  }
  // The challenge a company of these levels would beat half the time. They strike all at once and fall one by one, so
  // that n of a level are worth not n warriors of it but the root of n(n + 1)/2: three at the first level, two and a
  // half; five, near four.
  static match(levels: readonly number[]): number {
    const n = levels.length, mean = levels.reduce((sum, l) => sum + l, 0) / Math.max(1, n);
    return mean * Math.sqrt(n * (n + 1) / 2);
  }
}

import type { Battle } from '../battle';
import { SparedUses } from '../spared-uses';
import { ForecastCause } from './forecast-cause';
import type { Danger, Reckoning } from './danger-sense';
import { ReckonSample } from './reckon-sample';
import { Warned } from './warned';

// What whoever plays spends in a fight that an order leaves to their own rows (SparedUses).
export type Spends = 'spells' | 'powers';
// How a fight would go by the order alone, where that is clearly graver, and what the order keeps back.
export interface Spared { danger: Danger; kept: Spends }
interface Read { odds: number; fallen: number; led: number; spends?: Spends | undefined }

// Two readings of one fight (OR-14025). Its word is of a fight in which whoever has rows of their own spends what
// they have, as a sensible player would. "Fight on", and "Company, strike" on their own turn, spend none of it
// (OR-14105): where they never spent any, there is one reading; where they did, the same fights are played again by
// the order, fewer of them, and where those go clearly worse the outlook says what it takes, and the order's own
// row how it would go. Of one verdict mixed of the two, a mage who beats a zombie 96 times in 100 with her spells
// was told she may well lose.
export class SparedReading {
  static readonly most = 30;
  // As few as show the order no worse: each won with nobody down, which one that goes worse one time in five would be
  // one time in fourteen.
  static readonly few = 12;
  static unhurt(played: readonly { won: boolean; lead: boolean; fell: readonly string[] }[]): boolean {
    return played.length >= SparedReading.few && played.every(t => t.won && !t.lead && !t.fell.length);
  }
  // The least share of the fights in which it goes worse to be clearly so, beside a step of the scale.
  static readonly clear = 0.1;
  // reading: the fight read of what whoever plays has, or as the order alone fights it (spared).
  static beside(reading: (spared: boolean) => { read: Read; said: Reckoning }): Reckoning {
    const { read, said } = reading(false), kept = read.spends;
    if (!kept || said.danger === 'deadly') { return said; }
    const by = reading(true), order = ForecastCause.order;
    if (order.indexOf(by.said.danger) <= order.indexOf(said.danger) || !this.worse(read, by.read)) { return said; }
    return { ...said, spared: { danger: by.said.danger, kept },
      ...said.danger === 'grave' ? {} : { text: `${said.text} ${this.takes(kept)}`,
        ...said.fallen ? { fallen: `${said.fallen} ${this.takes(kept)}` } : {} } };
  }
  private static takes(kept: Spends): string { return `It will take your ${kept}.`; }
  private static worse(own: Read, by: Read): boolean {
    return [own.odds - by.odds, by.led - own.led, by.fallen - own.fallen].some(n => n >= SparedReading.clear);
  }
  // What the one who plays spent in a fight played out: spells, where they cast any that cost.
  static spent(battle: Battle, lead?: string): Spends | undefined {
    const actor = battle.view.combatants.find(f => f.id === lead);
    const costs = new Map(actor?.abilities.map(id => [id, SparedUses.spends(actor, id)] as const));
    const kinds = [...costs.values()].some(Boolean) ? battle.record.flatMap(e => e.type === 'action'
      && e.command.actor === lead ? costs.get(e.command.ability) ?? [] : []) : [];
    return kinds.includes('spells') ? 'spells' : kinds[0];
  }
  // Of the fights played, what it was, where it was spent in one of ten or more.
  static of(played: readonly { spent?: Spends | undefined }[]): Spends | undefined {
    const looked = played.slice(0, Warned.fights), kinds = looked.flatMap(t => t.spent ?? []);
    return kinds.length && kinds.length >= ReckonSample.mortality * looked.length
      ? kinds.includes('spells') ? 'spells' : kinds[0] : undefined;
  }
  // What a fight's screen has of its reckoning, to say on the order's rows (FightPace).
  static shown(said?: Reckoning): { danger?: Danger; spared?: Spared } {
    return said ? { danger: said.danger, ...said.spared ? { spared: said.spared } : {} } : {};
  }
  // How a fight told of would go as it is pressed through, which the order does (Foregone).
  static pressed(said: { danger: Danger; spared?: Spared }): Danger { return said.spared?.danger ?? said.danger; }
}

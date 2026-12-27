import { ZxJuice } from './zx-juice';

// What a blow cost whoever it struck, risen over their sprite and never over its words (OR-3052), a friend's as a
// foe's: struck is the engine's (CombatScreen's struck), by how much, and the moment's key.
export interface ZxStruck { amount: number; key: string }
export class ZxCost {
  // The steps the number rises by, a quarter of a line each, its ink stepping down after the third.
  static readonly rise = 6;
  static View({ struck }: { struck?: ZxStruck | undefined }) {
    const rose = ZxJuice.steps(struck && `${struck.key}#n`, ZxCost.rise, ZxJuice.ms.number);
    return rose >= 0 && struck ? <span className="zx-hit" data-step={rose}
      style={{ transform: `translateY(-${rose * 0.25}em)` }}>-{struck.amount}</span> : null;
  }
}

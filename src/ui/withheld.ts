import type { Campaign } from '../campaign/campaign';
import type { Row } from '../presentation/grouping-types';
import { SkillReading, type Wanting } from '../presentation/skill-reading';
import { CoinReading } from '../presentation/coin-reading';
import { RefusalReading } from '../presentation/refusal-reading';
import { FullReading } from '../presentation/full-reading';

// The choices, with who makes each skilled one possible; and what the company could do, and why not now: a skill or
// a thing nobody in it has (SkillReading), the coin for a ware on a counter (CoinReading), someone's will to serve it
// (RefusalReading), each drawn as a choice it cannot yet take, with why.
export class Withheld {
  // What is dearer than the purse is not offered (the owner's play, 30 November: "Unaffordable tasks, items and
  // companions must not be offered … the engine should simply not offer an act that isn't valid"): a hire, a bed, a
  // lesson, a fee for a job, none drawn, nor marked. Only a counter's wares are laid out whole when trading, the dear
  // ones shut and quiet among them (the trade's page, TradeQuestion), as goods on a shelf are seen, never led with.
  static readonly browsed = new Set(['buy_item', 'buy_goods']);
  // rows: the player's frame's (PlayerFrame), which the screen reads.
  static rows(campaign: Campaign, rows: readonly Row[]): Row[] {
    const reading = SkillReading.read(campaign);
    return [...rows.map(r => ({ ...r, choice: { ...r.choice },
      ...(reading.uses.has(r.action.id) ? { by: reading.uses.get(r.action.id)! } : {}) })),
    ...reading.wanting.map(w => ({ choice: { ...w.choice, time: w.choice.time ?? 1 }, action: w.action,
      wanting: this.wanting(w) })),
    ...CoinReading.read(campaign).filter(s => Withheld.browsed.has(s.action.schema ?? ''))
      .map(s => ({ choice: { ...s.choice, time: s.choice.time ?? 1 }, action: s.action, wanting: CoinReading.why(s) })),
    ...RefusalReading.read(campaign).map(r => ({ choice: { ...r.choice, time: r.choice.time ?? 1 }, action: r.action,
      wanting: RefusalReading.why(campaign, r) })),
    ...FullReading.read(campaign).map(r => ({ choice: { ...r.choice, time: r.choice.time ?? 1 }, action: r.action,
      wanting: FullReading.why }))];
  }
  // "Can use it now", not "has": a bard senseless after a fight had been said not to have persuasion (round 8, N).
  static wanting(w: Wanting): string {
    if (w.thing) { return `Needs ${[w.name, ...w.or].join(' or ')}, and the company has none.`; }
    return w.or.length ? `Needs ${w.name.toLowerCase()} or ${w.or.join(' or ')}, and the company has neither.`
      : `Needs ${w.name.toLowerCase()}: no one in the company can use it now.${w.had ? ` ${w.had}` : ''}`;
  }
}

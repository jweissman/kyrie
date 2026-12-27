import { Delta, type WorldDelta } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import { CompanySenses } from './company-senses';

// The traps here as their signs are to be told: those that would hurt the company as it stands (CompanySenses.traps),
// and those this command has just made out for what they are, with what it was taught of them (facts).
export interface TrapsTold { harms: ReadonlyMap<string, boolean>; made: ReadonlyMap<string, boolean>;
  facts: ReadonlySet<string> }

// A trap made out as it is come to is told by what it was made out to be, once (OR-12582): the bone hall had told the
// monk "The wall here is carved all over, and the carving is thickest where the way is narrowest." and under it "There
// is a switch in the wall at the narrowest place, made to look like carving.", the same wall twice on one screen; and
// a candle had shown the mage a glyph that shimmers, and then the glyph. The sign is kept for a look. Known by what
// the command taught: a sight of the trap (about) whose teaching the company learned in it.
export class MadeOut {
  static traps(campaign: CampaignView, delta?: WorldDelta): TrapsTold {
    const all = CompanySenses.traps(campaign), made = new Map<string, boolean>();
    const facts = new Set<string>();
    const learned = new Set(delta && all.size ? Delta.facts(delta, 'knows').map(args => args[1]) : []);
    if (learned.size) {
      for (const { about, teaches } of CompanySenses.observations(campaign).values()) {
        if (about && teaches && all.has(about) && learned.has(teaches)) { made.set(about, true); facts.add(teaches); }
      }
    }
    return { harms: new Map([...all].filter(([trap]) => !made.has(trap))), made, facts };
  }
}

import { CompanySenses } from './company-senses';
import type { Campaign } from '../campaign/campaign';
import type { Screen } from './screen-types';
import type { Candidate } from './promotion';

// The aim's step while one of the company lies senseless and not dead (OR-6020; the lead's ruling, 2 December). On s0
// the boar put Thea down in the woods of Bearhurst on the road to Skelder Moor; the gold leads no way on while someone
// is down (Promotion.allowed: round 8's bard led on senseless), a rest might kill her (OR-683), and nothing tended her,
// so the frontier said that nothing here bore on the aim while its way was known. Now the care is the aim's interim
// step, and gold: their wounds bound where they lie (care.kyr's bind_wounds, under "Tend …"); bound, a rest here,
// which no longer risks them; else the way to a bed (the first town's, where a shrine's pallet and an inn are), the
// company carrying them as it goes; and with none known, the care said, never that nothing bears on the aim.
// What leads: the candidate made the aim's interim step, gold, and what is said of it; or, with none, only what is said
// (a frontier, with the needs). AimContinuity draws the four from it.
export type Care = { step?: Candidate; said: string };
export class AimCare {
  // Who of the company lies senseless and not dead, and whether their wounds are bound (care.kyr's woundsBound).
  static down(campaign: Campaign, screen: Pick<Screen, 'party'>): { m: Screen['party'][number]; bound: boolean }[] {
    return screen.party.filter(m => m.hp <= 0 && !m.conditions.includes('slain'))
      .map(m => ({ m, bound: !!m.ref && CompanySenses.bound(campaign, m.ref) }));
  }
  // Whether a rest could still kill one of them: someone down whose wounds are not bound.
  static dying(campaign: Campaign, screen: Pick<Screen, 'party'>): boolean {
    return this.down(campaign, screen).some(d => !d.bound);
  }
  // bed: the way toward a bed from here (AimContinuity.bed), if one is known.
  // Wounds unbound, and no healer the purse holds known anywhere (OR-8071: the lead, 9 December; the review's rule, "if
  // none exists, it leads to the prerequisite or quietly stops"): the walk to town had gone round, the town having
  // nothing for them and the aim's gold leading out again. Said plainly, the gold resting on the coin's own way here
  // (work for it) or on nothing.
  static unpaid(campaign: Campaign, screen: Pick<Screen, 'party'>): boolean {
    return this.dying(campaign, screen) && CompanySenses.healers(campaign, CompanySenses.purse(campaign)).size === 0;
  }
  static of(campaign: Campaign, screen: Screen, at: { cands: Candidate[]; bed?: Candidate }): Care | undefined {
    const down = this.down(campaign, screen);
    if (!down.length) { return undefined; }
    const who = this.names(down.map(d => d.m.name)), is = down.length > 1 ? 'are' : 'is';
    const open = at.cands.filter(c => !c.barred && !c.held);
    const tend = open.find(c => c.kind === 'tend' && down.some(d => !d.bound && c.choice === `mend:${d.m.id}`));
    if (tend) { return { step: tend, said: `${who} ${is} down: the wounds bound before anything else.` }; }
    // A rest that rests: not one with nothing to eat (care.kyr's rest_unfed), which only says that it cannot be had,
    // and had been the gold 28 times running at Lugh's shrine (the repetition census's s0 gold-follower, Wenna bound
    // and the rations gone): then the way to a bed or a healer, where a ration is to be had.
    const rest = down.every(d => d.bound) && open.find(c => (c.kind === 'rest' || c.kind === 'camp')
      && !/^rest_unfed\(/.test(c.command ?? ''));
    if (rest) { return { step: rest, said: `${who}: wounds bound. At a rest, ${who} will come round.` }; }
    if (at.bed) {
      return { step: at.bed, said: `${who} ${is} down, and nothing here mends them: carried to a healer, first.` };
    }
    if (this.unpaid(campaign, screen)) {
      const work = open.find(c => [c.command, c.for].some(x => /^work_/.test(x ?? '')));
      return { ...work ? { step: work } : {},
        said: `${who} ${is} down, and no healer you can pay is known${work ? ': work for the coin first' : ''}.` };
    }
    return { said: `${who} ${is} down, and no way to a bed or a healer is known from here.` };
  }
  private static names(names: string[]): string {
    return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]!;
  }

}

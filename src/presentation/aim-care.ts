import { AimBack } from './aim-back';
import { CompanyLodging } from './company-lodging';
import { CompanySenses } from './company-senses';
import { Conditions as ConditionSense } from '../ports/conditions';
import type { CampaignView } from '../campaign-view';
import type { Screen } from './screen-types';
import { Homeward, type Way } from './homeward';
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
  // Who of the company lies senseless and not dead, and whether their wounds are bound (care.kyr's woundsBound). The
  // dead had been read as down: s0's thief, Hob dead at the shrine, was led to ask for a dressing nine times over, and
  // then out by every way and back to the healer, and never on (OR-11492).
  static down(campaign: CampaignView, screen: Pick<Screen, 'party'>): { m: Screen['party'][number]; bound: boolean }[] {
    return screen.party.filter(m => m.hp <= 0 && !ConditionSense.dead(m.conditions))
      .map(m => ({ m, bound: !!m.ref && CompanySenses.bound(campaign, m.ref) }));
  }
  // Whether a rest could still kill one of them: someone down whose wounds are not bound.
  static dying(campaign: CampaignView, screen: Pick<Screen, 'party'>): boolean {
    return this.down(campaign, screen).some(d => !d.bound);
  }
  // bed: the way toward a bed from here (bed), if one is known.
  static of(campaign: CampaignView, screen: Screen, at: { cands: Candidate[] } & Way):
    Care | undefined {
    const down = this.down(campaign, screen);
    if (!down.length) { return undefined; }
    const who = this.names(down.map(d => d.m.name)), is = down.length > 1 ? 'are' : 'is';
    const open = at.cands.filter(c => !c.barred && !c.held);
    const back = down.some(d => !d.bound) ? AimBack.from(campaign, screen, open) : undefined;
    if (back) {
      return { step: back.way, said: `${who} ${is} down, with ${back.by} at hand: go back, and bind the wounds there.` };
    }
    const tends = open.filter(c => c.kind === 'tend' && down.some(d => !d.bound && c.choice === `mend:${d.m.id}`));
    const tend = tends.find(c => c.does !== 'bind_again'), stay = tends.find(c => c.does === 'bind_again');
    if (tend) { return { step: tend, said: `${who} ${is} down: the wounds bound before anything else.` }; }
    // A rest that rests (CompanyLodging.mends): else the way to a bed or a healer, where a ration is to be had.
    const rest = down.every(d => d.bound) && CompanyLodging.resting(open, screen);
    if (rest) { return { step: rest, said: `${who}: wounds bound. At a rest, ${who} will come round.` }; }
    // Never carried past a band that would fall on the company (see past): an hour's care stops the bleeding where the
    // try did not (care.kyr's bind_again, OR-14239); with neither, what stands is said. But with nothing in the way,
    // somebody here is asked first where a healer is (DR-528): the page had said that none was in reach, and sat by her
    // for an hour, two doors from the priestess whom everybody on the green knew of.
    const ask = at.past || at.bed ? undefined : Homeward.asking(open);
    if (stay && !ask && (at.past || !at.bed)) {
      return { step: stay, said: `${who} ${is} down, and no healer is in reach: an hour beside them, and the bleeding stops.` };
    }
    if (at.past) { return { said: `${who} ${is} down, and the way to a healer lies through ${at.past}.` }; }
    // Help here, with someone the company stands beside (a priestess's dressing, her pallet): said as here, never as a
    // healer to be carried to (impatient-presser-v3-1, P72).
    const by = at.bed && !at.bed.exit && at.bed.subject ? screen.people.find(p => p.id === at.bed!.subject) : undefined;
    if (at.bed && by) {
      return { step: at.bed, said: `${who} ${is} down, and ${by.name.split(', ')[0]} here can tend them.` };
    }
    if (at.bed) {
      return { step: at.bed, said: `${who} ${is} down, and nothing here mends them: carried to a healer, first.` };
    }
    // Nobody here tends them and no way to anybody who would is known: somebody here is asked where one is (DR-528).
    if (ask) { return { step: ask, said: `${who} ${is} down, and no healer is known: somebody here may know of one.` }; }
    return { said: `${who} ${is} down, and no way to a bed or a healer is known from here.` };
  }
  private static names(names: string[]): string {
    return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]!;
  }
}

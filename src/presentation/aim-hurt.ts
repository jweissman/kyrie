import { CompanyLodging } from './company-lodging';
import { Promotion, type Candidate } from './promotion';
import type { Promoted } from './glance-types';
import type { Continuance } from './aim-continuity';
import type { Screen } from './screen-types';

// The one who plays under half their hit points, the gold's step a way on into somewhere not yet been (OR-10194; the
// impatient presser's first cold run, P138: at five of sixteen, the gold "down the winze" led into a hollow-stalker and
// a bear at once). What lies there is not known, so its row cannot say what it risks: a rest here that rests, else a
// bed to be had, leads first, gold, and says why; with neither, the way on leads as before, its row saying what is
// known of what waits there. As AimWaits.rested leads a weary company to bed before it sets out.
export class AimHurt {
  static readonly said = 'You are hurt: rest before you go on into what you have not seen.';
  static rested(actor: string | undefined, screen: Pick<Screen, 'party' | 'exits'>, at: { acts: Promoted[]; cands: Candidate[] }):
    { acts: Promoted[]; continuance: Continuance } | undefined {
    if (!this.low(actor, screen)) { return undefined; }
    const gold = at.acts.find(a => a.continues), step = gold && at.cands.find(c => c.choice === gold.choice);
    const into = step?.exit && screen.exits.find(e => e.id === step.exit);
    if (!into && step?.kind !== 'travel') { return undefined; }
    const open = at.cands.filter(c => !c.barred && !c.held && c.choice !== gold!.choice);
    // Finish the detour at the host before leading back over familiar ground (OR-10347).
    // The host may offer more than one service. Lead the lodging itself through the talk.
    const host = open.find(c => c.leaves?.night);
    const rest = host ? { ...host, for: host.leaves!.night } : into && !into.visited
      ? open.find(c => CompanyLodging.mends(c))
        ?? open.find(c => c.whys.includes('night'))
      : undefined;
    if (!rest) { return undefined; }
    const others = at.acts.filter(a => a.choice !== rest.choice && !a.continues
      && !Promotion.continuing.includes(a.why));
    return { acts: Promotion.continued([Promotion.gild(rest), ...others].slice(0, Promotion.all)),
      continuance: { kind: 'gilded', witness: rest.choice, said: this.said, need: true } };
  }
  // Whether the one who plays stands under half their hit points.
  private static low(actor: string | undefined, screen: Pick<Screen, 'party'>): boolean {
    const me = screen.party.find(m => m.ref === actor) ?? screen.party[0];
    return !!me && me.hp > 0 && me.hp * 2 < me.maxHp;
  }
  // With no aim followed, hurt so and a way on what leads: the way toward a healer or a bed first (bed: that of
  // AimContinuity, as for one of the company down), plain, since gold is an aim's alone (OR-10542: at four of
  // fourteen, come up out of the workings, the stair's two ways had led in the order they are listed, and a company
  // that followed the page went straight in again and stopped). Where the healer or the bed is here, the talk with
  // whoever gives it before the way away from them, which had led out of the shrine to the shops and back. What else
  // is to be done here leads as before, and a way back from a danger, out of a site or to a bed is that way already.
  static readonly homing: readonly Promoted['why'][] = ['retreat', 'out', 'night'];
  static homeward(actor: string | undefined, screen: Pick<Screen, 'party'>, acts: Promoted[],
    bed: () => Candidate | undefined): Promoted[] {
    const first = acts[0], on = !!first && (!!first.exit || first.choice.startsWith('travel:'));
    if (!on || this.homing.includes(first.why) || !this.low(actor, screen)) { return acts; }
    const care = bed(), led = care && (care.exit || care.kind === 'travel' ? Promotion.wayOut(care)
      : acts.find(a => a.choice === care.choice));
    if (!led || led.choice === first.choice) { return acts; }
    return [led, ...acts.filter(a => a.choice !== led.choice)].slice(0, Promotion.all);
  }
}

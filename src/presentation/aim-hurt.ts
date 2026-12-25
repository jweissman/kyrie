import { CompanyLodging } from './company-lodging';
import { Promotion, type Candidate } from './promotion';
import { AimBesides } from './aim-besides';
import type { Promoted } from './glance-types';
import type { Continuance } from './aim-continuity';
import type { Screen } from './screen-types';

// The one who plays under half their hit points, the gold's step a way on into somewhere not yet been (OR-10194; the
// impatient presser's first cold run, P138: at five of sixteen, the gold "down the winze" led into a hollow-stalker and
// a bear at once). What lies there is not known, so its row cannot say what it risks: a rest here that rests, else a
// bed to be had, leads first, gold, and says why. As AimWaits.rested leads a weary company to bed before it sets out.
// Down in a site with neither, or where the step is a journey, the way to a healer or a bed leads, room by room, until
// they are mended: the way on had led as before, and s0's monk, at two of nine with her friend at four of twelve, was
// led from the restless dead into the revenant's hall (OR-11151). Elsewhere the way on leads, its row saying what is
// known of what waits there. And a friend one blow from falling, under a quarter of theirs, is the company's hurt too:
// an heir led straight back from the healer with Hob at one of twelve went down with him into the hall of the bones,
// and neither came up (OR-11106).
export class AimHurt {
  static readonly said = 'You are hurt: rest before you go on into what you have not seen.';
  static needs(who: string): string { return this.said.replace('You are', `${who} is`); }
  static rested(actor: string | undefined, screen: Pick<Screen, 'party' | 'exits' | 'path'>,
    at: { acts: Promoted[]; cands: Candidate[] }, bed: () => Candidate | undefined):
    { acts: Promoted[]; continuance: Continuance } | undefined {
    const low = this.low(actor, screen);
    if (!low) { return undefined; }
    const gold = at.acts.find(a => a.continues), step = gold && at.cands.find(c => c.choice === gold.choice);
    const into = step?.exit && screen.exits.find(e => e.id === step.exit);
    if (!into && step?.kind !== 'travel') { return undefined; }
    const open = at.cands.filter(c => !c.barred && !c.held && c.choice !== gold!.choice);
    // Finish the detour at the host before leading back over familiar ground (OR-10347).
    // The host may offer more than one service. Lead the lodging itself through the talk.
    const host = open.find(c => c.leaves?.night);
    const home = !into || screen.path.some(p => p.kind === 'site');
    const rest = host ? CompanyLodging.letting(host) : home || !into.visited
      ? open.find(c => CompanyLodging.mends(c)) ?? open.find(c => c.whys.includes('night')) ?? (home ? bed() : undefined)
      : undefined;
    if (!rest || rest.choice === gold!.choice) { return undefined; }
    const others = AimBesides.of(at.acts).filter(a => a.choice !== rest.choice);
    return { acts: Promotion.continued([Promotion.gild(rest), ...others].slice(0, Promotion.all)),
      continuance: { kind: 'gilded', witness: rest.choice, said: low === true ? this.said : this.needs(low), need: true } };
  }
  // Whether the one who plays stands under half their hit points; else who of the company stands under a quarter.
  private static low(actor: string | undefined, screen: Pick<Screen, 'party'>): true | string | undefined {
    const me = screen.party.find(m => m.ref === actor) ?? screen.party[0];
    if (me && me.hp > 0 && me.hp * 2 < me.maxHp) { return true; }
    return screen.party.find(m => m !== me && m.hp > 0 && m.hp * 4 < m.maxHp)?.name.split(', ')[0];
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

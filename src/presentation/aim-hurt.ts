import { CompanyLodging } from './company-lodging';
import { Promotion, type Candidate } from './promotion';
import { AimBesides } from './aim-besides'; import { Marks } from './marks';
import { Conditions } from '../ports/conditions';
import type { Promoted } from './glance-types';
import type { Continuance } from './aim-answer';
import type { AimStand } from './aim-stand';
import type { Screen } from './screen-types';

// The one who plays under half their hit points, the gold's step a way on into somewhere not yet been (OR-10194; the
// impatient presser's first cold run, P138: at five of sixteen, the gold "down the winze" led into a hollow-stalker and
// a bear at once). What lies there is not known, so its row cannot say what it risks: a rest here that rests, else a
// bed to be had, leads first, gold, and says why. As AimWaits.rested leads a weary company to bed before it sets out.
// Down in a site with neither, or where the step is a journey, the way to a healer or a bed leads, room by room, until
// they are mended: the way on had led as before, and s0's monk, at two of nine with her friend at four of twelve, was
// led from the restless dead into the revenant's hall (OR-11151). Elsewhere the way on leads, its row saying what is
// known of what waits there. And a friend one blow from falling, a quarter of theirs left or less, is the company's
// hurt too: an heir led straight back from the healer with Hob at one of twelve went down with him into the hall of
// the bones, and neither came up (OR-11106).
// And under three quarters, where what is left of the aim's site lies only past a fight the one who plays could fall in
// (AimStand.braces): s0's monk at six of nine had been left with "your aim's way, at a risk" the first of her rows, and
// fell at the foot of the stair (the first hour, 24 December). Read the same in every room, so that she is led out, and
// not back in from the next. Read again once the lead has chosen its step (chosen), whether that is a way on or there
// is none: at two of nine she had gone about the barrow's done rooms for ten moves. An act done here stands.
// And outside the site as in it, where the aim goes on into it (sited): led out of the forecourt for her hurt, thorn's
// warrior had been led straight in again from the stair, the forecourt a room she had seen, twice round (OR-12462).
export class AimHurt {
  static readonly said = 'You are hurt: rest before you go on into what you have not seen.';
  static readonly braced = 'You are hurt, and your aim\'s way is at a risk: rest first.';
  static needs(who: string): string { return this.said.replace('You are', `${who} is`); }
  // Never a rest beside a danger: the mud elementals that had broken the first rest stood there, more than the company
  // could take, and it was led to lie down again.
  static rested(actor: string | undefined, screen: Pick<Screen, 'party' | 'exits' | 'path'> & Partial<Pick<Screen, 'people'>>,
    at: { acts: Promoted[]; cands: Candidate[]; world: Pick<AimStand, 'braces'>; chosen?: true;
      sited?: () => boolean },
    bed: () => Candidate | undefined): { acts: Promoted[]; continuance: Continuance } | undefined {
    const gold = at.acts.find(a => a.continues), step = gold && at.cands.find(c => c.choice === gold.choice);
    const into = step?.exit && screen.exits.find(e => e.id === step.exit);
    const on = into || step?.kind === 'travel' || (!gold && at.chosen);
    const said = on ? this.hurt(actor, screen, at.world) : undefined;
    if (!said) { return undefined; }
    const open = at.cands.filter(c => !c.barred && !c.held && c.choice !== gold?.choice);
    // Finish the detour at the host before leading back over familiar ground (OR-10347).
    // The host may offer more than one service. Lead the lodging itself through the talk.
    // One's own bed is the same: come home to it at six of fourteen, s0's warrior was led out of it again, twice over.
    const host = open.find(c => c.leaves?.night || c.does === 'sleep_own_room');
    const home = !into || !!at.sited?.() || screen.path.some(p => p.kind === 'site') || at.world.braces;
    const tended = host ? undefined : this.tended(actor, screen, open);
    if (tended) {
      return { acts: this.first(tended, at.acts), continuance: { kind: 'gilded', witness: tended.choice,
        said: said.replace(/\brest(?= before| first)/, 'see to it'), need: true } };
    }
    const rest = host ? CompanyLodging.letting(host) : home || !into.visited
      ? open.find(c => CompanyLodging.mends(c) && !screen.people?.some(p => Marks.threat(p))) ?? open.find(c => c.whys.includes('night'))
        ?? (home ? bed() : undefined)
      : undefined;
    if (!rest || rest.choice === gold?.choice) { return undefined; }
    return { acts: this.first(rest, at.acts), continuance: { kind: 'gilded', witness: rest.choice, said, need: true } };
  }
  private static first(step: Candidate, acts: Promoted[]): Promoted[] {
    const others = AimBesides.of(acts).filter(a => a.choice !== step.choice);
    return Promotion.continued([Promotion.gild(step), ...others].slice(0, Promotion.all));
  }
  // What would mend them here and now, a spell of somebody's or a thing carried (Tending), before any walk to a bed:
  // pufopude's warrior, at five of twelve in the gate-hall, was led out of the workings, down the ride and to the
  // shrine's pallet, eight pages, with "Let Tolman tend you: cast Cure Light Wounds" the third of her rows at each of
  // them (OR-12445). Never beside a danger, which will not wait for it.
  static tended(actor: string | undefined, screen: Pick<Screen, 'party'> & Partial<Pick<Screen, 'people'>>,
    cands: readonly Candidate[]): Candidate | undefined {
    const me = this.me(actor, screen), low = this.low(actor, screen), who = low === true || !low ? me
      : screen.party.find(m => m.name.split(', ')[0] === low);
    return screen.people?.some(p => Marks.threat(p)) ? undefined
      : cands.find(c => c.kind === 'tend' && !c.barred && !c.held && c.choice === `mend:${who?.id}`);
  }
  private static hurt(actor: string | undefined, screen: Pick<Screen, 'party'>, world: Pick<AimStand, 'braces'>):
    string | undefined {
    const low = this.low(actor, screen);
    return low ? low === true ? this.said : this.needs(low) : this.short(this.me(actor, screen)) && world.braces
      ? this.braced : undefined;
  }
  // Who of the company needs mending, for its rows: whoever is under half their hit points, and the one who plays under
  // three quarters where it is said of them (braces). The priest at the shrine had been one more to talk to, his
  // dressing no reason of his row's, and the monk was led past him to the barrow again. Never the dead, whom no bed
  // and no dressing mends: a thief of s22, whole, her friend dead beside her, was led to Nab Pollard's bed by day and
  // by night until the life was over (OR-11696).
  static needing(actor: string | undefined, screen: Pick<Screen, 'party'>, braces: () => boolean): Set<string> {
    const me = this.me(actor, screen);
    const low = new Set(screen.party.filter(m => m.hp * 2 < m.maxHp && !Conditions.dead(m.conditions)).map(m => m.id));
    return me && !low.has(me.id) && this.short(me) && braces() ? new Set([...low, me.id]) : low;
  }
  private static me(actor: string | undefined, screen: Pick<Screen, 'party'>): Screen['party'][number] | undefined {
    return screen.party.find(m => m.ref === actor) ?? screen.party[0];
  }
  private static short(me: Screen['party'][number] | undefined): boolean {
    return !!me && me.hp > 0 && me.hp * 4 < me.maxHp * 3;
  }
  // Whether the one who plays stands under half their hit points; else who of the company stands at a quarter or less,
  // or at their last one: a mage at one of four had been led straight down again (OR-13072).
  private static low(actor: string | undefined, screen: Pick<Screen, 'party'>): true | string | undefined {
    const me = this.me(actor, screen);
    if (me && me.hp > 0 && me.hp * 2 < me.maxHp) { return true; }
    return screen.party.find(m => m !== me && m.hp > 0 && m.hp < m.maxHp
      && (m.hp === 1 || m.hp * 4 <= m.maxHp))?.name.split(', ')[0];
  }
  // Whether the one who plays stands under half their hit points: into no fight they may well fall in is one so hurt
  // led (AimKept).
  static weak(actor: string | undefined, screen: Pick<Screen, 'party'>): boolean {
    return this.low(actor, screen) === true;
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

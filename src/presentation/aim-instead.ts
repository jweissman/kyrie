import { Provocation } from '../process';
import { AimAnswer, type Aimed, type Ended, type Led, type Said } from './aim-answer';
import { AimBesides } from './aim-besides';
import type { AimCase } from './aim-case';
import { AimGrown } from './aim-grown';
import { AimMeanwhile } from './aim-meanwhile';
import { CompanyLodging } from './company-lodging';
import type { Promoted } from './glance-types';
import { HomeTown } from './home-town';
import { Homeward } from './homeward';
import { LedFight } from './led-fight';

// What leads in the aim's place while what stands in its way is said.
export class AimInstead {
  // What leads for reasons of its own, neither the aim's nor a bare way on.
  static nearer(acts: Promoted[]): Promoted[] { return AimBesides.of(acts).filter(a => a.why !== 'way'); }
  // What leads besides the aim, where its place is shut to the company: never its ways, which go on toward what is
  // shut (thorn's walk, the vault's keeper beyond the company: the way toward the vault had led on, plain, the
  // undercroft and the charnel passage to and fro, nothing marked: OR-411). With nothing else, the way out toward the
  // town, where the next lead is.
  static besides(c: AimCase, at: Pick<Led, 'acts' | 'cands' | 'out'> = c.at): Promoted[] {
    const own = this.nearer(at.acts);
    if (own.length) { return own; }
    // Never the aim's ways after all, where the way toward the town is not to be had here (taken already, nothing
    // since): at the stair, the barrow spent, the way back into it had been led again (OR-2430).
    const home = Homeward.led(c.campaign, at);
    return home === at.acts ? AimBesides.of(home) : home;
  }
  // The same, and what stands said as a need.
  static said(c: AimCase, said: string, at: Pick<Led, 'acts' | 'cands' | 'out'> = c.at): Said {
    return AimAnswer.stands(this.besides(c, at), said, { need: true, stop: { held: true } });
  }
  // What is done at the way in to what is beyond the company, before any going in: calling it out, looking down.
  private static readonly before: ReadonlySet<string> = new Set([...Provocation.draws, 'look_down']);
  // What keeps the aim is beyond the company as it stands, said so in told: with a level earned, the way to the night
  // that takes it is the gold (AimGrown.led); else what the company is led to meanwhile (AimMeanwhile).
  static grown<T extends Aimed>(c: AimCase, told: T): T | Said {
    const { campaign } = c, said = told.continuance?.said;
    // A step of the aim's own here comes first, but no calling out of the very band that is beyond the company: at the
    // foot of a barrow's stair it had kept the way up to a bed from being gold for six pages (OR-11781). Nor a look
    // down the drop into it: over a great pipe, "more hands first" was said for five pages, nobody named and nothing
    // gold, where a room off the page named the woodcutter and led back to her (OR-12831).
    // Nor the fight itself (LedFight).
    if (!said || c.bearing.some(x => !x.exit && x.kind !== 'travel' && !this.before.has(x.does ?? '') && !LedFight.of(x))) {
      return told;
    }
    if (told.stop) { told = { ...told, stop: { hands: 'more', ...told.stop } }; }
    // The aim stops here whatever is led meanwhile (told's stop), or its own way comes straight back in.
    // Where neither can be come to from here, what is to be done instead is said after (AimPenned).
    if (!CompanyLodging.earned(campaign)) { return { ...told, ...AimMeanwhile.led(c, told) }; }
    return { ...told, ...this.roofed(c, told, said) };
  }
  // What is worth doing before a fight the page leads into last of all (LedFight), where there is anything: a level to
  // sleep for, hands, a room of the site not yet seen, other work in hand. Never the way home for want of these.
  static first(c: AimCase, told: Said): Said | undefined {
    const led = CompanyLodging.earned(c.campaign) ? this.roofed(c, told, told.continuance.said ?? '')
      : AimMeanwhile.before(c, told);
    if (led?.continuance.kind !== 'gilded') { return undefined; }
    return { ...told, ...led, stop: { said: led.continuance.said ?? '', ...told.stop, held: true, hands: 'more', last: true } };
  }
  // Whether there is any of it, here.
  static sooner(c: AimCase): boolean { return !!this.first(c, AimAnswer.stands(c.acts, '')); }
  // The same from a room whose way on comes to such a stop (AimLed.ended): the hands it wants there or what is not yet
  // seen (AimMeanwhile.past), but with a level earned the way to its night from here too. The stair's foot had led a
  // monk up toward his bed, and the back-stone over it down again for more of the barrow, five times (OR-11676).
  static past(c: AimCase, at: Ended): Said {
    const told = AimAnswer.stands(this.besides(c), at.said);
    return at.hands && CompanyLodging.earned(c.campaign) ? this.roofed(c, told, at.said) ?? told
      : AimMeanwhile.past(c, at, told);
  }
  private static roofed(c: AimCase, told: Aimed, said: string): Said | undefined {
    const { past } = c.at.s;
    if ((past && !past.led) || !CompanyLodging.payable(c.campaign)) { return undefined; }
    const bed = AimGrown.bed(c.open) ?? (HomeTown.rooms(c.campaign)(c.here) ? undefined : c.abed);
    return bed && AimGrown.led(told.acts, bed, said);
  }
}

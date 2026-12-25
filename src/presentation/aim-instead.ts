import type { CampaignView } from '../campaign-view';
import { AimAnswer, type Aimed, type Led, type Said } from './aim-answer';
import { AimBesides } from './aim-besides';
import type { AimCase } from './aim-case';
import { AimGrown } from './aim-grown';
import { AimMeanwhile } from './aim-meanwhile';
import { CompanyLodging } from './company-lodging';
import type { Promoted } from './glance-types';
import { WayPast } from './way-past';

// What leads in the aim's place while what stands in its way is said.
export class AimInstead {
  // What leads for reasons of its own, neither the aim's nor a bare way on.
  static nearer(acts: Promoted[]): Promoted[] { return AimBesides.of(acts).filter(a => a.why !== 'way'); }
  // What leads besides the aim, where its place is shut to the company: never its ways, which go on toward what is
  // shut (thorn's walk, the vault's keeper beyond the company: the way toward the vault had led on, plain, the
  // undercroft and the charnel passage to and fro, nothing marked: OR-411). With nothing else, the way out toward the
  // town, where the next lead is.
  static besides(campaign: CampaignView, at: Pick<Led, 'acts' | 'cands' | 'out'>): Promoted[] {
    const own = this.nearer(at.acts);
    if (own.length) { return own; }
    // Never the aim's ways after all, where the way toward the town is not to be had here (taken already, nothing
    // since): at the stair, the barrow spent, the way back into it had been led again (OR-2430).
    const home = WayPast.townward(campaign, at);
    return home === at.acts ? AimBesides.of(home) : home;
  }
  // The same, and what stands said as a need.
  static said(campaign: CampaignView, at: Pick<Led, 'acts' | 'cands' | 'out'>, said: string): Said {
    return AimAnswer.stands(this.besides(campaign, at), said, { need: true, stop: { held: true } });
  }
  // What keeps the aim is beyond the company as it stands, said so in told: with a level earned, the way to the night
  // that takes it is the gold (AimGrown.led); else what the company is led to meanwhile (AimMeanwhile).
  static grown<T extends Aimed>(c: AimCase, told: T): T | Said {
    const { campaign, screen, open } = c, said = told.continuance?.said;
    if (!said || c.bearing.some(x => !x.exit && x.kind !== 'travel')) { return told; }
    // The aim stops here whatever is led meanwhile (told's stop), or its own way comes straight back in.
    if (!CompanyLodging.earned(campaign)) { return { ...told, ...AimMeanwhile.led(campaign, screen, open, told) }; }
    if (!CompanyLodging.payable(campaign)) { return told; }
    const bed = AimGrown.bed(open) ?? (WayPast.townly(campaign)(c.here) ? undefined : c.care(false).bed);
    return bed ? { ...told, ...AimGrown.led(told.acts, bed, said) } : told;
  }
}

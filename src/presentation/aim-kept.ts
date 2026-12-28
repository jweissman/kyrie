import type { Said } from './aim-answer';
import { AimGrown } from './aim-grown';
import { AimHurt } from './aim-hurt';
import type { AimCase } from './aim-case';
import { AimInstead } from './aim-instead';
import { CompanyLodging } from './company-lodging';
import { CompanySaid } from './company-said';
import { CompanySenses } from './company-senses';
import { Guarded } from './guarded';
import { LedFight } from './led-fight';
import type { Candidate } from './promotion';
import { SiteRest } from './site-rest';

// The aim's step begins a fight the page keeps from leading into (LedFight; OR-13047). One it never leads into is not
// led at a risk, as a snare or a drop is: it is said to be what keeps the aim, and what would change that is led in its
// place (AimInstead.grown). A cleric with two hit points left of nine had been led "at a risk" up a stair to a spider
// that the row itself said she may well fall to, and fell. One it leads into last of all gives way to what is worth
// doing first, where there is anything (AimInstead.first); and to one who stands under half their hit points it is as
// the first, for a rest is what it wants (AimHurt), and there may be none to be had here.
export class AimKept {
  static of(c: AimCase, step: Candidate): Said | undefined {
    const kept = LedFight.of(step);
    if (!kept) { return undefined; }
    const told = AimInstead.said(c, this.said(c, step));
    return kept === 'never' || AimHurt.weak(c.campaign.playerActor, c.screen) ? AimInstead.grown(c, told)
      : AimInstead.first(c, told);
  }
  // The least kept from of several.
  static least(steps: readonly Candidate[]): Candidate | undefined {
    const [some, last] = [undefined, 'last'].map(kept => steps.find(x => LedFight.of(x) === kept));
    return some ?? last ?? steps[0];
  }
  // By the way it goes in by, never naming who is only heard there; or whoever it would be fought with here.
  private static said(c: AimCase, step: Candidate): string {
    const { campaign, here } = c, to = c.to(step), { subject } = step;
    if (to || !subject) {
      const over = step.marks.some(m => m.kept && (m.danger === 'grave' || m.danger === 'deadly'));
      return SiteRest.held(to ? CompanySenses.label(campaign, to) : step.label.split(' · ')[0]!,
        { over, first: AimGrown.first(CompanyLodging.earned(campaign)),
          alone: CompanySaid.alone(campaign.readout.partyIds) });
    }
    return Guarded.at(campaign, { room: here, here }, Guarded.named(campaign, subject));
  }
}

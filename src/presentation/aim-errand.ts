import { ItemNames } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import { AimActing } from './aim-acting';
import type { Aimed, Led } from './aim-answer';
import { AimLeading, type AimLead } from './aim-lead';
import { AimStride } from './aim-stride';
import type { Promoted } from './glance-types';
import { Guarded } from './guarded';
import { Means } from './means';
import type { Candidate, Kind } from './promotion';
import type { Screen } from './screen-types';

// The gold sent toward whoever sells what the aim wants first says so on every row it goes by, until that is had: "To
// Caillech's store, for a crowbar", and there "Talk to Caillech about a crowbar", as a way to a bed says the bed
// (DailyNeeds). Said once, at the door that wanted it, it was the aim alone on every page after ("Your aim: Find your
// sister"), and why the gold went to a shop was the player's to remember (OR-12987).
export class AimErrand {
  static said(campaign: CampaignView, screen: Screen, { cands }: Pick<Led, 'cands'>, led: Aimed): Aimed {
    const lead = AimLeading.at(campaign, screen), [kind] = lead?.source === 'means' ? lead.kinds ?? [] : [];
    if (!lead || !kind || !led.acts.some(a => a.continues)) { return led; }
    // Not while what holds the place it is wanted at is beyond the company: the page says that, and of whom to go to
    // for help, first (s1's cleric, the door-spider at the wheel of the stair).
    if (lead.bar && Guarded.hostile(campaign, lead.bar.at)) { return led; }
    const what = ItemNames.called(Means.item(campaign.catalog, kind) ?? kind);
    const toward = this.toward(campaign, screen, lead, cands);
    return { ...led, acts: led.acts.map(a => this.worded(a, toward.get(a.choice), what)) };
  }
  private static worded(a: Promoted, kind: Kind | undefined, what: string): Promoted {
    return !kind || !a.continues || a.want ? a
      : { ...a, want: 'errand', label: `${a.label}${kind === 'talk' ? ' about' : ', for'} ${what}` };
  }
  // The rows that go to them, by what they are: a talk with them, though what they have just asked is answered first
  // (AimLed.owed); the first of the way there, or a walk along it (AimStride). Never a way to a bed, or to help.
  private static toward(campaign: CampaignView, screen: Screen, lead: AimLead, cands: Candidate[]): Map<string, Kind> {
    const acting = new Set(AimActing.of(campaign, screen, lead, cands).map(c => c.choice));
    const on = new Set(AimLeading.along(campaign, lead, screen.place.id));
    return new Map(cands.filter(c => c.kind === 'talk' ? lead.next.includes(c.subject ?? '')
      : ['way', 'travel'].includes(c.kind) && (acting.has(c.choice) || on.has(AimStride.to(screen, c) ?? '')))
      .map(c => [c.choice, c.kind]));
  }
}

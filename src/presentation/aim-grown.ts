import { EntityIndex, Spatial } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import { Advancement } from '../rules/advancement';
import { AimBesides } from './aim-besides';
import type { Continuance } from './aim-continuity';
import { CompanyLodging } from './company-lodging';
import { CompanyRecall } from './company-recall';
import type { Promoted } from './glance-types';
import { Promotion, type Candidate } from './promotion';
import type { Screen } from './screen-types';

// A level earned and not yet taken: it is taken at the next night under a roof (Advancement.train), and nothing led to
// one (OR-11141). Kite's warrior had the second level's experience by her thirty-third move, went by the inn twice, and
// stood before what was beyond her at Joygate, told "more seasoning, first", till the page led nowhere.
// - Where a bed is to be had here and the aim's step is to set out (a journey, a way out of the settlement, a way into
//   a site), the bed leads first, gold, and says why, as for the weary (AimWaits.rested) and the hurt (AimHurt.rested).
//   A step of the aim's about the town stands.
// - Where what the aim goes to is beyond the company as it stands, that night is what it is told it wants (first).
export class AimGrown {
  static readonly more = 'more hands, or more seasoning, first.';
  // Who of the company has one to take, the one who plays before the rest; none for the fallen, who take none.
  static ready(campaign: CampaignView): { who: string; you: boolean; level: number } | undefined {
    const { partyIds } = campaign.readout, store = campaign.creatureStore;
    for (const id of partyIds) {
      const c = store.has(id) ? store.peek(id) : undefined;
      if (c && c.state.hp > 0 && c.state.experience >= Advancement.threshold(c.base.level + 1)) {
        return { who: c.name.split(', ')[0]!, you: id === partyIds[0], level: c.base.level + 1 };
      }
    }
    return undefined;
  }
  private static is(campaign: CampaignView): string | undefined {
    const r = this.ready(campaign);
    return r && `${r.you ? 'you are' : `${r.who} is`} ready for level ${r.level}`;
  }
  // What a company wants before what is beyond it as it stands: the end of what is said of that, wherever it is said.
  static first(campaign: CampaignView): string {
    const ready = this.is(campaign);
    return ready ? `a night under a roof first, for ${ready}.` : this.more;
  }
  // lead: the aim's step, which nothing here may go on toward (come in to the inn, the way back out is not led again).
  // A bed here is slept in before any way on goes out of it, unless the step is known to lie about the town: led to
  // for the night, the host had been left for the door the company came in by.
  static rested(campaign: CampaignView, screen: Pick<Screen, 'exits' | 'place'>,
    at: { acts: Promoted[]; cands: Candidate[]; lead: { next: readonly string[] } }):
    { acts: Promoted[]; continuance: Continuance } | undefined {
    const ready = this.is(campaign);
    if (!ready) { return undefined; }
    const gold = at.acts.find(a => a.continues), step = gold && at.cands.find(c => c.choice === gold.choice);
    if (gold && !(step?.exit ?? step?.kind === 'travel')) { return undefined; }
    const bed = at.cands.find(c => !c.barred && !c.held && c.choice !== step?.choice && c.whys.includes('night'));
    const here = !!bed && !bed.exit && bed.kind !== 'travel', to = this.place(campaign, at.lead.next);
    const door = !!step && (!to || to === screen.exits.find(e => e.id === step.exit)?.destination.id);
    if (!bed || !((here && door) || (to && this.out(campaign, screen.place.id, to)))) { return undefined; }
    const led = CompanyLodging.letting(bed), others = AimBesides.of(at.acts).filter(a => a.choice !== led.choice);
    return { acts: Promotion.continued([Promotion.gild(led), ...others].slice(0, Promotion.all)),
      continuance: { kind: 'gilded', witness: led.choice, need: true,
        said: `${ready.charAt(0).toUpperCase()}${ready.slice(1)}: a night under a roof before you set out.` } };
  }
  // The first place the step goes to, or where whoever or whatever it goes to is known to be.
  private static place(campaign: CampaignView, next: readonly string[]): string | undefined {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    return next.map(id => byId.get(id)?.space ? id : CompanyRecall.where(campaign, id)).find(Boolean);
  }
  // Whether a place lies out of the settlement or site another stands in; in open country, every other does.
  private static out(campaign: CampaignView, here: string, to: string): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const [there, stood] = [to, here].map(id => Spatial.ancestry(byId, id)
      .find(e => e.space?.kind === 'settlement' || e.space?.kind === 'site')?.id);
    return to !== here && (there === undefined || there !== stood);
  }
}

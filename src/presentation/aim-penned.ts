import { EntityIndex } from 'kyr-lang';
import { AimAnswer, type Aimed } from './aim-answer';
import { AimCare } from './aim-care';
import type { AimCase } from './aim-case';
import { AimGrown } from './aim-grown';
import { CompanyLodging } from './company-lodging';
import { CompanyRecall } from './company-recall';
import { CompanySenses } from './company-senses';
import { Guarded } from './guarded';
import { KnownWays } from './known-ways';
import { Promotion, type Candidate } from './promotion';
import { RegionIds } from '../region-ids';
import type { Screen } from './screen-types';
import { SiteOutsides } from './site-outsides';
import { Stranded } from './stranded';
import { WayPast } from './way-past';

type Campaign = AimCase['campaign'];
// A company told that what is left of a site is beyond it, in a place it knows no way back out of: come down a pipe it
// could not climb, a warrior with a level earned was told "a night under a roof first" for six pages, with no bed, no
// way to one and nothing led, and died there (OR-12833; impatient-presser-v3-8, P45 to P50). What it wants cannot be
// had from here, so that is said and no longer advised, and the least of the dangers ahead is named and led: plain and
// never gold, as the only way on is (AimBarred.guard, OR-411).
export class AimPenned {
  static readonly said = 'You know no way back from here';
  static readonly unrested = 'and there is nowhere here to rest';
  // cands: every row there is, for a way into a fight that asks first is held back from the four (Marks.dreaded).
  static led<T extends Aimed>(campaign: Campaign, screen: Screen, at: T, cands: readonly Candidate[]): T {
    const stands = at.continuance;
    if (stands?.kind !== 'frontier' || !at.stop?.hands || !this.is(campaign, screen, cands)) { return at; }
    const rests = cands.some(x => x.kind === 'rest' || x.kind === 'camp');
    const said = `${this.beyond(campaign, stands.said)} ${this.said}${rests ? '' : `, ${this.unrested}`}.`;
    const least = this.least(campaign, screen, cands);
    if (!least) { return { ...at, continuance: { ...stands, said } }; }
    const others = AimAnswer.plain(at.acts, least.step.choice);
    return { ...at, acts: [Promotion.ledFor(least.step, 'onward'), ...others].slice(0, Promotion.all),
      continuance: { kind: 'led', witness: least.step.choice, need: true,
        said: `${said} The least danger ahead is at ${least.name}.` } };
  }
  // In a site, with no way known out of it, not even one shut or held (which is what stands, and is said).
  private static is(campaign: Campaign, screen: Screen, cands: readonly Candidate[]): boolean {
    const here = screen.place.id, { byId } = EntityIndex.of(campaign.module.entities);
    const site = SiteOutsides.siteOf(byId, here);
    if (!site || WayPast.townly(campaign)(here)) { return false; }
    const { bed, past } = AimCare.bed(campaign, screen, cands.filter(c => !c.held),
      { grave: AimAnswer.grave, cures: false });
    return !bed && !past
      && !KnownWays.way(campaign, here, id => SiteOutsides.siteOf(byId, id) !== site, { barred: true });
  }
  // What was said, less what the company would want first (as it was, where it wants nothing first).
  static beyond(campaign: Campaign, said: string): string {
    const first = AimGrown.first(CompanyLodging.earned(campaign));
    return said.endsWith(first) ? `${said.slice(0, -first.length).replace(/[:;]\s*$/, '')}.` : said;
  }
  // The nearest room not yet seen with nothing in it to ask twice of, else with nothing beyond the company, and by no
  // snare that would fell any of it.
  private static least(campaign: Campaign, screen: Screen, cands: readonly Candidate[]):
    { step: Candidate; name: string } | undefined {
    const here = screen.place.id, recall = CompanyRecall.of(campaign);
    const to = new Map(screen.exits.map(e => [e.id, e.destination.id]));
    for (const shuns of [Guarded.refused, Guarded.over].map(f => f.bind(Guarded, campaign))) {
      const legs = KnownWays.way(campaign, here, id => !recall.been(id) && !RegionIds.wayIn(id) && !shuns(id),
        { able: true })?.legs.map(l => l.to) ?? [];
      const step = legs.slice(0, -1).some(shuns) || Stranded.fells(campaign, [here, ...legs]) ? undefined
        : cands.find(c => c.kind === 'way' && c.does === 'go' && !c.barred && to.get(c.exit ?? '') === legs[0]);
      if (step) { return { step, name: CompanySenses.label(campaign, legs.at(-1)!) }; }
    }
    return undefined;
  }
}

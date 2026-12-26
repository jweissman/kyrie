import { type Entity, EntityIndex, Spatial } from 'kyr-lang';
import { AimAside } from './aim-aside';
import { AimLeading } from './aim-lead';
import { CompanyLodging } from './company-lodging';
import { CompanyRecall } from './company-recall';
import { DangerSense } from './danger-sense';
import type { PlayerRevision } from './player-revision';
import { SiteOutsides } from './site-outsides';
import { SiteRest } from './site-rest';
import { TalkFocus } from './talk-focus';
import { Undertakings } from './undertakings';
import { VisitedPlaces } from './visited-places';
import { Promotion, type Candidate } from './promotion';
import type { Promoted } from './glance-types';
import type { Screen } from './screen-types';
import { Comings, Keepers } from '../process';

// A site the company has emptied, until others come in at first light (OR-10570): a company that cleared the first
// level by its second trip went down three times more the same day, at four coin a trip, to nothing, and was told
// nothing. Where someone waits to come into a level the company has been in (Comings, the rules' own), nothing of the
// site is left for it to go to (SiteRest), and no one it knows of there is one it would fight: said at the way
// in, and in a town where a bed is to be had, which is then led, as at night (Glance's needs.abed). Of what the
// company knows alone: one come in since, unseen, is not known of, and is not told by silence.
// beyond: where those who will come in wait until then.
export interface Emptied { level: Entity; site: string; beyond: string }
export class EmptyBelow {
  static of(now: PlayerRevision): Emptied | undefined {
    return now.reading('empty-below', () => this.read(now));
  }
  private static read({ campaign }: PlayerRevision): Emptied | undefined {
    const byId = EntityIndex.of(campaign.module.entities).byId, party = campaign.playerActor ?? 'party';
    const tried = new Set<string>();
    for (const { from } of Comings.due(campaign)) {
      const level = byId.get(byId.get(from)?.space?.parent ?? ''), site = SiteOutsides.siteOf(byId, from);
      if (!level || !site || tried.has(level.id)) { continue; }
      tried.add(level.id);
      const been = [...VisitedPlaces.of(campaign, party)].filter(id => SiteOutsides.siteOf(byId, id) === site);
      if (been.some(id => Spatial.ancestry(byId, id).some(e => e.id === level.id))
        && !SiteRest.way({ campaign }, been[0]!, site) && !been.some(id => this.taken({ campaign }, id))) {
        return { level, site, beyond: from };
      }
    }
    return undefined;
  }
  // Whether anyone the company knows to stand at a place is one it would fight, as far as it reckons.
  private static taken({ campaign }: Pick<PlayerRevision, 'campaign'>, place: string): boolean {
    return Keepers.bands(campaign, place).some(g => CompanyRecall.where(campaign, g) === place
      && !DangerSense.shuns(campaign, g));
  }
  // In a town, with nothing else on: no aim followed, or one with no step open to it now.
  static home(now: PlayerRevision, screen: Screen): Emptied | undefined {
    if (!screen.path.some(p => p.kind === 'settlement') || screen.path.some(p => p.kind === 'site')) { return undefined; }
    const empty = this.of(now);
    return empty && this.idle(now, screen) ? empty : undefined;
  }
  // What is slept or sat out until then: a bed, whose night reaches first light; or, taken in the morning, when it is
  // eight hours alone (the clock's untilMorning), the day waited out first, where a bed is let (offered: the acts
  // here).
  static until(now: PlayerRevision, screen: Screen, offered: Map<string, string>): 'bed' | 'dusk' | undefined {
    if (!this.home(now, screen)) { return undefined; }
    const here = [...offered.values()].some(k => TalkFocus.lodging.has(k));
    return here && !Comings.slept(now.campaign) ? 'dusk' : 'bed';
  }
  private static idle({ campaign }: PlayerRevision, screen: Screen): boolean {
    const lead = Undertakings.followed(campaign) && AimLeading.at(campaign, screen);
    if (!lead) { return true; }
    const now = AimAside.standing(campaign, screen, lead);
    return !now.help && !!(now.guard ?? now.shut ?? now.far ?? now.spent);
  }
  // In the town, the bed led for it, where one is let here (within the talk with its host) or a way toward one; or the
  // wait for dark, before it. Never before the aim's own step, nor in its place: at the shrine the priest who lets the
  // bed was the one the aim went on by, and her talk, led again for the bed, had lost its gold.
  static led(acts: Promoted[], cands: readonly Candidate[], emptied: boolean): Promoted[] {
    const open = emptied && !acts.some(a => a.continues) ? cands.filter(c => !c.barred && !c.held && c.whys.includes('night')) : [];
    const bed = open.find(c => this.let(c)) ?? open[0];
    if (!bed) { return acts; }
    const led = Promotion.ledFor(CompanyLodging.letting(bed), 'night');
    return [led, ...acts.filter(a => a.choice !== led.choice)].slice(0, Promotion.all);
  }
  private static let(c: Candidate): boolean { return !c.exit && c.kind !== 'travel'; }
  // Said in the town where a bed is let, and at the way into the site; not there where others have come in already,
  // who are seen at the way onto the level by what they leave (data/generation/deep/time.kyrt's sign).
  static said(now: PlayerRevision, screen: Screen, cands: readonly Candidate[]): string[] {
    const empty = this.of(now), here = screen.place.id;
    if (!empty) { return []; }
    if (this.home(now, screen)) {
      return cands.some(c => !c.barred && c.whys.includes('night') && this.let(c)) ? [this.words(empty)] : [];
    }
    const byId = EntityIndex.of(now.campaign.module.entities).byId;
    const inside = SiteOutsides.siteOf(byId, here) === empty.site;
    return screen.exits.some(e => (SiteOutsides.siteOf(byId, e.destination.id) === empty.site) !== inside)
      && !(inside && this.come(now, empty)) ? [this.words(empty)] : [];
  }
  // Whether anyone stands in the level whom the company does not know to be there.
  private static come({ campaign }: PlayerRevision, { level, beyond }: Emptied): boolean {
    return EntityIndex.of(campaign.module.entities).within(level.id)
      .some(room => room.id !== beyond
        && Keepers.bands(campaign, room.id).some(g => CompanyRecall.where(campaign, g) !== room.id));
  }
  static words({ level }: Emptied): string {
    return `No one you could take on is left in ${level.name}. Others will have moved in by first light.`;
  }
}

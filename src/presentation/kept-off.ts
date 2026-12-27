import type { CampaignView } from '../campaign-view';
import { EntityIndex } from 'kyr-lang';
import { AimLeading } from './aim-lead';
import { Guarded } from './guarded';
import { KnownWays } from './known-ways';
import { PlayerRevision } from './player-revision';
import type { Stopped } from './ways-round';

// What keeps the company from a place it knows no way to, where the way on toward it, as it was told of it, sets out
// from where something warned it off (OR-12553). An owlbear in the heather scrub turned s7's cleric back from the track
// to the Swallow, the workings under it: from the upland below, and in the village, the page had said that the way to
// the Foreman's office was not known, and no more, led her to bed each night, and by day nowhere. She knew what was in
// the way as well as anyone. So it is said wherever she stands, as a keeper met is (AimAside.guarded), and the hands
// or the seasoning it wants, or other work, leads (of); and where another way there sets out from somewhere else, that
// way is led to (AimLeading.told), and why is said beside it (round).
export class KeptOff {
  static of(campaign: CampaignView, here: string, steps: Iterable<string>): Stopped | undefined {
    const kept = this.read(campaign, here, [...steps]);
    return kept && !kept.round ? { room: kept.room, keeper: kept.keeper, step: false } : undefined;
  }
  static round(campaign: CampaignView, here: string, steps: readonly string[]): string | undefined {
    const kept = this.read(campaign, here, steps);
    return kept?.round ? `${Guarded.at(campaign, { room: kept.room, here }, kept.keeper)} There is another way to try.`
      : undefined;
  }
  // Of the lead's steps, places: none where a way it knows goes to one of them, or the way toward it is open to it.
  private static read(campaign: CampaignView, here: string, steps: readonly string[]):
    { room: string; keeper: string; round: boolean } | undefined {
    return PlayerRevision.of(campaign).reading(`kept off|${here}|${steps.join()}`, () => {
      const { byId } = EntityIndex.of(campaign.module.entities), to = steps.filter(id => byId.get(id)?.space);
      if (!to.length || !to.every(id => AimLeading.unknown(campaign, here, id))) { return undefined; }
      const room = to.flatMap(id => KnownWays.told(campaign, id)?.from ?? [])[0];
      const keeper = room && Guarded.beyond(campaign, room);
      const round = !!keeper && to.some(id => !!KnownWays.told(campaign, id, this.keeps(campaign)));
      return keeper ? { room, keeper, round } : undefined;
    });
  }
  // Whether the company was warned off a place by what it reckons beyond it, that is there still.
  static keeps(campaign: CampaignView): (place: string) => boolean { return this.keeper.bind(this, campaign); }
  private static keeper(campaign: CampaignView, place: string): boolean { return !!Guarded.beyond(campaign, place); }
}

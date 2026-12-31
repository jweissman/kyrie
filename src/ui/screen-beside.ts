import type { Entity, World } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import type { MemberRow, Screen } from '../presentation/screen-types';
import type { PlayerFrame } from '../presentation/player-frame';
import type { KnownNames } from '../presentation/known-names';
import { ChartModel } from '../presentation/chart-model';
import { Itineraries } from '../presentation/itinerary';
import { Quarters } from '../presentation/quarters';
import { CampaignReading } from '../presentation/campaign-reading';
import { Floors, type FloorsKnown } from '../presentation/floors';
import { KnownWays } from '../presentation/known-ways';
import { Undertakings } from '../presentation/undertakings';
import { PlayerView, type PlayerSnapshot } from '../presentation/player-view';
import { Owed } from '../narrative/owed';
import { TalkWeight } from '../presentation/talk-weight';
import { Deeds } from '../presentation/deeds';
import { BondsShown } from '../presentation/bonds-shown';
import { CompanyRecall } from '../presentation/company-recall';
import { ScreenPurse } from './screen-purse';
import { TownPlan } from './town-plan';
import { WaitingRows } from './waiting-rows';

export interface BesideAt {
  campaign: CampaignView; view: PlayerSnapshot; frame: PlayerFrame; world: World; entities: Map<string, Entity>;
  names: KnownNames; here: string; visited: Set<string>;
  knowledge: (view: PlayerSnapshot, world: World, names: KnownNames) => Screen['knowledge'];
  formations: (campaign: CampaignView) => Screen['formations'];
}
// What a screen draws beside its rows (OR-9567): the purse, what the company knows and has done, its aims, whom it
// owes, what talk weighs, the chart and its journeys, the quarters, and the town's plan. A list of the rows (a
// journey's matching of a step to its row: ChoiceList.explore and pack) reads none of it, and it had been a tenth of an
// adventure's step; ScreenModel.rows leaves it out, each of its parts there a field that throws when read (unbuilt),
// so that a reader of one is told to build the whole screen, never handed a part that was not worked out.
export class ScreenBeside {
  // In the four places a screen has always laid them: what is held and done; formations, aims, debts and the weight
  // of talk; the chart; its journeys and quarters.
  static of(at: BesideAt) {
    const { campaign, view, frame, world, entities, names, here, visited } = at;
    const aims = Undertakings.shown(campaign, view.objectives ?? [], here);
    const charted = ChartModel.kept(world, view.actor, entities, { visited, here });
    return [{ ...WaitingRows.shown(campaign, names), purse: ScreenPurse.of(campaign, view.resources),
      knowledge: at.knowledge(view, world, names),
      ...Deeds.seen(campaign, view), ...BondsShown.shown(campaign),
      ...Floors.shown(campaign.module, { here, visited, present: view.present,
        read: ScreenBeside.floors.bind(ScreenBeside, campaign) }) }, { formations: at.formations(campaign),
      ...aims, ...Undertakings.askedAfter(campaign, aims.aims, o => PlayerView.aim(campaign, o)),
      ...Owed.shown(campaign), ...TalkWeight.shown(campaign, frame) }, charted,
    { ...Itineraries.shown(campaign, entities, charted.region), ...Quarters.shown(world, entities, here) }];
  }
  // What the floors come to are told from, read only where there are any.
  private static floors(campaign: CampaignView): ReturnType<FloorsKnown['read']> {
    return { ...CampaignReading.floors(campaign), ways: KnownWays.every(campaign), recall: CompanyRecall.of(campaign) };
  }
  // The town's plan, of the screen as it is laid (TownPlan reads its place, its ways and what is around it).
  static plan(screen: Screen, at: Pick<BesideAt, 'campaign' | 'entities' | 'world' | 'visited'>): Pick<Screen, 'plan'> {
    return TownPlan.of(screen, at.entities, at.world, { visited: at.visited, recall: CompanyRecall.of(at.campaign) });
  }
  static readonly keys: readonly (keyof Screen)[] = ['purse', 'waiting', 'knowledge', 'formations', 'done', 'deeds', 'bonds',
    'objectives', 'aims', 'askedAfter', 'leads', 'paying', 'weighty', 'sought', 'leading', 'region', 'destinations', 'roads', 'around',
    'overland', 'quarters', 'plan', 'chart', 'mapped', 'floors'];
  // A screen of its rows alone, each part beside them a field that throws when read, a copy of it (spread) included.
  static unbuilt(screen: Screen): Screen {
    const fields = Object.fromEntries(ScreenBeside.keys.map(k => [k, { enumerable: true, get: ScreenBeside.thrown }]));
    return Object.defineProperties(screen, fields);
  }
  // A member of a screen of its rows alone (OR-9570), their sheet, abilities and overlays fields that throw when read:
  // a list of the rows reads only what each can be told to do (ChoiceList.pack's tending, explore's preparing).
  static readonly sheets: readonly (keyof MemberRow)[] = ['abilities', 'overlays', 'sheet', 'development', 'made'];
  static sheeted<T extends object>(member: T): T & Pick<MemberRow, 'abilities' | 'overlays'> {
    const fields = Object.fromEntries(ScreenBeside.sheets.map(k => [k, { enumerable: true, get: this.thrown }]));
    return Object.defineProperties(member, fields) as T & Pick<MemberRow, 'abilities' | 'overlays'>;
  }
  static thrown(): never { throw Object.assign(new Error('A part of the screen beside its rows was read of a screen '
    + 'of its rows alone (ScreenModel.rows, OR-9567): build the whole screen'), { name: 'Unbuilt' }); }
}

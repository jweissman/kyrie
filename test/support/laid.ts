import { PlanChecks, PlanWalked, StructurePlan, StructureWalked, type Structure } from 'kyr-cartographer';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { DrawnWorld } from '../../src/composition/drawn-world';
import { ObservationText } from 'kyr-lang';
import { ChartModel } from '../../src/presentation/chart-model';
import { FloorSheets } from '../../src/presentation/floor-sheet';
import { ScreenViews } from '../../src/presentation/screen-views';
import { Itineraries } from '../../src/presentation/itinerary';
import { PlaySession } from '../../src/session/play-session';
import { LaidRecords, type Laying } from '../../src/topology/laid-records';
import { ScreenModel } from '../../src/ui/screen-model';
import { WorldDrawings } from '../../src/world/world-drawings';
import { GeneratedWorld } from './generated';

// A building that a country lays for itself, come to and gone through (test/abbey-laid.test.ts).
export class Laid {
  static readonly source = NodeBundleSource.shared;
  private static readonly lands = { abbey: 'forest', academy: 'mountain', castle: 'marsh' };
  static async start(seed: string, kind: 'abbey' | 'academy' | 'castle'): Promise<{ s: PlaySession; site: string }> {
    const drawn = { party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }], origin: 'wanderer',
      terrain: this.lands[kind], standing: [`great-${kind}`], lazy: true as const };
    const s = await DrawnWorld.start(seed, drawn, this.source);
    const { placements } = await WorldDrawings.of(seed, this.source, DrawnWorld.options(drawn));
    return { s, site: placements.find(p => p.scenario === `great-${kind}`)!.bindings[kind]! };
  }
  // Come to by the last of the roads to it: how far off it lies is no matter here.
  static async come(s: PlaySession, site: string): Promise<void> {
    GeneratedWorld.put(s, GeneratedWorld.path(s, site).at(-2)![1].replace('region__', ''));
    await GeneratedWorld.travel(s, site);
  }
  static at({ campaign }: PlaySession): string { return campaign.world.one('at', 'party')!; }
  static wrong(record: Structure): string[] {
    return [...StructureWalked.wrong(record), ...[...new Set(record.rooms.map(r => r.floor ?? 0))].flatMap(floor => {
      const plan = StructurePlan.of(record, { floor });
      return [...PlanChecks.wrong(plan), ...PlanWalked.wrong(plan)];
    })];
  }
  static records(s: PlaySession): Structure[] { return Object.values(s.campaign.module.laid ?? {}) as Structure[]; }
  // The rooms gone through to one from another, by the record's own ways, and none that is hidden.
  static through({ ways }: Structure, from: string, to: string): string[] {
    const by = new Map([[from, [] as string[]]]);
    for (const [room, before] of by) {
      for (const w of ways) {
        const next = w.state ? undefined : w.a === room ? w.b : w.b === room ? w.a : undefined;
        if (next && !by.has(next)) { by.set(next, [...before, next]); }
      }
    }
    return by.get(to)!;
  }
  // The country's own map, as the page has it from within: the marks upon it, and the hex that the company is at.
  static country({ campaign }: PlaySession) { return ScreenModel.build(campaign).region!.land!; }
  static how(kind: string): Promise<string> { return this.file(`data/structures/laid/${kind}.json`); }
  static file(path: string): Promise<string> { return Laid.source.read(Laid.source.resolve(path)); }
  static by(text: string, key: string): Promise<Structure> {
    return LaidRecords.of(JSON.parse(text) as Laying, key, path => this.file(path));
  }
  static sheet({ campaign }: PlaySession) {
    const { world, module } = campaign, model = new ChartModel(world, 'party', ObservationText.presented(world));
    return FloorSheets.of(module, this.screen({ campaign }).chart, id => model.floor(id));
  }
  // The page's own, with the plan of where they are.
  static screen({ campaign }: Pick<PlaySession, 'campaign'>) {
    return ScreenViews.paged(campaign, Itineraries.charted(campaign, ScreenModel.build(campaign)));
  }
}

import { expect } from 'bun:test';
import { ObservationText } from 'kyr-lang';
import { ChartModel } from '../../src/presentation/chart-model';
import { FloorSheets } from '../../src/presentation/floor-sheet';
import { ScreenViews } from '../../src/presentation/screen-views';
import { Structures } from '../../src/topology/structures';
import { Tiny } from './tiny';

// A story whose building is kept as a record (OR-13978), with a way to it, a green, and somebody there to tell.
export class StoryBuilding {
  static start(story: string): Promise<Tiny> {
    return Tiny.start(`Place wild "the wild" is wilderness.
  Place edge "the edge of the wild" is room within wild outdoors.
  Place village "the village" is settlement.
  Place green "the green" is room within village outdoors.
  Passage lane "the lane" is path between green and edge taking 10 minutes.
  Person nell "Nell" at green { Role "an innkeeper". Peaceable. }
  Stage story "the story" of ${story} at edge { land bound to wild. outside bound to edge. near bound to nell. }
  Company party "You" of 1 at edge.`, { seed: 'tide', horizon: ['inhabitants', 'bonds', 'belongings', 'probing', 'services', 'needs'] });
  }
  // Which of its rooms can be gone to from here, and the ways of the map that bar whoever would go, by the record's
  // own words for them.
  static ways(t: Tiny): { to: string[]; barred: string[] } {
    const { module, world } = t.campaign, chart = ScreenViews.paged(t.campaign, t.screen).chart!;
    const at = Structures.at(module, t.where()!)!, word = new Map([...at.ways].map(([own, id]) => [id, own]));
    const model = new ChartModel(world, 'party', ObservationText.presented(world));
    expect(FloorSheets.of(module, chart, id => model.floor(id))).toBeDefined();
    return { to: at.record.rooms.filter(r => t.journey.offers(`To ${r.name}`)).map(r => r.id).sort(),
      barred: chart.edges.filter(e => e.status === 'blocked').map(e => word.get(e.id)!).sort() };
  }
}

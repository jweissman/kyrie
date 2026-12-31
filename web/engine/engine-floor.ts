import { ObservationText } from 'kyr-lang';
import type { Frame } from '../../src/creation/protocol';
import { ChartModel } from '../../src/presentation/chart-model';
import { FloorFinds } from '../../src/presentation/floor-finds';
import { FloorSheets, type FloorSheet } from '../../src/presentation/floor-sheet';
import { PlayCensus } from '../../src/presentation/play-census';
import type { Hosted } from './engine-between';

// The floor the company is on under the ground, laid out flat as it knows it, where the page opens the map there
// (Request floor): never in a frame, which every page would have paid for. The whole floor is laid out once for the
// world as it stands (FloorSheets), about as long as a frame takes; every other sheet of it is that with less left out.
export class EngineFloor {
  constructor(private readonly host: () => Omit<Hosted, 'frame'>) {}
  async now(frame?: Frame): Promise<FloorSheet | null> {
    for (let act = this.host().acting; act; act = this.host().acting) { await act; }
    const { session } = this.host(), actor = session?.campaign.playerActor;
    if (!session || !frame || !actor) { return null; }
    try { return session.spend('background', () => EngineFloor.sheet(session.campaign, actor, frame)); }
    catch (error) { PlayCensus.counted(error, 'floor'); return null; }
  }
  private static sheet({ world, module }: NonNullable<Hosted['session']>['campaign'], actor: string, frame: Frame): FloorSheet | null {
    const model = new ChartModel(world, actor, ObservationText.presented(world));
    return FloorSheets.of(module, frame.screen.chart, id => model.floor(id),
      FloorFinds.of(world, frame.screen)) ?? null;
  }
}

import { EntityIndex, ModuleWriter } from 'kyr-lang';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { Journey } from '../../src/session/journey';
import { PlaySession } from '../../src/session/play-session';
import { ReferenceSettlement } from '../../src/world/reference-settlement';
import { RegionElements } from '../../src/world/region-elements';
import { WorldAssembler } from '../../src/world/world-assembler';

// The stately home in a generated country (OR-13978, DR-665): off the edge of the first town's wild, by a track of its
// own, as whatever else the land has near the town is come to; heard of there, or seen from there after dark by a
// company that has been below. It is no part of the world till its gates are come to.
export class Park {
  static async start(): Promise<{ s: PlaySession; t: Journey; town: string; keeper: string }> {
    const w = await WorldAssembler.assemble('lake0', NodeBundleSource.shared, { origin: 'wanderer' });
    const { region } = w.report;
    const s = await PlaySession.start(w.path, 'lake0', w.source);
    const keeper = RegionElements.of(region).find(e => e.root === 'parkgate' && e.home?.story)!;
    return { s, t: Journey.of(s, true), town: ReferenceSettlement.of(region)!.id, keeper: keeper.id };
  }
  static knows(s: PlaySession, fact: string): boolean {
    return s.campaign.world.test(ModuleWriter.call('knows', s.campaign.playerActor!, `region__${fact}`));
  }
  static below(s: PlaySession, town: string): void {
    const c = s.campaign;
    c.commitWorld(c.world.apply([{ kind: 'set', call: ModuleWriter.call(`region__${town}_deepest`, 'party'),
      value: ModuleWriter.number(1) }]));
    c.refreshProjection();
  }
  static name(s: PlaySession, id: string): string {
    return EntityIndex.of(s.campaign.module.entities).byId.get(`region__${id}`)!.name;
  }
}

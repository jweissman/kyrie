import type { Objective } from 'kyr-lang';
import { ContestedOpening } from '../campaign/contested-opening';
import { InstalledBy } from '../installed-by';
import { Process } from './process';
import { ProcessMemo } from './process-memo';
import { ProcessRecords } from './process-records';
import type { ProcessSource, ProcessView } from './process-view';

// The one door to a campaign's processes (OR-10374): the aims its company holds, any aim by its declaration or its id,
// and the situations its modules declare, each as it stands.
export class Processes {
  static of(campaign: ProcessSource, aim: Objective): ProcessView { return new Process(campaign, aim); }
  static find(campaign: ProcessSource, id: string): ProcessView | undefined {
    const aim = campaign.module.objectives?.find(o => o.id === id);
    return aim ? this.of(campaign, aim) : this.situations(campaign).find(s => s.id === id);
  }
  // The aims held: those whose condition holds. In a contested opening only its own, its drama (ContestedOpening): the
  // origin's errand waits for the town.
  // Worked out once for a world and its aims (asked some thirty times a turn on the golden walk, by the screen, the
  // glance and the talk alike). What it read (each aim's condition) noted again wherever it is used again (WorldMemo):
  // a journey's part kept by the aims held had read none of them.
  static held(campaign: ProcessSource): ProcessView[] { return this.aims(campaign).map(o => this.of(campaign, o)); }
  private static aims(campaign: ProcessSource): readonly Objective[] {
    return ProcessMemo.once(campaign, 'held', () => {
      const own = ContestedOpening.installed(campaign)?.id;
      return (campaign.module.objectives ?? []).filter(o => (!own || InstalledBy.of(o) === own)
        && campaign.world.test(o.when));
    });
  }
  static situations(campaign: ProcessSource): ProcessView[] {
    return (campaign.module.semantic ?? []).filter(r => r.kind === 'situation')
      .map(r => new Process(campaign, ProcessRecords.aim(campaign, r), r));
  }
}

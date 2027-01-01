import { ArenaLeads } from '../arena-leads';
import type { Asked, Run, Runs } from '../arena-run';
import type { Arena } from '../arena-types';
import { HallPage } from './hall-page';
import { HallRoom, type Room } from './hall-room';
import { HallRules } from './hall-rules';
import type { HallStage } from './hall-stage';

// The run as the arenas' page has it (DR-730, OR-14349): begun in the cellars on the page's own stage, by whoever goes
// down there, and ended as they come up. Its rules are read and its first foes drawn while they are still above.
export class HallBelow implements Runs {
  readonly within = 'under-the-hall';
  readonly by = 'up';
  private made?: { room: Room; rules: HallRules } | undefined;
  warms(arena: Arena): void {
    if (this.made) { return; }
    const room = HallRoom.of(arena);
    this.made = { room, rules: new HallRules(new Worker('hall/hall-rules.js'), HallRules.key(), HallRoom.floor(room)) };
  }
  // For no longer than this is anything waited for that is not there yet, in milliseconds.
  private static readonly most = 4000;
  async begins(stage: HallStage, { arena, way, near, leaves }: Asked): Promise<Run> {
    this.warms(arena);
    const { room, rules } = this.made!, leads = new ArenaLeads({ ...arena,
      spawns: arena.spawns?.filter(w => w.id === way) ?? [] }, () => true);
    this.made = undefined;
    leads.from(way);
    const page = new HallPage(stage, { rules, room, leaves, near, leads });
    // For whoever measures the run or plays it by script, as on its own page.
    Object.assign(window, { kyrieHall: page });
    await Promise.race([page.ready, new Promise(done => { setTimeout(done, HallBelow.most); })]);
    return page;
  }
}

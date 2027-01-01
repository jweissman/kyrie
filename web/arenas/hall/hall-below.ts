import { ArenaLeads } from '../arena-leads';
import type { Asked, Run, Runs } from '../arena-run';
import type { Arena } from '../arena-types';
import { HallPage } from './hall-page';
import { HallRoom, type Room } from './hall-room';
import { HallRules } from './hall-rules';
import type { HallStage } from './hall-stage';

// The run as the arenas' page has it (DR-730, OR-14349): begun in the undercroft on the page's own stage, by whoever
// goes down there, and ended as they come up. Its rules are read and its first foes drawn while they are still above.
export class HallBelow implements Runs {
  readonly within = 'the-undercroft';
  readonly by = 'up';
  private made?: { room: Room; rules: HallRules } | undefined;
  warms(arena: Arena, of: string): void {
    const calling = HallRules.as(of), { made } = this;
    if (made?.rules.calling === calling) { return; }
    made?.rules.ends();
    const room = HallRoom.of(arena);
    this.made = { room, rules: new HallRules(HallRules.worker(), HallRules.key(), HallRoom.floor(room), calling) };
  }
  // For no longer than this is anything waited for that is not there yet, in milliseconds.
  private static readonly most = 4000;
  async begins(stage: HallStage, { arena, way, near, of, leaves }: Asked): Promise<Run> {
    this.warms(arena, of);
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

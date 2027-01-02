import { ArenaLeads } from '../arena-leads';
import type { Asked, Lending, Run, Runs } from '../arena-run';
import type { Arena } from '../arena-types';
import { HallTiles } from './hall-floor';
import { HallPage, type Floored } from './hall-page';
import { HallRoom, type Room } from './hall-room';
import { HallRules } from './hall-rules';
import type { HallStage } from './hall-stage';

// The run as the arenas' page has it (DR-730, OR-14349): begun in the undercroft on the page's own stage, by whoever
// goes down there, and ended as they come up. Its rules are read and its first foes drawn while they are still above.
export class HallBelow implements Runs {
  readonly within = 'the-undercroft';
  readonly by = 'up';
  private made?: { room: Room; rules: HallRules } | undefined;
  private floor?: Floored | undefined;
  warms(arena: Arena, of: string, by?: Lending): void {
    const calling = HallRules.as(of), { made } = this;
    if (made?.rules.calling !== calling) {
      made?.rules.ends();
      const room = made?.room ?? HallRoom.of(arena);
      this.made = { room, rules: new HallRules(HallRules.worker(), HallRules.key(), HallRoom.floor(room), calling) };
    }
    if (by?.painter.ahead) { this.floors(arena, by); }
  }
  // The floor and all that the card needs for it, for whoever would draw it now. Its spells are not made here: a card
  // stands a third of a second over some of them, and they are walking.
  private floors(arena: Arena, { painter, lens, dots }: Lending): void {
    if (this.floor?.by === painter.name) { return; }
    this.floor?.floor.drop?.();
    const floor = HallTiles.of({ arena }, lens, painter, false);
    this.floor = { by: painter.name, floor };
    void Promise.all([floor.ready?.(),
      painter.ahead?.({ arena, canvas: dots, waited: true }, HallBelow.soon, () => true)])
      .catch((e: unknown) => { console.error('The floor of the run was not made ahead', e); });
  }
  private static async soon(this: void): Promise<void> { await new Promise(done => { requestAnimationFrame(done); }); }
  // For no longer than this is anything waited for that is not there yet, in milliseconds.
  private static readonly most = 4000;
  async begins(stage: HallStage, { arena, way, near, of, leaves }: Asked): Promise<Run> {
    this.warms(arena, of);
    const { made, floor } = this, { room, rules } = made!, leads = new ArenaLeads({ ...arena,
      spawns: arena.spawns?.filter(w => w.id === way) ?? [] }, () => true);
    [this.made, this.floor] = [undefined, undefined];
    leads.from(way);
    const page = new HallPage(stage, { rules, room, leaves, near, leads, floor });
    // For whoever measures the run or plays it by script, as on its own page.
    Object.assign(window, { kyrieHall: page });
    // Whatever spell was not made behind the title is made now, in the dark of the stair, which is longer once by it.
    const { painters: { now: painter }, page: { dots } } = stage;
    const spells = painter.ahead?.({ arena, canvas: dots, fought: true }, HallBelow.soon, () => true)
      .catch((e: unknown) => { console.error('The spells were not made ahead', e); });
    await Promise.race([Promise.all([page.ready, spells]),
      new Promise(done => { setTimeout(done, HallBelow.most); })]);
    page.begun = true;
    return page;
  }
}

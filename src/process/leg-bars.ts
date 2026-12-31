import { EntityIndex, type Operator, type World } from 'kyr-lang';
import { Ways } from './ways';

// A way gone by, as a journey has it; and a row on offer, by the act it does.
interface Leg { passage: string; way: string; from: string; to: string }
interface Row { choice: { id: string }; action: Pick<Operator, 'schema' | 'bindings'> }

// Why a leg of a journey cannot be gone now (OR-13928): the one test, made by a journey as it comes to each of its legs
// (Travel), and by every list of journeys of the first of theirs (Departures).
export class LegBars {
  // The rows a leg is judged by, all that it asks of what is on offer.
  static readonly rows: ReadonlySet<string> = new Set(['go', 'lie_still']);
  // By the rows on offer where the leg sets out, in the words of what stands in the way (the river in spate, a rope
  // wanted, a watcher); none where it can be gone.
  static of(world: World, actor: string, leg: Leg, rows: readonly Row[]): string | undefined {
    // A company held where it lies (asleep, stunned) goes nowhere until it can: the map had set out from beside a
    // trap and come back to where the company lay, saying that the way would not let it by (the owner, 11 November).
    if (rows.some(r => r.choice.id === 'lie_still')) { return 'You cannot move until what holds you passes'; }
    if (!rows.some(({ action }) => action.schema === 'go' && action.bindings?.way === leg.passage
      && action.bindings.destination === leg.to)) { return this.shut(world, actor, leg); }
    // A way that goes one way only is the player's to take, asked about, not the journey's (PT-17).
    if (Ways.single(world, leg)) { return `There is no coming back by ${leg.way}`; }
    // So is a way whose mouth shows that something lies in wait in there, as the page marks it (Ways.lurking):
    // the careful walks had died on a deep site's second level by a journey walked past the sign into an ambush
    // (SI-01). The ambush is kept: the way taken by hand still leads into it.
    return Ways.lurking(world, actor, leg.from, leg.to) ? `Something lies in wait beyond ${leg.way}` : undefined;
  }
  // What stands in a way. Before, a ford in spate was said only to "not let you by" (mere, in a newcomer's night).
  private static shut(world: World, actor: string, leg: Leg): string {
    const way = new Ways(world, actor, EntityIndex.of(world.module.entities).byId).ways(leg.from)
      .find(w => w.passage === leg.passage && w.to === leg.to);
    return way?.reason ? way.reason.replace(/\.$/, '') : `${leg.way} will not let you by from here`;
  }
}

import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { PlanWalked, StructureWalked, type Structure } from 'kyr-cartographer';
import { ObservationText } from 'kyr-lang';
import { ChartModel } from '../src/presentation/chart-model';
import { FloorSheets } from '../src/presentation/floor-sheet';
import { ScreenViews } from '../src/presentation/screen-views';
import { StructurePlans } from '../src/topology/structure-plans';
import { Structures } from '../src/topology/structures';
import { Tiny } from './support/tiny';

// What happens to a way is seen in the drawing and in the going alike (OR-13876, DR-668): one life on one floor under
// the ground, with a bridge that is cut and mended, a door that is locked and unlocked, and a crawl that nobody knows
// of till it is looked for. At each step, what the plan has between the room they stand in and the next is asked of the
// plan, and the next room of the page.
class Under {
  static start(): Promise<Tiny> {
    return Tiny.start(`Place deep "the deep" is site.
  Place level "the first floor" is level within deep.
  Place hall "the hall" is room within level underground.
  Place shelf "the shelf" is room within level underground.
  Place vault "the vault" is room within level underground.
  Place cell "the cell" is room within level underground.
  Passage bridge "the rope bridge" is passage between hall and shelf.
  Passage vault_door "the vault door" is door between hall and vault.
  Passage crawl "the crawl" is crawl between vault and shelf hidden until crawl_found.
  Passage arch "the arch" is arch between shelf and cell.
  Discovery crawl_found "A crawl goes from the vault to the shelf." { Found by searching vault "Behind the shelves there is a hole.". }
  Thing ropes "the rope bridge" on bridge {
    State sound "The bridge hangs by two ropes.".
    State fallen blocking "The bridge hangs down the far wall.".
  }
  Thing lock "the vault door" on vault_door { State locked blocking "The vault door is locked.". State open "The vault door stands open.". }
  Action cut "Cut the ropes" at hall { Requires state(ropes, sound). On success { Retract state(ropes, sound). Assert state(ropes, fallen). }
    Result "The bridge falls away.". }
  Action mend "Tie the bridge up again" at hall { Requires state(ropes, fallen). On success { Retract state(ropes, fallen). Assert state(ropes, sound). }
    Result "It will bear.". }
  Action turn "Unlock the vault door" at hall { Requires state(lock, locked). On success { Retract state(lock, locked). Assert state(lock, open). }
    Result "The key turns.". }
  Action bolt "Lock the vault door" at hall { Requires state(lock, open). On success { Retract state(lock, open). Assert state(lock, locked). }
    Result "The key turns back.". }
  Company party "You" of 1 at hall.`, { seed: 'under', horizon: ['probing'] });
  }
  // The rooms that the drawing has a way to from here, and those the page has; the first asked of what is painted.
  static ways(t: Tiny): { drawn: string[]; gone: string[] } {
    const { world, module } = t.campaign, model = new ChartModel(world, 'party', ObservationText.presented(world));
    const { chart } = ScreenViews.paged(t.campaign, t.screen);
    const { plan, here, names } = FloorSheets.of(module, chart, id => model.floor(id))!;
    expect(PlanWalked.wrong(plan)).toEqual([]);
    // One that was hidden is drawn as it was hidden; whoever has it on their plan has found it.
    const shut = new Set(plan.doors.filter(d => d.shut && d.shut !== 'hidden').map(d => d.way));
    const drawn = plan.ways.filter(w => !w.stopped && !shut.has(w.id) && [w.a, w.b].includes(here))
      .map(w => names[w.a === here ? w.b : w.a]!);
    return { drawn: drawn.sort(), gone: module.entities.filter(e => e.space?.kind === 'room' && e.id !== here
      && t.journey.takes(`To ${e.name}`)).map(e => e.name).sort() };
  }
  static async after(t: Tiny, ...steps: string[]): Promise<string[]> {
    await t.play(...steps);
    const { drawn, gone } = this.ways(t);
    expect([steps, drawn]).toEqual([steps, gone]);
    return drawn;
  }
}
describe('a way that something happens to', () => {
  it('is shut and open in the drawing as it is in the going, whether it falls, is locked, or is found', async () => {
    const t = await Under.start();
    expect(await Under.after(t, 'To the shelf')).toEqual(['the cell', 'the hall']);
    expect(await Under.after(t, 'To the hall')).toEqual(['the shelf']);
    expect(await Under.after(t, 'Unlock the vault door')).toEqual(['the shelf', 'the vault']);
    expect(await Under.after(t, 'Cut the ropes')).toEqual(['the vault']);
    expect(await Under.after(t, 'Lock the vault door')).toEqual([]);
    expect(await Under.after(t, 'Unlock the vault door', 'To the vault')).toEqual(['the hall']);
    // Found, it is a way round to where the bridge went; and from there the bridge is down too.
    expect(await Under.after(t, 'Search here')).toEqual(['the hall', 'the shelf']);
    expect(await Under.after(t, 'To the shelf')).toEqual(['the cell', 'the vault']);
    expect(await Under.after(t, 'To the vault', 'To the hall', 'Tie the bridge up again')).toEqual(['the shelf', 'the vault']);
  });
});
describe('every building kept as a record', () => {
  const files = readdirSync('data/structures').filter(f => f.endsWith('.json')).sort();
  it('is one the setting has, and is let in only where its plan is true', () => {
    expect(Structures.all().map(s => `${s.id}.json`).sort()).toEqual(files);
    for (const file of files) {
      const record = JSON.parse(readFileSync(`data/structures/${file}`, 'utf8')) as Structure;
      expect([file, StructureWalked.wrong(record)]).toEqual([file, []]);
      const same = (all: readonly { id: string }[]) => new Map(all.map(({ id }) => [id, id]));
      for (const floor of new Set(record.rooms.map(r => r.floor ?? 0))) {
        const plan = StructurePlans.of({ record, rooms: same(record.rooms), ways: same(record.ways) }, floor);
        expect([file, floor, PlanWalked.wrong(plan)]).toEqual([file, floor, []]);
      }
    }
  });
});

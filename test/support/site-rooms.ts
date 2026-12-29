import { EntityIndex, ModuleWriter, type Change } from 'kyr-lang';
import type { Frame } from '../../src/creation/protocol';
import { MenuTree } from '../../src/frame/menu-tree';
import type { PlaceAsked } from '../../src/frame/place-question';
import { Keepers } from '../../src/process';
import { Attending } from '../../src/presentation/attending';
import type { Choice } from '../../src/presentation/choice-list';
import { SiteOutsides } from '../../src/presentation/site-outsides';
import { FirstHour } from './first-hour';
import { Presser } from './presser';
import { WaysShown } from './ways-shown';

// A room as its pages stand, nobody in it left to fight: its own pages, and every row that can be come to from them by
// what they ask and turn to.
interface Room { at: string; frame: Frame; leaves: PlaceAsked[]; reached: Choice[] }

// The rooms of the site a life of the village goes down into (OR-13261), its company set down in each by daylight's
// order of them, a light lit; and what their pages have that they should not, each said by where it stands.
export class SiteRooms {
  private constructor(readonly rooms: readonly Room[]) {}
  static async of(seed: string, calling: string): Promise<SiteRooms> {
    const { s } = await FirstHour.made(calling, undefined, seed), g = new Presser(s).glanced, rooms: Room[] = [];
    const { module } = s.campaign, party = s.campaign.playerActor!, { byId } = EntityIndex.of(module.entities);
    const under = module.entities.filter(e => e.space?.kind === 'room' && /_ud_/.test(e.id)
      && SiteOutsides.siteOf(byId, e.id) && !/_(beyond|hoard)$/.test(e.id)).map(e => e.id);
    for (const room of under) {
      const { world } = s.campaign, foes = Keepers.bands(s.campaign, room);
      const left = [[party, world.one('at', party)!], ...foes.map(f => [f, room])] as const;
      const moved: Change[] = [...left.map(([who, at]) => ({ kind: 'retract' as const,
        call: ModuleWriter.call('at', who, at) })), { kind: 'assert', call: ModuleWriter.call('at', party, room) }];
      s.campaign.commitWorld(world.apply(moved));
      g.look();
      const light = rooms.length ? undefined : s.campaign.offered().find(o => o.schema === 'light_item');
      if (light) { await g.perform(light.id); }
      rooms.push(this.room(g));
    }
    return new SiteRooms(rooms);
  }
  private static room({ screen, leaf }: Presser['glanced']): Room {
    const frame = MenuTree.framed({ entries: [], screen, leaf } as unknown as Frame);
    const page = (n: number) => MenuTree.question(frame, { kind: 'place', page: n }).place!, { own, of } = page(0).page;
    const all = Array.from({ length: of }, (_, n) => page(n));
    return { at: screen.place.id, frame, leaves: all.slice(0, own ?? of), reached: this.from(frame, all) };
  }
  // The rows of these pages and of whatever they ask for, page by page.
  private static from(frame: Frame, pages: PlaceAsked[], been = new Set<string>()): Choice[] {
    return pages.flatMap(p => p.rows).flatMap(r => {
      const asks = /^focus:ask:(.+)$/.exec(r.command ?? '')?.[1];
      if (!asks || been.has(asks)) { return [r]; }
      been.add(asks);
      const at = (page: number) => MenuTree.question(frame, { kind: 'place', asking: asks, page }).place;
      const asked = Array.from({ length: (at(0)?.page.of ?? 1) - 1 }, (_, n) => at(n)!);
      return [r, ...this.from(frame, asked, been)];
    });
  }
  private wrong(of: (r: Room) => string[]): string[] {
    return this.rooms.flatMap(r => of(r).map(x => `${r.at}: ${x}`));
  }
  // A room of more than two pages, or a page of more than four rows, its turn on counted.
  long(): string[] {
    return this.wrong(r => [...r.leaves.length > 2 ? [`${r.leaves.length} pages`] : [],
      ...r.leaves.filter(p => p.rows.length + p.controls.length > 4).map(p => `more than four rows on page ${p.page.at}`)]);
  }
  // A row of the room that puts something carried in a box.
  puts(): string[] {
    return this.wrong(r => r.leaves.flatMap(p => p.rows).filter(c => c.does === 'put_in').map(c => c.label));
  }
  // A way on that the first page neither has nor names, or an act done to a thing here that no page comes to.
  lost(): string[] {
    return this.wrong(({ frame, reached }) => {
      const has = new Set(reached.flatMap(c => [c.id, c.command ?? ''])), spent = new Set(frame.leaf.glance?.spent ?? []);
      const { subjects } = frame.question!.resting!.scene;
      return [...WaysShown.lost(frame), ...Attending.all(subjects.flatMap(x => x.choices))
        .filter(c => !!c.command && !c.children?.length && !c.disabled && !spent.has(c.id) && !spent.has(c.command))
        .filter(c => !has.has(c.command!)).map(c => c.label)];
    });
  }
}

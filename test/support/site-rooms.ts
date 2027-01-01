import { EntityIndex, ModuleWriter, type Change } from 'kyr-lang';
import type { Frame } from '../../src/creation/protocol';
import { HeroPage } from '../../src/frame/hero-page';
import { MenuTree } from '../../src/frame/menu-tree';
import type { PlaceAsked } from '../../src/frame/place-question';
import { Keepers } from '../../src/process';
import { Attending } from '../../src/presentation/attending';
import type { Choice } from '../../src/presentation/choice-list';
import { SiteOutsides } from '../../src/presentation/site-outsides';
import { AskedRows } from './asked-rows';
import { Village } from '../../src/world/village';
import { FirstHour } from './first-hour';
import { Presser } from './presser';
import { WaysShown } from './ways-shown';

// A room as its pages stand, nobody in it left to fight: its own pages, and every row that can be come to from them by
// what they ask and turn to.
interface Room { at: string; frame: Frame; leaves: PlaceAsked[]; reached: Choice[] }

type Life = Awaited<ReturnType<typeof FirstHour.made>>['s'];
// The rooms of the site a life of the village goes down into (OR-13261), its company set down in each by daylight's
// order of them, a light lit; and what their pages have that they should not, each said by where it stands.
export class SiteRooms {
  private constructor(readonly rooms: readonly Room[], readonly company: number) {}
  // hired: how many are taken on first, for nothing, at the places of the village where they stand.
  static async of(seed: string, calling: string, hired = 0): Promise<SiteRooms> {
    const { s } = await FirstHour.made(calling, undefined, seed), g = new Presser(s).glanced, rooms: Room[] = [];
    const { module } = s.campaign, { byId } = EntityIndex.of(module.entities);
    for (const place of hired ? Village.places : []) {
      this.stand(s, g, `region__s1_${place}`);
      const act = s.campaign.partyIds.length <= hired && s.campaign.offered().find(o => o.schema === 'recruit');
      if (act) { await g.perform(act.id); }
    }
    const under = module.entities.filter(e => e.space?.kind === 'room' && /_ud_/.test(e.id)
      && SiteOutsides.siteOf(byId, e.id) && !/_(beyond|hoard)$/.test(e.id)).map(e => e.id);
    for (const room of under) {
      this.stand(s, g, room);
      const light = rooms.length ? undefined : s.campaign.offered().find(o => o.schema === 'light_item');
      if (light) { await g.perform(light.id); }
      rooms.push(this.room(g));
    }
    return new SiteRooms(rooms, s.campaign.partyIds.length);
  }
  // The company set down there, whoever it would have to fight gone.
  private static stand(s: Life, g: Presser['glanced'], place: string): void {
    const { world } = s.campaign, party = s.campaign.playerActor!, foes = Keepers.bands(s.campaign, place);
    const left = [[party, world.one('at', party)!], ...foes.map(f => [f, place])] as const;
    const moved: Change[] = [...left.map(([who, at]) => ({ kind: 'retract' as const,
      call: ModuleWriter.call('at', who, at) })), { kind: 'assert', call: ModuleWriter.call('at', party, place) }];
    s.campaign.commitWorld(world.apply(moved));
    g.look();
  }
  private static room({ screen, leaf }: Presser['glanced']): Room {
    const frame = MenuTree.framed({ entries: [], screen, leaf } as unknown as Frame);
    const page = (n: number) => MenuTree.question(frame, { kind: 'place', page: n }).place!, { own, of } = page(0).page;
    const all = Array.from({ length: of }, (_, n) => page(n));
    return { at: screen.place.id, frame, leaves: all.slice(0, own ?? of),
      reached: this.paged(frame, AskedRows.all(frame, all.flatMap(p => p.rows))) };
  }
  // And what is on the own page of each who has come along, which their row opens: told to wait there, or parted with
  // (OR-14249).
  private static paged({ screen }: Frame, rows: Choice[], seen = new Set<string>()): Choice[] {
    return rows.flatMap(c => {
      const [, member, page] = /^view:hero:([^#]+)(?:#(.+))?$/.exec(c.command ?? '') ?? [];
      if (!member || seen.has(c.command!)) { return [c]; }
      seen.add(c.command!);
      return [c, ...this.paged({ screen } as Frame, HeroPage.of(screen, member, page)?.rows ?? [], seen)];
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
  // A prize past the first page, where that page has none.
  prizes(): string[] {
    return this.wrong(({ leaves: [first, ...rest] }) => {
      const prized = (p: PlaceAsked) => p.rows.filter(c => c.tone !== 'way' && (p.marks[c.id] ?? [])
        .some(l => l.witnesses.some(w => w.aspects.includes('payoff'))));
      return prized(first!).length ? [] : rest.flatMap(prized).map(c => c.label);
    });
  }
  // A way on that the first page neither has nor names, or an act done to a thing here that no page comes to. What is
  // said to one of the company is their talk's, whose row stands for it.
  lost(): string[] {
    return this.wrong(({ frame, reached }) => {
      const has = new Set(reached.flatMap(c => [c.id, c.command ?? ''])), spent = new Set(frame.leaf.glance?.spent ?? []);
      const subjects = frame.question!.resting!.scene.subjects.filter(x => !has.has(`${x.id}#talk`));
      return [...WaysShown.lost(frame), ...Attending.all(subjects.flatMap(x => x.choices))
        .filter(c => !!c.command && !c.children?.length && !c.disabled && !spent.has(c.id) && !spent.has(c.command))
        .filter(c => !has.has(c.command!)).map(c => c.label)];
    });
  }
}

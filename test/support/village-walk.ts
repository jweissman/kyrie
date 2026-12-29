import type { Frame } from '../../src/creation/protocol';
import { MenuTree } from '../../src/frame/menu-tree';
import type { PlaceAsked } from '../../src/frame/place-question';
import { ChoiceKind } from '../../src/presentation/choice-kind';
import { TimeRow } from '../../src/frame/time-row';
import { WaysRow } from '../../src/frame/ways-row';
import type { Choice } from '../../src/presentation/choice-list';
import { Village } from '../../src/world/village';
import { AskedRows } from './asked-rows';
import { FirstHour } from './first-hour';
import { Presser } from './presser';

// A place of the village as its pages stand (DR-510, OR-13284): its own pages, the company's own apart, which are the
// same wherever it stands and Yourself's to turn to.
export interface Stop { at: string; frame: Frame; leaves: PlaceAsked[] }

// The village a life begins in, walked round once as a life comes to it, and the fullest of its places again after
// dark, others about by then; and what its pages have that they should not, each said by where it stands.
export class VillageWalk {
  private constructor(readonly stops: readonly Stop[]) {}
  static async of(seed: string, calling: string): Promise<VillageWalk> {
    const { s } = await FirstHour.made(calling, undefined, seed), g = new Presser(s).glanced, stops: Stop[] = [];
    const act = (schema: string, id = /./) => s.campaign.offered().find(o => o.schema === schema && id.test(o.id))?.id;
    const go = async (to: string) => {
      const way = act('go', new RegExp(`_${to}\\)?$`));
      if (way) { await g.perform(way); stops.push(this.stop(g)); }
      return !!way;
    };
    stops.push(this.stop(g));
    await go('green');
    for (const place of Village.places.filter(p => p !== 'green')) { if (await go(place)) { await go('green'); } }
    for (let i = 0; i < 12; i++) { await g.perform(act('wait_hour')!); }
    stops.push(this.stop(g));
    for (const to of ['shrine', 'green', 'approach']) { await go(to); }
    return new VillageWalk(stops);
  }
  private static stop({ screen, leaf }: Presser['glanced']): Stop {
    const frame = MenuTree.framed({ entries: [], screen, leaf } as unknown as Frame);
    const page = (n: number) => MenuTree.question(frame, { kind: 'place', page: n }).place!, { own, of } = page(0).page;
    return { at: screen.place.id.replace(/^region__s1_/, ''), frame,
      leaves: Array.from({ length: own ?? of }, (_, n) => page(n)) };
  }
  private wrong(of: (s: Stop) => string[], stops = this.stops): string[] {
    return stops.flatMap(s => of(s).map(x => `${s.at}: ${x}`));
  }
  private static rows(s: Stop): Choice[] { return s.leaves.flatMap(p => p.rows); }
  // A place of more than two pages, or a page of more than four rows, its turn on counted.
  long(): string[] {
    return this.wrong(s => [...s.leaves.length > 2 ? [`${s.leaves.length} pages`] : [],
      ...s.leaves.filter(p => p.rows.length + p.controls.length > 4).map(p => `more than four rows on page ${p.page.at}`)]);
  }
  // A way to let time pass that is a row of the place; or a place without the one row for it, on its pages or behind
  // the time mark (OR-12096), or one that asks nothing.
  waits(): string[] {
    return this.wrong(s => {
      const rows = VillageWalk.rows(s), own = rows.filter(r => ChoiceKind.time.has(r.does ?? '')).map(r => r.label);
      const asks = rows.filter(r => r.id === TimeRow.id);
      const marked = AskedRows.marked(s.frame, rows).length > 1;
      return [...own, ...asks.length === 1 || marked ? [] : [`${asks.length} rows for time`],
        ...asks.every(r => AskedRows.behind(s.frame, r).length > 1) ? [] : ['no waits asked for']];
    });
  }
  // A fold inside a fold: past the first page, what turns or asks further, but the row for time.
  nested(): string[] {
    return this.wrong(s => s.leaves.slice(1).flatMap(p => [...p.rows.filter(r => r.id !== p.back?.id), ...p.controls])
      .filter(r => r.command?.startsWith('focus:') && r.id !== TimeRow.id).map(r => r.label));
  }
  // A way out of the place that no row goes by (one into the next hex is the map's), or that More ways… does not name.
  lost(): string[] {
    return this.wrong(s => {
      const rows = VillageWalk.rows(s), all = new Set(AskedRows.whole(s.frame, rows).map(r => r.command));
      const ways = s.frame.screen.exits.filter(e => !e.crosses).flatMap(e => e.acts)
        .flatMap(a => (a.command?.startsWith('go(') && !all.has(a.command) ? [a.command] : []));
      const unnamed = rows.filter(r => r.id === WaysRow.id).flatMap(more => AskedRows.behind(s.frame, more)
        .filter(({ row }) => !more.note!.includes(row.label.replace(/^To /, ''))).map(({ row }) => row.label));
      return [...ways, ...unnamed];
    });
  }
  // A house with a row for a journey by way of the green that no aim and no need goes by, or no way back out to it.
  round(): string[] {
    return this.wrong(s => {
      const led = new Set(s.frame.leaf.glance!.acts.filter(a => a.aspects.includes('undertaking') || a.want).map(a => a.choice));
      const walks = AskedRows.whole(s.frame, VillageWalk.rows(s)).filter(r => r.id.startsWith('travel:') && !led.has(r.id));
      const out = s.frame.screen.exits.some(e => /_green$/.test(e.destination.id));
      return [...walks.map(r => r.label), ...out ? [] : ['no way out']];
    }, this.stops.filter(s => !['green', 'wood_edge'].includes(s.at)));
  }
  // An aim to take up beside a way led for an aim: two rows for one intention.
  twice(): string[] {
    return this.wrong(({ frame, leaves: [first] }) => (first!.rows.some(r => r.id.startsWith('follow:'))
      ? frame.leaf.glance!.acts.filter(a => !!a.aim && a.choice.startsWith('exit:')
        && first!.rows.some(r => r.id === a.choice)).map(a => a.label) : []));
  }
}

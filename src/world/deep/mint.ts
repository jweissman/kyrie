import book from '../../../data/generation/deep/mint-bonds.json';
import { MintPlans, type MintPlan, type MintTown } from './mint-plans';
import { Draw } from '../land/draw';
import data from '../../../data/generation/deep/mint.json';
import { MintHunts } from './mint-hunts';
import { DeepRooms } from './deep-rooms';
import { KyrTemplates } from '../kyr-template';
import type { Region } from '../region-writer';

type Room = ReturnType<typeof MintPlans.room>;

// The live key of Orra's desert Mint. Always write both ends of a road in one declaration. A lock
// belongs to the road, so an expedition can work round it, and every lock stays open on the return.
export class MintSite {
  private static section(group: string, values: Record<string, string>) {
    return DeepRooms.section(`mint_${group}`, values);
  }
  // Take the shortest road out of the first town. Some small countries have no drawn roads.
  static neighbour(region: Region): MintTown | undefined {
    const road = region.atlas?.ways.filter(w => w.start === 0 || w.end === 0)
      .sort((a, b) => a.cells.length - b.cells.length)[0];
    return region.settlements[road ? road.start || road.end : 1];
  }
  static sounding(): string[] {
    return this.section('sounding', book.discovery);
  }
  static lines(home: MintTown, other?: MintTown, seed = home.name) {
    const town = { t: home.id, other: other?.name ?? `${home.innkeeper}'s house`,
      dealer: other ? `${other.id}_merchant` : `${home.id}_innkeeper`,
      target: other ? `${other.id}_green` : `${home.id}_taproom` };
    return this.write(MintPlans.draw(seed, home, false), town);
  }
  static buried(plan: MintPlan, other: string) {
    return [...this.section('imports', {}), ...this.write(plan, {
      t: 'town', other, dealer: 'seller', target: 'refuge' })];
  }
  private static write(plan: MintPlan, place: Record<string, string>): string[] {
    const { buried, early, bond, words, seed } = plan;
    const columns = data.columns.map((c, i) => early && i < 2 ? { ...c, delay: data.columns[1 - i]!.delay } : c);
    const town = { ...place, ...words, token: DeepRooms.called(bond.prize),
      post: columns.find(c => c.id === `mint_${bond.column}`)!.base,
      first: columns[early ? 1 : 0]!.band, second: columns[early ? 0 : 1]!.band };
    return [
      ...this.section(buried ? 'buried' : 'town', town),
      // The rooms before what goes on in them: a place is told by the first line written at it (GlanceLines.sight), and
      // the loft had been told by the note on its wall, never what it is (returner-v3-1, P213).
      ...data.levels.flatMap((title, i) => this.section('level', { n: String(i), title })),
      ...data.rooms.flatMap(r => this.room(MintPlans.room(plan, r), plan)),
      ...['awake', 'bond', 'wages', 'command', 'tactics', 'assay'].flatMap(k => this.section(k, town)),
      ...columns.flatMap(c => this.section('column', { ...town, ...c })),
      ...plan.roads.flatMap(r => this.section('way', { id: `mint_${r.from}`, to: `mint_${r.to}`, way: r.way })),
      ...MintHunts.lines(seed)
    ];
  }
  // Read the action whole, with one placement per unguarded prize inside its success clause.
  private static answer(r: Room, id: string, n: string, act: string) {
    const start = KyrTemplates.met(DeepRooms.template, 'mint_answer', {});
    const find = KyrTemplates.met(DeepRooms.template, 'mint_find', {});
    const end = KyrTemplates.met(DeepRooms.template, 'mint_done', {});
    const finds = r.risk ? [] : r.prize.flatMap((_, i) => KyrTemplates.fill(find, { n: String(i) }));
    return KyrTemplates.declared([...start, ...finds, ...end], { id, n, act, after: r.after }, 'deep rooms mint_answer');
  }
  private static room(r: Room, plan: MintPlan) {
    const id = `mint_${r.id}`, { name, seen, after, fight } = r;
    const floor = data.starts.filter(n => r.id >= n).length - 1;
    const trap = data.traps[Draw.index(`${plan.seed}:trap:${id}`, data.traps.length)]!;
    const dice = r.id === 6 ? '20d6' : r.id < 3 ? '1d6' : floor === 0 ? '4d6' : '6d6';
    return [
      ...this.section('room', { id, name, seen, after, dice, energy: trap.energy,
        floor: String(floor) }),
      ...r.answers.flatMap((act, i) => i === r.safe ? this.answer(r, id, String(i), act)
        : this.section('mistake', { id, n: String(i), act, after, hurt: r.id === 6 ? data.mouth : trap.hurt })),
      ...fight ? this.section('fight', { id, label: fight.label, role: fight.label,
        count: String(fight.count), rank: String(fight.rank), species: fight.species }) : [],
      ...r.risk ? this.section(floor < 2 ? 'split' : 'shattered', { id }) : [],
      ...r.risk ? this.section('coffer', { id }) : [],
      ...r.prize.flatMap((kind, i) => this.section(r.risk ? 'risk' : 'clean',
        { id, kind, n: String(i), item: DeepRooms.called(kind) })),
      ...r.links.flatMap(to => this.way(r.id, to))
    ];
  }
  private static way(from: number, n: number) {
    const door = data.doors.find(d => d.from === from && d.to === n);
    const way = { id: `mint_${from}`, to: `mint_${n}`, way: door?.name ?? 'a passage of yellow brick' };
    return door ? this.section('barred', { ...way, key: String(door.key), clue: door.clue })
      : this.section('way', way);
  }
}

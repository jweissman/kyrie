import data from '../../../data/generation/deep/mint.json';
import { MintHunts } from './mint-hunts';
import { DeepRooms } from './deep-rooms';
import type { Region } from '../region-writer';

type Town = { id: string; name: string };
type Room = typeof data.rooms[number];

// The live key of Orra's desert Mint. Always write both ends of a road in one declaration. A lock
// belongs to the road, so an expedition can work round it, and every lock stays open on the return.
export class MintSite {
  private static section(group: string, values: Record<string, string>) {
    return DeepRooms.section(`mint_${group}`, values);
  }
  // Take the shortest road out of the first town. Some small countries have no drawn roads.
  static neighbour(region: Region): Town | undefined {
    const road = region.atlas?.ways.filter(w => w.start === 0 || w.end === 0)
      .sort((a, b) => a.cells.length - b.cells.length)[0];
    return region.settlements[road ? road.start || road.end : 1];
  }
  static lines(home: Town, other?: Town, seed = home.name): string[] {
    const town = { t: home.id, town: home.name, other: other?.name ?? 'the inn',
      dealer: other ? `${other.id}_merchant` : `${home.id}_innkeeper`,
      target: other ? `${other.id}_green` : `${home.id}_taproom` };
    return [
      ...['town', 'wages', 'command', 'tactics'].flatMap(k => this.section(k, town)),
      ...data.columns.flatMap(c => this.section('column', { ...town, ...c })),
      ...data.levels.flatMap((title, i) => this.section('level', { n: String(i), title })),
      ...data.rooms.flatMap(r => this.room(r)),
      ...MintHunts.lines(seed)
    ];
  }
  private static room(r: Room) {
    const id = `mint_${r.id}`, { name, seen, after, fight } = r;
    const floor = data.starts.filter(n => r.id >= n).length - 1;
    const pos = r.id - data.starts[floor]!;
    const trap = data.traps[(r.id - 1) % data.traps.length]!;
    const dice = r.id === 6 ? '20d6' : r.id < 3 ? '1d6' : floor === 0 ? '4d6' : '6d6';
    return [
      ...this.section('room', { id, name, seen, after, dice, energy: trap.energy,
        floor: String(floor), x: String(pos % 4), y: String(Math.floor(pos / 4)) }),
      ...r.answers.flatMap((act, i) => this.section(i === r.safe ? 'answer' : 'mistake',
        { id, n: String(i), act, after, hurt: r.id === 6 ? data.mouth : trap.hurt })),
      ...fight ? this.section('fight', { id, label: fight.label, role: fight.label,
        count: String(fight.count), rank: String(fight.rank), species: fight.species }) : [],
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

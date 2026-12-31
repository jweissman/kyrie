import type { Degree, FixtureKind, Made } from 'kyr-cartographer';
import type { Module } from 'kyr-lang';
import { HexBoundary } from '../hex-boundary';
import { FloorPlans, type FloorHints } from './floor-plans';
import { Depth } from './depth';
import type { GraphWay } from './place-graph';
import type { RoomUse } from './room-uses';

// What a module says of its rooms, by the room.
interface Said { ground: Map<string, RoomUse>; cache: Set<string>; leader: Set<string>; camp: Set<string>;
  den: Set<string>; made: Map<string, Made> }
interface Asked { rooms: ReadonlySet<string>; ways: readonly GraphWay[]; built?: boolean; level?: string }
type Hint = { use?: RoomUse; has?: { id: string; kind: FixtureKind }[] };

// How a floor looks, by what the world says of it: whose room each is and what it is for, out of the facts its authors
// declare, and never out of the words of a name. A room nothing is said of is shaped and furnished as any room might
// be.
export class FloorTold {
  // The ways nobody made, and those somebody did.
  private static readonly rough = new Set(['crawl', 'climb', 'ford']);
  private static readonly worked = new Set(['door', 'doorway', 'arch', 'gate', 'stair', 'steps', 'tunnel',
    'culvert']);
  private static readonly wet = new Set(['ford', 'culvert', 'bridge']);
  // rooms: the floor's; ways: every way of theirs; built: whether it is under a house. What it is made in is its own
  // ground's to say (ground(level, ground_cave)), and is told from its ways where that says nothing.
  static of(module: Module, { rooms, ways, built, level }: Asked): Pick<FloorHints, 'made' | 'age' | 'wet' | 'rooms'> {
    const said = this.said(module);
    const [rough, worked, wades] =
      [this.rough, this.worked, this.wet].map(of => ways.filter(w => of.has(w.kind)).length);
    const made: Made = said.made.get(level ?? '') ?? (built ? 'built' : rough! > worked! ? 'cave' : 'cut');
    const age: Degree = built ? 1 : 2, wet: Degree = wades ? 1 : 0;
    return { made, age, wet, rooms: new Map([...rooms].map(id => [id, this.hint(said, id, ways, rooms)])) };
  }
  private static hint(said: Said, id: string, ways: readonly GraphWay[], rooms: ReadonlySet<string>): Hint {
    const own = ways.filter(w => w.a === id || w.b === id), off = own.some(w =>
      (!rooms.has(w.a) || !rooms.has(w.b)) && Depth.stair(w.kind));
    const use = said.ground.get(id) ?? (said.cache.has(id) ? 'cache' : said.leader.has(id) ? 'leader' : said.camp.has(id) ? 'camp'
      : own.filter(w => rooms.has(w.a) && rooms.has(w.b)).length > 3 ? 'hall' : said.den.has(id) ? 'den' : off ? 'stair' : undefined);
    return { ...use ? { use } : {}, ...said.cache.has(id) ? { has: [{ id, kind: 'chest' }] } : {} };
  }
  // The ground a place is of (ground(place, ground_grave)) says it soonest, by the use its name has in the
  // cartographer's words (FloorPlans.use); then its floor's cache and its leader's room (passages.kyr), where it is
  // safe to rest, and whoever has a lair in it.
  private static said(module: Module): Said {
    return HexBoundary.laid(module, 'floors told', () => {
      const said: Said = { ground: new Map(), cache: new Set(), leader: new Set(), camp: new Set(), den: new Set(),
        made: new Map() };
      const leaders = new Set<string>(), stands: [string, string][] = [];
      for (const { kind, call: { name, args: [a, b] } } of module.initial) {
        if (kind !== 'assert' || a === undefined) { continue; }
        if (name === 'floorCache') { said.cache.add(a); }
        else if (name === 'leadsFloor') { leaders.add(a); }
        else if (name === 'restful') { said.camp.add(a); }
        else if (b === undefined) { continue; }
        else if (name === 'at') { stands.push([a, b]); }
        else if (name === 'refuge') { said.camp.add(b); }
        else if (name === 'lair') { said.den.add(b); }
        else if (name === 'ground') {
          const of = b.replace(/^.*ground_/, ''), made = this.mades.find(m => m === of);
          if (made) { said.made.set(a, made); } else { said.ground.set(a, this.grounds[of] ?? FloorPlans.use(of)); }
        }
      }
      for (const [who, room] of stands) { if (leaders.has(who)) { said.leader.add(room); } }
      return said;
    });
  }
  private static readonly mades: readonly Made[] = ['built', 'cut', 'cave'];
  private static readonly grounds: Partial<Record<string, RoomUse>> = { grave: 'tomb' };
}

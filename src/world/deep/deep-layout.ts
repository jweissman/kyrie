import { Draw } from '../land/draw';
import { DeepShapes, type DeepShape } from './deep-shapes';
import type { DeepConnector, DeepFind, DeepHearing, DeepLevelSpec, DeepPurpose } from './deep-purposes';

// A room of a deep site: where it is (its level and its place on that level's grid), what it is for, and how it is
// told.
export interface DeepRoom {
  id: string; level: number; role: string; x: number; y: number; name: string; scene: string; lit: boolean;
  open?: boolean; hears?: DeepHearing; finds?: DeepFind[];
  // How much graver whoever holds it is than its level's own, where its level is drawn as a shape (DeepShapes).
  threat?: number;
}
// A way between two rooms: on a level (a gallery, a crawl) or between levels (a cage, a stair); how long it takes,
// what it needs, whether it goes one way only, and what works it.
export interface DeepLink {
  id: string; a: string; b: string; kind: string; name: string; minutes: number;
  oneWay?: boolean; needs?: string[]; mechanism?: string; between?: boolean;
  // The longer way round a level's first room (DeepLayouts.round): not one of those the level is paced or crossed by.
  round?: boolean;
}
export interface DeepLevel { id: string; index: number; name: string; flooded: boolean; rooms: DeepRoom[];
  // The shape it is drawn as, and its rooms where that shape begins and ends (DeepShapes), where it has one.
  shape?: { name: string; met: DeepShape['met']; from: string; to: string };
}
// A level as its purpose means it: what it was for, the one thing to be seen on it and the room that is in, and what
// bars the way down from it (DeepLevelSpec's), on its own record, so that whoever tells of the site reads them here
// (DR-403).
export interface MeantLevel extends DeepLevel {
  purpose: string; landmark: { room: string; seen: string }; gate: string;
}
export interface DeepLayout<L extends DeepLevel = DeepLevel> { site: string; levels: L[]; links: DeepLink[] }

// A level being laid out. key: the site's, the world's own in it, by which every draw is made (DR-013; OR-11175).
interface Laying { purpose: DeepPurpose; spec: DeepLevelSpec; index: number; site: string; key: string }

// How a deep site lies, drawn from its purpose: each level a spine of rooms from where it is entered, with branches
// off the spine and loops back into it, every room at its own place on the level's grid; then the ways between
// levels. Optional rooms (?role) are there or not by the draw; a connector whose rooms are not there is not made,
// and every level is reached by at least one.
export class DeepLayouts {
  static make(purpose: DeepPurpose, site: string, key: string): DeepLayout<MeantLevel> {
    const draw = new Draw(`${key}:layout`), links: DeepLink[] = [];
    const levels: MeantLevel[] = [];
    for (const [index, spec] of purpose.levels.entries()) {
      levels.push(spec.shaped ? this.shaped({ purpose, spec, index, site, key }, links, levels.at(-1))
        : this.level({ purpose, spec, index, site, key }, draw, links));
    }
    for (const c of purpose.connectors) { this.connect({ levels, links, c, site }); }
    const rounds = levels.flatMap((level, n) => this.round(level, purpose.levels[n]!, key));
    return { site, levels, links: [...links, ...rounds] };
  }
  private static level(at: Laying, draw: Draw, links: DeepLink[]): MeantLevel {
    const { purpose, spec, index, site } = at, rooms: DeepRoom[] = [], taken = new Set<string>();
    let x = 0, last: DeepRoom | undefined;
    for (const token of spec.spine) {
      const role = this.drawn(token, draw);
      if (!role) { continue; }
      const r = this.room(at, { role, x, y: 1 }, rooms);
      taken.add(`${x},1`);
      if (last) { links.push(this.walk(last, r, purpose, draw)); }
      last = r; x++;
    }
    for (const branch of spec.branches ?? []) {
      const from = rooms.find(r => r.role === branch.at);
      if (!from) { continue; }
      for (const token of branch.roles) {
        const role = this.drawn(token, draw);
        if (!role) { continue; }
        const [bx, by] = this.free(taken, from.x, from.y);
        taken.add(`${bx},${by}`);
        links.push(this.walk(from, this.room(at, { role, x: bx, y: by }, rooms), purpose, draw));
      }
    }
    for (const loop of spec.loops ?? []) {
      const a = rooms.find(r => r.role === loop.from), b = rooms.find(r => r.role === loop.to);
      if (!a || !b || draw.next() >= loop.chance) { continue; }
      links.push({ id: `${a.id}__${b.id}`, a: a.id, b: b.id, kind: loop.kind, name: draw.pick(loop.names), minutes: 6 });
    }
    return { id: `${site}_${spec.id}`, index, name: draw.pick(spec.names), flooded: !!spec.flooded, rooms,
      ...this.meant(spec, rooms) };
  }
  // What a level was for, its landmark in the room that has it, and its gate, as its spec says.
  private static meant(spec: DeepLevelSpec, rooms: DeepRoom[]): Pick<MeantLevel, 'purpose' | 'landmark' | 'gate'> {
    const room = rooms.find(r => r.role === spec.landmark.at) ?? rooms[0]!;
    return { purpose: spec.purpose, landmark: { room: room.id, seen: spec.landmark.seen }, gate: spec.gate };
  }
  // A level drawn as a shape (DeepShapes), never the shape of the level above it: its rooms at the shape's beats, the
  // ways the shape's, each room lying where the ways put it. Drawn by a key of its own.
  private static shaped(at: Laying, links: DeepLink[], above?: DeepLevel): MeantLevel {
    const { spec, index, site } = at, key = `${at.key}:${spec.id}`, shape = DeepShapes.drawn(`${key}:shape`, above?.shape?.name), rooms: DeepRoom[] = [];
    const ids = new Map([...DeepShapes.roles(spec, key)].map(([beat, role]) => {
      const room = this.room(at, { role, x: 0, y: 0 }, rooms), threat = shape.threat[beat];
      if (threat) { room.threat = threat; }
      return [beat, room.id] as const;
    }));
    const ways = DeepShapes.links(shape, spec, ids, key), [from, to] = [ids.get('arrival')!, ids.get('worst')!];
    const cells = DeepShapes.cells(from, ways, key);
    for (const r of rooms) { [r.x, r.y] = cells.get(r.id)!; }
    for (const way of ways) { links.push(way); }
    return { id: `${site}_${spec.id}`, index, name: new Draw(`${key}:name`).pick(spec.names), flooded: !!spec.flooded,
      rooms, ...this.meant(spec, rooms), shape: { name: shape.name, met: shape.met, from, to } };
  }
  // A second way on (OR-10610): every further room of the second level had lain behind one room, and a company that
  // would not fight whoever held it had only the first level left to it (three wolves in the choir on s9). By the
  // longer way it goes round them, at twenty minutes in the dark, in which what wanders there may come on it. Drawn by
  // a key of its own, and left out of the order the level is paced in (DeepPacing.order), so that all else stays as it
  // was.
  private static round(level: DeepLevel, { round }: DeepLevelSpec, key: string): DeepLink[] {
    const a = level.rooms.find(r => r.role === round?.from), b = level.rooms.find(r => r.role === round?.to);
    if (!round || !a || !b) { return []; }
    return [{ id: `${a.id}__${b.id}`, a: a.id, b: b.id, kind: round.kind, minutes: round.minutes, round: true,
      name: new Draw(`${key}:round:${level.index}`).pick(round.names) }];
  }
  // "?forge" is there one time in two.
  private static drawn(token: string, draw: Draw): string | undefined {
    return token.startsWith('?') ? (draw.next() < 0.5 ? token.slice(1) : undefined) : token;
  }
  private static room(at: Laying, where: { role: string; x: number; y: number }, rooms: DeepRoom[]): DeepRoom {
    const { purpose, site, spec, index } = at, role = purpose.roles[where.role];
    if (!role) { throw new Error(`Deep site ${purpose.plan.id}: no role ${where.role}`); }
    const n = rooms.filter(r => r.role === where.role).length;
    const draw = new Draw(`${at.key}:${spec.id}:${where.role}:${n}`);
    // No look twice on a level while the role has another (OR-11179).
    const unseen = role.scenes.filter(s => !rooms.some(r => r.scene === s));
    const scene = draw.pick(unseen.length ? unseen : role.scenes);
    const finds = (role.finds ?? []).filter(f => scene.includes(f.cue));
    const r: DeepRoom = { id: `${site}_${spec.id}_${where.role}${n ? n + 1 : ''}`, level: index, role: where.role,
      x: where.x, y: where.y, name: role.names[n % role.names.length]!, scene,
      lit: !!role.lit, ...role.open ? { open: true } : {}, ...role.hears ? { hears: role.hears } : {},
      ...finds.length ? { finds } : {} };
    rooms.push(r);
    return r;
  }
  // The nearest free cell above or below a room, then further out.
  private static free(taken: Set<string>, x: number, y: number): [number, number] {
    for (let d = 1; d < 6; d++) {
      for (const [dx, dy] of [[0, -d], [0, d], [1, -d], [-1, d]] as [number, number][]) {
        if (!taken.has(`${x + dx},${y + dy}`)) { return [x + dx, y + dy]; }
      }
    }
    return [x, y + 6];
  }
  // The way between two rooms on a level: the purpose's own word for a gallery, a few minutes' walk.
  private static walk(a: DeepRoom, b: DeepRoom, purpose: DeepPurpose, draw: Draw): DeepLink {
    const name = draw.pick(purpose.walks ?? ['the passage']);
    return { id: `${a.id}__${b.id}`, a: a.id, b: b.id, kind: 'tunnel', name, minutes: 2 };
  }
  private static connect(at: { levels: DeepLevel[]; links: DeepLink[]; c: DeepConnector; site: string }) {
    const { levels, links, c, site } = at;
    const a = levels.find(l => l.id === `${site}_${c.from[0]}`)?.rooms.find(r => r.role === c.from[1]);
    const b = levels.find(l => l.id === `${site}_${c.to[0]}`)?.rooms.find(r => r.role === c.to[1]);
    if (!a || !b) { return; }
    links.push({ id: `${a.id}__${b.id}`, a: a.id, b: b.id, kind: this.kinds[c.kind] ?? c.kind, name: c.names[0]!,
      minutes: c.minutes, between: true, ...c.oneWay ? { oneWay: true } : {}, ...c.needs ? { needs: c.needs } : {},
      ...c.mechanism ? { mechanism: c.mechanism } : {} });
  }
  // A connector's kind as a passage's: a cage goes down a shaft, an ore pass is a shaft too.
  static readonly kinds: Record<string, string> = { cage: 'shaft', chute: 'shaft' };
}

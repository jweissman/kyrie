import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { PlanSolids, PlanWalls, PlanKnown, PlanTurn, PropPatterns, PlanChecks, PlanRelief, PlanWalked, StructurePlan,
  StructureWalked, StructureStood, type Structure, type StructureThing } from 'kyr-cartographer';
import { classes } from '../data/catalog/classes.json';
import { professions } from '../data/catalog/professions.json';
import { backgrounds } from '../data/catalog/orsino/backgrounds.json';
import { ancestries } from '../data/catalog/ancestries.json';
import patterns from '../data/generation/prop-patterns.json';
import { PropBook, type PropTable } from '../src/topology/prop-book';
import stands from '../data/generation/stands.json';
import { StoodPlaces, type StandTable } from '../src/topology/stood-places';
import { Structures } from '../src/topology/structures';
import { Inventory } from '../scripts/props/inventory';
import { Places } from '../scripts/props/places';
import { PlanWarm } from '../web/reader/plans/plan-warm';

// Buildings of every kind there is a drawing for (DR-665, OR-13976): eleven kept from the first trial of them, each
// made by a rule of its own, an abbey stood up (OR-13878), and those the world has.
class Kept {
  static readonly table = patterns as unknown as PropTable;
  static readonly book = new PropBook(Kept.table);
  static readonly roles = StoodPlaces.roles(stands as unknown as StandTable, 'abbey');
  static stood(role: string, land: Structure['land'] = 'forest', key = 'courts'): Structure {
    const as = { id: key, kind: 'abbey', principle: 'one', seed: 4, land, theme: 'manor' } as const;
    const places = [{ id: 'one', depth: 0, role }];
    return StructureStood.of(StoodPlaces.asked({ entry: 'one', places, ways: [] }, Kept.roles, as, Kept.book))!;
  }
  private static readonly at = new URL('../packages/kyr-cartographer/test/structures/', import.meta.url);
  static all(): Structure[] {
    return [...readdirSync(this.at).sort().map(f => JSON.parse(readFileSync(new URL(f, this.at), 'utf8')) as Structure),
      ...Structures.all()];
  }
  static bindings(things: PlanRelief['things']): { top: number; rows: Set<number> } {
    const rows = new Set<number>();
    let top = Infinity;
    for (const row of things.surfaces!.values()) {
      for (let i = 0; i < row.length; i += 6) {
        const v = row[i + 1]!, red = row[i + 2]!, green = row[i + 3]!, blue = row[i + 4]!;
        top = Math.min(top, v);
        // A green or plum binding is distinct from the wood, even in shade.
        if (green > red || blue > green) { rows.add(v); }
      }
    }
    return { top, rows };
  }
}
describe('a building of any outline', () => {
  for (const record of Kept.all()) {
    it(`is drawn as it can be walked: ${record.id}`, () => {
      const plan = StructurePlan.of(record), unit = 5, { rgba, wide, box } = new PlanRelief(plan, unit).picture();
      expect([StructureWalked.wrong(record), PlanWalked.wrong(plan), PlanChecks.wrong(plan)]).toEqual([[], [], []]);
      // Every square of its rooms is on the picture.
      const bare = plan.rooms.flatMap(r => r.squares).filter(s => {
        const [x, y] = [s % plan.width + 0.5 - box[0], Math.floor(s / plan.width) + 0.5 - box[1]];
        return rgba[(Math.floor(y * unit) * wide + Math.floor(x * unit)) * 4 + 3]! < 128;
      });
      expect(bare).toEqual([]);
    });
  }
  it('is learnt by the page\'s painter on two rooms of its own, which can be painted', () => {
    for (let i = 0; i < PlanWarm.times; i++) { expect(PlanWarm.paint(i).rgba.some(v => v > 0)).toBe(true); }
    for (const house of [true, false]) {
      expect(PlanWalked.wrong(StructurePlan.of(PlanWarm.record(house)))).toEqual([]);
    }
  });
  it('is in as many stones, and on as many lands, as the trial had', () => {
    const all = Kept.all();
    expect(new Set(all.map(r => r.theme)).size).toBeGreaterThanOrEqual(11);
    expect(new Set(all.map(r => r.land)).size).toBeGreaterThanOrEqual(5);
  });
});

describe('the fittings of a great place', () => {
  const roles = StoodPlaces.roles(stands as unknown as StandTable, 'abbey');
  // Give each room its usual size and one way in. With several ways or a stair there can be less room to furnish.
  const room = (id: string) => {
    const record = StructureStood.of({ id, kind: 'abbey', land: 'under', theme: 'manor', principle: 'one room',
      seed: 4, rooms: [{ id, ...roles[id]! }], ways: [], gate: 'gate' })!;
    return StructurePlan.of(record);
  };
  it('tells the work of each room by the tools drawn in it', () => {
    const equipment: Record<string, StructureThing[]> = {
      mill: ['millstone', 'sacks'], stable: ['manger', 'hay', 'trough'], dovecote: ['nestboxes'], millyard: ['handcart'],
      pits: ['sawbench', 'logs'], forge: ['bellows', 'grindstone'], armoury: ['shields'], lists: ['quintain'],
      well: ['well'], kitchen: ['breadoven', 'kneadingboard'], infirmary: ['washstand'], herbs: ['skep', 'herbbed'],
      stillroom: ['dryingrack', 'alembic', 'phials'], scriptorium: ['lectern', 'writingdesk'], archive: ['scrollrack'],
      press: ['printingpress'], observatory: ['telescope'], instruments: ['orrery'], shrine: ['font'],
      vestry: ['vestments'], garden: ['sundial'],
    };
    for (const [id, wanted] of Object.entries(equipment)) {
      const plan = room(id);
      expect(PlanChecks.wrong(plan)).toEqual([]);
      const unit = 8, { things, sheet: { from, wide } } = new PlanRelief(plan, unit);
      for (const kind of wanted) {
        const piece = plan.fixtures.find(f => f.room === id && f.kind === kind);
        expect(piece, `${id} has a ${kind}`).toBeDefined();
        expect(piece!.of).toBeUndefined();
        const [x, y, w, h] = piece!.at;
        const first = ((y - from.top) * wide + x - from.left) * unit;
        const painted = Array.from({ length: h * unit }, (_, row) => first + row * wide)
          .some(at => things.high.subarray(at, at + w * unit).some(v => v > 0));
        expect(painted, kind).toBe(true);
      }
    }
  });
  it('files the books in three rows below the cap of each case', () => {
    const plan = room('library'), [x, y] = plan.rooms[0]!.at, unit = 40;
    for (const width of [1, 2, 7]) {
      const at = [x + 1, y + 2, width, 1] as const;
      const fixtures = [{ kind: 'shelf' as const, at, facing: 1 as const, room: 'library' }];
      const { things } = new PlanRelief({ ...plan, fixtures }, unit);
      const { top, rows } = Kept.bindings(things);
      expect(Math.min(...rows) - top).toBeGreaterThan(unit / 4);
      const bands = [...rows].sort((a, b) => a - b).filter((v, i, all) => !i || v - all[i - 1]! > 2);
      expect(bands).toHaveLength(3);
    }
  });
  it('leaves the space between the tripod legs open even in a bay wider than the telescope', () => {
    const plan = room('observatory'), [x, y] = plan.rooms[0]!.at, unit = 20;
    const masks = ([0, 1, 2, 3] as const).map(facing => {
      const at = [x + 2, y + 2, 3, 2] as const;
      const fixtures = [{ kind: 'telescope' as const, at, facing, room: 'observatory' }];
      const { sheet: { from }, things } = new PlanRelief({ ...plan, fixtures }, unit);
      const left = (at[0] - from.left) * unit, centre = (at[1] - from.top + 1) * unit;
      const pixels = new Map<number, Set<number>>();
      for (const row of things.surfaces!.values()) {
        for (let i = 0; i < row.length; i += 6) {
          const v = row[i + 1]! - centre;
          if (!pixels.has(v)) { pixels.set(v, new Set()); }
          pixels.get(v)!.add(row[i]! - left);
        }
      }
      const mask = Array.from({ length: 4 * unit }, (_, j) => Array.from({ length: 3 * unit }, (_, i) =>
        pixels.get(j - 3 * unit)?.has(i) ? '#' : ' ').join(''));
      expect(mask.every(row => row.slice(0, 8).trim() === '' && row.slice(-8).trim() === '')).toBe(true);
      expect(mask.some(row => row.trim().split(/ +/).length === 3)).toBe(true);
      expect([...pixels.keys()].some(v => v < -unit)).toBe(true);
      return mask.join('\n');
    });
    expect(new Set(masks).size).toBe(1);
  });
  it('keeps a book at its own scale and a fountain round on the ground', () => {
    const plan = room('scriptorium'), [x, y] = plan.rooms[0]!.at, unit = 24;
    const dimensions = (kind: 'books' | 'fountain', side: number) => {
      const at = [x + 2, y + 1, side, side] as const;
      const fixtures = [{ kind, at, facing: 1 as const, room: 'scriptorium' }];
      const { sheet: { wide, from }, things } = new PlanRelief({ ...plan, fixtures }, unit);
      const first = ((at[1] - from.top) * wide + at[0] - from.left) * unit;
      let l = wide, t = things.tall, r = 0, b = 0;
      for (let v = 0; v < unit * side; v++) {
        for (let u = 0; u < unit * side; u++) {
          if (!things.high[first + v * wide + u]) { continue; }
          l = Math.min(l, u); r = Math.max(r, u); t = Math.min(t, v); b = Math.max(b, v);
        }
      }
      return [r - l + 1, b - t + 1] as const;
    };
    const books = dimensions('books', 1), [w, h] = dimensions('fountain', 3);
    expect(books).toEqual(dimensions('books', 3));
    expect(books[0]).toBeGreaterThan(0); expect(books[1]).toBeLessThan(unit);
    expect(w).toEqual(h); expect(w).toBeGreaterThan(unit * 2.5);
  });
  it('shows only the known church its rose and lancets, and lights it by none in its shaded walls', () => {
    const plan = room('shrine'), windows = plan.shapes!.windows!;
    const rose = windows.find(w => w.tracery === 'rose' && w.side === 3)!;
    expect(rose.wide).toBeGreaterThan(2);
    expect(windows.some(w => w.tracery === 'lancets')).toBe(true);
    expect(PlanTurn.of(plan).shapes!.windows!.some(w => w.tracery === 'rose' && w.side === 0)).toBe(true);
    const none = new Set<string>();
    expect(PlanKnown.of(plan, { rooms: none, ways: none, leaving: none }).shapes!.windows).toEqual([]);
    expect(room('scriptorium').shapes!.windows!.some(w => w.tracery)).toBe(false);
    const shaded = windows.filter(w => w.side < 2);
    expect(shaded.length).toBeGreaterThan(0);
    const other = new PlanRelief({ ...plan, shapes: { ...plan.shapes!, windows: shaded } }, 8);
    expect(other.moon).toHaveLength(0);
    expect(other.picture().rgba).toEqual(other.picture(undefined, 0).rgba);
  });
  it('sets the jewels in the wall of the drawn room, down to the green leaves', () => {
    const plan = room('shrine'), unit = 32;
    const { wide, rgba, box } = new PlanRelief(plan, unit).picture('shrine');
    let greens = 0;
    for (const pattern of ['rose', 'lancets']) {
      const pane = plan.shapes!.windows!.find(w => w.tracery === pattern && w.side === 3)!;
      const x = Math.round((pane.at[0] - box[0]) * unit), y = Math.round((pane.at[1] - box[1]) * unit);
      let ruby = 0, blue = 0, green = 0;
      for (let j = y - 3 * unit; j < y; j++) {
        for (let i = x - unit; i < x + unit; i++) {
          const k = 4 * (j * wide + i), r = rgba[k]!, g = rgba[k + 1]!, b = rgba[k + 2]!;
          if (r > 150 && g < 85 && b < 110) { ruby++; }
          if (b > 150 && r < 100) { blue++; }
          if (g > r + 60 && g > b) { green++; }
        }
      }
      expect(Math.min(ruby, blue), pattern).toBeGreaterThan(10); greens += green;
    }
    expect(greens).toBeGreaterThan(10);
  });
  it('keeps the glass and its light in place when the painter draws a section of the church', () => {
    const plan = room('shrine'), unit = 12, all = new PlanRelief(plan, unit).picture('shrine');
    for (const { at, side, tracery } of plan.shapes!.windows!) {
      if (!tracery || side !== 3) { continue; }
      const x = Math.floor(at[0]) - 2, y = at[1] - 3;
      const part = new PlanRelief(plan, unit, { part: [x, y, 6, 9] }).picture('shrine');
      let most = 0;
      for (let j = 0; j < part.tall; j++) {
        const start = ((j + (y - all.box[1]) * unit) * all.wide + (x - all.box[0]) * unit) * 4;
        for (let i = 0; i < part.wide * 4; i++) {
          most = Math.max(most, Math.abs(part.rgba[j * part.wide * 4 + i]! - all.rgba[start + i]!));
        }
      }
      expect(most, tracery).toBeLessThan(3);
    }
  });
  it('fits the telescope and orrery around the stair between them', () => {
    const a = 'instruments', b = 'observatory';
    const record = StructureStood.of({ id: 'tower', kind: 'academy', land: 'snow', theme: 'manor', principle: 'tower',
      seed: 4, rooms: [{ id: a, ...roles[a]! }, { id: b, ...roles[b]!, floor: 1 }],
      ways: [{ id: 'stair', a, b, name: 'the stair' }], gate: 'gate' })!;
    for (const [floor, kind] of ['orrery', 'telescope'].entries()) {
      const plan = StructurePlan.of(record, { floor });
      expect(PlanChecks.wrong(plan)).toEqual([]);
      const [x, y, w, h] = plan.fixtures.find(f => f.kind === kind)!.at;
      const [l, t, across, down] = plan.leaving.find(s => s.inside)!.at;
      expect(x + w <= l || y + h <= t || x >= l + across || y >= t + down).toBe(true);
    }
  });
});

describe('the patterns of a great place', () => {
  const { table, book, stood } = Kept;
  it('gives six rooms their own approaches, walks and centres', () => {
    const hall = stood('moot'), store = stood('undercroft');
    expect(hall.marks.map(m => m.lies)).toEqual(expect.arrayContaining(['carpet', 'steps']));
    expect(store.marks.some(m => m.lies === 'slabs')).toBe(true);
    expect(store.marks.some(m => m.lies === 'carpet')).toBe(false);
    expect(stood('lecture').marks.some(m => m.lies === 'steps')).toBe(true);
    const gate = stood('gatehall'), roof = stood('leads'), garden = stood('court');
    for (const room of [gate, roof]) {
      expect(room.marks.filter(m => m.lies === 'inlay' && m.at.length === 3)).toHaveLength(16);
    }
    for (const room of [hall, store, garden, roof]) {
      expect(room.fixtures.filter(f => f.kind === 'pillar').length).toBeGreaterThanOrEqual(4);
      expect(PlanWalked.wrong(StructurePlan.of(room))).toEqual([]);
    }
  });
  it('gives every profession a different pair of tools and every ancestry a different carving', () => {
    const jobs = [...Object.keys(professions), ...Object.keys(backgrounds)];
    expect(Object.keys(table.professions).sort()).toEqual(jobs.sort());
    expect(Object.keys(table.ancestries).sort()).toEqual(Object.keys(ancestries).sort());
    const all = [...jobs.map(job => `profession/${job}`), ...Object.keys(ancestries).map(a => `ancestry/${a}`)];
    const forms = all.map(name => JSON.stringify(book.patterns.of(name).parts));
    expect(new Set(forms).size).toBe(all.length);
  });
  it('resolves every recipe and refuses a broken or circular one', () => {
    for (const name of [...Object.keys(table.patterns), ...Object.values(table.cycles).flat()]) {
      expect(book.patterns.of(name).parts.length).toBeGreaterThan(0);
    }
    expect(() => new PropPatterns({ a: [['b']], b: [['a']] }).of('a')).toThrow('Circular');
    expect(() => new PropPatterns({ a: [['none']] }).of('a')).toThrow('Unknown');
    expect(() => new PropPatterns({ a: [['sun', 50, 0, 75, 10]] }).of('a')).toThrow('Bad placement');
  });
  it('roots the willow on the bank and keeps the ground open under each crown', () => {
    const roles = StoodPlaces.roles(stands as unknown as StandTable, 'abbey');
    const as = { id: 'pond', kind: 'abbey', principle: 'one', seed: 4, land: 'forest', theme: 'manor' } as const;
    const places = [{ id: 'one', depth: 0, role: 'pond' }];
    const asked = StoodPlaces.asked({ entry: 'one', places, ways: [] }, roles, as, book);
    const plan = StructurePlan.of(StructureStood.of(asked)!);
    const willow = plan.fixtures.find(f => f.prop?.name === 'bank-willow')!;
    const pool = plan.shapes!.marks.find(m => m.lies === 'water')!;
    const [x, y, w, h] = willow.at;
    expect(PlanWalls.holds(pool.at, x + w / 2, y + h / 2)).toBe(false);
    const names = [willow.prop!.name, ...table.cycles.trees!], unit = 16;
    const silhouettes = names.map(name => {
      const fixtures = [{ ...willow, prop: book.patterns.of(name) }];
      const { things, sheet: { from } } = new PlanRelief({ ...plan, fixtures }, unit);
      const base = (y + h / 2 - from.top) * unit, width = new Map<number, number>();
      for (const row of things.surfaces!.values()) {
        for (let i = 0; i < row.length; i += 6) {
          const j = base - row[i + 1]!;
          width.set(j, (width.get(j) ?? 0) + 1);
        }
      }
      const spread = Math.max(...width.values()), trunk = width.get(4)!;
      expect(spread, name).toBeGreaterThan(unit);
      expect(trunk, name).toBeGreaterThan(0);
      expect(trunk, name).toBeLessThan(spread / 2);
      expect(things.canopy!.at.some(v => v > 0)).toBe(true);
      return [...width.entries()].sort(([a], [b]) => a - b).join();
    });
    expect(new Set(silhouettes).size).toBe(names.length);
  });
  it('gives each shrine fitting a distinct silhouette in the sanctuary', () => {
    const roles = StoodPlaces.roles(stands as unknown as StandTable, 'abbey');
    const as = { id: 'test', kind: 'abbey', principle: 'one', seed: 4, land: 'under', theme: 'manor' } as const;
    const places = [{ id: 'one', depth: 0, role: 'shrine' }];
    const asked = StoodPlaces.asked({ entry: 'one', places, ways: [] }, roles, as, book);
    const plan = StructurePlan.of(StructureStood.of(asked)!);
    expect(plan.fixtures.some(f => f.kind === 'tree' || f.kind === 'cypress')).toBe(false);
    const shrine = plan.fixtures.find(f => f.kind === 'shrinework')!;
    expect(table.cycles.shrine).toContain(shrine.prop!.name);
    const shapes = table.cycles.shrine!.map(name => {
      const fixtures = [{ ...shrine, prop: book.patterns.of(name) }];
      const { things } = new PlanRelief({ ...plan, fixtures }, 14);
      const pixels = new Set<number>();
      for (const row of things.surfaces!.values()) {
        for (let i = 0; i < row.length; i += 6) { pixels.add(row[i + 1]! * things.wide + row[i]!); }
      }
      expect(pixels.size, name).toBeGreaterThan(40);
      return [...pixels].sort((a, b) => a - b).join();
    });
    expect(new Set(shapes).size).toBe(shapes.length);
  });
  it('fits a great instrument into the commons and keeps its parts together when the map turns', () => {
    const roles = StoodPlaces.roles(stands as unknown as StandTable, 'academy');
    const places = [{ id: 'one', depth: 0, role: 'commons' }];
    const as = { id: 'test', kind: 'academy', principle: 'one', seed: 4, land: 'under', theme: 'manor' } as const;
    const asked = StoodPlaces.asked({ entry: 'one', places, ways: [] }, roles, as, book);
    const plan = StructurePlan.of(StructureStood.of(asked)!);
    expect(PlanChecks.wrong(plan)).toEqual([]);
    const instrument = plan.fixtures.find(f => f.kind === 'instrument')!;
    expect(instrument.at[2]).toBeGreaterThanOrEqual(5);
    expect(table.cycles.instruments).toContain(instrument.prop!.name);
    expect(PlanTurn.of(plan).fixtures.find(f => f.kind === 'instrument')!.prop).toEqual(instrument.prop);
    const bare = new PlanRelief({ ...plan, fixtures: [] }, 8).picture().rgba;
    const seen = new Set(table.cycles.instruments!.map(name => {
      const fixtures = [{ ...instrument, prop: book.patterns.of(name) }];
      return Bun.hash(new PlanRelief({ ...plan, fixtures }, 8).picture().rgba);
    }));
    expect(seen.has(Bun.hash(bare))).toBe(false);
    expect(seen.size).toBe(table.cycles.instruments!.length);
  });
});

describe('furnishing a room', () => {
  const { table, book, stood } = Kept;
  it('keeps the green bed inside six pockets and above the feet as the billiard table turns', () => {
    const plan = StructurePlan.of(stood('library', 'under')), [x, y] = plan.rooms[0]!.at, unit = 24;
    for (const facing of [0, 1, 2, 3] as const) {
      const [w, h] = facing % 2 ? [4, 2] : [2, 4];
      const at = [x + 1, y + 2, w, h] as const;
      const fixtures = [{ kind: 'billiard' as const, at, facing, room: 'one' }];
      const { things, sheet: { from } } = new PlanRelief({ ...plan, fixtures }, unit);
      const pockets = new Set<string>();
      let green = 0;
      for (const [foot, row] of things.surfaces!) {
        for (let i = 0; i < row.length; i += 6) {
          const u = (row[i]! + 0.5) / unit + from.left - at[0], v = foot / unit + from.top - at[1];
          const [a, b] = facing % 2 ? [u, v] : [v, u];
          if (row[i + 3]! > 2 * row[i + 2]!) { green++; }
          if (row[i + 2]! < 29 && Math.abs(0.84 - Math.abs(1 - b)) < 0.08 && foot - row[i + 1]! > unit * 0.6) {
            pockets.add(Math.round(a / 2) + '/' + Math.round(b / 2));
          }
        }
      }
      expect(green).toBeGreaterThan(4 * unit * unit);
      expect(pockets.size).toBe(6);
    }
  });
  it('carries the pall on two poles and sets the stone lid on a solid tomb', () => {
    const plan = StructurePlan.of(stood('library', 'under')), [x, y] = plan.rooms[0]!.at, unit = 40;
    for (const kind of ['bier', 'tomb'] as const) {
      const at = [x + 2, y + 2, 1, 2] as const, fixtures = [{ kind, at, facing: 1 as const, room: 'one' }];
      const { things, sheet: { from, wide } } = new PlanRelief({ ...plan, fixtures }, unit);
      const height = (u: number, v: number) =>
        things.high[(at[1] - from.top) * unit * wide + v * wide + (at[0] - from.left) * unit + u]!;
      expect(height(20, 40)).toBeGreaterThan(unit * (kind === 'tomb' ? 0.6 : 0.4));
      if (kind === 'bier') {
        expect(height(20, 9)).toBe(0);
        expect(height(6, 9)).toBeGreaterThan(0);
        expect(height(33, 9)).toBeGreaterThan(0);
      } else { expect(height(20, 9)).toBeGreaterThan(0); }
    }
  });
  it('chooses a solid fitting from every cycle at its own size and draws it from each side', () => {
    const items = Inventory.all(), plan = StructurePlan.of(stood('shop'));
    const [x, y] = plan.rooms[0]!.at, seen = new Set<number | bigint>();
    const rolesByCycle = [['stalls', 'ward'], ['seats', 'solar'], ['machines', 'shop'], ['baths', 'prior']] as const;
    for (const [name, role] of rolesByCycle) {
      const { kinds, across, along } = table.fixtureCycles[name]!;
      const chosen = new Set<StructureThing>();
      for (let seed = 0; seed < 32; seed++) {
        const pieces = book.pieces(role, [], String(seed));
        const pick = pieces.find(p => kinds.includes(p.kind))!;
        expect(pick).toMatchObject({ across, along });
        chosen.add(pick.kind);
      }
      expect(chosen).toEqual(new Set(kinds));
      for (const kind of kinds) {
        const item = items.find(i => i.id === kind && i.group === 'fixture');
        expect(item).toMatchObject({ cycle: name, size: [across, along] });
        const at = [x + 2, y + 1, across, along] as const;
        let sample: typeof plan = { ...plan, fixtures: [{ kind, at, facing: 1 as const, room: 'one' }] };
        for (let i = 0; i < 4; i++) {
          expect(PlanSolids.of(sample)).toHaveLength(1);
          const pic = new PlanRelief(sample, 10).picture('one');
          if (i === 0) { seen.add(Bun.hash(pic.rgba)); }
          sample = PlanTurn.of(sample);
        }
      }
    }
    expect(seen.size).toBe(Object.values(table.fixtureCycles).flatMap(c => c.kinds).length);
  });
  it('leaves a strip of floor for customers even after the court is furnished', () => {
    const stalls = table.fixtureCycles.stalls!.kinds;
    for (const key of ['market', 'gates', 'wares', 'fair']) {
      let plan = StructurePlan.of(stood('ward', 'forest', key));
      for (let i = 0; i < 4; i++) {
        const stall = plan.fixtures.find(f => stalls.includes(f.kind))!;
        if (stall.facing === 1) {
          const [x, y, w, h] = stall.at;
          expect([w, h]).toEqual([3, 2]);
          expect(plan.fixtures.some(({ at: [a, b, u, v] }) =>
            a < x + w && a + u > x && b <= y + h && b + v > y + h)).toBe(false);
        }
        plan = PlanTurn.of(plan);
      }
    }
  });
  it('keeps a reading table among the shelves with the chairs facing its edges', () => {
    const plan = StructurePlan.of(stood('library'));
    const { fixtures } = plan, desk = fixtures.find(f => f.kind === 'table')!;
    expect(table.cycles.tables).toContain(desk.prop!.name);
    expect(desk.laid).toBe('volumes');
    expect(fixtures.filter(f => f.kind === 'shelf').length).toBeGreaterThan(1);
    const [x, y, w, h] = desk.at, seats = fixtures.filter(f => f.kind === 'chair');
    expect(seats).toHaveLength(4);
    for (const { at: [u, v], facing, prop } of seats) {
      expect(table.cycles.chairs).toContain(prop!.name);
      const a = u + [1, 0, -1, 0][facing]!, b = v + [0, 1, 0, -1][facing]!;
      expect(a >= x && a < x + w && b >= y && b < y + h).toBe(true);
    }
    const armour = stood('armoury').fixtures.filter(f => f.kind === 'armour');
    expect(armour).toHaveLength(2);
    expect(table.cycles.armours).toContain(armour[0]!.prop!.name);
  });
  it('draws a different pair of objects from each land', () => {
    const lands = ['forest', 'snow', 'desert', 'under', 'ash', 'shore'] as const;
    const pairs = lands.flatMap(land => {
      const names = stood('garden', land).fixtures.filter(f => f.kind === 'wayside').map(f => f.prop!.name);
      expect(names).toEqual([...table.cycles[land]!]);
      return names;
    });
    expect(new Set(pairs).size).toBe(12);
  });
  it('weaves a distinct device for each class and ancestry', () => {
    expect(Object.keys(table.classes).sort()).toEqual(Object.keys(classes).sort());
    const plan = StructurePlan.of(stood('lecture', 'snow')), shapes = plan.shapes!;
    const wall = shapes.hangings!.find(h => h.side === 3)!;
    for (const [role, pairs] of [['lecture', table.classes], ['hall', table.ancestries]] as const) {
      const forms = new Map<string, typeof wall.cloth>();
      for (let i = 0; i < 500 && forms.size < Object.keys(pairs).length; i++) {
        const cloth = book.hanging(role, String(i), 'snow')!;
        forms.set(cloth.devices.join(), cloth);
      }
      expect([...forms.keys()].sort()).toEqual(Object.values(pairs).map(pair => pair.join()).sort());
      const images = [...forms.values()].map(cloth => {
        const hangings = [{ ...wall, cloth }], fixtures: typeof plan.fixtures = [];
        const { things } = new PlanRelief({ ...plan, fixtures, shapes: { ...shapes, hangings } }, 18);
        return Bun.hash(JSON.stringify([...things.surfaces!.values()]));
      });
      expect(new Set(images).size).toBe(forms.size);
    }
  });
  it('hangs cloth clear of glass and openings and only on a known wall', () => {
    const record = stood('gatehall'), plan = StructurePlan.of(record), shapes = plan.shapes!;
    const cloth = shapes.hangings!.find(h => h.side === 3)!;
    expect(cloth.cloth.cut).toBe('pennants');
    const [x, y] = cloth.at;
    for (const window of shapes.windows!.filter(w => w.side === 3)) {
      expect(Math.abs(window.at[0] - x)).toBeGreaterThan((window.wide + cloth.wide) / 2);
    }
    const breaches = [[[x - 0.5, y - 1], [x + 0.5, y - 1], [x + 0.5, y + 1], [x - 0.5, y + 1]]] as const;
    const clear = StructurePlan.of({ ...record, breaches }).shapes!.hangings ?? [];
    expect(clear.every(h => h.side !== 3 || Math.abs(h.at[0] - x) > h.wide / 2 + 0.5)).toBe(true);
    expect(PlanTurn.of(plan).shapes!.hangings).toContainEqual({ ...cloth, at: [plan.height - y, x], side: 0 });
    const hidden = PlanKnown.of(plan, { rooms: new Set(), ways: new Set(), leaving: new Set() });
    expect(hidden.shapes!.hangings).toEqual([]);
  });
});

describe('a builder choosing a map prop', () => {
  const items = Inventory.all();
  it('gives each selection a subject, a source and a usable recipe', () => {
    const picks = items.filter(i => 'pick' in i.value), book = new PropBook(patterns as unknown as PropTable);
    expect(new Set(items.map(i => i.group + '/' + i.id)).size).toBe(items.length);
    expect(items.filter(i => !i.subject || !i.source || !i.use || !i.id)).toEqual([]);
    expect(picks.filter(i => book.patterns.of(i.id).parts.length === 0)).toEqual([]);
    expect(items.filter(i => i.group === 'profession').length).toBe(Object.keys(patterns.professions).length);
    expect(items.find(i => i.id === 'profession/smith')?.rooms).toContain('forge');
    expect(items.find(i => i.id === 'eel-pot')?.cycle).toBe('shore');
    expect(items.find(i => i.id === 'quarries')?.rooms).toContain('library');
    expect(items.find(i => i.id === 'blue-fan')?.rooms).toContain('library');
    expect(items.find(i => i.id === 'alembic')).toMatchObject({ use: 'mechanical', subject: 'production' });
    const pick = items.find(i => i.id === 'walnut-inlay')!;
    const table = { ...patterns, rooms: { study: [pick.value] } } as unknown as PropTable;
    expect(new PropBook(table).pieces('study', [], 'key')[0]?.prop?.name).toBe(pick.id);
  });
  it('counts one kind for repeated placements and keeps the variants off the floor tally', () => {
    const samples = Places.of(items);
    expect(samples.map(s => s.name)).toEqual(['Stately home', 'Temples', 'Palace', 'City quarter',
      'The morning market', 'The rose walk', 'The college quadrangle', 'The pump yard', 'Bell and wheel yard']);
    const home = samples[0]!, { fixtures } = Structures.all().find(s => s.id === 'manor')!;
    const cells = Object.values(home.cells), ids = cells.flatMap(c => Object.keys(c.kinds));
    expect(ids.sort()).toEqual([...new Set(fixtures.map(f => f.kind))].sort());
    expect(cells.reduce((n, c) => n + c.copies, 0)).toBe(fixtures.length);
    expect(home.cells.comfort.kinds.stool).toBe(fixtures.filter(f => f.kind === 'stool').length);
    expect(Places.of(items.filter(i => i.group === 'fixture'))).toEqual(samples);
  });
});

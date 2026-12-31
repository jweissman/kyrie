import { describe, expect, it } from 'bun:test';
import { PlanInk, PlanKnown, StructurePlan, type InkAsked, type InkMarks, type InkName, type PlanRoom, type Structure } from '../src/index';
import academy from './structures/academy.json';

// The names on the plan of a great place, where many rooms are of a kind (OR-13882).
class Academy {
  static readonly record = academy as unknown as Structure;
  static readonly plan = StructurePlan.of(this.record);
  static readonly on = new Map(this.plan.rooms.map(r => [r.id, r] as const));
  static readonly names = Object.fromEntries(this.record.rooms.map(r => [r.id, r.name]));
  static readonly alike = Object.fromEntries(this.record.rooms.flatMap(r => r.alike
    ? [[r.id, { one: r.alike, many: `${r.alike}s` }] as const] : []));
  static marks(more: Partial<InkAsked> = {}, plan = this.plan): InkMarks {
    return PlanInk.marks(plan, { names: this.names, alike: this.alike, here: 'gatehouse', ...more });
  }
  static of({ names }: InkMarks): string[] { return names.map(n => n.lines.join(' ')); }
  // The box a name is written in, in squares, less the little of a wall that it may stand over.
  static box({ lines, at: [x, y], size }: InkName): readonly [l: number, t: number, r: number, f: number] {
    const { unit } = PlanInk;
    const half = (lines.reduce((n, l) => Math.max(n, l.length), 0) * size * 0.47 + size * 0.5) / 2 / unit;
    const tall = lines.length * 1.05 * size / 2 / unit, middle = (y - size * 0.82) / unit + tall;
    const [u, v] = [half, tall].map(n => Math.max(0.01, n - 0.36));
    return [x / unit - u!, middle - v!, x / unit + u!, middle + v!];
  }
  static under(name: InkName): Set<string> {
    const [l, t, r, f] = this.box(name), { width } = this.plan, out = new Set<string>();
    for (const room of this.plan.rooms) {
      const on = room.squares.map(s => [s % width, Math.floor(s / width)] as const);
      if (on.some(([x, y]) => x < r && x + 1 > l && y < f && y + 1 > t)) { out.add(room.id); }
    }
    return out;
  }
  static kind(id: string): string { return this.alike[id]?.one ?? id; }
  static far({ at: [x, y, w, h] }: PlanRoom, [l, t, r, f]: readonly [number, number, number, number]): number {
    return Math.hypot(Math.max(0, x - r, l - x - w), Math.max(0, y - f, t - y - h));
  }
}

describe('the names on the plan of a great place', () => {
  it('stand each on its own floor, or outside the wall and nearer to its own place than to any other', () => {
    for (const size of [8, 14, 24]) {
      const marks = Academy.marks({ size });
      expect(marks.names.length).toBeGreaterThan(8);
      for (const name of marks.names.filter(n => n.id !== 'gatehouse')) {
        const under = [...Academy.under(name)], box = Academy.box(name);
        const far = [...Academy.on.values()].map(r => [Academy.far(r, box), Academy.kind(r.id)] as const);
        const least = far.reduce((n, [d]) => Math.min(n, d), Infinity);
        expect(under).toEqual(name.inside ? [name.id] : []);
        expect(far.filter(([d]) => d <= least + 0.01).map(([, id]) => id)).toContain(Academy.kind(name.id));
      }
    }
  });
  it('are one for each kind of room, and none of them numbered', () => {
    const said = Academy.of(Academy.marks({ size: 8 }));
    expect(said).toContain('the chambers');
    expect(said.filter(n => /court/.test(n))).toEqual(['the courts']);
    expect(said.filter(n => /first|second|third|fourth|fifth|sixth/.test(n))).toEqual([]);
    expect(new Set(said).size).toBe(said.length);
  });
  it('are a room\'s own where the company is, or where it is asked for', () => {
    const third = 'colleges_second_left_arm1', fifth = 'colleges_third_left_arm1';
    const said = Academy.of(Academy.marks({ size: 8, here: third, own: new Set([fifth]) }));
    expect(said.filter(n => /chamber/.test(n)).sort()).toEqual(['the chambers', 'the fifth chamber', 'the third chamber']);
  });
  it('are left off where there is no room for them, but for that of where the company is', () => {
    expect(Academy.of(Academy.marks({ size: 60 }))).not.toContain('the fifth chamber');
    expect(Academy.of(Academy.marks({ size: 60, here: 'colleges_third_left_arm1' }))).toContain('the fifth chamber');
  });
  it('are those of the rooms before those of where the ways go on to, but about the company', () => {
    const { plan: whole } = Academy, unseen = 'commons_chapel', from = 'commons';
    const plan = PlanKnown.of(whole, { rooms: new Set([...Academy.on.keys()].filter(id => id !== unseen)),
      ways: new Set(whole.ways.map(w => w.id)), leaving: new Set() });
    const [near, far] = [from, 'stacks_closed'].map(here =>
      Academy.marks({ size: 14, here, near: true }, plan).names.map(n => n.id)) as [string[], string[]];
    expect(near).toContain(unseen);
    expect(near.indexOf(unseen)).toBeLessThan(near.indexOf('commons_chapel_vestry'));
    expect(far.indexOf(unseen)).toBeGreaterThan(far.indexOf(from));
  });
  it('have ground about them where little is drawn', () => {
    const [x, y, w, h] = PlanInk.frame(Academy.plan), { unit } = PlanInk;
    const [a, b, c, d] = PlanInk.frame(Academy.plan, [200, 10]);
    expect([c, d]).toEqual([200 * unit, h]);
    expect([a + c / 2, b]).toEqual([x + w / 2, y]);
  });
});

import type { Box, Point, PropPatterns, Side } from 'kyr-cartographer';
import { ArenaDraft } from './arena-draft';
import type { Arena } from './arena-types';
import { ArenaSpace } from './arena-space';
import { ArenaWings } from './arena-wings';
import { GreatArcade } from './great-arcade';
import { KingsChapel } from './kings-chapel';
import { KingsKitchens } from './kings-kitchens';
import { KingsLibrary } from './kings-library';
import { Walling, type Recess } from './walling';

// Three great floors side by side in one ring of pillars, open to one another down the middle, so that whoever stands
// at the one end sees to the other, past the tree. It has come up through the middle floor and out at the roof, before
// the high seat. The star of the kings is laid in the floor to the
// west of it, and the moon in that to the east.
export class HallOfTheTree {
  static readonly kind = 'hall-of-the-tree';
  // The stair down, told from the hall's own corner, and the side that it goes down to. What is under the hall hangs by
  // it (UnderTheHall).
  static readonly stair: { at: Box; side: Side } = { at: [264, 83, 5, 2], side: 0 };
  // And the one that is in sight of whoever takes a calling at the crystals, to the floor where a run is fought
  // (TheUndercroft).
  static readonly near: { at: Box; side: Side } = { at: [83, 52, 5, 2], side: 0 };
  private static readonly size: Point = [296, 100];
  private static readonly middles = [62, 148, 234] as const;
  private static readonly deep = 50;
  // The hall with all that is built on to it, one ground.
  static of(key: string, props: PropPatterns): Arena {
    return ArenaSpace.of(this.alone(key, props), {
      throne: { room: 'hall', at: [148, 1.5], side: 3, wide: 1.5, seat: 0.8 },
      south: { room: 'hall', at: [148, 95], side: 1, wide: 10, seat: 0.8 },
      east: { room: 'hall', at: [284, 26], side: 0, wide: 3, seat: 0.8 },
      buttery: { room: 'hall', at: [22, 88], side: 1, wide: 3, seat: 0.8 }
    }).join('throne', KingsChapel.space(), 'nave', { id: 'chapel_door', name: 'the low door', gap: 3.5 })
      .join('south', GreatArcade.space(), 'arch', { id: 'great_arch', name: 'the great arch', gap: 2 })
      .join('east', KingsLibrary.space(), 'entrance', { id: 'library_way', name: 'the way to the library', gap: 4 })
      .join('buttery', KingsKitchens.space(), 'service', {
        id: 'kitchens_way', name: 'the way to the kitchens', gap: 9
      }).done();
  }
  static alone(key: string, props: PropPatterns): Arena {
    const d = new ArenaDraft(key, this.size), { round, cut } = ArenaDraft, { deep } = this;
    d.room('hall', this.walls());
    // About each floor a ring of great pillars, parted wide where the floors look on one another.
    for (const x of this.middles) {
      for (const [px, py] of this.ring(x)) { d.pier(cut([px - 1.7, py - 1.7, 3.4, 3.4], 0.9)); }
    }
    const gone = d.chance.whole('fallen', 0, 3), [fx, fy] = ([[6, 19], [15, 19], [6, 81], [15, 81]] as const)[gone]!;
    for (let i = 0; i < 22; i++) {
      for (const y of [19, 81]) { if (i !== fx || y !== fy) { d.pier(round([this.along(i), y], [1.2, 1.2], 16)); } }
    }
    for (const x of [22, 274]) { for (const y of [31, 69]) { d.pier(round([x, y], [1.2, 1.2], 16)); } }
    this.ruin(d, [Math.floor(this.along(fx)), fy]);
    for (const x of this.middles) { this.floor(d, x); }
    this.star(d, [62, deep]); this.moon(d, [234, deep]); this.aisles(d);
    this.fires(d); this.kings(d); this.wonders(d, props); this.goods(d); this.gates(d); this.crystals(d);
    return ArenaWings.joined(d.done({ kind: 'hall-of-the-tree', name: 'The hall of the tree', start: [62, 50],
      asks: 'Three floors in a row with a tree between: whoever holds an end sees the whole '
        + 'length, so cross by way of the roots.' },
    { theme: 'dusk', land: 'under', wall: 1.9, thick: 0.6, foot: 1.6,
      trees: [{ key: `hall ${key}`, at: [148, deep], trunk: 9, crown: [58, 48] }] }), []);
  }
  private static along(i: number): number { return 22 + i * 12; }
  // Six across and four down, the two middle ones of each side standing well apart.
  private static ring(x: number): Point[] {
    const down = [30, 41, 59, 70], out: Point[] = [];
    for (let i = 0; i < 6; i++) { for (const y of [30, 70]) { out.push([x - 28 + i * 11.2, y]); } }
    for (const y of down.slice(1, 3)) { out.push([x - 28, y], [x + 28, y]); }
    return out;
  }
  private static chapel(at: number): Recess { return { at, wide: 7, deep: 5, how: 'canted' }; }
  // Chapels down both long sides, with a greater one behind each floor; the high end over the tree; and both ends
  // round.
  private static walls(): Point[] {
    const [a, b, c, e, f, g] = [35, 89, 113, 183, 207, 261].map(at => this.chapel(at - 18));
    const south = [35, 62, 89, 113, 183, 207, 234, 261].map(at => this.chapel(278 - at));
    return new Walling(18, 12)
      .to(278, 12, a!, { at: 44, wide: 18, deep: 7, how: 'round' }, b!, c!,
        { at: 130, wide: 40, deep: 10.5, how: 'round' }, e!, f!, { at: 216, wide: 18, deep: 7, how: 'round' }, g!)
      .to(284, 18).to(284, 82, { at: 32, wide: 24, deep: 9, how: 'round' }).to(278, 88)
      .to(18, 88, ...south.slice(0, 4), { at: 130, wide: 22, deep: 7, how: 'canted' }, ...south.slice(4))
      .to(12, 82).to(12, 18, { at: 32, wide: 24, deep: 9, how: 'round' }).shut();
  }
  // One of the outer rank has come down, and lies in two lengths along its rank.
  private static ruin(d: ArenaDraft, [x, y]: Point): void {
    d.thing('fallen', [x + 2, y - 1], { size: [3, 2] }).thing('fallen', [x + 6, y], { size: [3, 2] });
    for (const [i, j] of [[0, 0], [1, -1], [0, 1], [5, -2], [7, 3]] as const) { d.thing('rubble', [x + i, y + j]); }
  }
  // Great slabs, and two bands of darker stone about them, the pillars standing on the outer.
  private static floor(d: ArenaDraft, x: number): void {
    const { box } = ArenaDraft, [l, t, w, h]: Box = [x - 28, 30, 56, 40];
    d.mark(box(l, t, w, h), { lies: 'slabs' });
    for (const [inset, wide, tone] of [[0, 4.8, 1], [-2.7, 0.3, 2], [2.7, 0.3, 2], [4.2, 0.2, 1]] as const) {
      const [a, b, c, e] = [l + inset, t + inset, w - 2 * inset, h - 2 * inset];
      d.mark([...box(a, b, c, e), [a, b]], { lies: 'inlay', tone, line: true, wide, through: 0.35 });
    }
  }
  // The star of the kings on a pale disc, a stone at the tip of each of its points.
  private static readonly points = 12.4;
  private static star(d: ArenaDraft, middle: Point): void {
    d.mark(ArenaDraft.round(middle, [15.2, 15.2], 64), { lies: 'inlay', tone: 2, through: 0.72 });
    d.star(middle, this.points);
  }
  // A stone for a class at each, the first of them where whoever looks to the tree looks.
  private static readonly classes = [['mage', 'spire'], ['thief', 'blades'], ['cleric', 'lozenge'], ['bard', 'fan'],
    ['ranger', 'thicket'], ['monk', 'round'], ['mystic', 'hourglass'], ['warrior', 'block']] as const;
  private static crystals(d: ArenaDraft): void {
    const middle: Point = [62, this.deep];
    for (const [i, [of, cut]] of this.classes.entries()) {
      d.crystal(of, cut, ArenaDraft.on(middle, this.points + 0.5, i / 8 * 2 * Math.PI), middle);
    }
  }
  // The moon: a crescent on a dark ground with stars about it, and round that its whole month.
  private static moon(d: ArenaDraft, [x, y]: Point): void {
    const { round, on } = ArenaDraft;
    d.mark(round([x, y], [15.2, 15.2], 64), { lies: 'inlay', tone: 1, through: 0.3 });
    d.rings([x, y], 0.35, [[15.2, 0.5, 2]]);
    // The moon itself is let into the bed of a pool, where it is hardly seen.
    d.pool('moon_pool', [x, y], 19);
    d.mark(this.phase([x, y], 6.6, 0.24), { lies: 'inlay', tone: 2, through: 0.8 });
    // The month goes round as a clock does, the new moon at the top: lit on its right as it grows, then on its left.
    for (let i = 0; i < 12; i++) {
      const at = on([x, y], 12, (i / 12 - 0.25) * 2 * Math.PI);
      d.phase(i, at, 1.75);
      if (i) { d.mark(this.phase(at, 1.5, i <= 6 ? -i / 6 : 2 - i / 6), { lies: 'inlay', tone: 2, through: 0.1 }); }
    }
    for (let i = 0; i < 9; i++) {
      const [a, b] = on([x, y], 1.5 + 5.5 * d.chance.of(`star ${i}`), -0.9 + 1.8 * d.chance.of(`star turn ${i}`));
      const r = 0.35 + 0.3 * d.chance.of(`star size ${i}`);
      d.mark(Array.from({ length: 8 }, (_, k): Point => {
        return on([a, b], k % 2 ? r * 0.3 : r, k * Math.PI / 4);
      }), { lies: 'inlay', tone: 2, through: 0.76 });
    }
  }
  // So much of a moon as is lit, from none to all, on the left of it; or, where it is less than nothing, on the right.
  private static phase([x, y]: Point, r: number, lit: number): Point[] {
    const side = lit < 0 ? 1 : -1, inner = 1 - 2 * Math.abs(lit), n = 20;
    const half = Array.from({ length: n + 1 }, (_, i) => -Math.PI / 2 + i / n * Math.PI);
    return [...half.map((t): Point => [x + side * r * Math.cos(t), y + r * Math.sin(t)]),
      ...half.reverse().map((t): Point => [x + side * r * inner * Math.cos(t), y + r * Math.sin(t)])];
  }
  // Small setts behind the pillars; and a band of dark stone the whole length of the hall, under the long sight-line.
  private static aisles(d: ArenaDraft): void {
    const { box } = ArenaDraft;
    d.mark(box(0, 0, 296, 19), { lies: 'setts' }).mark(box(0, 81, 296, 19), { lies: 'setts' });
    d.mark(box(0, 19, 22, 62), { lies: 'setts' }).mark(box(274, 19, 22, 62), { lies: 'setts' });
    for (const x of [92.5, 178.5]) {
      for (const y of [42.8, 57.2]) {
        d.mark([[x, y], [x + 25, y]], { lies: 'inlay', tone: 1, line: true, wide: 0.6, through: 0.3 });
      }
      for (let i = 0; i < 4; i++) {
        const [a, b] = [x + 3.1 + i * 6.27, 50];
        d.mark([[a - 2.6, b], [a, b - 5], [a + 2.6, b], [a, b + 5]],
          { lies: 'inlay', tone: i % 2 ? 2 : 1, through: 0.55 });
      }
    }
    // Two lines go the whole way round behind the pillars.
    for (const [off, wide, tone] of [[0, 0.7, 1], [1.1, 0.2, 2]] as const) {
      const [a, b, c, e] = [16 + off, 15.2 + off, 264 - 2 * off, 69.6 - 2 * off];
      d.mark([...box(a, b, c, e), [a, b]], { lies: 'inlay', tone, line: true, wide, through: 0.3 });
    }
    d.mark(box(146, 10, 4, 17), { lies: 'carpet', tone: 0 }); d.mark(box(146, 73, 4, 17), { lies: 'carpet', tone: 0 });
  }
  private static fires(d: ArenaDraft): void {
    for (const x of [62, 234]) {
      for (const [a, b] of [[-24, 34], [21, 34], [-24, 63], [21, 63]] as const) {
        d.thing('greatfire', [x + a, b], { size: [3, 3] });
      }
    }
    // About the tree they stand back in the aisles, well away from its boughs.
    const back = [15, 83], by = [15, 36, 62, 83];
    for (const [x, ys] of [[16, back], [104, by], [190, by], [278, back]] as const) {
      for (const y of ys) { d.thing('greatfire', [x, y], { size: [2, 2] }); }
    }
    for (const x of [135, 160]) { d.thing('brazier', [x, 9]); }
    for (const x of [142, 153]) { d.thing('brazier', [x, 92]); }
    // A small flame on either hand of every chapel, and at the ends.
    for (const x of [35, 89, 113, 183, 207, 261].flatMap(at => [at - 6, at + 5])) {
      d.thing('candles', [x, 12]); d.thing('candles', [x, 87]);
    }
    for (const x of [62, 234]) { for (const side of [-7, 6]) { d.thing('brazier', [x + side, 9]); } }
    for (const y of [42, 57]) { d.thing('brazier', [7, y]); d.thing('brazier', [288, y]); }
  }
  // The high seat; kings that lie in the small chapels; and those that stand on either hand of each passage.
  private static kings(d: ArenaDraft): void {
    d.thing('sunthrone', [146, 3], { size: [4, 3] });
    for (const x of [35, 89, 113, 183, 207, 261]) { d.thing('tomb', [x - 1, 91], { size: [2, 1] }); }
    for (const x of [35, 113, 183, 261]) { d.thing('statue', [x - 1, 8]); d.thing('statue', [x, 8]); }
  }
  // One great thing in every recess that is not the high seat's, each in the middle of the floor or of the length that
  // it looks down: a winged victory over the star and the heavens' own engine over the moon, a font and a bell across
  // from them, a king on his seat at the one end and a gate that goes nowhere at the other. Sentinels by the passages.
  private static wonders(d: ArenaDraft, props: PropPatterns): void {
    d.prop('effigy', props.of('winged-victory'), [59, 5.45, 6, 6]).prop('instrument', props.of('great-orrery'), [231, 5.45, 6, 6]);
    d.prop('shrinework', props.of('sun-font'), [61, 91, 2, 2]).prop('shrinework', props.of('hanging-bell'), [233, 91, 2, 2]);
    d.prop('effigy', props.of('seated-colossus'), [3.35, 47, 6, 6]).prop('effigy', props.of('gate-of-giants'), [286.65, 47, 6, 6]);
    for (const x of [97, 110, 183, 196]) {
      for (const y of [37, 60]) { d.prop('effigy', props.of('sentinel'), [x, y, 3, 3]); }
    }
  }
  // Benches in the aisles; stores by the ways in; tables where some have eaten, at the foot of the sun's floor and of
  // the moon's; and urns before those who lie in the chapels.
  private static goods(d: ArenaDraft): void {
    d.heap([24, 12], 5, 3).heap([267, 12], 5, 3).heap([66, 87], 6, 1).heap([225, 87], 6, 1).heap([12, 32], 5, 2);
    d.heap([283, 62], 5, 0);
    for (const x of [40, 80, 118, 172, 212, 252]) {
      d.thing('bench', [x, 15], { size: [4, 1] }).thing('bench', [x, 84], { size: [4, 1] });
    }
    for (const y of [40, 56]) {
      d.thing('bench', [16, y], { size: [1, 4], facing: 0 }).thing('bench', [279, y], { size: [1, 4], facing: 2 });
    }
    for (const x of [58, 230]) {
      d.thing('table', [x, 75], { size: [5, 2] });
      for (const i of [0, 2, 3]) { d.thing('stool', [x + i, 74]).thing('stool', [x + 1 + i, 77]); }
    }
    for (const x of [33, 111, 181, 259]) { d.thing('urn', [x, 90]).thing('urn', [x + 3, 90]); }
  }
  private static gates(d: ArenaDraft): void {
    // The first of its stairs is that whose foot is seen from over it (SeenBelow).
    d.stair(this.near.at, this.near.side, { id: 'near_stair' });
    // The first on the south side is the way to the kitchens (KingsKitchens).
    for (const [i, x] of [22, 48, 76, 101, 195, 220, 248, 274].entries()) {
      if (i) { d.gate([x, 88], 1, { id: `gate_${2 * i + 1}` }); }
      d.gate([x, 12], 3, { id: `gate_${2 * i + 2}` });
    }
    // The eighteenth is the way to the library (KingsLibrary).
    d.gate([12, 26], 2, { id: 'gate_17' }).gate([12, 74], 2, { id: 'gate_19' }).gate([284, 74], 0, { id: 'gate_20' });
    // In the corner that is farthest from the high seat, a stair goes down to what is under the hall.
    d.stair(this.stair.at, this.stair.side);
  }
}

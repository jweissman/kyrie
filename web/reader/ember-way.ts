import type { Ember, EmberField, EmberMotion } from './ember-field';

export type WayId = 'stars' | 'turning' | 'rain' | 'meteors' | 'sign';
// A star of a figure the sparks are to make: across and down its own square (0 to 1), and its magnitude (1 faint to 4).
export type FigureStar = readonly number[];
// Where a spark is to stand, in the page's pixels, and how much heat it keeps there (a star's brightness).
// A figure's star has a depth of its own besides (a near one: larger, by its magnitude).
export type Station = readonly [number, number, number, number?];

// The embers in another motion than the fire's (the owner, 28 December: "they could scatter and become stars, or fall
// to become rain/meteors"; DR-532, DR-533, and OR-535 before them: the cooled sparks settling into the sky). Each is
// the same field, the same sparks and the same light (EmberField, EmberLoop): only what moves a spark differs, so a
// spark is never put somewhere while it is seen, and the passage from the fire into a motion is the motion itself.
// The stars are the game's: where the engine hints the sky behind a page (New Game's and the making's), the frame
// gives them to the field (Backdrop, EmberLoop.move). The rest are tried in the lookbook alone, and no page hints them.
//  - stars: the fire lets go; the sparks are thrown out from its heart, slow, and come to rest each at a place of
//    its own, more of them high than low, keeping a little heat for good (a star's brightness);
//  - turning: the same, and the whole sky turns slowly about a pole, each star carried round it;
//  - rain: the lift fails; a spark slows, hangs and falls, the near quick and long, the far slow and fine, slanted by
//    the wind, and comes again at the top;
//  - meteors: the stars, and now and then one thing crossing the sky, coming up out of the dark as it goes and
//    fading before its end (never there at once: nothing flashes); two sparks are kept dark for it, so that no star
//    is seen to go out;
//  - sign: the stars, the nearest of them making a figure's own stars (a sign of the sky's, from the catalogue).
// The stars are the one sky's (OR-13303): as it turns, or drifts, they go with it (carry), the near the further.
// And under any of them a page may call sparks to places of its own (gather): the sky's instrument calls the nearest
// to the stars of the sign it has come to (SkySparks), so that the figure asked about is made of the title's sparks.
// Each spark is given the free place nearest it as the motion begins, so that the sparks spread to their places and
// few cross (by a place of its own number, every spark crossed the page: a throw of sticks, in a long exposure).
// No chance in it: the places are by their number, the same every time.
export class EmberWay implements EmberMotion {
  static readonly ids: readonly WayId[] = ['stars', 'turning', 'rain', 'meteors', 'sign'];
  // How hard a spark is drawn to its place and how hard the air holds it (a little over critical: it never passes
  // its place), per second squared and per second; nine tenths of the way in about eight seconds.
  static readonly draw = 0.3;
  static readonly hold = 1.15;
  // How hard the fire throws its sparks out as it lets go, px/s on the nearest.
  static readonly thrown = 90;
  // The same for a spark called to a place of the page's: there in about two seconds, and never past it.
  static readonly call: readonly [number, number] = [5, 4.6];
  // The sky's one turn about its pole, in seconds; the pole, as a share of the page.
  static readonly turn = 540;
  static readonly pole: readonly [number, number] = [0.5, 0.42];
  // How fast rain falls, px/s: the farthest, and how much more the nearest.
  static readonly fall: readonly [number, number] = [150, 330];
  // Between meteors, the least and the most, in seconds; how many may cross at once; how long one's tail is, in
  // seconds of its way.
  static readonly between: readonly [number, number] = [3, 8];
  static readonly crossing = 2;
  static readonly tail = 0.32;
  private began?: number;
  private next = 0;
  private count = 0;
  private readonly falling = new Set<number>();
  // Which place each spark was given, by the spark's number in the field.
  private places: number[] = [];
  // The sparks called to places of the page's own, by the spark's number.
  private readonly called = new Map<number, Station>();
  // How far the sky had slid at each spark's depth as it was last carried, and how far it has gone from its place
  // since, in the page's pixels.
  private slid: number[] = [];
  private gone: number[] = [];
  // How far past a side a star goes out, and comes in at the other, in pixels: out of sight at both.
  static readonly past = 40;
  // How near a spark at rest among the stars is drawn at most: its core, and little of its glow.
  static readonly point = 0.34;
  constructor(readonly id: WayId, private readonly figure: readonly FigureStar[] = []) {}
  // The field given a motion, or given back to its fire (no spark left a streak: the fire would throw it up).
  static set(field: EmberField, trial?: EmberWay) {
    field.motion = trial;
    if (!trial) { for (const e of field.embers) { e.spark = false; } }
  }
  // A number from 0 to 1 by a spark's number in the field and a salt: its place, the same every time.
  static unit(i: number, salt: number): number {
    let r = (Math.imul(i + 1, 0x9E3779B1) ^ Math.imul(salt + 1, 0x85EBCA6B)) >>> 0;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  }
  step(field: EmberField, d: number) {
    if (this.began === undefined) { this.begin(field); }
    if (this.id === 'meteors') { this.shoot(field); }
    field.embers.forEach((e, i) => {
      e.px = e.x; e.py = e.y; e.age += d;
      if (this.id === 'rain') { this.rain(field, e, d); }
      else if (this.falling.has(i)) { this.cross(field, e, i, d); }
      else { this.settle(field, e, i, d); }
    });
  }
  // The fire lets go: its sparks thrown out from its heart (the rain's are not: they only stop rising).
  private begin(field: EmberField) {
    this.began = field.t;
    this.next = field.t + EmberWay.between[0];
    if (this.id === 'rain') { return; }
    this.assign(field);
    const hx = field.hearth() * field.w, hy = field.h;
    for (const e of field.embers) {
      const dx = e.x - hx, dy = e.y - hy, far = Math.hypot(dx, dy) || 1, by = EmberWay.thrown * (0.4 + 0.6 * e.z);
      e.vx += dx / far * by; e.vy += dy / far * by;
    }
  }
  // Each place in turn (a figure's stars first) takes the free spark nearest it.
  private assign(field: EmberField) {
    const free = new Set(field.embers.keys());
    this.places = [];
    for (let place = 0; place < field.embers.length; place++) {
      const [x, y] = this.place(field, place, false);
      this.places[EmberWay.nearest(field, free, x, y)] = place;
    }
  }
  // The free spark nearest a point, taken (free no longer); none left, none.
  private static nearest(field: EmberField, free: Set<number>, x: number, y: number): number {
    let nearest = -1, least = Infinity;
    for (const i of free) {
      const e = field.embers[i]!, far = (e.x - x) ** 2 + (e.y - y) ** 2;
      if (far < least) { least = far; nearest = i; }
    }
    free.delete(nearest);
    return nearest;
  }
  // The nearest sparks called to places of the page's own, one each (never one kept dark or crossing); those called
  // before and not again go back to their places in the sky. No places, every spark to its own.
  gather(field: EmberField, to: readonly Station[] = []) {
    this.called.clear();
    const free = new Set([...field.embers.keys()].filter(i => !this.kept(field, i) && !this.falling.has(i)));
    for (const at of to) {
      const i = EmberWay.nearest(field, free, at[0], at[1]);
      if (i >= 0) { this.called.set(i, at); }
    }
  }
  // How deep in the sky a spark's star is (NightSky's depths, 0 far to 1 near), by its number: among the nearer.
  static depth(i: number): number { return 0.5 + 0.35 * EmberWay.unit(i, 21); }
  // How many spans of the page (its width, and a margin out of sight at each side) a point stands out past it: to the
  // left, less than none.
  private static out(field: EmberField, x: number): number {
    return Math.floor((x + EmberWay.past) / (field.w + 2 * EmberWay.past));
  }
  // The stars go with the sky they are of, wherever it is turned to: slide says how far it has slid by now at a depth,
  // in the page's pixels. A star is moved with its place, so nothing chases it; one called to a figure stays where it
  // was called. Gone out past one side it comes in at the other.
  carry(field: EmberField, slide: (depth: number) => number) {
    if (this.began === undefined) { return; }
    const span = field.w + 2 * EmberWay.past;
    field.embers.forEach((e, i) => {
      const now = slide(EmberWay.depth(i)), by = now - (this.slid[i] ?? now);
      this.slid[i] = now;
      if (!by) { return; }
      this.gone[i] = (this.gone[i] ?? 0) + by;
      const over = EmberWay.out(field, this.home(field, i)[0]);
      if (this.called.has(i)) { this.gone[i] += over * span; return; }
      e.x -= by; e.px -= by;
      if (over && over === EmberWay.out(field, e.x)) { this.gone[i] += over * span; e.x -= over * span; e.px = e.x; }
    });
  }
  // Where the spark of this number stands now, and the heat it keeps there.
  station(field: EmberField, i: number): Station {
    return this.called.get(i) ?? this.home(field, i);
  }
  // Its own place in the sky, wherever that has gone.
  private home(field: EmberField, i: number): Station {
    const [x, ...rest] = this.place(field, this.places[i] ?? i, this.kept(field, i));
    return [x - (this.gone[i] ?? 0), ...rest];
  }
  // A place by its number: where it is now, and the heat of the star that stands there (none, for a spark kept dark).
  private place(field: EmberField, i: number, dark: boolean): Station {
    const { w, h } = field, u = EmberWay.unit.bind(null, i);
    const faint = dark ? 0 : 0.18 + 0.7 * Math.pow(u(3), 2);
    if (this.id === 'sign' && i < this.figure.length) {
      const [x = .5, y = .5, m = 1] = this.figure[i]!, side = Math.min(w, h) * 0.56;
      return [w / 2 + (x - .5) * side, h * 0.44 + (y - .5) * side, 0.34 + 0.16 * m, 0.45 + 0.13 * m];
    }
    if (this.id === 'turning') {
      const px = w * EmberWay.pole[0], py = h * EmberWay.pole[1];
      const reach = Math.hypot(Math.max(px, w - px), Math.max(py, h - py)), r = reach * Math.sqrt(u(1));
      const a = 2 * Math.PI * (u(2) + (field.t - (this.began ?? field.t)) / EmberWay.turn);
      return [px + r * Math.cos(a), py + r * Math.sin(a), faint];
    }
    // More of them high than low, each drawn in to a point as it comes to rest, whatever it was as a spark: the night's
    // own stars are points, and a soft disc among them, or behind a word, was no star of theirs (OR-13303). A sign's
    // own stars stand out from a fainter sky.
    return [w * u(1), h * (0.02 + 0.92 * Math.pow(u(2), 1.35)), this.id === 'sign' ? faint * 0.6 : faint,
      EmberWay.point * (0.4 + 0.6 * u(3))];
  }
  // Drawn to its place and held by the air; the air's stirring dying away as the sky cools; its heat to the star's.
  private settle(field: EmberField, e: Ember, i: number, d: number) {
    const [sx, sy, heat, near] = this.station(field, i), [tx, ty] = field.turbulence(e);
    const air = 0.25 * Math.max(0, 1 - (field.t - (this.began ?? field.t)) / 6);
    const [draw, hold] = this.called.has(i) ? EmberWay.call : [EmberWay.draw, EmberWay.hold];
    e.vx += ((sx - e.x) * draw - e.vx * hold + tx * air) * d;
    e.vy += ((sy - e.y) * draw - e.vy * hold + ty * air) * d;
    e.x += e.vx * d; e.y += e.vy * d;
    e.heat += (heat - e.heat) * Math.min(1, d * 0.45);
    if (near !== undefined) { e.z += (near - e.z) * Math.min(1, d * 0.45); }
    if (e.spark && Math.hypot(e.vx, e.vy) < 60) { e.spark = false; }
  }
  // The lift gone: slowing, hanging, falling, slanted by the wind; a streak once it falls, its light kept even as it
  // becomes one; at the foot, come again at the top.
  private rain(field: EmberField, e: Ember, d: number) {
    const [far, near] = EmberWay.fall, [tx] = field.turbulence(e);
    e.vx += ((field.wind(e.x) * 1.6 * (0.3 + 0.7 * e.z) - e.vx) * 1.4 + tx * 0.3) * d;
    e.vy += (far + near * e.z - e.vy) * Math.min(1, d * 0.7);
    e.x += e.vx * d; e.y += e.vy * d;
    e.heat += (0.22 + 0.25 * e.z - e.heat) * Math.min(1, d * 0.5);
    if (!e.spark && e.vy > 120) { e.spark = true; e.heat *= 0.7225; }
    if (e.y > field.h + 30 || e.x < -60 || e.x > field.w + 60) {
      const n = this.count++;
      e.x = field.w * (EmberWay.unit(n, 11) * 1.2 - 0.1); e.y = -20 - 60 * EmberWay.unit(n, 12);
      e.px = e.x; e.py = e.y; e.age = 0;
    }
  }
  // The sparks kept dark for the meteors: the field's last few, which stand as no star.
  private kept(field: EmberField, i: number): boolean {
    return this.id === 'meteors' && i >= field.embers.length - EmberWay.crossing;
  }
  // Now and then a thing crosses the sky: one of the sparks kept dark for it, once its own light is out.
  private shoot(field: EmberField) {
    const i = field.embers.findIndex((e, at) => this.kept(field, at) && !this.falling.has(at) && field.light(e) < 0.01);
    if (field.t < this.next || i < 0) { return; }
    // Its own draws, by its number among the crossings (from a thousand on: apart from the places').
    const u = EmberWay.unit.bind(null, 1000 + this.count++), dim = { i };
    const side = u(1) < 0.5 ? 1 : -1, down = (18 + 22 * u(2)) * Math.PI / 180, speed = 420 + 260 * u(3);
    const x = field.w * (0.5 - side * (0.1 + 0.3 * u(4))), y = field.h * (0.05 + 0.35 * u(5));
    Object.assign(field.embers[dim.i]!, { x, y, px: x, py: y, vx: side * speed * Math.cos(down),
      vy: speed * Math.sin(down), z: 0.6 + 0.4 * u(6), heat: 1, life: 1.1 + 0.5 * u(7), age: 0, spark: true });
    this.falling.add(dim.i);
    const [least, most] = EmberWay.between;
    this.next = field.t + least + (most - least) * u(8);
  }
  // Crossing: straight on, its heat going, its tail behind it; gone out, it is a star again at its place, come up
  // out of the dark.
  private cross(field: EmberField, e: Ember, i: number, d: number) {
    // Its light goes evenly to nothing over its life (a spark's light is its heat's root), never out at a step.
    e.heat = Math.max(0, e.heat - 2 * Math.sqrt(e.heat) * d / e.life);
    e.x += e.vx * d; e.y += e.vy * d;
    e.px = e.x - e.vx * EmberWay.tail / 4; e.py = e.y - e.vy * EmberWay.tail / 4;
    if (e.heat > 0) { return; }
    this.falling.delete(i);
    const [sx, sy] = this.station(field, i);
    Object.assign(e, { x: sx, y: sy, px: sx, py: sy, vx: 0, vy: 0, heat: 0, age: 0, spark: false,
      z: Math.pow(EmberWay.unit(i, 9), 1.6) });
  }
}

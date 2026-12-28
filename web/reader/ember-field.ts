// The embers as a field of particles (the owner, 28 November, evening, OR-2224: "a much more convincing particle sim of
// the embers already there than a completely separate decorative lighting scheme"): sparks going up through the dark
// off a fire out of sight below the page, each carried by its heat, which rises and cools. A hot spark is pale warm
// white and rises fast; as it cools it slows, takes the night's blue-white (the first step of its becoming the sky,
// OR-530) and fades. Each has a depth: the near are larger, quicker and carried further by the wind, the far small,
// slow and dim, so that the dark has depth as they pass one another. The air is never still (a turbulence of a few
// slow waves), and the wind's breath, gust and lull crosses it from the left (OR-1803). Now and then a spark is thrown
// up fast and short-lived, a streak. Every colour is within grey's own range (a spark and not a hue), and nothing
// flashes. No chance in it: drawn from one seed, the same every time.
// Slow (the owner's play, 30 November, night: "think carefully … explore a few different effects"; OR-4853): five
// were built and set side by side on the title at a desk's and a phone's size, a still and two seconds' exposure each
// (scripts/contact-sheet-first.ts's sheets): as they were; slower; fewer and larger; wind-borne; a breathing glow at
// the edge of sight. The slower field kept: its sparks rise at under half the speed, live nearly twice as long, are
// stirred and blown about half as hard and are thrown up as streaks less than half as often, so that the dark keeps
// its depth and its fire below while no track crosses the menu's column in a glance. The fewer and larger were the
// brightest things on the page, set against New Game's own mark; the wind-borne made the gust the thing watched; the
// breathing glow was nothing on a phone and its light rose and fell like a slow blink; as they were, their tracks
// crossed the rows twice a second.
// Varied (the owner, 2 December: "The embers are promising … We should consider enhancing and varying that
// treatment"): the fire below is not one even line of heat. Its heart wanders slowly along the foot of the dark (the
// hearth: most sparks are born about it, the rest anywhere), so that the field leans and thickens now here, now there,
// over a minute or two; and now and then a log settles and a few sparks go up together from one place, a loose
// plume of five to seven that drifts apart as it rises (the dimmest sparks in the air let go for them, none seen to go
// out). Neither is a light: no glow, no band, no flash; the plume's sparks come up out of the dark as any spark does.
// Kept apart from the page (no DOM) so that a spec can step it by a clock of its own; EmberLoop draws it.
export interface Ember {
  x: number; y: number; px: number; py: number; vx: number; vy: number;
  // depth: 0 far to 1 near; heat: 1 new to 0 gone out; life: how long its heat lasts, in seconds.
  z: number; heat: number; life: number; age: number; phase: number; spark: boolean;
  // One of a plume's, gone up with others from one place (EmberField.settle).
  plume?: boolean;
}
export type Rgb = readonly [number, number, number];
// Another motion than the fire's: what the sparks do in a step, given the field (its air, its wind, its sparks). The
// fire's with none set; the stars where the engine hints them (DR-525, EmberLoop.move); the lookbook tries others.
export interface EmberMotion { step(field: EmberField, d: number): void }
export class EmberField {
  // The hot and the cooled, both pale (no channel more than 40 from another: within grey, ColourCensus.greyless).
  static readonly hot: Rgb = [255, 233, 216];
  static readonly cool: Rgb = [212, 224, 248];
  // One spark for so many square pixels of the page, within bounds.
  static readonly per = 11000;
  static readonly fewest = 30;
  static readonly most = 110;
  // The wind's one cycle of breath, gust and lull, in seconds, and how far behind the left the right is reached.
  static readonly cycle = 13;
  static readonly crossing = 3;
  // How hard the wind pushes, in px/s, at a gust's height on the nearest, lightest spark.
  static readonly gust = 25;
  // How hard heat lifts a spark (px/s², the nearest and hottest), and how hard the air stirs it, at its nearest.
  static readonly lift = 30;
  static readonly stir = 24;
  // How long a spark's heat lasts, in seconds, at the least and the most; and how often one is thrown up as a streak.
  static readonly lives: readonly [number, number] = [23, 43];
  static readonly streaks = 0.014;
  // How many of a hundred sparks are born about the hearth, and how far about it (a share of the width); how slowly
  // the hearth wanders (its two waves' periods, in seconds).
  static readonly hearthed = 0.55;
  static readonly spread = 0.14;
  static readonly wander: readonly [number, number] = [71, 113];
  // How long between plumes, at the least and the most, in seconds; and how many go up in one.
  static readonly plumes: readonly [number, number] = [16, 34];
  static readonly plumed: readonly [number, number] = [5, 7];
  // The wind's breath over its cycle (where, how strong), as the motes' had been (a breath, a gust, a lull).
  private static readonly breath: [number, number][] = [[0, 0], [0.18, 0.2], [0.36, 1], [0.48, 0.65], [0.64, 1.4],
    [0.82, 0.35], [1, 0]];
  readonly embers: Ember[] = [];
  private seed: number;
  // When the next plume goes up, by the field's clock.
  private plume = 0;
  // Seconds since the field was lit: the field's one clock, carried on wherever it is drawn.
  t = 0;
  w = 0; h = 0;
  motion?: EmberMotion;
  constructor(seed = 7919) { this.seed = seed >>> 0 || 1; this.plume = this.between(EmberField.plumes); }
  // How many sparks a page of this size holds.
  static count(w: number, h: number): number {
    return Math.max(EmberField.fewest, Math.min(EmberField.most, Math.round(w * h / EmberField.per)));
  }
  // The page's size, now or anew: the sparks kept where they were in its proportion, as many added or let go as it
  // holds.
  size(w: number, h: number) {
    if (w <= 0 || h <= 0) { return; }
    const was = this.w ? [this.w, this.h] : undefined;
    this.w = w; this.h = h;
    if (was) {
      for (const e of this.embers) {
        e.x *= w / was[0]!; e.y *= h / was[1]!; e.px = e.x; e.py = e.y;
      }
    }
    const n = EmberField.count(w, h);
    this.embers.length = Math.min(this.embers.length, n);
    while (this.embers.length < n) { this.embers.push(this.born(true)); }
  }
  // Lit already: a page first drawn with its sparks in the air, as a fire that was burning before it was seen.
  warm(seconds = 9) { for (let s = 0; s < seconds * 30; s++) { this.step(1 / 30); } }
  // On by dt seconds (at most a twentieth: a page put away and come back to does not leap).
  step(dt: number) {
    const d = Math.min(Math.max(dt, 0), 1 / 20);
    this.t += d;
    if (this.motion) { this.motion.step(this, d); return; }
    if (this.t >= this.plume && this.w) { this.settle(); }
    for (let i = 0; i < this.embers.length; i++) {
      const e = this.embers[i]!;
      this.move(e, d);
      if (e.heat <= 0 || e.y < -24 || e.x < -40 || e.x > this.w + 40) { this.embers[i] = this.born(false); }
    }
  }
  private move(e: Ember, d: number) {
    e.px = e.x; e.py = e.y; e.age += d;
    e.heat -= d / e.life;
    // Heat rises: the hotter and the nearer, the harder; the air holds it back.
    const lift = (e.spark ? 260 : EmberField.lift) * (0.2 + 0.8 * Math.max(e.heat, 0)) * (0.45 + 0.55 * e.z);
    const [tx, ty] = this.turbulence(e);
    const pull = this.wind(e.x) * (0.3 + 0.7 * e.z) - e.vx;
    e.vx += (pull * 1.4 + tx) * d;
    e.vy += (-lift - e.vy * 0.9 + ty) * d;
    e.x += e.vx * d; e.y += e.vy * d;
  }
  // The air's own stirring at a spark: a few slow waves across the dark, each spark at its own phase in them.
  turbulence(e: Ember): [number, number] {
    const t = this.t, k = EmberField.stir * (0.4 + 0.6 * e.z);
    return [k * Math.sin(e.y * 0.013 + t * 0.9 + e.phase) * Math.cos(e.x * 0.006 - t * 0.35),
      k * 0.2 * Math.sin(e.x * 0.011 - t * 0.6 + e.phase * 1.7)];
  }
  // The wind at x now: the breath's cycle, reaching the right a little after the left.
  wind(x: number): number {
    const at = ((this.t - (this.w ? x / this.w : 0) * EmberField.crossing) / EmberField.cycle % 1 + 1) % 1;
    const b = EmberField.breath, i = b.findIndex(p => p[0] >= at), [x1, y1] = b[i]!, [x0, y0] = b[Math.max(i - 1, 0)]!;
    const f = x1 > x0 ? (at - x0) / (x1 - x0) : 0, s = f * f * (3 - 2 * f);
    return EmberField.gust * (y0 + (y1 - y0) * s);
  }
  // Where the fire's heart is now along the foot of the dark, as a share of the width: two slow waves.
  hearth(): number {
    const [a, b] = EmberField.wander;
    return 0.5 + 0.3 * Math.sin(2 * Math.PI * this.t / a) * Math.cos(2 * Math.PI * this.t / b + 0.7);
  }
  // A log settles: a few sparks go up together from one place by the hearth, the dimmest in the air given for them.
  private settle() {
    const [least, most] = EmberField.plumed, n = least + Math.floor(this.random() * (most - least + 1));
    const x = this.w * Math.min(0.94, Math.max(0.06, this.hearth() + (this.random() - 0.5) * EmberField.spread));
    const dim = this.embers.map((e, i) => ({ i, light: e.spark ? 1 : this.light(e) }))
      .sort((a, b) => a.light - b.light);
    for (const { i } of dim.slice(0, n)) {
      const e = this.born(false);
      Object.assign(e, { x: x + (this.random() - 0.5) * 18, y: this.h + 4 + 14 * this.random(),
        z: 0.45 + 0.4 * this.random(),
        vy: -12 - 10 * this.random(), heat: 0.9 + 0.1 * this.random(), spark: false, plume: true });
      e.px = e.x; e.py = e.y;
      this.embers[i] = e;
    }
    this.plume = this.t + this.between(EmberField.plumes);
  }
  private between([least, most]: readonly [number, number]): number { return least + (most - least) * this.random(); }
  // A spark's colour at its heat: hot pale warm white, cooling to the night's blue-white.
  static colour(heat: number): Rgb {
    const h = Math.min(Math.max(heat, 0), 1), c = EmberField.cool, w = EmberField.hot;
    return [0, 1, 2].map(i => Math.round(c[i]! + (w[i]! - c[i]!) * h)) as unknown as Rgb;
  }
  // How much light a spark gives: coming up out of the dark at first, then as its heat goes; the far dimmer; a slight
  // unsteadiness, never a blink.
  light(e: Ember): number {
    const rise = Math.min(e.age / 0.6, 1), depth = 0.35 + 0.65 * e.z;
    const flicker = 0.9 + 0.1 * Math.sin(this.t * 7 + e.phase * 5);
    return Math.max(0, rise * Math.pow(Math.max(e.heat, 0), 0.5) * depth * flicker * (e.spark ? 1 : 0.85));
  }
  // How large: the near larger, a cooling spark a little smaller.
  static radius(e: Ember): number {
    return (0.6 + 1.9 * e.z * e.z) * (0.7 + 0.3 * Math.max(e.heat, 0)) * (e.spark ? 0.8 : 1);
  }
  // A new spark at the foot of the dark (anywhere in it, for a field lit already). A few in a hundred are thrown up
  // fast.
  private born(anywhere: boolean): Ember {
    const spark = !anywhere && this.sparks() < 3 && this.random() < EmberField.streaks;
    const z = spark ? 0.7 + 0.3 * this.random() : Math.pow(this.random(), 1.6);
    const about = this.random() < EmberField.hearthed;
    const x = this.w * (about ? Math.min(0.96, Math.max(0.04, this.hearth() + (this.random() + this.random() - 1)
      * EmberField.spread)) : 0.04 + 0.92 * this.random());
    const y = anywhere ? this.h * this.random() : this.h + 6 + 10 * this.random();
    const [least, most] = EmberField.lives;
    const life = spark ? 0.7 + 0.6 * this.random() : least + (most - least) * this.random();
    return { x, y, px: x, py: y, vx: (this.random() - 0.5) * 12, vy: spark ? -140 - 120 * this.random() : -4 - 10 * z,
      z, heat: anywhere ? 0.2 + 0.8 * this.random() : 0.85 + 0.15 * this.random(), life, age: anywhere ? 1 : 0,
      phase: this.random() * Math.PI * 2, spark };
  }
  private sparks(): number { let n = 0; for (const e of this.embers) { if (e.spark) { n++; } } return n; }
  // A small seeded generator (mulberry32): the same field every time.
  private random(): number {
    this.seed = (this.seed + 0x6D2B79F5) >>> 0;
    let r = this.seed;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  }
}

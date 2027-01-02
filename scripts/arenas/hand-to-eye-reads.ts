type Point = readonly [number, number];
// What was to be seen in one frame (shown: when it was; when: the frame's own time, by which whoever walks is moved;
// took: how long its script was): which place, painted how many times yet; what is said; how light it is; how many
// points there are to a square; and where the view and whoever walks are, with their blow, how many bolts there
// are in the air, and how many rings go out from them.
export interface Seen { shown: number; when: number; took: number; place: string; paints: number; words: string;
  light: number; points: number; view: Point; at: Point; swing: number; bolts: number; rings: number;
  outlined: string }
export interface Pressed { what: string; when: number }
// How long after a key its first sign was seen, and how long until all of it was, in milliseconds; and the longest
// that one picture stood meanwhile. Nothing where it never was. behind: how far the view was left by whoever walks, at
// the most, in points of the page.
export interface Read { sign?: number | undefined; whole?: number | undefined; gap: number; behind?: number }

// said: the words are others; struck, signed: a blow or the signature is seen; drawn: there is a first picture of it;
// stepped: whoever walks has gone from where they were first seen.
type So = 'said' | 'struck' | 'signed' | 'drawn' | 'stepped';
// What is read of one act: somebody, or the view, set going along a way, turned to it, or let stand; or the first
// picture in which something is so that was not (HandToEyeReads.so).
export type Reading = { does: 'starts' | 'turns' | 'stops'; of: 'at' | 'view'; way: Point }
  | { does: So } | { does: 'goes'; to: string };

// From the key to the picture, out of all that was seen (scripts/arenas/hand-to-eye.ts): plain reckoning, with no page.
export class HandToEyeReads {
  // How far something goes before the eye has it, in points of the page; and how much of a pace is a start, and all.
  private static readonly least = 0.5;
  private static readonly part = { some: 0.1, most: 0.9 } as const;
  constructor(private readonly seen: readonly Seen[], private readonly key: number) {}
  private get after(): readonly Seen[] { return this.seen.filter(s => s.shown > this.key); }
  get before(): Seen | undefined { return this.seen.filter(s => s.shown <= this.key).at(-1); }
  // The first picture of which something is so, told beside the one that stood as the key was pressed.
  first(so: (now: Seen, was: Seen) => boolean): number | undefined {
    const { before } = this, one = before && this.after.find(s => so(s, before));
    return one && one.shown - this.key;
  }
  // The longest from one picture to the next, until so long after the key.
  gap(until = Infinity): number {
    const times = [this.key, ...this.after.filter(s => s.shown - this.key <= until).map(s => s.shown)];
    return Math.max(0, ...times.slice(1).map((t, i) => t - times[i]!));
  }
  // A page opened: how long until there is a picture of it, and until whoever plays is seen to walk. And from then on,
  // for so long: the longest that one picture stood, and how many stood longer than a screen's frame and a half.
  opening(long = 6000): { shown: Read; longest: Read; late: Read } {
    const walks = this.seen.findIndex((s, i) => i > 0 && this.so('stepped', s, this.seen[i - 1]!));
    const first = this.seen.find(s => s.paints > 0), from = this.seen[walks];
    if (!first || !from) { throw new Error('Nobody was seen to walk as it was opened'); }
    const shown = { sign: first.shown - this.key, whole: from.shown - this.key, gap: 0 };
    return { shown, ...HandToEyeReads.evenly(this.seen.slice(walks), long) };
  }
  static evenly(seen: readonly Seen[], long: number): { longest: Read; late: Read } {
    const until = (seen[0]?.shown ?? 0) + long, times = seen.filter(s => s.shown <= until).map(s => s.shown);
    const stood = times.slice(1).map((t, i) => t - times[i]!), gap = Math.max(0, ...stood);
    return { longest: { sign: gap, gap }, late: { sign: stood.filter(ms => ms > this.late).length, gap } };
  }
  private static readonly late = 25;
  private so(what: So, now: Seen, was: Seen): boolean {
    switch (what) {
      case 'said': return now.words !== was.words;
      case 'struck': return now.swing > 0 && now.swing !== was.swing;
      case 'signed': return now.bolts > was.bolts + 15 || now.rings > was.rings;
      case 'drawn': return now.paints > was.paints && now.light > 0.9;
      case 'stepped': return this.so('drawn', now, was) && Math.hypot(...this.gone(now)) > 0.05;
    }
  }
  private gone({ at: [x, y] }: Seen): [number, number] {
    const [x0, y0] = this.seen.find(s => s.paints > 0)?.at ?? [x, y];
    return [x - x0, y - y0];
  }
  private static leaves(now: Seen, was: Seen): boolean {
    return now.light < 0.95 || now.words !== was.words || now.place !== was.place;
  }
  private static there(to: string, now: Seen): boolean { return now.place === to && now.light > 0.9; }
  reads(how: Reading): Read {
    if (how.does === 'goes') { return this.signs(HandToEyeReads.leaves, HandToEyeReads.there.bind(undefined, how.to)); }
    return 'of' in how ? this[how.does](how.of, how.way) : this.signs(this.so.bind(this, how.does));
  }
  signs(sign: (now: Seen, was: Seen) => boolean, whole = sign): Read {
    const all = this.first(whole);
    return { sign: this.first(sign), whole: all, gap: this.gap(all) };
  }
  // How fast something went from each picture to the next, in points of the page to a second, along a way.
  private paces(of: 'at' | 'view', [x, y]: Point): { shown: number; pace: number }[] {
    return this.seen.slice(1).map((s, i) => {
      const was = this.seen[i]!, ms = s.when - was.when;
      const gone = (s[of][0] - was[of][0]) * x + (s[of][1] - was[of][1]) * y;
      return { shown: s.shown, pace: ms > 0 ? gone * s.points * 1000 / ms : 0 };
    });
  }
  // Somebody, or the view, set going along a way: when it first went, and when it went at its pace.
  starts(of: 'at' | 'view', way: Point): Read {
    const all = this.paces(of, way), after = all.filter(p => p.shown > this.key), { least, part } = HandToEyeReads;
    const pace = HandToEyeReads.middle(after.slice(-12).map(p => p.pace));
    const whole = after.find(p => p.pace > pace * part.most)?.shown;
    const was = this.before?.[of] ?? [0, 0], sign = this.after.find((s, i) =>
      (after[i]?.pace ?? 0) > pace * part.some
      && Math.abs((s[of][0] - was[0]) * way[0] + (s[of][1] - was[1]) * way[1]) * s.points > least)?.shown;
    return { ...this.told(sign, pace > 1 ? whole : undefined), ...of === 'view' && { behind: this.behind(way) } };
  }
  private behind(way: Point): number {
    const { before } = this, { off } = HandToEyeReads;
    return before ? Math.max(0, ...this.after.map(s => off(s, way) - off(before, way))) : 0;
  }
  private static off(this: void, { at, view, points }: Seen, [x, y]: Point): number {
    return ((at[0] - view[0]) * x + (at[1] - view[1]) * y) * points;
  }
  // Turned from one way to another: when it first went there, and when at its pace.
  turns(of: 'at' | 'view', way: Point): Read {
    const after = this.paces(of, way).filter(p => p.shown > this.key), { part } = HandToEyeReads;
    const pace = HandToEyeReads.middle(after.slice(-12).map(p => p.pace));
    const [some, most] = [part.some, part.most].map(share => after.find(p => p.pace > pace * share)?.shown);
    return this.told(some, most);
  }
  // Let stand: when it first went slower, and when it was still.
  stops(of: 'at' | 'view', way: Point): Read {
    const all = this.paces(of, way), after = all.filter(p => p.shown > this.key);
    const pace = HandToEyeReads.middle(all.filter(p => p.shown <= this.key).slice(-12).map(p => p.pace));
    if (pace < 1) { throw new Error('They went nowhere before they were let stand'); }
    const { part } = HandToEyeReads, last = after.findLastIndex(p => Math.abs(p.pace) > pace * 0.02);
    return this.told(after.find(p => p.pace < pace * part.most)?.shown, after[last + 1]?.shown);
  }
  private told(sign?: number, whole?: number): Read {
    const [a, b] = [sign, whole].map(t => t === undefined ? undefined : t - this.key);
    return { sign: a, whole: b, gap: this.gap(b) };
  }
  static middle(all: readonly number[]): number { return [...all].sort((a, b) => a - b)[all.length >> 1] ?? 0; }
}

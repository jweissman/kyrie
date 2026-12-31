// What the gate holds of a new life's first four presses (OR-14009; scripts/quality/first-presses.ts presses them):
// their names, what each is called, and how each is read from the lives pressed. Apart from the presses, as the bands
// are from the walk, so that nothing that asks only for a name loads the engine.
//   s0FirstAtOnce … a1NextRead   of each world and each of two ways to press (at once, or after a reader's pause), the
//                first press; and the slowest of the three after it, which one sum of all four would not have shown (of
//                OR-13897's mends one press had halved and another doubled). Each the least of its rounds over the
//                least of the fixed reckoning's runs between all the lives (SteadyReckoning), as a runner's speed is
//                its own: read by the lives of one world, it had been 12.7 to 16.5 ms in one job. The milliseconds of
//                every press are in the note, with their middle and what was still held
//   pressedUnlike   the lives whose pages or record were not those of the first: a count, and none is let by
export type Pace = 'atOnce' | 'read' | 'whole';
export interface Spread { least: number; median: number }
export interface PressRead { ms: Spread; frame: Spread; held: number }
export interface Pressed { world: World; labels: string[]; rounds: number; by: number; unlike: string[];
  ways: Record<Pace, PressRead[]> }
export type World = typeof PressedMeasures.worlds[number];
type Which = 'First' | 'Next';
export type PressedMeasure = `${World}${Which}${'AtOnce' | 'Read'}` | 'pressedUnlike';
interface Reading { value: number | null; note: string }

export class PressedMeasures {
  static readonly worlds = ['s0', 'kite', 'a1'] as const;
  static readonly paces: readonly Pace[] = ['atOnce', 'read', 'whole'];
  private static readonly held = { AtOnce: { pace: 'atOnce', said: 'at once' },
    Read: { pace: 'read', said: 'after a reader\'s pause' } } as const;
  private static readonly which: Record<Which, string> = { First: 'The first press of a new life',
    Next: 'The slowest of the three presses after it' };
  // Each measure of a time: its name, and what it is read from.
  private static readonly each = this.worlds.flatMap(world => (['AtOnce', 'Read'] as const).flatMap(way =>
    (['First', 'Next'] as const).map(which => ({ name: `${world}${which}${way}` as const, world, which,
      ...this.held[way] }))));
  static readonly timed: PressedMeasure[] = this.each.map(m => m.name);
  static readonly names: PressedMeasure[] = [...this.timed, 'pressedUnlike'];
  // How far each may pass its baseline: of one tree on two of CI's runners, one half again as fast as the other
  // (52988495749 and 52992245339, 31 December), a press at once read 1.33 times the other's at the most, and one after
  // a pause 1.39, for how far the host has read ahead by then is the runner's too.
  static readonly slack = Object.fromEntries(this.each.map(m => [m.name, m.pace === 'read' ? 1.5 : 1.4]));
  static readonly labels = Object.fromEntries([...this.each.map(m => [m.name,
    `${this.which[m.which]} on ${m.world}, ${m.said}, over a fixed reckoning read beside them (times)`]),
  ['pressedUnlike', 'Lives of the same first presses whose pages or record are another\'s']]) as
    Record<PressedMeasure, string>;

  static spread(xs: readonly number[]): Spread {
    const s = [...xs].sort((a, b) => a - b);
    return { least: Math.round(s[0]!), median: Math.round(s[Math.floor((s.length - 1) / 2)]!) };
  }
  // A world pressed on none of its ways is a measure not read, and so one that does not hold.
  static read(all: readonly Pressed[]): Record<PressedMeasure, Reading> {
    const unlike = all.flatMap(p => p.unlike), by = Math.min(...all.map(p => p.by));
    return { ...Object.fromEntries(this.each.map(m => {
      const p = all.find(x => x.world === m.world), presses = p?.ways[m.pace] ?? [];
      const of = m.which === 'First' ? presses.slice(0, 1) : presses.slice(1);
      const ms = of.length ? Math.max(...of.map(x => x.ms.least)) : undefined;
      return [m.name, ms === undefined ? { value: null, note: 'not read' }
        : { value: Math.round(100 * ms / by) / 100, note: this.note(p!, m.pace, `${ms} ms over ${by}`) }];
    })), pressedUnlike: { value: unlike.length, note: unlike.map(x => x.split('\n')[0]).join('; ') || 'none' } } as
      Record<PressedMeasure, Reading>;
  }
  private static note(p: Pressed, pace: Pace, said: string): string {
    const four = p.ways[pace];
    return `${said}; the four, the least of ${p.rounds}: ${this.list(four.map(x => x.ms.least))} ms (the `
      + `middle ${this.list(four.map(x => x.ms.median))}), of it the frame ${this.list(four.map(x => x.frame.least))}, `
      + `still held after each ${this.list(four.map(x => x.held))}; with the world whole `
      + this.list(p.ways.whole.map(x => x.ms.least));
  }
  private static list(xs: number[]): string { return xs.join(', '); }
}

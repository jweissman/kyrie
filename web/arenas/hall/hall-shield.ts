import type { Point } from 'kyr-cartographer';
import type { Happening, Missile } from '../../../src/survival/hall-types';
import { Ward, type Rung, type Warding } from '../../effects/spells/ward';

type Turned = Extract<Happening, { kind: 'turned' }>;
// A pane as it is seen: which way it is from whoever plays, and which way it is turned; how much of it has risen, and
// how lit it is, from 0 to 1; how many blows it has taken; those it rings with; how long it has stood, in seconds; and
// how long since it went, and whether it broke.
interface Pane { way: number; faces: number; up: number; lit: number; took: number; rungs: Rung[]; since: number;
  went?: number; breaks?: boolean }

// The shield of force of whoever plays (HallWard), as it is seen: nothing till a blow comes, and then at once a tall
// pane on the side that it comes from, which rings with it, cracks with every one after the first, and bursts at its
// end if it has been struck hard enough; if not it drops as it came. The rules say when, which way, and how many.
export class HallShield {
  // How long it takes to stand up, and to drop, in milliseconds.
  private static readonly takes = { rises: 90, drops: 150 } as const;
  // After so many blows it bursts as it goes; and how cracked each after the first leaves it.
  private static readonly bears = { blows: 3, cracks: 0.25 } as const;
  // How far whoever is behind it is pushed by a blow, in squares.
  private static readonly pushes = 0.1;
  // It is never turned quite edge on to the eye, or there would be nothing of it to see.
  private static readonly least = 0.55;
  private readonly panes = new Map<number, Pane>();
  private many = 0;
  private push: Point = [0, 0];
  clear(): void {
    this.panes.clear();
    this.push = [0, 0];
  }
  // at: where whoever plays is. flies: what has come through the air, where the blow is that.
  told({ from, pane: n, way }: Turned, [x, y]: Point, flies?: Missile): void {
    const had = this.panes.get(n), key = `shield/${++this.many}`, { pushes } = HallShield;
    const pane = had && had.went === undefined ? had : { way, faces: HallShield.faces(way), up: 0, lit: 0, took: 0,
      rungs: [], since: 0 };
    this.panes.set(n, pane);
    const [dx, dy] = [from[0] - x, from[1] - y], far = Math.hypot(dx, dy) || 1, off = Math.atan2(dy, dx) - way;
    // It is struck on the side that the blow is from, and nobody strikes twice at one place.
    const aside = Math.sin(off) * 0.3 + (this.many * 0.618 % 1 - 0.5) * 0.3;
    const up = flies ? 0.1 : -0.12 + (this.many * 0.382 % 1 - 0.5) * 0.3;
    Object.assign(pane, { took: pane.took + 1, since: 0, rungs: [{ key, at: [aside, up], since: 0, hard: 1,
      ...flies === 'arrow' && { thrown: true } }, ...pane.rungs.slice(0, 1)] });
    this.push = [-dx / far * pushes, -dy / far * pushes];
  }
  // ways: which way each that stands is, as the rules have it.
  on(ms: number, ways: readonly number[] = []): void {
    const { takes: { rises, drops }, bears: { blows } } = HallShield, back = Math.exp(-ms / 70), s = ms / 1000;
    this.push = [this.push[0] * back, this.push[1] * back];
    for (const [n, pane] of this.panes) {
      for (const r of pane.rungs) { r.since += s; }
      pane.rungs = pane.rungs.filter(r => r.since < Ward.lasts.rings);
      pane.since += s;
      if (pane.went !== undefined) { pane.went += s; }
      // One is told of by its first blow before the rules' next word has it among those that stand.
      else if (ways[n] === undefined && pane.since > 0.15) { [pane.went, pane.breaks] = [0, pane.took >= blows]; }
      const drop = pane.went !== undefined && !pane.breaks;
      pane.up = Math.max(0, Math.min(1, pane.up + (drop ? -ms / drops : ms / rises)));
      pane.lit += (Math.exp(-pane.since * 2) - pane.lit) * (1 - Math.exp(-ms / 60));
      if (pane.breaks ? pane.went! > Ward.lasts.breaks : drop && !pane.up) { this.panes.delete(n); }
    }
  }
  // Which way it is turned: the way it is off them, or as near to that as leaves something of its breadth to be seen.
  private static faces(way: number): number {
    const across = Math.cos(way), down = Math.sin(way);
    const seen = Math.max(this.least, Math.abs(down)) * (down < 0 ? -1 : 1);
    return Math.atan2(seen, Math.sign(across) * Math.sqrt(1 - seen * seen));
  }
  // How far whoever plays is put aside by a blow that it has taken, in squares.
  get pushed(): Point { return this.push; }
  // For whoever would have nothing move, a blow is a light that pales, and it comes and goes by paling.
  shown(at: Point, still: boolean): Warding[] {
    const { bears: { cracks } } = HallShield;
    return [...this.panes].filter(([, { up }]) => up > 0).map(([n, pane]) => {
      const { way, faces, up, lit, took, rungs, went, breaks } = pane;
      const [off, turned] = [way, faces].map((a): Point => [Math.cos(a), Math.sin(a)]) as [Point, Point];
      const one = { key: `shield/${n}`, at, off, faces: turned, clear: lit, worn: Math.min(1, (took - 1) * cracks) };
      if (!still) { return { ...one, rises: up, rungs, ...breaks && { broke: went! } }; }
      return { ...one, rises: 1, rungs: [],
        strong: up * (breaks ? Math.max(0, 1 - went! / Ward.lasts.breaks) : 1) };
    });
  }
}

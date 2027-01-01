import type { Point } from 'kyr-cartographer';
import type { Happening, Missile } from '../../../src/survival/hall-types';
import { Ward, type Rung, type Warding } from '../../effects/spells/ward';
import { WardShape } from '../../effects/spells/ward-shape';
import { HallGiven } from './hall-given';

type Turned = Extract<Happening, { kind: 'turned' }>;
// A pane as it is seen: which way it is from whoever plays; how much of it has risen, and
// how lit it is, from 0 to 1; how many blows it has taken; those it rings with; how long it has stood, in seconds;
// how long since it went, and whether it broke, and inward. gives: it throws back what it takes; and then how many more
// there are to be beside it, and how many of them have risen.
interface Pane { way: number; up: number; lit: number; took: number; rungs: Rung[]; since: number;
  went?: number; breaks?: boolean; inward?: boolean; gives?: boolean; sides: number; beside: number }

// The shield of force of whoever plays (HallWard), as it is seen: nothing till a blow comes, and then at once a tall
// pane on the side that it comes from, which rings with it, cracks with every one after the first, and bursts at its
// end if it has been struck hard enough; if not it drops as it came. One that gives back (OR-14348) is never cracked by
// what it takes: it swells and throws that at whoever struck it, others stand up beside it till they are closed all
// round, and at the end all go outward. A club breaks any of them inward. The rules say when, which way, and how many.
export class HallShield {
  // How long it takes to stand up, and to drop, in milliseconds.
  private static readonly takes = { rises: 90, drops: 150 } as const;
  // After so many blows it bursts as it goes; and how cracked each after the first leaves it.
  private static readonly bears = { blows: 3, cracks: 0.25 } as const;
  // How far whoever is behind it is pushed by a blow, in squares.
  private static readonly pushes = 0.1;
  // Of one that gives back: how far apart those are that stand about one, in turns of a circle; and from how far to
  // either side that it covers there are so many more.
  private static readonly closes = { apart: Math.PI / 3, from: [[2.8, 5], [2.2, 4], [1.75, 2]] } as const;
  readonly given = new HallGiven();
  // Whose blow is thrown back: the rules say that first, and then that it was taken.
  private back?: Extract<Happening, { kind: 'returns' }>;
  private readonly panes = new Map<number, Pane>();
  private many = 0;
  private push: Point = [0, 0];
  clear(): void {
    this.panes.clear();
    this.given.clear();
    [this.push, this.back] = [[0, 0], undefined];
  }
  // at: where whoever plays is. throws: what somebody throws, if they do.
  told(r: Happening, at: Point, throws?: (who: string) => Missile | undefined): void {
    if (r.kind === 'returns') { this.back = r; }
    if (r.kind === 'turned') { this.turned(r, at, throws?.(r.who)); }
    const pane = r.kind === 'shatters' ? this.panes.get(r.pane) : undefined;
    if (pane) { Object.assign(pane, { went: 0, breaks: true, inward: true, up: 1 }); }
    if (r.kind === 'gives') {
      this.given.bursts(r.at, r.far, [...this.panes.values()][0]?.way ?? 0);
      this.panes.clear();
    }
  }
  private turned({ who, from, pane: n, way, covers }: Turned, [x, y]: Point, flies?: Missile): void {
    const back = this.back?.who === who ? this.back : undefined, had = this.panes.get(n), key = `shield/${++this.many}`, { pushes } = HallShield;
    const pane = had && had.went === undefined ? had : { way, up: 0, lit: 0, took: 0, rungs: [],
      since: 0, sides: 0, beside: 0 };
    this.panes.set(n, pane);
    const [dx, dy] = [from[0] - x, from[1] - y], far = Math.hypot(dx, dy) || 1, off = Math.atan2(dy, dx) - way;
    // It is struck on the side that the blow is from, and nobody strikes twice at one place.
    const aside = Math.sin(off) * 0.3 + (this.many * 0.618 % 1 - 0.5) * 0.3;
    const up = flies ? 0.1 : -0.12 + (this.many * 0.382 % 1 - 0.5) * 0.3;
    Object.assign(pane, { took: pane.took + 1, since: 0, rungs: [{ key, at: [aside, up], since: 0, hard: 1,
      ...flies === 'arrow' && { thrown: true }, ...back && { back: true } },
      ...pane.rungs.slice(0, 1)] });
    if (back) { this.gives(pane, covers, back); }
    this.push = [-dx / far * pushes, -dy / far * pushes];
  }
  private gives(pane: Pane, covers: number, { from: [x, y], to }: { from: Point; to: Point }): void {
    const { closes: { from } } = HallShield, { off: far } = WardShape, off = Math.hypot(to[0] - x, to[1] - y) || 1;
    Object.assign(pane, { gives: true, sides: from.find(([least]) => covers >= least)?.[1] ?? 0 });
    this.given.throws([x + (to[0] - x) / off * far, y + (to[1] - y) / off * far], to);
    this.back = undefined;
  }
  // ways: which way each that stands is, as the rules have it.
  on(ms: number, ways: readonly number[] = []): void {
    const { takes: { rises, drops }, bears: { blows } } = HallShield, back = Math.exp(-ms / 70), s = ms / 1000;
    this.push = [this.push[0] * back, this.push[1] * back];
    this.given.on(ms);
    for (const [n, pane] of this.panes) {
      for (const r of pane.rungs) { r.since += s; }
      pane.rungs = pane.rungs.filter(r => r.since < Ward.lasts.rings);
      pane.since += s;
      if (pane.went !== undefined) { pane.went += s; }
      // One is told of by its first blow before the rules' next word has it among those that stand.
      else if (ways[n] === undefined && pane.since > 0.15) {
        [pane.went, pane.breaks] = [0, !pane.gives && pane.took >= blows];
      }
      const drop = pane.went !== undefined && !pane.breaks;
      pane.up = Math.max(0, Math.min(1, pane.up + (drop ? -ms / drops : ms / rises)));
      pane.beside = Math.min(pane.sides, pane.beside + s * 14);
      pane.lit += (Math.max(HallShield.clear(pane), Math.exp(-pane.since * 2)) - pane.lit) * (1 - Math.exp(-ms / 60));
      if (pane.breaks ? pane.went! > Ward.lasts.breaks : drop && !pane.up) { this.panes.delete(n); }
    }
  }
  // How full it is of what it has taken, from 0 to 1, if it gives that back: the fuller the clearer it stays, and the
  // larger it is.
  private static full({ gives, took }: Pane): number { return gives ? Math.min(1, took / HallShield.fills.blows) : 0; }
  private static readonly fills = { blows: 10, clear: 0.65, large: 0.22 } as const;
  private static clear(pane: Pane): number { return pane.gives ? 0.25 + this.fills.clear * this.full(pane) : 0; }
  private static large(pane: Pane): number { return 1 + this.fills.large * this.full(pane); }
  // How far whoever plays is put aside by a blow that it has taken, in squares.
  get pushed(): Point { return this.push; }
  // For whoever would have nothing move, a blow is a light that pales, and it comes and goes by paling.
  shown(at: Point, still: boolean): Warding[] {
    const all = [...this.panes].filter(([, { up }]) => up > 0);
    return [...all.map(([n, pane]) => HallShield.one(n, pane, at, still)),
      ...all.flatMap(([n, pane]) => HallShield.others(n, pane, at, still)), ...this.given.panes(still)];
  }
  private static one(n: number, pane: Pane, at: Point, still: boolean): Warding {
    const { way, up, lit, took, rungs, went, breaks, inward, gives } = pane, { bears: { cracks } } = HallShield;
    const one = { key: `shield/${n}`, at, off: [Math.cos(way), Math.sin(way)] as Point, faces: Ward.faces(way),
      large: HallShield.large(pane), clear: lit, worn: gives ? 0 : Math.min(1, (took - 1) * cracks) };
    if (!still) { return { ...one, rises: up, rungs, ...breaks && { broke: went!, inward } }; }
    return { ...one, rises: 1, rungs: [],
      strong: up * (breaks ? Math.max(0, 1 - went! / Ward.lasts.breaks) : 1) };
  }
  // Those that have stood up beside one: first one to either side, and the last behind.
  private static others(n: number, pane: Pane, at: Point, still: boolean): Warding[] {
    const { way, beside, up, lit, breaks, went = 0, inward } = pane, { apart } = HallShield.closes;
    return Array.from({ length: Math.ceil(beside) }, (_, i): Warding => {
      const turn = way + (i % 2 ? -1 : 1) * Math.ceil((i + 1) / 2) * apart, part = Math.min(1, beside - i);
      return { key: `shield/${n}/${i}`, at, off: [Math.cos(turn), Math.sin(turn)], faces: Ward.faces(turn),
        large: HallShield.large(pane), clear: lit * 0.6, worn: 0, rungs: [],
        rises: still ? 1 : part * up, ...still && { strong: part * up },
        ...breaks && { broke: went, inward } };
    });
  }
}

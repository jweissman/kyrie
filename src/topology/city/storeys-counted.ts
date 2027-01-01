import type { Point } from 'kyr-cartographer';
import type { Flight, Laid } from '../arenas/arena-types';

// The rules of a place with height that are read from its plan (DR-738), by their numbers there.
export type StoreyRule = 1 | 2 | 3 | 4 | 5;
// What a place fails in, and where: the lower of two neighbours, or the one layer that it is told of.
export interface StoreyFault { rule: StoreyRule; layer: string; why: string }
interface Layer { laid: Laid; floor: number; up: number; wide: number; on: readonly boolean[] }

// Each storey of a place that is walked is a place of its own, and they are joined in loops (DR-738, OR-14372). Five
// things are counted, of the squares that are gone on and of the stairs, before anything is drawn.
export class StoreysCounted {
  static readonly rules: Readonly<Record<StoreyRule, string>> = { 1: 'a thing and a body of its own on each layer',
    2: 'two ways, of different kinds, between any two neighbours', 3: 'a loop that goes up and comes down elsewhere',
    4: 'from each layer another is seen', 5: 'something under whatever is above' };
  // How far apart two ways are, in squares, that are not one place; how far a floor goes from what it stands on; and
  // how near its edge one looks down from.
  private static readonly apart = 4;
  private static readonly carried = 4;
  private static readonly edge = 2;
  private readonly layers: readonly Layer[];
  // laid: every storey of it, in any order.
  constructor(laid: readonly Laid[]) {
    this.layers = laid.map((one): Layer => {
      const { storeyed, plan, kind } = one, { floor, up } = storeyed!.all.find(s => s.arena === kind)!;
      return { laid: one, floor, up, wide: plan.width, on: plan.floor.map(l => l !== '' && l !== 'water') };
    }).sort((a, b) => a.up - b.up);
  }
  faults(): StoreyFault[] {
    const { layers } = this;
    return [...this.own(), ...layers.slice(0, -1).flatMap((low, i) => this.between(low, layers[i + 1]!))];
  }
  private own(): StoreyFault[] {
    const { layers } = this, told = layers.map(({ laid: { own } }) => own);
    return layers.flatMap(({ laid: { kind } }, i) => {
      const own = told[i], why = !own ? 'nothing is told of it that is its own'
        : told.some((other, k) => k !== i && other?.thing === own.thing) ? `another has ${own.thing} too`
          : told.some((other, k) => k !== i && other?.who === own.who) ? `${own.who} is on another too` : '';
      return why ? [{ rule: 1, layer: kind, why }] : [];
    });
  }
  private between(low: Layer, high: Layer): StoreyFault[] {
    const layer = low.laid.kind, stairs = (low.laid.storeyed!.stairs ?? []).filter(s => s.from === low.up
      && s.to === high.up), kinds = new Set(stairs.map(s => StoreysCounted.sort(s)));
    const all: (StoreyFault | false)[] = [
      (stairs.length < 2 || kinds.size < 2) && { rule: 2, layer, why: stairs.length < 2
        ? `${stairs.length || 'no'} way up` : 'its ways up are all alike' },
      !this.round(stairs, low, high) && { rule: 3, layer, why: 'one goes down by where one came up' },
      !this.seen(low, high) && { rule: 4, layer, why: 'neither is seen from the other' },
      this.hangs(low, high) > 0 && { rule: 5, layer: high.laid.kind, why: `${this.hangs(low, high)} squares hang` }];
    return all.filter(f => f !== false);
  }
  // By how wide it is, how long, and how it lies.
  private static sort({ at: [, , w, h], up }: Flight): string {
    return up % 2 ? `${w} ${h} along` : `${h} ${w} across`;
  }
  // Two stairs, not in one place, between which one can walk both above and below.
  private round(stairs: readonly Flight[], low: Layer, high: Layer): boolean {
    return stairs.some((a, i) => stairs.slice(i + 1).some(b => {
      const [[p, q], [r, s]] = [StoreysCounted.middle(a), StoreysCounted.middle(b)];
      return Math.hypot(r - p, s - q) >= StoreysCounted.apart && [low, high].every(l => this.joined(l, [p, q], [r, s]));
    }));
  }
  private static middle({ at: [x, y, w, h] }: Flight): Point { return [Math.floor(x + w / 2), Math.floor(y + h / 2)]; }
  private joined({ on, wide }: Layer, [a, b]: Point, [c, d]: Point): boolean {
    const gone = new Set([a + b * wide]), next = [a + b * wide], to = c + d * wide;
    for (const at of next) {
      if (at === to) { return true; }
      for (const by of [at % wide ? at - 1 : -1, (at + 1) % wide ? at + 1 : -1, at - wide, at + wide]) {
        if (on[by] && !gone.has(by)) { gone.add(by); next.push(by); }
      }
    }
    return false;
  }
  // Somewhere by the edge of the upper the lower lies open under the sky.
  private seen({ on, wide }: Layer, high: Layer): boolean {
    return on.some((here, at) => here && !high.on[at] && StoreysCounted.near(at, wide, StoreysCounted.edge).some(
      n => high.on[n]));
  }
  // How many squares of the upper have nothing under them: neither ground, nor a wall or a post, near enough to carry
  // them.
  private hangs({ on, wide, laid: { plan, storeyed } }: Layer, high: Layer): number {
    const posts = new Set(plan.fixtures.filter(f => ['pillar', 'column'].includes(f.kind)).map(
      ({ at: [x, y] }) => Math.floor(x + 0.5) + Math.floor(y + 0.5) * wide));
    const built = (at: number): boolean => (storeyed!.masses ?? []).some(({ outline, to, from }) =>
      from <= high.up - 1 && to >= high.up - 1.5 && StoreysCounted.within(outline, at % wide + 0.5,
        Math.floor(at / wide)
        + 0.5));
    const bears = on.map((here, at) => !here || posts.has(at) || built(at));
    return high.on.filter((here, at) => here && on[at] && !bears[at] && !StoreysCounted.near(at, wide,
      StoreysCounted.carried).some(n => bears[n])).length;
  }
  private static near(at: number, wide: number, far: number): number[] {
    const [x, y] = [at % wide, Math.floor(at / wide)], all: number[] = [];
    for (let b = Math.max(0, y - far); b <= y + far; b++) {
      for (let a = Math.max(0, x - far); a <= Math.min(wide - 1, x + far); a++) { all.push(a + b * wide); }
    }
    return all;
  }
  private static within(line: readonly Point[], x: number, y: number): boolean {
    return line.reduce((inside, [ax, ay], i) => {
      const [bx, by] = line[(i + 1) % line.length]!;
      return ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax ? !inside : inside;
    }, false);
  }
}

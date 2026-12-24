import shapes from '../../../data/generation/deep/shapes.json';
import { Content } from '../../content';
import { GraphSolver } from '../../topology/graph-solver';
import type { PlaceGraph } from '../../topology/place-graph';
import { Draw } from '../land/draw';
import type { DeepLink } from './deep-layout';
import type { DeepLevelSpec } from './deep-purposes';

export type Beat = 'arrival' | 'first' | 'second' | 'worst' | 'aside' | 'side';
type Going = 'walk' | 'long' | 'drop';
// A shape as the table has it (data/generation/deep/shapes.json): how much graver a beat's band is, the ways between
// the beats, and how the arrival is shown the level's end.
export interface DeepShape { name: string; threat: Partial<Record<Beat, number>>; ways: [Beat, Beat, Going][];
  met: 'heard' | 'seen' }

// A level drawn as a shape first and given positions second (OR-10896, DR-380): Deem draws the shape, never the one the
// level above has; the level says which of its rooms stands at each beat; and the solver works out where each lies.
export class DeepShapes {
  static readonly setting = Content.settingWith(shapes.tables as never, shapes.templates as never);
  static readonly goes: Record<Going, Pick<DeepLink, 'kind' | 'minutes' | 'oneWay'>> = {
    walk: { kind: 'tunnel', minutes: 2 }, long: { kind: 'crawl', minutes: 6 },
    drop: { kind: 'crawl', minutes: 1, oneWay: true } };
  static readonly dropped = 'the worn chute, feet first';
  static drawn(key: string, above = 'none'): DeepShape {
    return new Content(key, this.setting).generate('drawnShape', { above }) as unknown as DeepShape;
  }
  // Which role stands at each beat of a level.
  static roles(spec: DeepLevelSpec, key: string): Map<Beat, string> {
    const [arrival, first, second, worst] = spec.spine, shaped = spec.shaped;
    if (!arrival || !first || !second || !worst || !shaped) { throw new Error(`Level ${spec.id} cannot be drawn as a shape`); }
    return new Map<Beat, string>([['arrival', arrival], ['first', first], ['second', second], ['worst', worst],
      ['aside', shaped.aside], ['side', new Draw(`${key}:side`).pick(shaped.side)]]);
  }
  // The shape's ways between the rooms at its beats, each called as the level calls its ways.
  static links(shape: DeepShape, spec: DeepLevelSpec, rooms: ReadonlyMap<Beat, string>, key: string): DeepLink[] {
    const draw = new Draw(`${key}:ways`), named = new Set<string>();
    return shape.ways.map(([from, to, going]) => {
      const a = rooms.get(from)!, b = rooms.get(to)!, long = going === 'long' && !named.has('long');
      if (long) { named.add('long'); }
      return { id: `${a}__${b}`, a, b, ...this.goes[going], name: going === 'drop' ? this.dropped
        : draw.pick(long ? spec.shaped!.long : spec.shaped!.walks) };
    });
  }
  // Where each room lies, from the ways alone.
  static cells(entry: string, links: readonly DeepLink[], key: string) {
    const ids = [...new Set([entry, ...links.flatMap(l => [l.a, l.b])])];
    const graph: PlaceGraph = { entry, places: ids.map(id => ({ id, depth: 0 })), ways: [...links] };
    return GraphSolver.lay(graph, new Draw(`${key}:turned`).chance(0.5));
  }
}

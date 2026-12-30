import shapes from '../../../data/generation/deep/shapes.json';
import { GraphSolver } from '../../topology/graph-solver';
import type { PlaceGraph } from '../../topology/place-graph';
import type { Tables } from '../../topology/place-inheriting';
import { PlaceTemplates } from '../../topology/place-templates';
import { Draw } from '../land/draw';
import type { DeepLink } from './deep-layout';
import type { DeepLevelSpec } from './deep-purposes';

export type Beat = 'arrival' | 'first' | 'second' | 'worst' | 'aside' | 'side';
// A shape as it is drawn (data/generation/deep/shapes.json): how much graver a beat's band is, the ways between the
// beats, and how the arrival is shown the level's end.
export interface DeepShape { name: string; threat: Partial<Record<Beat, number>>; met: 'heard' | 'seen';
  ways: ({ a: Beat; b: Beat } & Pick<DeepLink, 'kind' | 'minutes' | 'oneWay'>)[] }

// A level drawn as a shape first and given positions second (OR-10896, DR-380): Deem draws the shape, in the words a
// place is made of (PlaceForms, OR-13782), never the one the level above has; the level says which of its rooms stands
// at each beat; and the solver works out where each lies.
export class DeepShapes {
  private static made?: PlaceTemplates;
  static readonly dropped = 'the worn chute';
  static get places(): PlaceTemplates {
    // Not laid here: a level's rooms are laid by its own key (cells).
    return this.made ??= new PlaceTemplates(shapes.tables as unknown as Tables, shapes.templates, { laid: false });
  }
  static drawn(key: string, above = 'none'): DeepShape {
    const { graph, told } = this.places.draw(key, 'drawnShape', { given: { above } });
    const beat = new Map(graph.places.map(p => [p.id, p.role as Beat]));
    const { name, threat, met } = told as unknown as DeepShape;
    return { name, threat, met, ways: graph.ways.map(({ a, b, kind, minutes, oneWay }) =>
      ({ a: beat.get(a)!, b: beat.get(b)!, kind, minutes, ...oneWay ? { oneWay } : {} })) };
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
    return shape.ways.map(({ a: from, b: to, ...going }) => {
      const a = rooms.get(from)!, b = rooms.get(to)!;
      const long = going.kind === 'crawl' && !going.oneWay && !named.has('long');
      if (long) { named.add('long'); }
      return { id: `${a}__${b}`, a, b, ...going, name: going.oneWay ? this.dropped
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

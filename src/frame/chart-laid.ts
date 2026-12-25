import type { Frame } from '../creation/protocol';
import type { Leaf } from '../presentation/fold';
import type { Screen } from '../presentation/screen-types';
import { Surfaces } from '../presentation/surfaces';
import { MenuTree } from './menu-tree';

// The map's chart as it goes to a client apart from its frame (OR-11326): every journey the map sets out for, by the
// roads and to every other place it draws (Itineraries.charted), and which of them the followed aim's gold is on
// (MenuMarks.journeys). at, place: the frame it goes with, by its revision and where the company is.
export interface ChartSent extends Required<Pick<Screen, 'destinations' | 'roads' | 'mapped'>> {
  at: number; place: string; journeys: Record<string, Leaf[]>;
}
type Told = Pick<Frame, 'screen' | 'leaf' | 'question' | 'revision'>;
// A frame goes with what its rows draw and no more (Itineraries.framed): a life that has the map had paid for the whole
// chart on every page, the map open or not. The map is drawn from the frame with its chart laid on it (on), the same as
// if it had come with it (test/small/chart-laid).
export class ChartLaid {
  // Whether a frame's chart is still to come: the map is had, on land there is a map of.
  static wanted(frame: Pick<Frame, 'screen'>): boolean {
    const { screen } = frame;
    return !screen.mapped && !!screen.region?.land && Surfaces.has(screen, 'the_map');
  }
  // The chart of a frame, from its screen charted (Itineraries.charted).
  static of(frame: Told, { destinations = [], roads = [], mapped = [] }: Screen): ChartSent {
    const lists = { destinations, roads, mapped }, screen = { ...frame.screen, ...lists };
    return { at: frame.revision ?? 0, place: screen.place.id, ...lists,
      journeys: MenuTree.journeys({ screen, leaf: frame.leaf }) };
  }
  // The frame with its chart laid on it; none where the chart is another frame's.
  static on<F extends Told>(frame: F, chart: ChartSent): F | undefined {
    const { at, place, journeys, ...lists } = chart, { question, screen } = frame;
    if (at !== (frame.revision ?? 0) || place !== screen.place.id) { return undefined; }
    return { ...frame, screen: { ...screen, ...lists },
      ...question?.marks ? { question: { ...question, marks: { ...question.marks, journeys } } } : {} };
  }
}

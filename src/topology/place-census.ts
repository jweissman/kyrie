import type { PlaceDrawn, PlaceTemplates } from './place-templates';

// What many draws of one template come to (OR-13782): how many of its keys drew a place, how many had to be drawn
// again first, and how many had every draw refused, so that a life would have its plain shape; with each reason, and
// how often it was given.
export interface PlaceCount {
  keys: number; again: number; fell: string[]; why: [string, number][]; drawn: PlaceDrawn[];
}
export class PlaceCensus {
  static readonly keys = 200;
  // The most that may fall to the plain shape, of so many.
  static readonly most = 2;
  // enough: how many may fall before no more are drawn, as nothing more would be learnt.
  static of(places: PlaceTemplates, template: string, enough = Infinity): PlaceCount {
    const why = new Map<string, number>(), count: PlaceCount = { keys: 0, again: 0, fell: [], why: [], drawn: [] };
    while (count.keys < this.keys && count.fell.length <= enough) {
      const key = `${template}:${count.keys++}`, made = places.draw(key, template);
      for (const reason of made.refused) { why.set(reason, (why.get(reason) ?? 0) + 1); }
      if (made.plain) { count.fell.push(key); } else { count.again += made.refused.length ? 1 : 0; }
      count.drawn.push(made);
    }
    return { ...count, why: [...why].sort((a, b) => b[1] - a[1]) };
  }
}

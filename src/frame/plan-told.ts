import { Floors } from '../presentation/floors';
import type { Screen } from '../presentation/screen-types';
import { Words } from '../presentation/words';

// The plan of a level under ground, in sentences, for a dress that draws no plan (OR-11912: opened there, the
// Spectrum's map had been its page of the character with nothing on it): the level, where the company stands on it, the
// rooms known of it, the ways from it not yet gone, and the levels they have been on.
export class PlanTold {
  // Whether there is a plan to show: below ground or in a building whose plan is kept, with rooms known there.
  static inside(screen: Screen): boolean {
    return !!screen.chart?.places.some(p => !p.external) && Floors.planned(screen);
  }
  // Whether the plan of it is worth its mark on the rail: two rooms of it known at least, or a room of a building that
  // is a floor by itself (the top of a keep) and another floor come to; and light to see by.
  static floor(screen: Screen): boolean {
    if (!PlanTold.inside(screen) || screen.dark) { return false; }
    const { places, levels = [] } = screen.chart!;
    return places.filter(p => !p.external).length > 1 || !!screen.place.planned && levels.length > 1;
  }
  static level(screen: Screen): string {
    return Floors.here(screen)?.title
      ?? Words.upper(screen.chart?.level ?? screen.path.at(-1)?.name ?? screen.place.name);
  }
  static lines(screen: Screen): string[] {
    const chart = screen.chart;
    if (!chart || !PlanTold.inside(screen)) { return []; }
    const named = new Map(chart.places.map(p => [p.id, p.name]));
    const rooms = chart.places.filter(p => !p.external && !p.here);
    const on = [...new Set(chart.edges.filter(e => !e.explored).map(e => `${named.get(e.from)} to ${named.get(e.to)}`))];
    const levels = (chart.levels ?? []).filter(l => !l.here).map(l => l.name), here = Floors.here(screen);
    return [`${PlanTold.level(screen)}. You are at ${screen.place.name}.`,
      ...rooms.length ? [`You know ${Words.listed(rooms.map(p => p.name))}.`] : [],
      ...on.length ? [`Not yet gone: ${on.join('; ')}.`] : [],
      ...here ? here.facts.map(([k, v]) => `${k}: ${v}.`) : [],
      ...levels.length ? [`You have been on ${Words.listed(levels)}.`] : []];
  }
}

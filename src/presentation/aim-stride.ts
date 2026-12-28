import type { AimWays } from './aim-stand';
import type { Continuance } from './aim-answer';
import type { Screen } from './screen-types';
import type { Candidate } from './promotion';

// The gold over ground the company has walked goes as far along the known way as one row here goes, as a way that
// leads on to the unseen does (LeadsOn): the walk about the town, which passes only through places it has been. Home
// with word of the bell and down to the stair again, twelve led lives of sixteen had been led five places each way one
// at a time, eleven of a life's first hundred moves, though the page had the walk from the fallen stones to the inn on
// it all along (the led lives taken apart, OR-11102). Leg by leg still, as any walk goes, and stopped by what stops
// one.
// Never past a place, nor to one, where a band would fall on the company, met already or not: the gold goes there a
// step at a time, and what a row says of a way's danger stays on the way that has it.
export class AimStride {
  // The walk that goes furthest along the way to the lead's step, past where this row goes; none where the row is the
  // furthest there is.
  // on: the places it goes by, where the way is not the aim's (to a light, in the dark with none).
  static of(screen: Screen, ways: AimWays, at: { step: Pick<Candidate, 'exit' | 'choice'>;
    cands: readonly Candidate[]; grave: readonly string[]; on?: readonly string[] }): Candidate | undefined {
    const around = screen.around ?? [], to = this.to(screen, at.step);
    if (!to || !around.length || !ways.been(to)) { return undefined; }
    const on = at.on ?? ways.from(screen.place.id), from = on.indexOf(to);
    if (from < 0) { return undefined; }
    const walks = new Map(around.filter(d => !d.descent && !d.crosses && d.stops?.every(id => ways.been(id)
      && !ways.falls(id))).map(d => [d.id, `travel:${d.id}`]));
    for (const place of on.slice(from + 1).reverse()) {
      const walk = at.cands.find(c => c.choice === walks.get(place) && !c.held && !c.barred
        && !c.marks.some(m => at.grave.includes(m.kind)));
      if (walk) { return walk; }
    }
    return undefined;
  }
  // The aim's ways, but the way out a walk led begins by: it goes the walk's way and no further, and is no gold beside
  // it (at Arannis's house the green had been gilded with the walk through it to the fallen stones; one thread,
  // OR-7700).
  static past(screen: Screen, led: Continuance | undefined, ways: readonly string[]): string[] {
    const walk = led && 'witness' in led ? led.witness : undefined;
    const first = screen.around?.find(d => walk === `travel:${d.id}`)?.stops?.[0];
    const by = new Set(screen.exits.filter(e => first && e.destination.id === first && e.id !== walk).map(e => e.id));
    return [...new Set(ways)].filter(id => !by.has(id));
  }
  // Where a row comes to: a way out's place, a walk's about the town, or the last place of a journey, which is named by
  // the whole it goes to (to Wrayford Bridge, its end under the gatehouse: the aim stopped there, and every street of
  // the town had led back to it, eleven times in a cleric's last thirty moves). To a town one step off along its road
  // too, which is no journey of the page's own but one of the roads'.
  static to(screen: Screen, row: Pick<Candidate, 'exit' | 'choice'>): string | undefined {
    const journey = [...screen.around ?? [], ...screen.destinations ?? [], ...screen.roads ?? []].find(d => row.choice === `travel:${d.id}`);
    return screen.exits.find(e => e.id === row.exit)?.destination.id ?? journey?.stops?.at(-1) ?? journey?.id;
  }
}

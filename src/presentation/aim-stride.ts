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
  // on: the places it goes by, where the way is not the aim's (to a light, in the dark with none). past: the aim's own
  // walk may go on past the last of them, into the site the aim goes on in (Onward).
  // A way down made sure is such a walk too (Descents): past the crypt a company had come home by, the gold had gone
  // down again a room at a time, "Down to the head of the stair" on the page beside it (OR-13449).
  static of(screen: Screen, ways: Pick<AimWays, 'been' | 'falls'> & Partial<Pick<AimWays, 'from'>>,
    at: { step: Pick<Candidate, 'exit' | 'choice'>; cands: readonly Candidate[]; grave: readonly string[];
      on?: readonly string[]; past?: true }): Candidate | undefined {
    const around = screen.around ?? [], to = this.to(screen, at.step), over = this.over(screen, at);
    if (over) { return over; }
    // The aim's own walk has seen to its stops (Onward), a street first seen among them.
    if (!to || !(around.some(d => d.aim && d.stops?.[0] === to) || ways.been(to))) { return undefined; }
    const on = at.on ?? ways.from?.(screen.place.id) ?? [], from = on.indexOf(to);
    if (from < 0) { return undefined; }
    const walks = new Map(around.filter(d => !d.crosses && (d.aim || d.stops?.every(id => ways.been(id)
      && !ways.falls(id)))).map(d => [d.id, `travel:${d.id}`]));
    const end = at.past
      && around.find(d => d.aim && !d.crosses && d.stops?.[0] === to && d.stops.includes(on.at(-1)!));
    for (const place of [...end ? [end.id] : [], ...on.slice(from + 1).reverse()]) {
      const walk = at.cands.find(c => c.choice === walks.get(place) && !c.held && !c.barred
        && !c.marks.some(m => at.grave.includes(m.kind)));
      if (walk) { return walk; }
    }
    return undefined;
  }
  // Where the step leaves the hex, the whole journey the page has laid there, and not the next hex alone: with the
  // crowbar bought, a cleric had gone back to her tower by three rows, a hex to each, "Set out for Winebridge" none of
  // them (OR-14182). Which the map asks after either way.
  private static over(screen: Screen, { step, cands, on }: { step: Pick<Candidate, 'exit'>; cands: readonly Candidate[];
    on?: readonly string[] }): Candidate | undefined {
    const crosses = screen.exits.find(e => e.id === step.exit)?.crosses;
    const laid = crosses ? (screen.destinations ?? []).find(d => on?.slice(1).includes(d.id)) : undefined;
    return laid && (cands.find(c => c.choice === `travel:${laid.id}`) ?? this.setting(laid));
  }
  // A journey the scene has laid, as a row.
  static setting({ id, name, minutes }: NonNullable<Screen['destinations']>[number]): Candidate {
    return { choice: `travel:${id}`, command: `travel:${id}`, kind: 'travel', order: 0, label: `Set out for ${name}`, minutes,
      marks: [], whys: [] };
  }
  // The aim's ways, but the way out a walk led begins by: it goes the walk's way and no further, and is no gold beside
  // it (at Arannis's house the green had been gilded with the walk through it to the fallen stones; one thread,
  // OR-7700).
  static past(screen: Screen, led: Continuance | undefined, ways: readonly string[]): string[] {
    const by = this.begins(screen, led && 'witness' in led ? led.witness : undefined);
    return [...new Set(ways)].filter(id => !by.has(id));
  }
  // Nor is it led plain beside it, whatever else had led it: at the foot of an adit "Up to the adit mouth" had stood
  // under the walk out by it (OR-13449). Nor any walk to a place it goes through: the way out of a deep, under the walk
  // out by it and on to the inn (OR-14182).
  static besides<T extends Pick<Candidate, 'exit' | 'choice'>>(screen: Screen, walk: Pick<Candidate, 'choice'>,
    acts: readonly T[]): T[] {
    const by = this.begins(screen, walk.choice);
    const stops = screen.around?.find(d => walk.choice === `travel:${d.id}`)?.stops ?? [];
    const past = new Set(stops.slice(0, -1).map(id => `travel:${id}`));
    return acts.filter(a => !by.has(a.exit ?? '') && !past.has(a.choice));
  }
  // The place each walk or journey among some rows goes to first, by its command: a step to any other is none of it
  // (LedAgain).
  static first(screen: Screen | undefined, rows: readonly { command?: string }[]): Map<string, string> {
    const by = new Map<string, string>([...screen?.around ?? [], ...screen?.destinations ?? [], ...screen?.roads ?? []]
      .flatMap(d => d.stops?.[0] ? [[`travel:${d.id}`, d.stops[0]] as const] : []));
    return new Map(rows.flatMap(({ command }) => {
      const to = by.get(command ?? '');
      return command && to ? [[command, to] as const] : [];
    }));
  }
  private static begins(screen: Screen, walk?: string): ReadonlySet<string> {
    const first = screen.around?.find(d => walk === `travel:${d.id}`)?.stops?.[0];
    return new Set(screen.exits.filter(e => first && e.destination.id === first && e.id !== walk).map(e => e.id));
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

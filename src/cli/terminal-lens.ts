import type { Glance, Lens } from '../presentation/glance-types';
import type { Choice } from '../presentation/choice-list';
import { LensQuestion, type LensAsked } from '../frame/lens-question';
import type { Listed, Offered } from './terminal';
import type { TerminalMarks } from './terminal-marks';

type Keyed = (o: { choice: string; command?: string }) => string;
// A lens as the terminal lists it (OR-8960; AGENTS.md, one projection): the page of the engine's question of the lens
// (LensQuestion, Question.lenses) the turn stands on, as the page plays it, never every act of the lens flat. Its rows
// the page's, in its order, at most four: each act as the turn lists that act (by the key the turn lists a lens's acts
// by), and a row that turns the lens (a thing gathered by focus, More…, Leave it for now) by the page it turns to
// (Listed.turns: chosen, the lens is listed at that page; no time). The rest the lens's acts on its other pages.
export class TerminalLens {
  static offered(lens: Lens, asked: LensAsked | undefined,
    at: { all: Listed[]; byId: Map<string, Listed>; key: Keyed; marks: TerminalMarks }, key?: string):
    Offered | undefined {
    const level = LensQuestion.shown(asked, key);
    if (!asked || !level) { return undefined; }
    const first = level.rows.map(r => level.to[r.id] ? { id: r.id, name: r.label, time: 0, turns: level.to[r.id]! }
      : TerminalLens.listed(r, at));
    const shown = new Set(first.map(c => c.id)), rest: Listed[] = [];
    for (const l of Object.values(asked.levels)) {
      for (const r of l.rows.filter(x => !l.to[x.id])) {
        const c = TerminalLens.listed(r, at);
        if (!shown.has(c.id)) { shown.add(c.id); rest.push(c); }
      }
    }
    return { all: at.all, first: first.map(c => at.marks.first(c)), lens: { name: lens, more: rest.length }, rest };
  }
  // An act of the lens's page as the turn lists it; one it does not list, by the question's own words and command.
  private static listed(r: Choice, at: { byId: Map<string, Listed>; key: Keyed }): Listed {
    return at.byId.get(at.key({ choice: r.id, ...r.command ? { command: r.command } : {} }))
      ?? { id: r.command ?? r.id, name: r.label, time: 0 };
  }
  // The lens's name and how many of its acts are on its other pages, over its rows.
  static said(lens: Lens, more: number): string { return `(${lens}${more ? ` · ${more} more: all` : ''})`; }
  // Where the rest lies: each lens by how many it holds, as the page's rail opens them; the journeys the page puts on
  // its map (49 in a1's first scene, 42 of them set-outs to places known, had been one list under `all`); and `all`.
  static more(glance: Glance | undefined, all: Listed[], n: number): string {
    const lenses = Object.entries(glance?.lenses ?? {}).map(([name, l]) => `${name} ${l.promoted.length + l.rest.length}`)
      .filter(said => !said.endsWith(' 0'));
    const journeys = all.filter(c => c.id.startsWith('travel:')).length;
    return `(more: ${[...lenses, ...journeys ? [`map ${journeys}`] : [], `all ${n}`].join(' · ')})`;
  }
}

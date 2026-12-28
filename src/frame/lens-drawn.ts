import type { Lens, LensAct, Lensed, Promoted } from '../presentation/glance-types';
import type { Choice } from '../presentation/choice-list';
import { ChoiceIds } from '../presentation/choice-ids';
import type { Screen } from '../presentation/screen-types';
import type { QuarterRow } from '../presentation/quarters';
import { Doable } from '../presentation/doable';
import { MenuModel } from './menu-model';
import type { FourAt } from './four-words';
import type { Part } from './lens-focus';
import { Selection } from './lens-selection';

// What a lens draws, act by act (OR-8098, doc/design/menu-items.md rule 6): worked out once in the engine, from the
// glance's lens (Glance.lenses) and the resting menu, for the lens's question (LensQuestion) and for every client that
// draws a lens, so that the page and the question are one derivation (it had been the page's own, LensRows.of).
// promoted: its four that are acts of their own; opened: its four that are openers (a thing's look with no act of its
// own), drawn as what they open; flat: its rest, by what it is done to; all: every act it draws, in order; kept: what
// the resting scene led with, kept above it (Lensed.kept), taking its places.
export interface Drawn {
  promoted: Promoted[]; opened: Promoted[]; flat: LensAct[]; all: (Promoted | LensAct)[];
  inside: (a: LensAct) => LensAct[]; kept: Promoted[];
}
export class LensDrawn {
  static readonly per = 4;
  // The lens's acts. An opener among them (a thing's look, with no act of its own) is drawn as what it opens, its
  // leaves, and what it opens that the lens gives already is not drawn twice (a door's words); an opener on a way whose
  // every act the lens gives itself (the speaking door's look) is not drawn as well.
  static of(at: FourAt, lens: Lens, lensed: Lensed): Drawn {
    const sel = new Selection(at, lensed, lens === 'things' ? lensed.leaves ?? {} : {});
    const promoted = lensed.promoted.filter(p => !sel.opens(p) && !sel.covered(p)).map(p => this.worded(at, p));
    const opened = lensed.promoted.filter(p => sel.opens(p) && sel.inside(p).length);
    const rest = lensed.rest.flatMap(a => sel.opens(a) ? sel.inside(a) : sel.covered(a) ? [] : [a])
      .map(a => this.worded(at, a));
    const flat = this.grouped(rest).flatMap(g => g.acts);
    const all = [...promoted, ...opened.flatMap(p => sel.inside(p)), ...flat];
    return { promoted, opened, flat, all, inside: sel.inside.bind(sel), kept: lensed.kept ?? [] };
  }
  // A look or a talk that holds one act is that act (Row.only), in its words, not the thing's or the person's name
  // (MT-18, the parity measure's page words: "Talk to Reeve Annis Talfryn" for asking her about the sea-gate).
  static worded<T extends LensAct>(at: FourAt, a: T): T {
    const { glance: g, screen } = at, taking = g?.acts.find(p => p.takes && p.choice === a.choice);
    // A way that takes an aim up as it is gone by says so here too (HeldWay).
    if (taking) { return { ...a, label: taking.label, note: taking.note, takes: true }; }
    const one = g && screen && /#(look|talk)$/.test(a.choice) ? Doable.one(g, screen, a.choice, a.command) : undefined;
    return one?.only ? { ...a, label: one.label, ...!a.command && one.does ? { command: one.does } : {} } : a;
  }
  // Whether the lens is drawn by focus: more than four, or something focused already (LensQuestion).
  static focused(drawn: Drawn, focused: readonly string[] = []): boolean {
    return drawn.all.length + drawn.kept.length > this.per || focused.length > 0;
  }
  // A lens's rest by what it is done to (LensAct.subject): a thing's or someone's acts together under their name.
  static grouped(rest: LensAct[]): { subject?: string; acts: LensAct[] }[] {
    const out: { subject?: string; acts: LensAct[] }[] = [];
    for (const a of rest) {
      const prior = out.at(-1);
      if (prior && a.subject && prior.subject === a.subject) { prior.acts.push(a); continue; }
      out.push({ ...a.subject ? { subject: a.subject } : {}, acts: [a] });
    }
    return out;
  }
  // A lens group's name: someone or something here; the company itself (the time lens's own acts); or what the
  // engine names where the scene draws no one for it (a thing on a way, the way: Lensed.subjects).
  static named(at: FourAt, lensed: Lensed | undefined, subject: string): string {
    if (subject === 'yourself') { return 'Yourself'; }
    const scene = at.menu.scene;
    return [...scene?.subjects ?? [], ...scene?.still ?? []].find(x => x.id === subject)?.name
      ?? lensed?.subjects?.[subject]?.name ?? '';
  }
  // The quarter of the town a way of the places lens goes into, where it is not the one the company is in: such ways,
  // where they do not fit, are one row for the quarter, focused to its ways (AT-04's stopgap; the Wayfinder had set a
  // town out by its quarters, and the lens that replaced it listed every way in the town one row each).
  // The lens's ranked four stay rows of their own; the rest of the company's own quarter is one row too. The four are
  // known by being the lens's promoted, not by a reason carried: a way of the rest carries one too (the churchyard
  // off the drove landing, unvisited, had stood as a row of its own and turned the lens to a fourth page).
  static part(at: FourAt, lens: Lens): Part | undefined {
    const screen = at.screen, quarters = screen?.quarters ?? [];
    const four = new Set(at.glance?.lenses?.[lens]?.promoted.map(p => p.choice) ?? []);
    return lens === 'places' && screen && quarters.length ? this.quarter.bind(undefined, screen, quarters, four)
      : undefined;
  }
  // And a way out of the town into the country about it, or over into the next stretch of it: one row, beyond.
  private static quarter(this: void, screen: Screen, quarters: QuarterRow[], four: Set<string>, a: LensAct):
    ReturnType<Part> {
    if (four.has(a.choice)) { return undefined; }
    const exit = screen.exits.find(e => ChoiceIds.under(a.choice, e.id));
    const dest = exit?.destination.id ?? ChoiceIds.journey(a.choice);
    const q = dest ? quarters.find(x => x.places.includes(dest)) : undefined;
    if (q) { return { key: `quarter:${q.id}`, name: q.here ? `About ${q.name}` : q.name }; }
    return !exit || exit.crosses || !exit.local ? { key: 'quarter:', name: 'Beyond the town' } : undefined;
  }
  // The choice a lens's act is in the menu, where it is one.
  static choice(at: FourAt, id: string): Choice | undefined { return MenuModel.lead(at.menu, id); }
}

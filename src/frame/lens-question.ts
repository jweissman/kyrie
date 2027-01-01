import { ChoiceIds } from '../presentation/choice-ids';
import type { Lens, LensAct, Promoted } from '../presentation/glance-types';
import type { Choice, Tone } from '../presentation/choice-list';
import type { FourAt } from './four-words';
import { LensDrawn, type Drawn } from './lens-drawn';
import { LensFocus, type Row } from './lens-focus';
import { Paging } from './paging';
import { ThingAsked } from './thing-asked';
import type { Menu } from './menu-model';
import { RowDepth, type Depth } from './row-depth';
import { RowStakes } from './row-stakes';
import { RowsApart } from './rows-apart';

// A lens over the place at rest as the engine's question (OR-8098, doc/design/menu-items.md rule 6: "A lens filters
// … Its page is still at most four … Where a lens holds more than four, its fourth is a counted More…"): every page a
// lens can show, worked out once here for every client, each at most four rows, every row of it the engine's. It had
// been the page's own (GlanceStage.Lens, LensFocused): a thing gathered by focus ("Yourself…"), its More… and its
// "Leave it for now" were rows no question held (the census's lens phantoms, 189 on the census walks of 19 December).
// A lens takes no time and changes no world (rule 6), so turning one of its pages is no command: a row that turns
// (a thing gathered by focus, More…, Leave it for now) says which of the lens's pages it turns to (LensLevel.to), and
// the client shows that page; every other row is an act, done by its command.
// levels: each page of the lens, by its key (LensQuestion.key: the things focused, then the page), the first
// LensQuestion.first; rows: its rows in the order drawn, the acts the resting scene keeps above it (Lensed.kept) first
// on the first page of each; focused: the things focused, outermost first; page: which page, of how many.
export interface LensLevel {
  rows: Choice[]; focused: string[]; page: { at: number; of: number }; to: Record<string, string>;
  // Where out of this focus goes (Leave it for now, or Escape): the page of the lens the thing focused stands on.
  back?: string;
  // What the thing focused is (its subject), where one is.
  subject?: string;
}
// depths: each act's on its pages, by its id (RowDepth, OR-8558): its intent drawn where its words would not hold one
// line, as the place's and a talk's rows are, for every client alike.
export interface LensAsked { levels: Record<string, LensLevel>; depths?: Record<string, Depth> }
export class LensQuestion {
  static readonly first = LensQuestion.key([], 0);
  static readonly leave = 'Leave it for now';
  static readonly more = 'More…';
  // How deep a lens is focused at most: a thing, a run of its acts alike, and no further (LensFocus).
  static readonly deepest = 3;
  // A page of a lens by the things focused and its number.
  static key(focused: readonly string[], page: number): string { return JSON.stringify([focused, page]); }
  // The row ids of a lens's own turning rows.
  static unitId(lens: Lens, key: string): string { return `lens:${lens}:focus:${key}`; }
  static leaveId(lens: Lens): string { return `lens:${lens}:leave`; }
  static moreId(lens: Lens): string { return `lens:${lens}:more`; }
  // Every lens the glance gives, asked.
  static all(at: FourAt): Partial<Record<Lens, LensAsked>> {
    const lenses = at.glance?.lenses ?? {};
    return Object.fromEntries(Object.keys(lenses).flatMap(l => {
      const asked = this.of(at, l as Lens);
      return asked ? [[l, asked]] : [];
    }));
  }
  static of(at: FourAt, lens: Lens): LensAsked | undefined {
    const lensed = at.glance?.lenses?.[lens];
    if (!lensed) { return undefined; }
    const drawn = LensDrawn.of(at, lens, lensed), levels: Record<string, LensLevel> = {};
    const named = LensDrawn.named.bind(LensDrawn, at, lensed), part = LensDrawn.part(at, lens);
    const kept = drawn.kept.map(p => this.act(p, lens));
    if (!LensDrawn.focused(drawn)) {
      levels[this.first] = { rows: [...kept, ...drawn.all.map(a => this.act(a, lens))], focused: [],
        page: { at: 0, of: 1 }, to: {} };
      return this.deep(levels, at.menu);
    }
    this.walk({ lens, drawn, named, part, kept, levels }, [], undefined);
    return this.deep(levels, at.menu);
  }
  // The lens's pages with the depths of the acts on them (a row that turns the lens is the lens's own words, short).
  private static deep(levels: Record<string, LensLevel>, menu: Menu): LensAsked {
    const depths: Record<string, Depth> = {}, stakes = new RowStakes(menu);
    for (const l of Object.values(levels)) {
      for (const r of l.rows.filter(x => !l.to[x.id] && !depths[x.id])) {
        depths[r.id] = RowDepth.of(r.label, [], undefined, stakes.of(r));
      }
    }
    return { levels, depths: Object.values(levels).reduce((d, l) => RowsApart.told(d, l.rows), depths) };
  }
  // Each page of the lens focused so far, and of each thing on it gathered by focus, in turn.
  private static walk(at: { lens: Lens; drawn: Drawn; named: (s: string) => string;
    part: ReturnType<typeof LensDrawn.part>; kept: Choice[]; levels: Record<string, LensLevel> }, focused: string[],
    back: string | undefined) {
    const { lens, drawn, levels } = at;
    const view = LensFocus.of(drawn.all, focused, at.named, at.part);
    if (view.focused.length < focused.length || levels[this.key(focused, 0)] || focused.length > this.deepest) {
      return;
    }
    // Leave it for now takes a place of the four where it stands (rule 2: everything counted; OR-9020: the census over
    // every page of a lens found a thing focused beside the place's kept rows drawn five).
    const room = LensDrawn.per - (view.leave && back ? 1 : 0);
    const kept = this.fit(at, room, view.rows.length, !!focused.length);
    // What the first page had no place for of the kept leads the second: a lens puts no act of the scene out of reach.
    const places = Math.max(1, room - 1 - kept.length);
    const left = focused.length ? [] : drawn.kept.filter(p => !kept.some(k => k.id === p.choice));
    const own = this.led(view.rows, places).toSpliced(places, 0, ...left);
    const pages = Paging.of(own, room, 0, { lead: kept.length }).pages;
    const thing = focused[0]?.startsWith('thing:') ? focused[0].slice('thing:'.length) : undefined;
    for (let page = 0; page < pages; page++) {
      const paged = Paging.of(own, room, page, { lead: kept.length }), to: Record<string, string> = {};
      const rows = paged.shown.map(r => {
        if (!LensFocus.unit(r)) { return this.act(r, lens); }
        const id = this.unitId(lens, r.key);
        to[id] = this.key([...focused, r.key], 0);
        return { id, label: r.name, tone: 'thing' as Tone };
      });
      if (view.leave && back) { to[this.leaveId(lens)] = back; }
      if (paged.pages > 1) { to[this.moreId(lens)] = this.key(focused, (paged.at + 1) % paged.pages); }
      levels[this.key(focused, page)] = { focused, page: { at: paged.at, of: paged.pages }, to,
        ...thing ? { subject: thing } : {}, ...back ? { back } : {},
        rows: [...paged.at === 0 ? kept : [], ...rows,
          ...view.leave && back ? [{ id: this.leaveId(lens), label: this.leave, tone: 'company' as Tone }] : [],
          ...paged.pages > 1 ? [{ id: this.moreId(lens), label: this.more, tone: 'company' as Tone,
            note: `${paged.at + 1} of ${paged.pages}` }] : []] };
    }
    // Each thing gathered, focused from the page it stands on, and back to that page.
    for (const r of own) {
      if (!LensFocus.unit(r)) { continue; }
      const on = Array.from({ length: pages }, (_, n) => n)
        .find(n => Paging.of(own, room, n, { lead: kept.length }).shown.includes(r)) ?? 0;
      this.walk(at, [...focused, r.key], this.key(focused, on));
    }
  }
  // The kept rows a page of the room has place for beside the lens's own (rule 2: everything counted): all where those
  // fit beside them, else what they leave. What was turned to is shown: a thing focused whole, where there is room
  // for it, and of a lens one row at least beside the turn of its pages, which two or three kept had filled, with
  // nothing of what was pressed for (the stamps of a strong-box, OR-14236). Of those kept the aim's gold stays first
  // of all, then the way out.
  private static fit({ kept, drawn }: { kept: Choice[]; drawn: Drawn }, room: number, rows: number, opened: boolean):
    Choice[] {
    const n = kept.length + rows <= room ? kept.length : Math.max(0, opened ? room - rows : room - 2);
    const gold = drawn.kept.findIndex(p => !!p.continues);
    const way = drawn.kept.findIndex(p => p.exit === p.choice || !!ChoiceIds.journey(p.choice));
    const first = [...new Set([gold, way, ...kept.keys()])].filter(i => i >= 0).slice(0, n);
    return kept.filter((_, i) => first.includes(i));
  }
  // The lens's own rows, the one that bears the aim's gold first where the first page (first: its places) left it off.
  private static led(rows: Row[], first: number): Row[] {
    const gold = rows.findIndex(r => (LensFocus.unit(r) ? r.acts : [r]).some(a => 'continues' in a && !!a.continues));
    return gold < first ? rows : [rows[gold]!, ...rows.toSpliced(gold, 1)];
  }
  // An act of the lens as a row of its question: by its choice, its words and its command.
  private static act(a: LensAct | Promoted, lens: Lens): Choice {
    const tone: Tone = lens === 'places' ? 'way' : lens === 'people' ? 'person' : lens === 'time' ? 'company' : 'thing';
    const row = { id: a.choice, label: a.label, tone, ...a.command ? { command: a.command } : {},
      ...'disabled' in a && a.disabled ? { disabled: a.disabled } : {}, ...'takes' in a && a.note ? { note: a.note } : {} };
    // A thing of several acts is asked in place of the four (OR-8049), as every row of the place's question asks it.
    return !row.command && !row.disabled && ThingAsked.look.test(row.id) ? ThingAsked.looked(row) : row;
  }
  // The page of a lens shown at a key a client holds (the things focused and the page turned to: LensQuestion.key):
  // that page; else, where the lens no longer has it (an act done, the lens's acts changed), the first page of what is
  // focused; else the lens's first. Every client keeps only the key and asks this (OR-8960: one projection).
  static shown(asked: LensAsked | undefined, key?: string): LensLevel | undefined {
    if (!asked) { return undefined; }
    if (key && asked.levels[key]) { return asked.levels[key]; }
    const focused = key ? (JSON.parse(key) as [string[], number])[0] : [];
    return asked.levels[this.key(focused, 0)] ?? asked.levels[this.first];
  }
  // Of a row in a lens's rows (Row), as LensFocus gives them, the row of the question it is drawn as.
  static rowId(lens: Lens, r: Row): string { return LensFocus.unit(r) ? this.unitId(lens, r.key) : r.choice; }
}

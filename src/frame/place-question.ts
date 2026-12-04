import type { Choice } from '../ui/choice-list';
import type { Frame } from '../creation/protocol';
import type { Offered } from '../presentation/offer';
import type { LensAct, Lensed } from '../presentation/glance-types';
import type { Leaf } from '../presentation/fold';
import { Attending } from '../ui/attention';
import type { MenuNode } from './menu-tree';
import type { Depth } from './row-depth';
import { SpeechOwed } from '../presentation/speech-owed';
import { Doable } from '../presentation/doable';
import type { Owed } from '../presentation/speech-turns';

// The place's question (the owner's playtest of 27 November, OR-1490: "one page, one menu, strict four"): what can be
// done where the company stands, worked out once here for every client, in one menu from one source. Its first page is
// the engine's four (the glance's offer: Offers.scene, the places among them, never beside them); every other row of
// the scene, one flat level (each way, each thing at hand by its look, each person by a talk, each wait), is on the
// pages after it, four at a time, turned by Something else… (focus:page:<n>, a step of the session's focus that takes
// no time), so that nothing the lenses gave is out of reach and nothing stands in a second menu or a block of its own.
<<<<<<< HEAD
// The company's own page (the character, save and Options: the backstage) is the first of them, its own row.
// rows: this page's, in the order drawn, Something else… last; promoted: how many of them lead are the four (the
// first page's); marks: each row's leaves (the four's as the glance leads them, every other as the scene's drawer
// marks it, Something else… the fold of what is not in view); depths: each row's intent, title and why, by its id and
// each of the four by its act's choice too (RowDepths, OR-2223), set as the question is asked (MenuTree.question).
// others: what the question's other pages hold that does something by a command, in their order (PlaceQuestion.others),
// which every client lists beside the page shown (the terminal's rest, the runner's) and none of its own.
export interface PlaceAsked {
  rows: Choice[]; promoted: number; page: { at: number; of: number; top?: number }; marks: Record<string, Leaf[]>;
  depths?: Record<string, Depth>; others?: Elsewhere[];
}
// A row of another page of the question, as a client lists it: by its id, its words and its command.
export interface Elsewhere { id: string; label: string; command: string }
// A page of the question: its rows, the page Something else… (or Back) turns to, and its words.
interface Page { rows: Choice[]; next: number; label: string }
=======
// The company's own page (the character, save and Options: the backstage) is the first of them, its own row. rows: this
// page's acts, in the order drawn; promoted: how many of them lead are the four (the first page's); controls: the
// question's own, never among the acts and never counted in the four (the owner's play, 4 December: five rows on the
// first page, "Something else…" among them; doc/design/four-controls.md): see more (Something else…, More of…) where
// there is a page after this one, and Back where there is one before it, each drawn by every client in one fixed place;
// marks: each row's leaves and each control's (the four's as the glance leads them, every other as the scene's drawer
// marks it, see more the fold of what is ahead, Back of what is behind); depths: each row's intent, title and why, by
// its id and each of the four by its act's choice too (RowDepths, OR-2223), set as the question is asked
// (MenuTree.question).
export interface PlaceAsked {
  rows: Choice[]; promoted: number; page: { at: number; of: number; top?: number }; marks: Record<string, Leaf[]>;
  controls: Choice[]; depths?: Record<string, Depth>;
}
// A page of the question: its rows, the pages see more and Back turn to (none where there is none), and see more's
// words.
interface Page { rows: Choice[]; next?: number; back?: number; label: string }
>>>>>>> 0674e7ec3 (See more and Back are the place's question's own controls, never a fifth act: the first page is the engine's four, and Something else… and Back are carried apart from the rows (PlaceAsked.controls), each marked by the fold of the pages it turns to, drawn by the page on the menu's foot, by the terminal as next and back, the runner as page.next and page.back and the Spectrum at its rows' foot; a page no longer comes round to the first, Back turns back; yes and no a stated direction (doc/design/four-controls.md; OR-7458, OR-7459))
// A kind of row folded into pages of its own (OR-1495), named for what it holds.
interface Kind { id: string; label: string; tone: Choice['tone']; rows: Choice[] }
export class PlaceQuestion {
  static readonly more = 'place:more';
  static readonly back = 'place:back';
  static readonly room = 4;
  static readonly yourself: Choice = { id: 'view:company', label: 'Your character', tone: 'company',
    command: 'view:company' };
  // owed: what the one who last spoke has yet to say, asked for by the row after the four (SpeechOwed).
  static of(frame: Pick<Frame, 'screen' | 'leaf'> & { menu?: MenuNode; combat?: unknown }, page = 0, owed?: Owed):
    PlaceAsked | undefined {
    // The row that asks for the rest stands among the four, not beside them (the owner, 1 December: "five menu
    // actions on one page, which violates the four"): the fourth of the four goes to the head of the rest for it.
    const asked = this.greyed(frame, this.asked(frame, page, owed ? 1 : 0));
    if (!asked || !owed || asked.page.at) { return asked; }
    const at = asked.promoted;
    return { ...asked, rows: [...asked.rows.slice(0, at), SpeechOwed.row(owed), ...asked.rows.slice(at)] };
  }
  // Each row the company has done here with nothing new to give, or a way to a place with nothing new for now, said
  // spent (Glance.spent, Glance.idle: Spent, OR-6700), for every client to draw grey.
  private static greyed(frame: Pick<Frame, 'leaf'>, asked: PlaceAsked | undefined): PlaceAsked | undefined {
    const g = frame.leaf.glance, spent = new Set(g?.spent ?? []), idle = new Set(g?.idle ?? []);
    if (!asked || (!spent.size && !idle.size)) { return asked; }
    return { ...asked, rows: asked.rows.map(c => spent.has(c.id) || (!!c.command && spent.has(c.command))
      || idle.has(/^(?:exit|travel):(.+)$/.exec(c.id)?.[1] ?? '') ? { ...c, spent: true as const } : c) };
  }
  private static asked(frame: Pick<Frame, 'screen' | 'leaf'> & { menu?: MenuNode; combat?: unknown }, page: number,
    reserved = 0): PlaceAsked | undefined {
    const offer = frame.leaf.glance?.offer, menu = frame.menu;
    if (!offer || !menu || frame.combat) { return undefined; }
    const all = [...Attending.all(menu.choices), ...Attending.all(menu.scene.subjects.flatMap(x => x.choices))];
    const offered = offer.primary.map(o => this.alone(frame, menu, this.chosen(all, o), o));
    const led = new Set(offered.flatMap(c => [c.id, c.command ?? '']));
    const four = offered.slice(0, this.room - reserved), bumped = offered.slice(this.room - reserved);
    const own = [this.yourself, ...this.top(menu), ...this.lensed(frame, menu), ...this.used(frame, menu)];
    const rest = [...bumped, ...own
      .filter(c => !led.has(c.id) && !(c.command && led.has(c.command)) && !this.idle(frame, menu, c, led))];
    // All of it on one page where it fits there.
    if (four.length + rest.length <= this.room - reserved) {
      const rows = [...four, ...rest];
      return { rows, promoted: four.length, page: { at: 0, of: 1, top: 1 }, marks: this.marks(menu, rows),
        controls: [] };
    }
    return this.turned(frame, menu, { four, rest, bumped }, page);
  }
  // A row that would do nothing (OR-6160): no command, and no page of its own (a way whose acts an engagement held
  // back); or the look at what the company is engaged in, every move of which is among the four (the cards on the
  // window table while the hand is dealt: its page would be the four again).
  private static idle(frame: Pick<Frame, 'screen'>, menu: MenuNode, c: Choice, led: ReadonlySet<string>): boolean {
    if (c.command || c.focus) { return false; }
    const engaged = frame.screen.warned ? undefined : frame.screen.engaged?.id;
    if (!/#(look|talk)$/.test(c.id)) { return !c.children?.length; }
    if (c.id !== `${engaged}#look`) { return false; }
    const kids = Attending.all(menu.scene.subjects.flatMap(s => s.choices)).find(k => k.id === c.id)?.children ?? [];
    return !Attending.all(kids).some(k => k.command && !led.has(k.id) && !led.has(k.command));
  }
  // The rest chosen by reason (OR-1495: fourteen pages in Iscoed's square had been too many to page through): what is
  // worth doing here leads, each row whose mark bears an opportunity and each way to somewhere not yet seen; the rest
  // folds by what it is, each kind of two rows or more one row that turns to its own pages, named for what it holds
  // (the other ways from here, the others here, the things at hand, yourself). Something else… turns the first pages
  // on, Back turns them back; a kind's own pages turn among themselves (More of…), and Back from the first of them
  // comes to the page its row stands on.
  private static turned(frame: Pick<Frame, 'screen' | 'leaf'>, menu: MenuNode, at: { four: Choice[]; rest: Choice[]; bumped: Choice[] },
    page: number): PlaceAsked {
    const { top, folded, starts } = this.folded(frame, menu, at.rest, at.bumped);
    const pages: Page[] = [{ rows: at.four, ...top.length ? { next: 1 } : {}, label: 'Something else…' },
      ...top.map((p, i) => ({ rows: p, ...i + 1 < top.length ? { next: i + 2 } : {}, back: i, label: 'Something else…' })),
      ...folded.flatMap(k => this.chunk(k.rows).map((rows, i, all) => ({ rows,
        ...i + 1 < all.length ? { next: starts[k.id]! + i + 1 } : {}, back: i ? starts[k.id]! + i - 1 : this.on(top, k),
        label: `More of ${k.label.toLowerCase()}…` })))];
    const n = ((page % pages.length) + pages.length) % pages.length, shown = pages[n]!;
    const marks = { ...this.marks(menu, shown.rows),
      ...Object.fromEntries(folded.map(k => [`place:kind:${k.id}`, Object.values(this.marks(menu, k.rows)).flat()])) };
<<<<<<< HEAD
    // Something else… the fold of what the first pages hold out of view; Back, of nothing.
    const hidden = pages.filter((_, i) => i !== n && i <= top.length).flatMap(p => p.rows)
      .flatMap(c => marks[c.id] ?? this.marks(menu, [c])[c.id] ?? []);
    return { rows: [...shown.rows, more], promoted: n ? 0 : at.four.length,
      page: { at: n, of: pages.length, top: 1 + top.length },
      marks: { ...marks, [more.id]: n > top.length ? [] : hidden }, others: this.elsewhere(pages, n) };
=======
    // See more the fold of what the first pages hold ahead of this one, Back of what they hold behind it; a kind's own
    // pages, of nothing.
    const ahead = this.held(menu, marks, pages.slice(n + 1, n > top.length ? n + 1 : top.length + 1));
    const behind = this.held(menu, marks, n > top.length ? [] : pages.slice(0, n));
    const more: Choice[] = shown.next === undefined ? [] : [{ id: this.more, label: shown.label, tone: 'way',
      command: `focus:page:${shown.next}` }];
    const back: Choice[] = shown.back === undefined ? [] : [{ id: this.back, label: 'Back', tone: 'way',
      command: `focus:page:${shown.back}` }];
    return { rows: shown.rows, promoted: n ? 0 : at.four.length, page: { at: n, of: pages.length, top: 1 + top.length },
      controls: [...more, ...back],
      marks: { ...marks, ...more.length ? { [this.more]: ahead } : {},
        ...back.length ? { [this.back]: behind } : {} } };
  }
  // The page a kind's row stands on.
  private static on(top: Choice[][], k: Kind): number {
    return 1 + top.findIndex(p => p.some(c => c.id === `place:kind:${k.id}`));
  }
  // The fold of what these pages hold.
  private static held(menu: MenuNode, marks: Record<string, Leaf[]>, pages: Page[]): Leaf[] {
    return pages.flatMap(p => p.rows).flatMap(c => marks[c.id] ?? this.marks(menu, [c])[c.id] ?? []);
>>>>>>> 0674e7ec3 (See more and Back are the place's question's own controls, never a fifth act: the first page is the engine's four, and Something else… and Back are carried apart from the rows (PlaceAsked.controls), each marked by the fold of the pages it turns to, drawn by the page on the menu's foot, by the terminal as next and back, the runner as page.next and page.back and the Spectrum at its rows' foot; a page no longer comes round to the first, Back turns back; yes and no a stated direction (doc/design/four-controls.md; OR-7458, OR-7459))
  }
  // The rows the other pages hold that do something by a command (not a page turned, not the company's own page), each
  // once, in the pages' order: the waits and the ways a page after the four holds had been the page's alone, the
  // terminal listing only the page shown (the focus-parity baseline's "place row page, not terminal", 4 December).
  private static elsewhere(pages: Page[], n: number): Elsewhere[] {
    const on = new Set(pages[n]!.rows.map(c => c.id)), seen = new Set<string>();
    return pages.filter((_, i) => i !== n).flatMap(p => p.rows).flatMap(c => !c.command || on.has(c.id)
      || /^(focus|view):/.test(c.command) || seen.has(c.command) || !seen.add(c.command) ? []
      : [{ id: c.id, label: c.label, command: c.command }]);
  }
  // What a client lists beside the page shown (PlaceAsked.others), none where the question is one page.
  static others(place: PlaceAsked): Elsewhere[] { return place.others ?? []; }
  // The rest by reason, then by kind: the first pages' rows (each kind of two or more its one row), the kinds folded,
  // and the page each kind's own pages begin at.
  // bumped: one of the four put off to the next page (a speaker's rest asked for among them), at its head.
  private static folded(frame: Pick<Frame, 'screen' | 'leaf'>, menu: MenuNode, all: Choice[], bumped: Choice[] = []):
    { top: Choice[][]; folded: Kind[]; starts: Record<string, number> } {
    const rest = all.filter(c => !bumped.includes(c)), marked = this.marks(menu, rest);
    const unseen = new Set(frame.screen.exits.filter(e => !e.visited && !e.crosses).map(e => e.id));
    // What is worth doing, one page of it at most, in the order the glance's offer ranks its rest (by reason).
    const ranked = new Map((frame.leaf.glance?.offer?.rest ?? []).flatMap((o, i) => [[o.choice, i], [o.command ?? '', i]]));
    const worth = rest.filter(c => (marked[c.id] ?? []).some(l => l.witnesses.some(w => w.aspects.length > 0))
      || unseen.has(c.id)).sort((a, b) => this.at(ranked, a) - this.at(ranked, b)).slice(0, this.room);
    const kinds = this.kinds.map(k => ({ ...k, rows: rest.filter(c => !worth.includes(c) && this.kind(c) === k.id) }))
      .filter(k => k.rows.length);
    const folded = kinds.filter(k => k.rows.length > 1);
    const loose = kinds.filter(k => k.rows.length < 2).flatMap(k => k.rows);
    const top = this.chunk([...bumped, ...worth, ...loose, ...folded.map(k => this.opener(k, 0))]);
    const starts: Record<string, number> = {};
    let n = 1 + top.length;
    for (const k of folded) { starts[k.id] = n; n += this.chunk(k.rows).length; }
    return { top: top.map(p => p.map(c => { const k = folded.find(x => c.id === `place:kind:${x.id}`);
      return k ? this.opener(k, starts[k.id]!) : c; })), folded, starts };
  }
  private static at(ranked: Map<string, number>, c: Choice): number {
    return ranked.get(c.id) ?? ranked.get(c.command ?? '') ?? Number.MAX_SAFE_INTEGER;
  }
  private static opener(k: Kind, page: number): Choice {
    return { id: `place:kind:${k.id}`, label: `${k.label}…`, tone: k.tone, command: `focus:page:${page}` };
  }
  private static chunk<T>(xs: T[]): T[][] {
    return Array.from({ length: Math.ceil(xs.length / this.room) },
      (_, i) => xs.slice(i * this.room, (i + 1) * this.room));
  }
  static readonly kinds: Omit<Kind, 'rows'>[] = [
    { id: 'ways', label: 'Other ways from here', tone: 'way' }, { id: 'people', label: 'Others here', tone: 'person' },
    { id: 'things', label: 'Things at hand', tone: 'thing' }, { id: 'yours', label: 'Yourself', tone: 'company' }];
  private static kind(c: Choice): string {
    return ['ways', 'people', 'things', 'yours'][this.rank(c)]!;
  }
  // Each row's leaves: one of the four's as the glance leads it, any other's as the scene's drawer marks it.
  private static marks(menu: MenuNode, rows: Choice[]): Record<string, Leaf[]> {
    return Object.fromEntries(rows.map(c => [c.id, menu.marks.led[c.id] ?? menu.marks.rows[c.id] ?? []]));
  }
  // The scene's rows at one flat level, as the frame's tree holds them (MenuTree.flattened): a thing's and a person's
  // own rows are their own pages', reached by the row that opens them. The ways first (where one can go is what a
  // player at a loss looks for: the owner's playtest of 27 November, "pointless wandering"), then whoever is here,
  // then what is at hand, then the company's own (its waits among them), each in the scene's order.
  private static top(menu: MenuNode): Choice[] {
    return menu.choices.map((c, i) => ({ c, i })).sort((a, b) => this.rank(a.c) - this.rank(b.c) || a.i - b.i)
      .map(x => x.c);
  }
  // What the lenses give that the scene's rows do not hold (standing one's ground before a threat, a blow at someone
  // dangerous on the picture), so that with no lens earned nothing they gave is out of reach (OR-1491); never a way
  // into another hex, which is the map's (the owner, 25 November: ways to another hex appear only on the map).
  private static lensed(frame: Pick<Frame, 'screen' | 'leaf'>, menu: MenuNode): Choice[] {
    const lenses = frame.leaf.glance?.lenses ?? {}, crossing = new Set(frame.screen.exits.filter(e => e.crosses)
      .map(e => e.id));
    // A row of the scene that does nothing (PlaceQuestion.idle: a way whose acts are not the scene's) holds nothing:
    // the lens's act by that way stands in its place (OR-6160).
    const had = new Set([...Attending.all(menu.choices), ...Attending.all(menu.scene.subjects.flatMap(x => x.choices))]
      .filter(c => c.command || c.focus || c.children?.length || /#(look|talk)$/.test(c.id)).flatMap(c => [c.id, c.command ?? '']));
    const tones = { places: 'way', people: 'person', things: 'thing', time: 'company' } as const;
    const all = Object.entries(lenses) as [string, Lensed][];
    return all.flatMap(([lens, l]) => [...l.promoted, ...l.rest].map(a => ({ a: a as LensAct, lens })))
      .filter(({ a }) => !!a.command && !had.has(a.choice) && !had.has(a.command) && !crossing.has(a.choice))
      .filter(({ a }, i, all) => all.findIndex(x => x.a.choice === a.choice) === i)
      .map(({ a, lens }) => ({ id: a.choice, label: a.label, command: a.command!,
        tone: tones[lens as keyof typeof tones] ?? 'company', ...'disabled' in a && a.disabled ? { disabled: a.disabled } : {} }));
  }
  // What the engine offers to be done with a thing carried that the scene's rows do not hold (a torch lit by day,
  // before going down; a scroll read on one of the company: the glance's offer, ChoiceList.lighting drawing a light
  // only in the dark), among the company's own: the runner alone had offered them at the place (the focus-parity
  // baseline's "place row runner only: light_item", 4 December), where they belong to every client.
  private static readonly using = /^(use_item|light_item|light_lamp)\(/;
  // None while the company is engaged in an occasion (the old woman's riddle), whose question is its moves and the ways
  // off, as the runner offers it.
  private static used(frame: Pick<Frame, 'leaf' | 'screen'>, menu: MenuNode): Choice[] {
    if (frame.screen.engaged && !frame.screen.warned) { return []; }
    const offer = frame.leaf.glance?.offer, had = new Set([...Attending.all(menu.choices),
      ...Attending.all(menu.scene.subjects.flatMap(x => x.choices))].flatMap(c => [c.id, c.command ?? '']));
    return [...offer?.primary ?? [], ...offer?.rest ?? []]
      .filter(o => !!o.command && this.using.test(o.command) && !had.has(o.command) && !had.has(o.choice))
      .filter((o, i, all) => all.findIndex(x => x.command === o.command) === i)
      .map(o => ({ id: o.command!, label: o.label, command: o.command!, tone: 'company' as const }));
  }
  private static rank(c: Choice): number {
    return c.tone === 'way' ? 0 : ['person', 'creature'].includes(c.tone) ? 1 : c.tone === 'thing' ? 2 : 3;
  }
  // The row one of the four is: the menu's own choice that does it, else the act as offered, done by its command.
  private static chosen(all: Choice[], o: Offered): Choice {
    return all.find(c => c.id === o.choice) ?? all.find(c => !!o.command && c.command === o.command)
      ?? { id: o.choice, label: o.label, tone: 'way', command: o.command ?? o.choice };
  }
  // A thing at hand that holds one act is that act, in its words and by its command, as the page draws it (Doable's
  // only: "Lead the horse while he heaves", never "the cart" with the act a press under it), so that every client
  // reading the question says and does it alike (OR-2080). It keeps the thing's id, which its marks and depths are by.
  private static alone(frame: Pick<Frame, 'screen' | 'leaf'>, menu: MenuNode, c: Choice, o: Offered): Choice {
    const g = frame.leaf.glance, kids = c.children ?? Attending.all(menu.scene.subjects.flatMap(s => s.choices))
      .find(k => k.id === c.id)?.children;
    if (c.command || c.focus || !kids?.length || !g) { return c; }
    const row = Doable.one(g, frame.screen, c.id, o.command);
    const kid = row.only && row.does ? Attending.all(kids).find(k => k.command === row.does && !k.children?.length)
      : undefined;
    if (!kid) { return c; }
    const thing = { ...c, label: kid.label, command: kid.command! };
    delete thing.children;
    return thing;
  }
  // The page shown as every client does it (OR-1494: one projection): each row that does something by a command, with
  // the Atlas aspects its mark bears, the question's controls apart (next, back); a thing's page (opened, not done) and
  // the company's own page (the page's view) are the page's alone to open, the terminal and the runner listing them
  // under all.
  static paged(place: PlaceAsked): { id: string; label: string; command: string; aspects: string[]; note?: string;
    spent?: true }[] {
    return place.rows.flatMap(r => !r.command || r.command.startsWith('view:') ? [] : [{
      id: r.id, label: r.label, command: r.command, aspects: this.aspects(place, r.id),
      ...r.note ? { note: r.note } : {}, ...r.spent ? { spent: r.spent } : {} }]);
  }
  // The rows and then the controls, as a client that lists everything in one column draws them (the Spectrum).
  static drawn(place: PlaceAsked): Choice[] { return [...place.rows, ...place.controls]; }
  // See more, the page turned on: its command and words, as every client offers it apart from the rows (the terminal's
  // next, the runner's page.next), none where no page is after this one.
  static next(place: PlaceAsked): { command: string; label: string; at: number; of: number } | undefined {
    return this.control(place, this.more);
  }
  // Back, the page turned back (the terminal's back, the runner's page.back), none on the first page.
  static previous(place: PlaceAsked): { command: string; label: string; at: number; of: number } | undefined {
    return this.control(place, this.back);
  }
  // The page, and the commands of see more and Back, as a client given commands takes them (the runner's page), none
  // where neither is offered.
  static turns(place: PlaceAsked): { at: number; of: number; next?: string; back?: string } | undefined {
    const next = this.next(place), back = this.previous(place);
    return next || back ? { at: place.page.at, of: place.page.of, ...next ? { next: next.command } : {},
      ...back ? { back: back.command } : {} } : undefined;
  }
  private static control(place: PlaceAsked, id: string) {
    const r = place.controls.find(x => x.id === id);
    return r?.command ? { command: r.command, label: r.label, at: place.page.at, of: place.page.of } : undefined;
  }
  private static aspects(place: PlaceAsked, id: string): string[] {
    return [...new Set((place.marks[id] ?? []).flatMap(l => l.witnesses.flatMap(w => w.aspects)))].map(String);
  }
}

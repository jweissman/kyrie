import type { Choice } from '../presentation/choice-list';
import type { Frame } from '../creation/protocol';
import type { Leaf } from '../presentation/fold';
import type { SceneSubject } from '../presentation/scene';
import { Attending } from '../presentation/attending';
import { Sentences } from '../presentation/sentences';
import { Typography } from '../presentation/typography';
import type { MenuNode } from './menu-tree';
import type { Depth } from './row-depth';
import { BoxRow } from './box-row';
import { FourSeats } from './four-seats';
import { GatheredRow } from './gathered-row';
import { LockRow } from './lock-row';
import { Gathering } from './gathering';
import { PlaceMarks } from './place-marks';
import { PlaceRest } from './place-rest';
import { QuestionPages, type Group, type Page } from './question-pages';
import { RestingPage, type Seen } from './resting-page';
import { RowLit } from './row-lit';
import { SceneTold } from './scene-told';
import { WayBack } from './way-back';
import { WaysElse } from './ways-else';
import { WaysRow } from './ways-row';
import { SpeechOwed } from '../presentation/speech-owed';
import { ThingAsked } from './thing-asked';
import { TimeRow } from './time-row';
import type { Owed } from '../presentation/speech-turns';

// The place's question (the owner's playtest of 27 November, OR-1490: "one page, one menu, strict four"): what can be
// done where the company stands, worked out once here for every client, in one menu from one source. Its first page is
// the engine's four (the glance's offer: Offers.scene, the places among them, never beside them); every other row of
// the scene, one flat level (each way from here, each thing at hand by its look, each person by a talk, each wait), is
// on the pages after it, grouped by kind under plain headings (focus:page:<n>, a step of the session's focus that
// takes no time; OR-7989: never a page under a page), so that nothing the lenses gave is out of reach and nothing
// stands in a second menu or a block of its own. With every lens out (OR-8629) no page is turned on from the four
// (doc/design/menu-items.md rule 4: the default view has no More…): those pages are the lenses' rest, a lens away,
// listed beside the four by a client given commands (PlaceQuestion.others); where no lens is out, Something else…
// turns to them.
// The company's own page (the character, save and Options: the backstage) is among them, the first of its kind. rows:
// this page's acts, in the order drawn; promoted: how many of them lead are the four (the first page's); controls: the
// question's own, never among the acts and never counted in the four (the owner's play, 4 December: five rows on the
// first page, "Something else…" among them; doc/design/four-controls.md (archived: docs-prune-2026-12-28)): see more
// (Something else…) where there is a
// page after this one, and Back where there is one before it, each drawn by every client in one fixed place; marks:
// each row's leaves and each control's (the four's as the glance leads them, every other as the scene's drawer marks
// it, see more the fold of what is ahead, Back of what is behind); depths: each row's intent, title and why, by its id
// and each of the four by its act's choice too (RowDepths, OR-2223), set as the question is asked (MenuTree.question).
// others: what the question's other pages hold that does something by a command, in their order (PlaceQuestion.others),
// which every client lists beside the page shown (the terminal's rest, the runner's).
export interface PlaceAsked {
  // page: at, of: the page shown, of every page; own: where the person lens's pages begin (OR-8198), after the
  // place's.
  // lit: the row the light rests on as the page comes, by its id (RowLit): what Enter takes, for every client.
  rows: Choice[]; promoted: number; page: { at: number; of: number; top?: number; own?: number }; lit?: string;
  marks: Record<string, Leaf[]>;
  controls: Choice[]; depths?: Record<string, Depth>; others?: Elsewhere[];
  // On the page after the four, the headings of its kinds (the ways from here, who is here, what is at hand, yourself).
  groups?: Group[];
  // An opener's focus asked in place of the four, said above its rows (the speaking door's riddle: OR-1301).
  says?: string;
  // The way back: the page before, out of a focus asked in place of the four, or on the first page the way the company
  // came into a site (Glance.back); none where there is nowhere to go back to. The way the
  // company came is the last of the rows; the others are no row, and each client draws them as its own way out
  // (WayOut, DR-540), never on the rail (the owner, 18 December: "There should be no 'back' icon in the rail"); said
  // here for the clients that type it (the terminal's back, the runner's page.back).
  back?: Choice;
  // The person lens (OR-8198; the owner: "'Yourself' I think just becomes the person lens again"): the company's own
  // acts (its page, its waits, a thing it carries used) on a page of their own, out of the four's frame and never
  // turned to by the pages' next, given from the first page of a life. on: that page is the one shown, and the lens
  // turns back to the four. The rail draws it by one glyph of its own, always the same (PlaceQuestion.glyph, OR-8724).
  self?: PersonLens;
  // With every lens out and no page turned on from the four (doc/design/menu-items.md rule 4), the turn to the
  // lenses' rest, the question's pages past the four by kind: never among the rows nor a control, drawn by a client
  // with no lenses of its own (the Spectrum, at its rows' foot by the diamond's place, as it lists Yourself).
  lens?: Choice;
  // The row of the page whose own page the turn to the rest stands on, and not beside the four (WaysElse).
  within?: string;
}
export interface PersonLens extends Choice { on: boolean }
// A row of another page of the question, as a client lists it: by its id, its words and its command.
export interface Elsewhere { id: string; label: string; command: string }
// A question's pages, and how they are turned (PlaceQuestion.pager): the page shown, how many of the first page lead,
// where Back goes from the first page (out of a focus; else the way the company came), how many pages next turns
// through. lensed: the rest is the lenses' (rule 4), so no page is turned on from the first. counted: how many pages
// each counted row of the first page turns to (DangerRows, OnwardRows). asks: by its row's id, what each that asks
// for one of several does (Seats.asks). apart: the wait, on no page of the place (PlaceRest.pages). turned: the rest is
// turned to by a press of the first page (Seats.turn).
interface Paging { pages: Page[]; page: number; promoted: number; out?: string; came?: Choice | undefined;
  chain?: number; lensed?: boolean; counted?: number[]; asks?: Record<string, Choice[]>; apart?: Choice[];
  turned?: boolean }
// A heading as a client that lists rows by their commands draws it: its words, before the row that does before.
export interface Heading { label: string; before: string }
// The page, and the commands of see more and Back, and its headings, as a client given commands takes them.
// self: the person lens's command (OR-8198).
export interface Turns { at: number; of: number; next?: string; back?: string; self?: string; headings?: Heading[] }
// What the question is asked of: the page and its menu, none while a fight is on.
type Asked = Seen & { menu?: MenuNode; combat?: unknown };
export class PlaceQuestion {
  static readonly more = 'place:more';
  static readonly back = 'place:back';
  static readonly person = 'place:self';
  // The way back that is a way (the way the company came, Glance.back), apart from a page turned back.
  static readonly wayCame = WayBack.id;
  static readonly room = RestingPage.most;
  // The person lens's glyph (OR-8724; the owner, 18 December: "'yourself' should _not_ be a changing icon based on
  // player class"): a hand mirror of its own, never the leader's calling emblem nor the talk lens's hooded head.
  static readonly glyph = 'yourself';
  static readonly yourself = PlaceRest.yourself;
  // What asks by this id: which of the rows gathered behind it (GatheredRow), for how long (TimeRow), or what to do to
  // a thing (ThingAsked).
  private static opener(frame: Asked, menu: MenuNode, id: string): Choice | undefined {
    if (GatheredRow.is(id)) {
      const of = FourSeats.of(new RestingPage(frame, menu)).asks[id];
      return LockRow.is(id) ? LockRow.opener(id, of, frame.screen) : GatheredRow.opener(id, of);
    }
    return id === TimeRow.id ? TimeRow.opener(menu, new Set(frame.leaf.glance?.spent ?? []))
      : BoxRow.opener(frame, menu, id) ?? ThingAsked.opener(menu, id);
  }
  // owed: what the one who last spoke has yet to say, asked for by the row after the four (SpeechOwed).
  // An opener's focus asked in place of the four (OR-1301): the speaking door's riddle said (says), its words and tries
  // the rows, Back to the four; none where the opener is no longer here (answered, the door open), and the four come
  // back.
  static asking(frame: Asked, id: string, at = 0): PlaceAsked | undefined {
    const menu = frame.menu;
    if (!menu || frame.combat) { return undefined; }
    const scene = menu.scene, opener = this.opener(frame, menu, id);
    if (!opener) { return undefined; }
    // A thing looked at is asked here too, in the one frame (OR-8669: looking at cards had drawn a page of its own),
    // what it is said above its acts.
    const thing = opener.focus ? undefined : scene.subjects.find(x => `${x.id}#look` === opener.id);
    const about = opener.focus ?? thing?.about ?? thing?.note;
    // What it asks first (the riddle's words, each grave or a risk, together on the first page), then the tries on it.
    const all = Attending.all(opener.children!).filter(c => c.command && !c.children?.length);
    const says = all.length ? about : [about, ...this.closed(opener)].filter(Boolean).join(' ');
    const first = all.filter(c => this.staked(c) || !!c.cast && all.some(o => this.staked(o) && this.same(o, c)));
    const rows = [...first, ...all.filter(c => !first.includes(c))];
    // Four at a time, everything counted (OR-9020; doc/design/menu-items.md rules 2 and 3): its words and tries, and
    // More… the fourth where a page follows. The turn is a row of the page, never a control beside it. Back to the four
    // (focus:place) or the page before is no row (WayOut).
    const asked = this.pager({ frame, menu }, { pages: this.leaves(rows).map(r => ({ rows: r, label: '' })), page: at, promoted: 0,
      out: BoxRow.within(id) ? `focus:ask:${BoxRow.within(id)!}` : 'focus:place' });
    const turn = asked.controls.find(c => c.id === this.more);
    const counted = turn ? { ...asked, controls: asked.controls.filter(c => c !== turn),
      rows: [...asked.rows, { ...turn, label: this.further }] } : asked;
    const on = { ...counted.page, at: counted.page.at + 1, of: counted.page.of + 1 };
    const page = { ...counted, page: on, ...says ? { says: this.unsaid(frame, says, scene.subjects) } : {} };
    return RowLit.on(this.greyed(frame, id === WaysRow.id ? WaysElse.asked(page, this.asked(frame, 0)) : page));
  }
  // Why nothing can be done with a thing looked at, where nothing can: the marks on a lintel in the old script were
  // looked at and said again, with only Back, and no word that lore would read them (OR-11650).
  private static closed(opener: Choice): string[] {
    return Attending.all(opener.children!).filter(c => c.disabled)
      .map(c => `You cannot ${(c.alone ?? c.label).replace(/^./, x => x.toLowerCase())}. ${c.disabled!}`);
  }
  private static staked(c: Choice): boolean { return !!c.grave || !!c.risk; }
  // One act done by hand and with a spell cast for it, which stand side by side.
  private static same(o: Choice, c: Choice): boolean {
    return !o.cast && o.does === c.does && JSON.stringify(o.binds) === JSON.stringify(c.binds);
  }
  // The turn to a focus's next page, a row among its four (rule 2: More… counted).
  static readonly further = 'More…';
  // A focus's rows cut into pages of four: four where the rest fit, else three and More….
  private static leaves<T>(rows: T[]): T[][] {
    const out: T[][] = [];
    let rest = rows;
    for (; rest.length > this.room; rest = rest.slice(this.room - 1)) { out.push(rest.slice(0, this.room - 1)); }
    return [...out, rest];
  }
  // What a focus reads out, less the sentences the scene has just told (the speaking door's "A door of one grey stone
  // fills the way in", said by the place and again at the head of its riddle): the riddle begins where the scene
  // leaves off, at the words cut across it; and less what a danger's own box says it is doing ("The badger's bed is
  // against the founder's slab.", twice on the page asking for a life's first blow: OR-12472). Whole where all is told.
  private static unsaid(frame: Pick<Frame, 'leaf'>, says: string, subjects: readonly SceneSubject[]): string {
    const l = frame.leaf;
    const told = new Set([...l.situation ?? [], ...l.presence ?? [], ...l.glanced?.situation ?? [],
      ...l.glanced?.presence ?? [], ...SceneTold.dangers(subjects)]
      .flatMap(t => Sentences.split(t)).map(t => this.plain(t)));
    const left = Sentences.split(says).filter(x => !told.has(this.plain(x)));
    return left.length ? left.join(' ') : says;
  }
  private static plain(t: string): string { return Typography.plain(t).trim(); }
  static of(frame: Asked, page = 0, owed?: Owed): PlaceAsked | undefined {
    // The row that asks for the rest stands among the four, not beside them (the owner, 1 December: "five menu
    // actions on one page, which violates the four"): the fourth of the four goes to the head of the rest for it.
    const asked = this.greyed(frame, this.asked(frame, page, owed ? 1 : 0));
    if (!asked || !owed || asked.page.at) { return RowLit.on(asked); }
    const at = asked.promoted;
    return RowLit.on({ ...asked, rows: [...asked.rows.slice(0, at), SpeechOwed.row(owed), ...asked.rows.slice(at)] });
  }
  // Each row the company has done here with nothing new to give, or a way to a place with nothing new for now, said
  // spent (Glance.spent, Glance.idle: Spent, OR-6700), for every client to draw grey. Never a row in the aim's gold:
  // the light passes over grey, and had rested on "Pick the woundwort" and on another aim's Resolve while "Into the
  // doorway" stood under it, gold and grey (OR-12980).
  private static greyed(frame: Pick<Frame, 'leaf'>, asked: PlaceAsked | undefined): PlaceAsked | undefined {
    const g = frame.leaf.glance, spent = new Set(g?.spent ?? []), idle = new Set(g?.idle ?? []);
    if (!asked || (!spent.size && !idle.size)) { return asked; }
    return { ...asked, rows: asked.rows.map(c => !RowLit.bears(asked, c, 'undertaking')
      && (spent.has(c.id) || (!!c.command && spent.has(c.command))
      || idle.has(/^(?:exit|travel):(.+)$/.exec(c.id)?.[1] ?? '')) ? { ...c, spent: true as const } : c) };
  }
  // The first page's rows seated (FourSeats), the rest laid out after them (PlaceRest), and the page asked for shown.
  private static asked(frame: Asked, at: number, reserved = 0): PlaceAsked | undefined {
    if (!frame.leaf.glance?.offer || !frame.menu || frame.combat) { return undefined; }
    const page = new RestingPage(frame, frame.menu, reserved), seats = FourSeats.of(page);
    const rest = PlaceRest.pages(page, seats), { came } = page, { asks, promoted } = seats;
    // Where a row has given its place to the turn, every client draws it there, whatever its lenses have (OR-13763).
    const lensed = page.lensed && !seats.turn;
    const asked = this.pager(page, { ...rest, page: at, promoted, came, lensed, asks });
    return at ? asked : WaysElse.first(asked, asks, rest.apart);
  }
  // The question's pages turned by the frame's quiet control (OR-8098; the owner, 9 December: "we should _never_
  // show more than four items, even including 'Back' or 'something else...'"): never a row, and never counted in the
  // four. Next page while there is one in its run (the place's pages, or the person lens's own). Back is no row
  // (doc/design/menu-items.md rule 3; WayOut, DR-540), but where the page has nothing else to press: to the page
  // before, or out of the person lens's pages or a focus asked in place of the four (out). From the first page the way
  // the company came is a way, and the last of its rows (came), where no row already goes that way. chain: how many
  // pages lead, turned by next; those after them are the person lens's. Next and the person lens marked with the fold
  // of what the pages they turn to hold; the way back only where it is a way (a page turned back is a page's quiet
  // concept, no Atlas colour: the owner, 29 November), and the person lens none while pressed.
  private static pager(scene: Pick<RestingPage, 'frame' | 'menu'>, at: Paging): PlaceAsked {
    const { menu } = scene;
    const { pages, promoted, out, came, counted = [], asks = {}, apart = [] } = at, chain = at.chain ?? pages.length;
    const n = Math.max(0, Math.min(at.page, pages.length - 1)), shown = pages[n]!, mine = n >= chain;
    const { from, last, own } = QuestionPages.run(n, { ...at, counted, chain, of: pages.length }),
      next = n ? n + 1 : from;
    const marks = PlaceMarks.of(menu, shown.rows), end = at.lensed && !n && !mine ? 0 : last;
    const to = n ? `focus:page:${n === from ? 0 : n - 1}` : out;
    // Each page after the first with all that its rows ask for one of, for the mark of what turns to it.
    const whole = pages.map((p, i) => (!i ? p
      : { ...p, rows: p.rows.flatMap(c => (asks[c.id]?.length ? asks[c.id]! : c)) }));
    const back: Choice | undefined = to ? { id: this.back, label: 'Back', tone: 'way', command: to }
      : came;
    // By one name at every place and every visit, as a talk's is (OR-12258), and in its note every kind it turns to,
    // from a later page as from the first (OR-11202, OR-13161).
    const kinds = QuestionPages.ahead(pages.slice(next, last + 1));
    const turn: Choice | undefined = next <= last ? { id: this.more, label: n ? 'Next page' : 'Something else…',
      ...kinds ? { note: kinds } : {}, tone: 'way' as const, command: `focus:page:${next}` } : undefined;
    const on = own ? undefined : turn, controls = on && n < end ? [on] : [], lens = controls.length ? undefined : on;
    const self: PersonLens | undefined = pages.length > chain ? { id: this.person, label: 'Yourself', tone: 'company',
      command: `focus:page:${mine ? 0 : chain}`, on: mine } : undefined;
    const rows = [...shown.rows];
    // The company's own, and pages a row turned to, turn on by a counted More…, never a control beside four (rule 2).
    if (turn && own) { rows.push({ ...turn, label: 'More…' }); }
    if (back && !(to ? rows.some(r => !r.disabled) : rows.some(r => r.command === back.command))) { rows.push(back); }
    return { rows, promoted: n ? 0 : promoted,
      page: { at: n, of: pages.length, top: pages.length, ...self ? { own: chain } : {} },
      controls, ...shown.groups?.length ? { groups: shown.groups } : {}, ...back ? { back } : {},
      ...self ? { self } : {}, ...lens ? { lens } : {},
      marks: { ...marks, ...n ? {} : Object.fromEntries(QuestionPages.turnings(whole, { counted, chain })
        .map(([id, to]) => [id, this.held(menu, marks, to)])),
        ...Object.fromEntries(shown.rows.filter(c => asks[c.id]?.length)
          .map(c => [c.id, this.held(menu, marks, [{ rows: asks[c.id]!, label: '' }])])),
        ...turn ? { [this.more]: this.held(menu, marks, whole.slice(next, last + 1)) } : {},
        ...back && !to ? { [back.id]: PlaceMarks.way(menu, back) } : {},
        ...self && !mine ? { [this.person]: this.held(menu, marks, pages.slice(chain)) } : {} },
      others: this.elsewhere(scene, [...pages, { rows: [...Object.values(asks).flat(), ...apart], label: '' }], n) };
  }
  // The fold of what these pages hold.
  private static held(menu: MenuNode, marks: Record<string, Leaf[]>, pages: Page[]): Leaf[] {
    return pages.flatMap(p => p.rows).flatMap(c => marks[c.id] ?? PlaceMarks.of(menu, [c])[c.id] ?? []);
  }
  // The rows the other pages hold that do something by a command (not a page turned, not the company's own page), each
  // once, in the pages' order: the waits and the ways a page after the four holds had been the page's alone, the
  // terminal listing only the page shown (the focus-parity baseline's "place row page, not terminal", 4 December).
  // And each way to let time pass, whichever page has the one row that asks for how long (TimeRow, or More to do
  // here…), and what is done to each thing whose look has a row there (Gathering.asked).
  private static elsewhere(at: Pick<RestingPage, 'frame' | 'menu'>, pages: Page[], n: number): Elsewhere[] {
    const on = new Set(pages[n]!.rows.map(c => c.id)), seen = new Set<string>();
    const waits = pages.some(p => p.rows.some(r => TimeRow.is(r))) ? TimeRow.all(at.menu) : [];
    const off = pages.filter((_, i) => i !== n).flatMap(p => p.rows);
    return [...off, ...Gathering.asked(at, off), ...waits].flatMap(c => !c.command || on.has(c.id)
      || /^(focus|view):/.test(c.command) || seen.has(c.command) || !seen.add(c.command) ? []
      : [{ id: c.id, label: c.label, command: c.command }]);
  }
  // What a client lists beside the page shown (PlaceAsked.others), none where the question is one page.
  static others(place: PlaceAsked): Elsewhere[] { return place.others ?? []; }
  // The page shown as every client does it (OR-1494: one projection): each row that does something by a command, with
  // the Atlas aspects its mark bears, the question's controls apart (next, back); the company's
  // own page (the page's view) is the page's alone to open, the terminal and the runner listing it under all.
  static paged(place: PlaceAsked): { id: string; label: string; command: string; aspects: string[]; note?: string;
    spent?: true }[] {
    return place.rows.flatMap(r => !r.command || r.command.startsWith('view:') || r.id === place.back?.id ? [] : [{
      id: r.id, label: r.label, command: r.command, aspects: this.aspects(place, r.id),
      ...r.note ? { note: r.note } : {}, ...r.spent ? { spent: r.spent } : {} }]);
  }
  // The rows (the way back the last of them, OR-8724) and then the controls, as a client that lists everything in one
  // column draws them (the Spectrum); and the turn to the lenses' rest (PlaceAsked.lens) and the person lens after them
  // (OR-8198), as such a client lists them.
  static drawn(place: PlaceAsked): Choice[] {
    return [...place.rows, ...WaysElse.controls(place), ...WaysElse.turn(place), ...place.self ? [place.self] : []];
  }
  // See more, the page turned on: its command and words, as every client offers it apart from the rows (the terminal's
  // next, the runner's page.next), none where no page is after this one.
  static next(place: PlaceAsked): { command: string; label: string; at: number; of: number } | undefined {
    const r = place.controls.find(x => x.id === this.more);
    return r?.command ? { command: r.command, label: r.label, at: place.page.at, of: place.page.of } : undefined;
  }
  // The way back (PlaceAsked.back), a row or not: the terminal's back, the runner's page.back.
  static previous(place: PlaceAsked): { command: string; label: string; at: number; of: number } | undefined {
    const b = place.back;
    return b?.command ? { command: b.command, label: b.label, at: place.page.at, of: place.page.of } : undefined;
  }
  // The person lens (PlaceAsked.self, OR-8198): the terminal's you, the runner's page.self.
  static personal(place: PlaceAsked): { command: string; label: string; on: boolean } | undefined {
    const s = place.self;
    return s?.command ? { command: s.command, label: s.label, on: s.on } : undefined;
  }
  // The page, and the commands of see more and Back, as a client given commands takes them (the runner's page), none
  // where neither is offered.
  static turns(place: PlaceAsked): Turns | undefined {
    const next = this.next(place), back = this.previous(place), headings = this.headings(place);
    const self = this.personal(place);
    return next || back || self ? { at: place.page.at, of: place.page.of, ...next ? { next: next.command } : {},
      ...back ? { back: back.command } : {}, ...self ? { self: self.command } : {},
      ...headings.length ? { headings } : {} } : undefined;
  }
  // The page's headings (PlaceAsked.groups) as a client that lists rows by what they do draws them (OR-8080: the
  // terminal and the runner, as the page and the Spectrum): each before the first row under it that does something by
  // a command (PlaceQuestion.paged), by that command; none over a kind with no such row (Yourself's page alone).
  static headings(place: PlaceAsked): Heading[] {
    const paged = new Set(this.paged(place).map(r => r.command));
    return (place.groups ?? []).flatMap((g, i, all) => {
      const end = all[i + 1]?.at ?? place.rows.length;
      const row = place.rows.slice(g.at, end).find(r => !!r.command && paged.has(r.command));
      return row ? [{ label: g.label, before: row.command! }] : [];
    });
  }
  private static aspects(place: PlaceAsked, id: string): string[] {
    return [...new Set((place.marks[id] ?? []).flatMap(l => l.witnesses.flatMap(w => w.aspects)))].map(String);
  }
}

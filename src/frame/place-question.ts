import { ItemUses } from '../presentation/item-uses';
import type { Choice } from '../presentation/choice-list';
import type { Frame } from '../creation/protocol';
import type { Offered } from '../presentation/offer';
import type { LensAct, Lensed } from '../presentation/glance-types';
import { Fold, type Leaf } from '../presentation/fold';
import { Attending } from '../presentation/attending';
import { ChoiceKind } from '../presentation/choice-kind';
import { Spent } from '../presentation/spent';
import { Sentences } from '../presentation/sentences';
import { Typography } from '../presentation/typography';
import type { MenuNode } from './menu-tree';
import type { Depth } from './row-depth';
import { QuestionPages, type Group, type Page } from './question-pages';
import { DangerRows } from './danger-rows';
import { WayBack } from './way-back';
import { OnwardRows, type Laid } from './onward-rows';
import { SpeechOwed } from '../presentation/speech-owed';
import { Doable } from '../presentation/doable';
import { DoableJourneys } from '../presentation/doable-journeys';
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
  rows: Choice[]; promoted: number; page: { at: number; of: number; top?: number; own?: number };
  marks: Record<string, Leaf[]>;
  controls: Choice[]; depths?: Record<string, Depth>; others?: Elsewhere[];
  // On the page after the four, the headings of its kinds (the ways from here, who is here, what is at hand, yourself).
  groups?: Group[];
  // An opener's focus asked in place of the four, said above its rows (the speaking door's riddle: OR-1301).
  says?: string;
  // The way back: the page before, out of a focus asked in place of the four, or on the first page the way the company
  // came into a site (Glance.back); none where there is nowhere to go back to. The fourth of the rows, their last
  // (doc/design/menu-items.md rule 3; OR-8724, the owner, 18 December: "There should be no 'back' icon in the rail"),
  // never on the rail; said here too for the clients that type it (the terminal's back, the runner's page.back).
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
}
export interface PersonLens extends Choice { on: boolean }
// A row of another page of the question, as a client lists it: by its id, its words and its command.
export interface Elsewhere { id: string; label: string; command: string }
// How a question's pages are turned (PlaceQuestion.pager): the page shown, how many of the first page lead, where Back
// goes from the first page (out of a focus; else the way the company came), how many pages next turns through.
// lensed: the rest is the lenses' (rule 4), so no page is turned on from the first. counted: how many pages each
// counted row of the first page turns to (DangerRows, OnwardRows).
interface Paging { page: number; promoted: number; out?: string; came?: Choice | undefined; chain?: number;
  lensed?: boolean; counted?: number[] }
// A kind of row on the page after the four, under its heading.
interface Kind { id: string; label: string }
// What a row's standing on the page after the four is read from (PlaceQuestion.standing).
interface Worth { marked: Record<string, Leaf[]>; aimed: Set<string>; unseen: Set<string>; ranked: Map<string, number> }
// A heading as a client that lists rows by their commands draws it: its words, before the row that does before.
export interface Heading { label: string; before: string }
// The page, and the commands of see more and Back, and its headings, as a client given commands takes them.
// self: the person lens's command (OR-8198).
export interface Turns { at: number; of: number; next?: string; back?: string; self?: string; headings?: Heading[] }
export class PlaceQuestion {
  static readonly more = 'place:more';
  static readonly back = 'place:back';
  static readonly person = 'place:self';
  // The way back that is a way (the way the company came, Glance.back), apart from a page turned back.
  static readonly wayCame = WayBack.id;
  static readonly room = 4;
  // The person lens's glyph (OR-8724; the owner, 18 December: "'yourself' should _not_ be a changing icon based on
  // player class"): a hand mirror of its own, never the leader's calling emblem nor the talk lens's hooded head.
  static readonly glyph = 'yourself';
  static readonly yourself: Choice = { id: 'view:company', label: 'Your character', tone: 'company',
    command: 'view:hero' };
  // owed: what the one who last spoke has yet to say, asked for by the row after the four (SpeechOwed).
  // An opener's focus asked in place of the four (OR-1301): the speaking door's riddle said (says), its words and tries
  // the rows, Back to the four; none where the opener is no longer here (answered, the door open), and the four come
  // back.
  static asking(frame: Pick<Frame, 'screen' | 'leaf'> & { menu?: MenuNode; combat?: unknown }, id: string,
    page = 0): PlaceAsked | undefined {
    const menu = frame.menu;
    if (!menu || frame.combat) { return undefined; }
    const scene = menu.scene, opener = this.opener(menu, id);
    if (!opener) { return undefined; }
    // A thing looked at is asked here too, in the one frame (OR-8669: looking at cards had drawn a page of its own),
    // what it is said above its acts.
    const thing = opener.focus ? undefined : scene.subjects.find(x => `${x.id}#look` === opener.id);
    const says = opener.focus ?? thing?.about ?? thing?.note;
    // What it asks first (the riddle's words, each grave or a risk, together on the first page), then the tries on it.
    const all = Attending.all(opener.children!).filter(c => c.command && !c.children?.length);
    const rows = [...all.filter(c => c.grave || c.risk), ...all.filter(c => !c.grave && !c.risk)];
    // Four at a time, everything counted (OR-9020; doc/design/menu-items.md rules 2 and 3): its words and tries, More…
    // where a page follows, and Back to the four (focus:place) or the page before, fourth. The turn is a row of the
    // page, never a control beside it.
    const asked = this.pager(menu, this.leaves(rows).map(r => ({ rows: r, label: '' })),
      { page, promoted: 0, out: 'focus:place' });
    const turn = asked.controls.find(c => c.id === this.more), acts = asked.rows.filter(r => r !== asked.back);
    const counted = turn ? { ...asked, controls: asked.controls.filter(c => c !== turn),
      rows: [...acts, { ...turn, label: this.further }, ...asked.back ? [asked.back] : []] } : asked;
    return this.greyed(frame, { ...counted, page: { ...counted.page, at: counted.page.at + 1, of: counted.page.of + 1 },
      ...says ? { says: this.unsaid(frame, says) } : {} });
  }
  // A thing's look (Attending's opener): asked in place of the four where it holds more than one act (OR-8669).
  static readonly look = /#look$/;
  // The row that asks a thing's acts in place of the four, by the session's own command (no time): the one frame's,
  // never a page of the client's own (OR-8669).
  // Whether a row asks a focus in place of the four (focus:ask: a riddle's words, a thing's acts), which a client
  // performs as the engine's, never a page of its own (the engine reads its own ids: OR-5200).
  static asks(c: Choice): boolean { return !!c.command?.startsWith('focus:ask:'); }
  // The row a client does for a choice of its menu: the choice where it asks a focus already, else the question's own
  // row by the same id where that asks one (a thing's look drawn by the menu with no command, pressed by its keys:
  // the hole's standard on its contact sheet, OR-8669); none where neither asks.
  static askedBy(place: PlaceAsked | undefined, c: Choice): Choice | undefined {
    return this.asks(c) ? c : place?.rows.find(r => r.id === c.id && this.asks(r));
  }
  private static opener(menu: MenuNode, id: string): Choice | undefined {
    const scene = menu.scene;
    const tops = [...scene.subjects.flatMap(x => x.choices), ...scene.near, ...scene.far, ...scene.you];
    return Attending.all(tops)
      .find(c => c.id === id && (c.focus || this.look.test(c.id)) && c.children?.length);
  }
  static looked(c: Choice): Choice {
    const row = { ...c, command: `focus:ask:${c.id}` };
    delete row.children;
    return row;
  }
  // The turn to a focus's next page, a row among its four (rule 2: More… counted).
  static readonly further = 'More…';
  // A focus's rows cut into pages of four with Back: three where the rest fit, else two and More….
  private static leaves<T>(rows: T[]): T[][] {
    const out: T[][] = [];
    let rest = rows;
    for (; rest.length > this.room - 1; rest = rest.slice(this.room - 2)) { out.push(rest.slice(0, this.room - 2)); }
    return [...out, rest];
  }
  // What a focus reads out, less the sentences the scene has just told (the speaking door's "A door of one grey stone
  // fills the way in", said by the place and again at the head of its riddle): the riddle begins where the scene
  // leaves off, at the words cut across it. Whole where the scene told none of it.
  private static unsaid(frame: Pick<Frame, 'leaf'>, says: string): string {
    const l = frame.leaf;
    const told = new Set([...l.situation ?? [], ...l.presence ?? [], ...l.glanced?.situation ?? [],
      ...l.glanced?.presence ?? []].flatMap(t => Sentences.split(t)).map(t => this.plain(t)));
    const left = Sentences.split(says).filter(x => !told.has(this.plain(x)));
    return left.length ? left.join(' ') : says;
  }
  private static plain(t: string): string { return Typography.plain(t).trim(); }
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
  // What never stands on the pages past the four (OR-8098, the lead's call of 10 December: "sanely ordered and
  // hierarchized"): what is spent here (Glance.spent: done with nothing new, the owner's ruling of 1 December: never in
  // the four; past them, off the pages until it is renewed), and the rules' tries at a way (pushing, listening at a
  // padlock: Spent.tried), which its own act, or the way, stands for.
  // Never a way itself (a way to a place with nothing new is still the way out), and a try only where something else
  // stands for its way (the thief's wrench at the padlock; with none, pushing and listening are all there is).
  private static gone(spent: ReadonlySet<string>, c: Choice, all: Choice[]): boolean {
    const way = /^(exit|travel):/.test(c.id), of = /^(exit:[^/]+)\//.exec(c.id)?.[1];
    if (of) {
      return this.tried(c) && all.some(x => (x.id === of || x.id.startsWith(`${of}/`)) && !!x.command && !this.tried(x));
    }
    return !way && (spent.has(c.id) || (!!c.command && spent.has(c.command)));
  }
  // Of the waits, an hour first; the others after the rest of yourself, on its own pages (the lead's call, 10 Dec.).
  private static waits(c: Choice): number {
    return ChoiceKind.waits.has(c.does ?? '') && c.does !== 'wait_hour' ? 1 : 0;
  }
  private static tried(c: Choice): boolean { return Spent.tried.has(c.does ?? ''); }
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
    const chosen = offer.primary.map(o => this.alone(frame, menu, this.chosen(frame, all, o), o));
    const led = new Set(chosen.flatMap(c => [c.id, c.command ?? '']));
    // The way the company came takes the fourth place (OR-8724), once, whatever else leads that way (WayBack).
    const came = WayBack.of(frame, menu);
    const { offered, same } = WayBack.last(frame, chosen, came, c => this.golden(menu, c));
    const room = this.room - reserved - (came ? 1 : 0), gold = !!came && this.golden(menu, came);
    const own = [this.yourself, ...this.top(menu), ...this.lensed(frame, menu), ...this.used(frame, menu)]
      .filter(c => !ItemUses.unlit(c.command, frame.screen));
    const far = this.far(frame), spent = new Set(frame.leaf.glance?.spent ?? []);
    const kept0 = own.filter(c => !led.has(c.id) && !(c.command && led.has(c.command))
      && !far.has(c.command ?? c.id) && !this.gone(spent, c, own) && !this.idle(frame, menu, c, led));
    // With every lens out (OR-8629; the diamond stands where two or more are offered, OR-8296), the four are all the
    // first page holds: no page turned on from it (doc/design/menu-items.md rule 4, "The default view has no More…"),
    // the rest a lens away; and the aim's next step stands among them (see gilt).
    const lensed = Object.keys(frame.leaf.glance?.lenses ?? {}).length > 1;
    const gilt = this.gilt(menu, { four: offered.slice(0, room),
      bumped: offered.slice(room), kept: kept0, promoted: Math.min(room, same) }, lensed && !gold, room);
    const out = frame.leaf.glance?.compass?.out?.command;
    const ranked = lensed && out !== came?.command ? OnwardRows.out(gilt, out, c => this.golden(menu, c)) : gilt;
    const danger = DangerRows.laid(frame, menu, ranked, { room, came,
      golden: ranked.four.filter(c => this.golden(menu, c)), mine: ranked.kept.filter(c => this.kind(c) === 'yours') });
    const { four, bumped, kept, promoted, on } = this.onward(frame, menu, danger, { room, came, out });
    // The company's own are the person lens's (OR-8198): on pages of their own after the rest, never turned to by
    // next. The waits and rests are neither its own nor the place's (OR-8658; the owner, 15 December: "'waiting'
    // doesn't count as 'yourself'"): the time lens's, on pages of their own under their heading, last of the place's.
    const rest = [...bumped, ...kept.filter(c => !this.apart(c))];
    const [time, mine] = (['time', 'yours'] as const).map(k => this.flat(frame, menu, kept.filter(c => this.kind(c) === k)));
    // All of it on one page where it fits there. Where it does not, what is done at the place is seated last, so that
    // it puts no way or person off a page (OR-10650).
    const here = four.length + rest.length > room ? kept.filter(c => this.ofPlace(c)) : [];
    const others = rest.filter(c => !here.includes(c)), acts = this.flat(frame, menu, here).rows;
    const runs = [danger.on, QuestionPages.counted(on, 'Ways from here')];
    const whole = !runs.flat().length && four.length + others.length <= room;
    const base = whole ? [{ rows: [...four, ...others.filter(c => c.command !== came?.command)], label: '' }]
      : this.turned(frame, menu, { four, rest: others, bumped });
    const rested = QuestionPages.onward(QuestionPages.onward(base, acts, 'Things here'), time!.rows, 'Time');
    const { pages, counted } = DangerRows.paged(frame, rested, runs, came);
    const yours = QuestionPages.counted(mine!.rows, 'Yourself');
    return this.pager(menu, [...pages, ...yours], { page, promoted, chain: pages.length, counted, came, lensed });
  }
  // Each open way on not yet taken has its place among them (OR-10864, OnwardRows).
  private static onward(frame: Pick<Frame, 'leaf'>, menu: MenuNode, at: ReturnType<typeof DangerRows.laid>,
    { room, came, out }: { room: number; came: Choice | undefined; out: string | undefined }) {
    const { four } = at;
    return OnwardRows.laid(at, { room, stays: four.filter(c => at.held.includes(c) || this.stays(menu, c)),
      golden: four.filter(c => this.golden(menu, c)), onward: four.filter(c => OnwardRows.onward(frame, c)),
      out: four.find(c => !!out && c.command === out), page: at.on.length + 1,
      ways: OnwardRows.missing(frame, menu, [...four, ...came ? [came] : []]) });
  }
  // The aim's next step among the four (rule 4: "the urgent first, then the aim's next step"): with the rest a lens
  // away and no page turned on to it, a row of the rest that bears the aim's gold, where none of the four does, takes
  // the last of the four's places, after the offer's own (the page draws the offer's, promoted, and then the
  // question's rows after them), the one it displaces the rest's.
  private static gilt(menu: MenuNode, at: Laid, lensed: boolean, room: number): Laid {
    if (!lensed || room < 1 || at.four.some(c => this.golden(menu, c))) { return at; }
    const g = [...at.bumped, ...at.kept.filter(c => !this.apart(c))].find(c => this.golden(menu, c));
    if (!g) { return at; }
    const keep = at.four.slice(0, room - 1);
    return { four: [...keep, g], bumped: [...at.four.slice(keep.length), ...at.bumped.filter(c => c !== g)],
      kept: at.kept.filter(c => c !== g), promoted: Math.min(keep.length, at.promoted) };
  }
  private static golden(menu: MenuNode, c: Choice): boolean { return this.tone(menu, c) === 'gold'; }
  // What gives its place among the four to nothing: the aim's gold, a danger.
  private static stays(menu: MenuNode, c: Choice): boolean { return ['gold', 'red'].includes(this.tone(menu, c) ?? ''); }
  private static tone(menu: MenuNode, c: Choice): string | undefined {
    return Fold.mark(c.id === WayBack.id ? this.way(menu, c) : this.marks(menu, [c])[c.id] ?? [], true)?.tone;
  }
  // The walks to the town's places further than a step (MenuModel.around), which are not this place's ways: the whole
  // town had stood in every place's ways, the shrine and the taproom one press from the hilltop (OR-7989; the phone's
  // cold round, C9). Kept: a way down the company made sure (a descent), and one an aim names (Glance.aimed), the
  // corn-store of the rats job held; the four may still lead with any (the engine's offer).
  static far(frame: Pick<Frame, 'screen' | 'leaf'>): Set<string> {
    const aimed = new Set(frame.leaf.glance?.aimed ?? []);
    return new Set((frame.screen.around ?? []).filter(d => !d.descent).map(d => `travel:${d.id}`)
      .filter(id => !aimed.has(id)));
  }
  // A row that would do nothing (OR-6160): no command, and no page of its own (a way whose acts an engagement held
  // back); or the look at what the company is engaged in, every move of which is among the four (the cards on the
  // window table while the hand is dealt: its page would be the four again); or the dark waited for by one who stands
  // in it already (a lightless cellar at noon: "The light goes. It is dark.").
  private static idle(frame: Pick<Frame, 'screen'>, menu: MenuNode, c: Choice, led: ReadonlySet<string>): boolean {
    if (c.command || c.focus) { return !!frame.screen.dark && c.does === 'wait_for_dark'; }
    const engaged = frame.screen.warned ? undefined : frame.screen.engaged?.id;
    if (!/#(look|talk)$/.test(c.id)) { return !c.children?.length; }
    if (c.id !== `${engaged}#look`) { return false; }
    const kids = Attending.all(menu.scene.subjects.flatMap(s => s.choices)).find(k => k.id === c.id)?.children ?? [];
    return !Attending.all(kids).some(k => k.command && !led.has(k.id) && !led.has(k.command));
  }
  // The rest at one flat level (OR-7989: the phone's cold round spent a third of its presses paging four-row menus,
  // the hill's way the fifth page under Something else… › Something else… › Other ways from here…): Something else…
  // turns to one page that holds all of it, scrolled, never a page under a page. Grouped by kind under plain headings
  // (the ways from here first, then who is here, what is at hand, yourself), and within each what is worth doing
  // first: a way an aim names, then each row whose mark bears an opportunity, then a way to somewhere not yet been,
  // each in the order the glance's offer ranks its rest, then the rest as the scene has them; yourself the person
  // lens's.
  private static turned(frame: Pick<Frame, 'screen' | 'leaf'>, menu: MenuNode,
    at: { four: Choice[]; rest: Choice[]; bumped: Choice[] }): Page[] {
    const { rows, groups } = this.flat(frame, menu, at.rest, at.bumped);
    // The four, then ways, people and things, each under its heading and beginning where the last page has room (the
    // lead's call, 28 December: a page for each kind had left a third of the places' pages part empty, OR-8658).
    const before = rows.slice(0, groups[0]?.at ?? rows.length);
    // Each page after the four keeps its fourth place for the way back (OR-8724).
    const first = [{ rows: at.four, label: '' },
      ...QuestionPages.chunk(before, this.room - 1).map(r => ({ rows: r, label: '' }))];
    return groups.reduce<Page[]>((pages, g, i) =>
      QuestionPages.onward(pages, rows.slice(g.at, groups[i + 1]?.at), g.label), first);
  }
  // The question's pages turned by the frame's quiet control (OR-8098; the owner, 9 December: "we should _never_
  // show more than four items, even including 'Back' or 'something else...'"): never a row, and never counted in the
  // four. Next page while there is one in its run (the place's pages, or the person lens's own). Back is the way back,
  // the last of the rows (OR-8724; doc/design/menu-items.md rule 3: "Back is the fourth"), never on the rail: to the
  // page before, out of the person lens's pages or a focus asked in place of the four (out), or from the first page the
  // way the company came (came), where no row already goes that way. chain: how many
  // pages lead, turned by next; those after them are the person lens's. Next and the person lens marked with the fold
  // of what the pages they turn to hold; the way back only where it is a way (a page turned back is a page's quiet
  // concept, no Atlas colour: the owner, 29 November), and the person lens none while pressed.
  private static pager(menu: MenuNode, pages: Page[], at: Paging): PlaceAsked {
    const { promoted, out, came, counted = [] } = at, chain = at.chain ?? pages.length;
    const n = Math.max(0, Math.min(at.page, pages.length - 1)), shown = pages[n]!, mine = n >= chain;
    const { from, last, own } = QuestionPages.run(n, { counted, chain, of: pages.length }), next = n ? n + 1 : from;
    const marks = this.marks(menu, shown.rows), end = at.lensed && !n && !mine ? 0 : last;
    const to = n ? `focus:page:${n === from ? 0 : n - 1}` : out;
    const back: Choice | undefined = to ? { id: this.back, label: 'Back', tone: 'way', command: to }
      : came;
    const turn: Choice | undefined = next <= last ? { id: this.more, label: pages[next]!.label
      ? `${pages[next]!.label} ›` : 'Next page', tone: 'way' as const, command: `focus:page:${next}` } : undefined;
    const on = own ? undefined : turn, controls = on && n < end ? [on] : [], lens = controls.length ? undefined : on;
    const self: PersonLens | undefined = pages.length > chain ? { id: this.person, label: 'Yourself', tone: 'company',
      command: `focus:page:${mine ? 0 : chain}`, on: mine } : undefined;
    // A look after More needs the same session focus as a promoted look (OR-10346).
    // The menu keeps its children on the subject, away from the displayed row.
    const rows = shown.rows.map(c => !c.command && this.look.test(c.id) && this.opener(menu, c.id)
      ? this.looked(c) : c);
    // The company's own, and pages a row turned to, turn on by a counted More…, never a control beside four (rule 2).
    if (turn && own) { rows.push({ ...turn, label: 'More…' }); }
    if (back && !rows.some(r => r.command === back.command)) { rows.push(back); }
    return { rows, promoted: n ? 0 : promoted,
      page: { at: n, of: pages.length, top: pages.length, ...self ? { own: chain } : {} },
      controls, ...shown.groups?.length ? { groups: shown.groups } : {}, ...back ? { back } : {},
      ...self ? { self } : {}, ...lens ? { lens } : {},
      marks: { ...marks, ...n ? {} : Object.fromEntries(QuestionPages.turnings(pages, { counted, chain })
        .map(([id, to]) => [id, this.held(menu, marks, to)])),
        ...turn ? { [this.more]: this.held(menu, marks, pages.slice(next, last + 1)) } : {},
        ...back && !to ? { [back.id]: this.way(menu, back) } : {},
        ...self && !mine ? { [this.person]: this.held(menu, marks, pages.slice(chain)) } : {} },
      others: this.elsewhere(pages, n) };
  }
  // The way back's leaves, as the scene's drawer marks the row for that way (by its command).
  private static way(menu: MenuNode, back: Choice): Leaf[] {
    const id = Attending.all(menu.choices).find(c => c.command === back.command)?.id;
    return id ? this.marks(menu, [{ ...back, id }])[id] ?? [] : [];
  }
  // The fold of what these pages hold.
  private static held(menu: MenuNode, marks: Record<string, Leaf[]>, pages: Page[]): Leaf[] {
    return pages.flatMap(p => p.rows).flatMap(c => marks[c.id] ?? this.marks(menu, [c])[c.id] ?? []);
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
  // The page after the four: bumped (one of the four put off by a speaker's rest asked for) at its head, then each kind
  // in its order under its heading, what is worth doing first within it (see turned).
  private static flat(frame: Pick<Frame, 'screen' | 'leaf'>, menu: MenuNode, all: Choice[], bumped: Choice[] = []):
    { rows: Choice[]; groups: Group[] } {
    const rest = all.filter(c => !bumped.includes(c)), worth = this.worth(frame, menu, rest);
    const rows = [...bumped], groups: Group[] = [];
    for (const k of this.kinds) {
      const of = rest.map((c, i) => ({ c, i, w: this.standing(worth, c) })).filter(x => this.kind(x.c) === k.id)
        .sort((a, b) => a.w[0] - b.w[0] || a.w[1] - b.w[1] || this.waits(a.c) - this.waits(b.c) || a.i - b.i)
        .map(x => x.c);
      if (!of.length) { continue; }
      groups.push({ label: k.label, at: rows.length });
      rows.push(...of);
    }
    return { rows, groups };
  }
  // Each row's standing on the page after the four, first first: its tier (a way an aim names or the act just done
  // told of by name, Glance.pointed: the hill-path after Look up at the hill, OR-8006; a row whose mark bears
  // an opportunity, or one led for a look or as the place's own act; a way to somewhere not yet been; the rest), and
  // within a tier above the rest the order the glance's offer ranks it in.
  private static worth(frame: Pick<Frame, 'screen' | 'leaf'>, menu: MenuNode, rest: Choice[]): Worth {
    const g = frame.leaf.glance;
    return { marked: this.marks(menu, rest), aimed: new Set([...g?.aimed ?? [], ...g?.pointed ?? []]),
      unseen: new Set(frame.screen.exits.filter(e => !e.visited && !e.crosses).map(e => e.id)),
      ranked: new Map((g?.offer?.rest ?? []).flatMap((o, i) => [[o.choice, i], [o.command ?? '', i]])) };
  }
  private static standing(w: Worth, c: Choice): [number, number] {
    // A way's own acts (a padlock on the corn-store's door) by the way the aim names (exit:<place>/0:…).
    const tier = w.aimed.has(c.id.split('/')[0]!) || (!!c.command && w.aimed.has(c.command)) ? 0
      : (w.marked[c.id] ?? []).some(l => l.witnesses.some(x => x.aspects.length > 0 || x.weighs)) ? 1
        : w.unseen.has(c.id) ? 2 : 3;
    return [tier, tier < 3 ? this.at(w.ranked, c) : Number.MAX_SAFE_INTEGER];
  }
  private static at(ranked: Map<string, number>, c: Choice): number {
    return ranked.get(c.id) ?? ranked.get(c.command ?? '') ?? Number.MAX_SAFE_INTEGER;
  }
  static readonly kinds: Kind[] = [
    { id: 'ways', label: 'Ways from here' }, { id: 'people', label: 'People here' },
    { id: 'things', label: 'Things here' }, { id: 'time', label: 'Time' },
    { id: 'yours', label: 'Yourself' }];
  // Of pages apart from the place's rest: what the time lens and the person lens hold.
  private static apart(c: Choice): boolean { return ['time', 'yours'].includes(this.kind(c)); }
  private static kind(c: Choice): string {
    return this.kinds[this.rank(c)]!.id;
  }
  // Each row's leaves: one of the four's as the glance leads it, any other's as the scene's drawer marks it.
  private static marks(menu: MenuNode, rows: Choice[]): Record<string, Leaf[]> {
    return Object.fromEntries(rows.map(c => [c.id, menu.marks.led[c.id] ?? menu.marks.rows[c.id] ?? []]));
  }
  // The scene's rows at one flat level, as the frame's tree holds them (MenuTree.flattened): a thing's and a person's
  // own rows are their own pages', reached by the row that opens them. The ways first (where one can go is what a
  // player at a loss looks for: the owner's playtest of 27 November, "pointless wandering"), then whoever is here,
  // then what is at hand, then the company's own (its waits among them), each in the scene's order.
  // Each standing alone in the question's rows, so in its whole words (Choice.alone, SceneModel.bare): under the dog,
  // "Make much of"; among the rest of the scene, "Make much of Moss" (OR-8081: three rows had read "Make much of").
  private static top(menu: MenuNode): Choice[] {
    return menu.choices.map((c, i) => ({ c, i })).sort((a, b) => this.rank(a.c) - this.rank(b.c) || a.i - b.i)
      .map(x => x.c.alone ? { ...x.c, label: x.c.alone } : x.c);
  }
  // What the lenses give that the scene's rows do not hold (standing one's ground before a threat, a blow at someone
  // dangerous on the picture), so that with no lens earned nothing they gave is out of reach (OR-1491); never a way
  // into another hex, which is the map's (the owner, 25 November: ways to another hex appear only on the map).
  private static lensed(frame: Pick<Frame, 'screen' | 'leaf'>, menu: MenuNode): Choice[] {
    const lenses = frame.leaf.glance?.lenses ?? {};
    // A row of the scene that does nothing (PlaceQuestion.idle: a way whose acts are not the scene's) holds nothing:
    // the lens's act by that way stands in its place (OR-6160).
    const had = new Set([...Attending.all(menu.choices), ...Attending.all(menu.scene.subjects.flatMap(x => x.choices))]
      .filter(c => c.command || c.focus || c.children?.length || /#(look|talk)$/.test(c.id)).flatMap(c => [c.id, c.command ?? '']));
    const tones = { places: 'way', people: 'person', things: 'thing', time: 'company' } as const;
    const all = Object.entries(lenses) as [string, Lensed][];
    return all.flatMap(([lens, l]) => [...l.promoted, ...l.rest].map(a => ({ a: a as LensAct, lens })))
      .filter(({ a }) => !!a.command && !had.has(a.choice) && !had.has(a.command)
        && !DoableJourneys.beyond(frame.screen, { command: a.command, exit: a.choice }))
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
  // An act done at the place, by what its action binds (its site), and none of the day's: the place's own, though it
  // names no thing there and so stands in the company's tone (OR-10650, OR-8658: a search, a notice read, the sky
  // watched, a pile gathered up). What binds no place (a light put out, a wound tended) is the company's.
  private static ofPlace(c: Choice): boolean {
    return c.tone === 'company' && !!c.binds?.site && !ChoiceKind.time.has(c.does ?? '');
  }
  private static rank(c: Choice): number {
    if (this.ofPlace(c)) { return 2; }
    return c.tone === 'way' ? 0 : ['person', 'creature'].includes(c.tone) ? 1 : c.tone === 'thing' ? 2
      : ChoiceKind.time.has(c.does ?? '') ? 3 : 4;
  }
  // The row one of the four is: the menu's own choice that does it, else the act as offered, done by its command, or by
  // the map where it is a journey beyond the hex (Doable's chart: from the middle of a road, OR-10553).
  private static chosen(frame: Pick<Frame, 'screen' | 'leaf'>, all: Choice[], o: Offered): Choice {
    const held = all.find(c => c.id === o.choice) ?? all.find(c => !!o.command && c.command === o.command);
    if (held) { return held; }
    const row = frame.leaf.glance && Doable.one(frame.leaf.glance, frame.screen, o.choice, o.command);
    // Led with beyond the hex and not the aim's own: the map's one row, as the engine has it (DoableJourneys.charting).
    const over = !row?.chart && DoableJourneys.beyond(frame.screen, { command: o.command, exit: o.choice })
      && all.find(c => c.id === 'view:map');
    if (over) { return over; }
    return { id: o.choice, label: o.label, tone: 'way', command: row?.chart ? row.does! : o.command ?? o.choice };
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
    if (!kid) { return this.look.test(c.id) ? this.looked(c) : c; }
    // And what that act asks before it is done (Grave.asks), so that the question finds it armed when chosen once
    // (ArmedRow) and no client does it at one press (OR-8715: the statue's Break, pressed in the lens, armed again and
    // again, never said nor done).
    const { grave, risk, about, marks } = kid;
    // In the engine's words for it standing alone (Doable's: "Collect a silver penny for Sibyl", as the page says it),
    // never the act's bare word under its thing ("Take": the census's rest phantoms, OR-8098).
    const thing = { ...c, drawnAs: kid.id, label: row.called ?? row.label ?? kid.label, command: kid.command!,
      ...grave ? { grave } : {}, ...risk ? { risk } : {},
      ...about ? { about } : {}, ...marks?.length ? { marks } : {} };
    delete thing.children;
    return thing;
  }
  // The page shown as every client does it (OR-1494: one projection): each row that does something by a command, with
  // the Atlas aspects its mark bears, the question's controls apart (next, back); a thing's page (opened, not done) and
  // the company's own page (the page's view) are the page's alone to open, the terminal and the runner listing them
  // under all.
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
    return [...place.rows, ...place.controls, ...place.lens ? [place.lens] : [], ...place.self ? [place.self] : []];
  }
  // See more, the page turned on: its command and words, as every client offers it apart from the rows (the terminal's
  // next, the runner's page.next), none where no page is after this one.
  static next(place: PlaceAsked): { command: string; label: string; at: number; of: number } | undefined {
    const r = place.controls.find(x => x.id === this.more);
    return r?.command ? { command: r.command, label: r.label, at: place.page.at, of: place.page.of } : undefined;
  }
  // The way back (PlaceAsked.back), the last of the rows (OR-8724): the terminal's back, the runner's page.back.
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

import type { Choice } from '../presentation/choice-list';
import type { Frame } from '../creation/protocol';
import { Attending } from '../presentation/attending';
import { ChoiceKind } from '../presentation/choice-kind';
import { DoableJourneys } from '../presentation/doable-journeys';
import type { LensAct, Lensed } from '../presentation/glance-types';
import { ItemUses } from '../presentation/item-uses';
import { Spent } from '../presentation/spent';
import { Surfaces } from '../presentation/surfaces';
import { TalkFocus } from '../presentation/talk-focus';
import { Wearing } from '../presentation/wearing';
import { BoxRow } from './box-row';
import { DangerRows } from './danger-rows';
import { HeroPage } from './hero-page';
import type { Seats } from './four-seats';
import type { MenuNode } from './menu-tree';
import { JustTold, type Told } from './just-told';
import { PlaceMarks } from './place-marks';
import { QuestionPages, type Group, type Page } from './question-pages';
import { RestingPage, type Seen } from './resting-page';
import { ThingAsked } from './thing-asked';
import { TimeRow } from './time-row';

// A kind of row on the page after the four, under its heading.
interface Kind { id: string; label: string }
// What a row's standing on the page after the four is read from (PlaceRest.standing).
interface Worth { aimed: Set<string>; unseen: Set<string>; ranked: Map<string, number> }
// The rows of the resting page past its four: which there are (kept), what never stands there, in what order, and the
// pages they are laid out on, by kind under plain headings (pages). Which rows have the four is FourSeats'.
export class PlaceRest {
  static readonly yourself: Choice = { id: 'view:company', label: 'Your character', tone: 'company',
    command: 'view:hero' };
  // Every row of the place not among the four: each thing there the act it holds, or each of its acts, on whichever
  // page it comes to stand (OR-8049, OR-11130), and so off the pages where that act is among the four or spent.
  static kept(page: RestingPage, four: readonly Choice[]): Choice[] {
    const { frame, menu } = page, spent = new Set(frame.leaf.glance?.spent ?? []), far = this.far(frame);
    const led = new Set([...page.led.map(r => r[0]!), ...four].flatMap(c => [c.id, c.command ?? '']));
    const own = this.along(frame, [this.yourself, ...this.top(menu), ...this.lensed(frame, menu),
      ...this.used(frame, menu)].filter(c => !ItemUses.unlit(c.command, frame.screen)));
    const at = { led, spent, own }, stowed = BoxRow.stowed(frame, menu);
    return own.filter(c => !this.had(c, at) && !stowed.has(c.id) && !far.has(c.command ?? c.id)
      && !this.idle(frame, menu, c, led))
      .flatMap(c => ThingAsked.rows(frame, menu, c)).filter(c => !this.had(c, at));
  }
  // Each who has come along is one row, which opens their own page (HeroPage), where they are told to wait or parted
  // with and each says what it costs: two rows to each of them had made the company's own pages two and three beside
  // every place of a town, and whoever looks about had turned them at each who joined (OR-14249).
  private static along({ screen }: RestingPage['frame'], own: Choice[]): Choice[] {
    const theirs = own.some(c => TalkFocus.orders.has(c.does ?? ''))
      ? screen.party.flatMap(m => m.terms ? HeroPage.faced(screen, m.terms.who) ?? [] : []) : [];
    return theirs.length ? [...own.filter(c => !TalkFocus.orders.has(c.does ?? '')), ...theirs] : own;
  }
  // The question's pages: the four, those its counted rows turn to, the rest by kind; then the company's own, which are
  // the person lens's (OR-8198), on pages after the rest and never turned to by next. The waits and rests are neither
  // its own nor the place's (OR-8658; the owner, 15 December: "'waiting' doesn't count as 'yourself'"): the time
  // lens's, on pages of their own under their heading, last of the place's. Nor is the way the company came among them
  // again, put off the four: it is the fourth row already. chain: how many pages lead before the company's own.
  // apart: the wait, where it would have been a page by itself: the time lens has it on every client, and a room of
  // four rows had turned to "Time ›" for one row more, in each new place of a life that read them (OR-12096).
  static pages(page: RestingPage, seats: Seats):
    { pages: Page[]; chain: number; counted: number[]; apart: Choice[]; turned: boolean } {
    const { frame, menu, came } = page, { kept } = seats, { late, rest } = this.behind(page, seats);
    const room = page.room - (seats.turn ? 1 : 0);
    const [time, mine] = (['time', 'yours'] as const).map(k => this.flat(page, kept.filter(c => this.kind(c) === k)));
    // All of it on one page where it fits there. Where it does not, what is done at the place is seated last, so that
    // it puts no way or person off a page (OR-10650).
    const here = seats.four.length + rest.length > room ? kept.filter(c => this.ofPlace(c)) : [];
    const others = rest.filter(c => !here.includes(c)), acts = this.flat(page, here).rows;
    const runs = [seats.danger, QuestionPages.counted(seats.ways, 'Ways from here')];
    const waits = TimeRow.of(time!.rows), whole = !runs.flat().length && seats.four.length + others.length <= room;
    // The time mark too, where a place is left when all the rest has one.
    const waited = whole && seats.four.length + others.length + waits.length <= room;
    const all = whole ? [] : JustTold.of({ told: frame.told ?? [], subjects: menu.scene.subjects, four: seats.four,
      rest: others, marks: PlaceMarks.of(menu, others) });
    // Whoever the page has just told of has any place the four leave empty, and is behind no turn (OR-13014: the Master
    // of a college spoke, and the page of two rows had her on the next).
    const near = all.filter(t => !t.thing).slice(0, Math.max(0, room - seats.four.length)).map(t => t.row);
    const told = all.filter(t => !near.includes(t.row)), four = [...seats.four, ...near];
    const base = whole ? [{ rows: [...four, ...others, ...waited ? waits : []], label: '' }]
      : this.turned(page, { four, told, rest: others.filter(c => !near.includes(c)),
        bumped: late.filter(c => !near.includes(c)) });
    const done = QuestionPages.onward(base, acts, 'Things here'), left = waited ? [] : waits;
    // Only where it asks for how long: a lone way to wait asks nothing, and stays a row (Stand your ground, by a foe).
    const asks = left.some(c => c.id === TimeRow.id) && Surfaces.lens(frame.leaf.glance?.rail, 'wait');
    const apart = asks && QuestionPages.full(done) ? left : [];
    // Pages that a press of the first page turns to are turned on from by a counted row too (DR-267): three acts each,
    // four on the last. A lens's pages, which no press turns to, hold four.
    const flat = apart.length ? done : QuestionPages.onward(done, left, 'Time'), turned = !!seats.turn;
    const rested = turned ? [flat[0]!, ...QuestionPages.recounted(flat.slice(1))] : flat;
    const { pages, counted } = DangerRows.paged(frame, rested, runs, came);
    return { pages: [...pages, ...QuestionPages.counted(this.mending(mine!.rows), 'Yourself')], chain: pages.length,
      counted, apart, turned };
  }
  // The company's own with what mends whoever is hurt before the rest, the first of it before all: hurt below ground, a
  // player went fourteen presses for a poultice, through the pack's three pages, the row for it standing past the
  // asking of each companion to stay behind (impatient-presser-v3-14, P131; OR-13687).
  private static mending(rows: Choice[]): Choice[] {
    const mends = rows.filter(c => c.id.startsWith('mend:')), [first, ...more] = mends;
    const sheet = rows.filter(c => c.id === this.yourself.id);
    return first ? [first, ...sheet, ...more, ...rows.filter(c => !mends.includes(c) && !sheet.includes(c))] : rows;
  }
  // The place's rows past the four but its waits; late: those of the four put off, which come first.
  private static behind({ came }: RestingPage, { bumped, kept }: Pick<Seats, 'bumped' | 'kept'>):
    { late: Choice[]; rest: Choice[] } {
    const late = bumped.filter(c => c.command !== came?.command);
    return { late, rest: [...late, ...kept.filter(c => !this.apart(c) && c.command !== came?.command)] };
  }
  // The same in the order the pages have them, the one row for time after them: what those pages would hold.
  static past(page: RestingPage, seats: Pick<Seats, 'bumped' | 'kept'>): Choice[] {
    const { late, rest } = this.behind(page, seats);
    return [...this.flat(page, rest, { bumped: late, told: [] }).rows,
      ...TimeRow.of(seats.kept.filter(c => this.kind(c) === 'time'))];
  }
  // How many they are, asked of each way the place could be laid (Gathering): in no order, which is dear to work out.
  static count(page: RestingPage, seats: Pick<Seats, 'bumped' | 'kept'>): number {
    return this.behind(page, seats).rest.length + TimeRow.of(seats.kept.filter(c => this.kind(c) === 'time')).length;
  }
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
  // Whether a row has its place already, among the four, or none, being spent (gone).
  private static had(c: Choice, at: { led: ReadonlySet<string>; spent: ReadonlySet<string>; own: Choice[] }): boolean {
    return at.led.has(c.id) || (!!c.command && at.led.has(c.command)) || this.gone(at.spent, c, at.own);
  }
  // Of the waits, an hour first; the others after the rest of yourself, on its own pages (the lead's call, 10 Dec.).
  private static waits(c: Choice): number {
    return ChoiceKind.waits.has(c.does ?? '') && c.does !== 'wait_hour' ? 1 : 0;
  }
  private static tried(c: Choice): boolean { return Spent.tried.has(c.does ?? ''); }
  // The walks to the town's places further than a step (MenuModel.around), which are not this place's ways: the whole
  // town had stood in every place's ways, the shrine and the taproom one press from the hilltop (OR-7989; the phone's
  // cold round, C9). Kept: a way down the company made sure (a descent), and one an aim names (Glance.aimed), the
  // corn-store of the rats job held; the four may still lead with any (the engine's offer). But not from a house of a
  // village, whose green has it (round, TownRooms.walks): the wood's top, which an aim held names, was a row in each.
  // And always the one that the gold goes on by: with a perk asked as the four, a journey back into the old workings
  // had been on no page of theirs (OR-13862).
  static far(frame: Seen): Set<string> {
    const { aimed: named = [], acts = [] } = frame.leaf.glance ?? {}, on = acts.find(a => a.continues)?.choice;
    const aimed = new Set(named);
    return new Set((frame.screen.around ?? []).filter(d => !d.descent && (d.round || !aimed.has(`travel:${d.id}`)))
      .map(d => `travel:${d.id}`).filter(id => id !== on));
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
  // The rest at one flat level (OR-7989: the phone's cold round spent a third of its presses paging four-row menus,
  // the hill's way the fifth page under Something else… › Something else… › Other ways from here…): Something else…
  // turns to one page that holds all of it, scrolled, never a page under a page. Grouped by kind under plain headings
  // (the ways from here first, then who is here, what is at hand, yourself), and within each what is worth doing
  // first: a way an aim names, then each row whose mark bears an opportunity, then a way to somewhere not yet been,
  // each in the order the glance's offer ranks its rest, then the rest as the scene has them; yourself the person
  // lens's. Before them all, whom the page has just told of (DR-500).
  private static turned(page: RestingPage,
    at: { four: Choice[]; rest: Choice[]; bumped: Choice[]; told: Told[] }): Page[] {
    const { rows, groups } = this.flat(page, at.rest, at);
    // The four, then ways, people and things, each under its heading and beginning where the last page has room (the
    // lead's call, 28 December: a page for each kind had left a third of the places' pages part empty, OR-8658).
    const before = rows.slice(0, groups[0]?.at ?? rows.length);
    const first = [{ rows: at.four, label: '' },
      ...QuestionPages.chunk(before, QuestionPages.acts).map(r => ({ rows: r, label: '' }))];
    return groups.reduce<Page[]>((pages, g, i) =>
      QuestionPages.onward(pages, rows.slice(g.at, groups[i + 1]?.at), g.label), first);
  }
  // The page after the four: whom the page has just told of (told), then bumped (one of the four put off by a speaker's
  // rest asked for), each under its kind's heading where somebody is told of; then each kind in its order under its
  // heading, what is worth doing first within it (see turned).
  private static flat(page: RestingPage, all: Choice[],
    { bumped, told }: { bumped: Choice[]; told: Told[] } = { bumped: [], told: [] }):
    { rows: Choice[]; groups: Group[] } {
    const lead = [...told.map(t => t.row), ...bumped.filter(c => !told.some(t => t.row === c))];
    const rest = Map.groupBy(all.filter(c => !lead.includes(c)), c => this.kind(c));
    // Somebody told of is under who is here, whatever their row does (a hand of cards at a woman's table).
    const who = told.filter(t => !t.thing).length;
    const heads = lead.map((c, at) => ({ label: this.kinds[at < who ? 1 : this.rank(c)]!.label, at }));
    const rows = [...lead], groups: Group[] = !told.length ? []
      : heads.filter((h, i) => h.label !== heads[i - 1]?.label);
    for (const k of this.kinds) {
      const of = (rest.get(k.id) ?? []).map((c, i) => ({ c, i, w: this.standing(page, c) }))
        .sort((a, b) => a.w[0] - b.w[0] || a.w[1] - b.w[1] || this.waits(a.c) - this.waits(b.c) || a.i - b.i)
        .map(x => x.c);
      if (!of.length) { continue; }
      if (groups.at(-1)?.label !== k.label) { groups.push({ label: k.label, at: rows.length }); }
      rows.push(...of);
    }
    return { rows, groups };
  }
  // Each row's standing on the page after the four, first first: its tier (a way an aim names or the act just done
  // told of by name, Glance.pointed: the hill-path after Look up at the hill, OR-8006; a row whose mark bears
  // an opportunity, or one led for a look or as the place's own act; a way to somewhere not yet been; the rest; and
  // last, a row for each thing carried that could be put into a box here, OR-11202), and within a tier above the rest
  // the order the glance's offer ranks it in.
  // Worked out of each row once, however many ways the place is laid before it is two pages (Gathering, OR-13486).
  private static standing(page: RestingPage, c: Choice): readonly [number, number] {
    return page.of('standing', c, () => {
      const w = page.once('worth', () => this.worth(page.frame)), marks = PlaceMarks.of(page.menu, [c])[c.id] ?? [];
      // A way's own acts (a padlock on the corn-store's door) by the way the aim names (exit:<place>/0:…).
      const tier = w.aimed.has(c.id.split('/')[0]!) || (!!c.command && w.aimed.has(c.command)) ? 0
        : marks.some(l => l.witnesses.some(x => x.aspects.length > 0 || x.weighs)) ? 1
          : w.unseen.has(c.id) ? 2 : c.does === 'put_in' ? 4 : 3;
      return [tier, tier < 3 ? this.at(w.ranked, c) : Number.MAX_SAFE_INTEGER] as const;
    });
  }
  private static worth(frame: Seen): Worth {
    const g = frame.leaf.glance;
    return { aimed: new Set([...g?.aimed ?? [], ...g?.pointed ?? []]),
      unseen: new Set(frame.screen.exits.filter(e => !e.visited && !e.crosses).map(e => e.id)),
      ranked: new Map((g?.offer?.rest ?? []).flatMap((o, i) => [[o.choice, i], [o.command ?? '', i]])) };
  }
  private static at(ranked: Map<string, number>, c: Choice): number {
    return ranked.get(c.id) ?? ranked.get(c.command ?? '') ?? Number.MAX_SAFE_INTEGER;
  }
  static readonly kinds: Kind[] = [
    { id: 'ways', label: 'Ways from here' }, { id: 'people', label: 'People here' },
    { id: 'things', label: 'Things here' }, { id: 'time', label: 'Time' },
    { id: 'yours', label: 'Yourself' }];
  // Of pages apart from the place's rest: what the time lens and the person lens hold.
  static apart(c: Choice): boolean { return ['time', 'yours'].includes(this.kind(c)); }
  static kind(c: Choice): string { return this.kinds[this.rank(c)]!.id; }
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
  private static lensed(frame: Seen, menu: MenuNode): Choice[] {
    const lenses = frame.leaf.glance?.lenses ?? {};
    // A row of the scene that does nothing (idle: a way whose acts are not the scene's) holds nothing:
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
  // before going down; a scroll read on one of the company: the glance's offer, Kindling drawing a light
  // only in the dark), among the company's own: the runner alone had offered them at the place (the focus-parity
  // baseline's "place row runner only: light_item", 4 December), where they belong to every client.
  private static readonly using = /^(use_item|light_item|light_lamp)\(/;
  // None while the company is engaged in an occasion (the old woman's riddle), whose question is its moves and the ways
  // off, as the runner offers it.
  private static used(frame: Seen, menu: MenuNode): Choice[] {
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
  // watched, a pile gathered up). What binds no place (a light put out, a wound tended) is the company's; but a light
  // for the dark the company stands in is the place's, which it would show.
  private static ofPlace(c: Choice): boolean {
    return !!c.kindles || c.tone === 'company' && !!c.binds?.site
      && !ChoiceKind.time.has(c.does ?? '') && !ChoiceKind.care.has(c.does ?? '');
  }
  // An order to somebody who has come along stands on the company's sheet (TalkFocus.orders), nothing of the place's: a
  // healer's page had given its two empty places to "Ask Avelina Read to stay here" and the pedlar's (OR-13424).
  private static rank(c: Choice): number {
    if (TalkFocus.orders.has(c.does ?? '')) { return 4; }
    if (this.ofPlace(c) || c.does === Wearing.does) { return 2; }
    return c.tone === 'way' ? 0 : ['person', 'creature'].includes(c.tone) ? 1 : c.tone === 'thing' ? 2
      : ChoiceKind.time.has(c.does ?? '') ? 3 : 4;
  }
}

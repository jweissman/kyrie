import type { Choice, Section } from '../presentation/choice-list';
import type { MemberRow, Screen } from '../presentation/screen-types';
import { RehearsalRows, type DreamPage } from '../presentation/rehearsal-view';
import { HeroPage } from './hero-page';
import { Services } from '../record';
import type { Note, Notes } from './notebook';
import { Notebook } from './notebook';
import { SheetApart } from './sheet-apart';
import { SheetFacts } from './sheet-facts';
import { Floors } from '../presentation/floors';
import { Surfaces } from '../presentation/surfaces';
import { Words } from '../presentation/words';

// A page of a sheet's own menu, as the frame draws it beside what is read (OR-8545; the owner, 13 December: the
// character sheet drew "quasi-menu rows" of its own; menu rows are the frame's on every page, nothing else on it is
// pressed, and none is hidden by a fold or a scroll). ask: its heading; says: what it tells (a thing's kind, an act's
// rule, what is known in a note); rows: what can be chosen, its way back the last of them, four at most; list: the
// engine's hint that so many of them, from the first, are one list, scrolled or turned within the menu's place, the
// rest under it (as a stall's goods); of: the thing, the act or the note it is about, for the sheet to mark; back: the
// page its way back turns to (none: the scene); asked: under what it tells, and a heading of its own, what the company
// asked after (DR-541); ended: under that, the aims met or past doing, which had stood over it, two pages of the
// Spectrum down to what is still to do (OR-12475).
export interface SheetPage {
  id: string; ask: string; says: string[]; rows: Choice[]; list?: number; asked?: string[]; floors?: string[];
  ended?: string[];
  of?: string; back?: string;
  // The inventory and the particular thing in hand, inherited by its pages of acts.
  inventory?: { item?: string };
  // The company gathered to rehearse a fight, or the foes it can bring to mind.
  rehearsal?: 'ready' | DreamPage;
  study?: 'abilities' | 'development';
  // The company by their faces, whose page it is chosen there: the page's rail, never among its rows.
  rail: Choice[];
}
// What the sheet that is open is of: one of the company, or the notes; and which of its pages. dream: the page of a
// rehearsal the frame holds (Frame.rehearsal). railless: the client draws no rail (the Spectrum: DR-630), and the next
// of the company is a row of the character's first page.
export interface SheetAt { member?: string; page?: string; dream?: SheetPage['rehearsal']; railless?: boolean }

// A page before its rows are laid: what it asks, and the choices on it, those with others under them each a page.
interface SheetAsk extends Pick<SheetPage, 'inventory' | 'study' | 'asked' | 'floors' | 'ended'> { ask: string; choices: Door[]; of?: string; says?: string[]; list?: number }
// A choice on a page, and what the page it opens tells, where that is more than its own note and about.
type Door = Choice & Pick<SheetPage, 'inventory' | 'study' | 'asked' | 'floors' | 'ended'> & { says?: string[] };

// The menus of the sheets that are read over the scene (the character, the notes, the log), worked out for every
// client: a client holds only which page of one is shown, and turns to another by its row (SheetMenu.turned). Options
// is no row of theirs: it is the party's aside's alone (OpeningPages.foot, DR-382), whose mark stands on every sheet.
export class SheetMenu {
  // The most a page holds beside its way back.
  static readonly most = 3;
  // The most a page tells of what the company asked after.
  static readonly told = 4;
  // The page the aims are kept on until there is a journal: asked for by its name from the aside (PartyAside).
  static readonly aims = 'aims';
  static readonly scene: Choice = { id: 'sheet:back', label: 'Back to the scene', tone: 'way', command: 'view:here' };
  // The page a row turns to, where turning is all it does; its first page is ''.
  static turned(command: string | undefined): string | undefined {
    return command?.startsWith('sheet:') ? command.slice('sheet:'.length) : undefined;
  }
  // The character's: what there is to do of them, of what they carry and of what is to be read of them, each a page
  // where it holds more than one row.
  static character(screen: Screen, sections: Section[], at: SheetAt, notes?: Notes): SheetPage | undefined {
    const m = screen.party.find(x => x.id === at.member) ?? screen.party[0];
    if (!m) { return undefined; }
    if (at.page?.split('>')[0] === HeroPage.hub) { return this.companion(screen, at); }
    const rail = screen.party.length > 1 ? sections.find(s => s.id === 'members')?.choices ?? [] : [];
    // A development just spent, and what it made of them, in the place of the row it was spent from (OR-11593).
    const doors = this.doors(screen, m, sections, notes);
    const next = at.railless ? this.next(screen, m) : [];
    const pages = this.laid({ ask: m.name, says: m.made ? [m.made] : [],
      choices: [...this.folded(doors, this.most - next.length), ...next] });
    // One asked for by its name from elsewhere, laid apart, its way back to there (SheetApart).
    const own = doors.find(d => d.children && SheetApart.holds(at.page, d.id));
    if (own) { this.lay(pages, SheetApart.page(own.id), this.opened(own)); this.rehearsed(pages, m.id); }
    const page = this.found(pages, at.page, []);
    if (page?.of === 'rehearsal') { return this.rehearsal(page, at.dream); }
    const turned = page?.inventory ? 'carries' : page?.study === 'abilities' ? 'read' : undefined;
    const companionPage = turned ? `#${SheetApart.holds(at.page, turned) ? SheetApart.page(turned) : turned}` : '';
    return page && { ...page, rail: rail.map(c => ({ ...c, command: `view:company:${c.id}${companionPage}` })) };
  }
  // A companion's own page (HeroPage), of a client that draws no page of the hero: its terms over its rows.
  private static companion(screen: Screen, at: SheetAt): SheetPage | undefined {
    const shown = HeroPage.of(screen, at.member, at.page!.split('>')[1]);
    return shown && { id: at.page!, ask: shown.hero.name, says: [shown.hero.line, ...shown.terms],
      rows: shown.rows, rail: shown.rail,
      ...at.page === HeroPage.hub ? {} : { back: HeroPage.hub } };
  }
  // The one after them in the company, the first after the last; none where there is no other. One who has joined opens
  // on the page their terms are on, as from anywhere else (OR-13997).
  private static next({ party }: Screen, m: MemberRow): Choice[] {
    const to = party[(party.indexOf(m) + 1) % party.length]!;
    return to === m ? [] : [{ id: 'next', label: `Next: ${to.name}`, tone: 'way',
      command: `view:${to.terms ? 'hero' : 'company'}:${to.id}` }];
  }
  // A rehearsal asked for by its name is the display page's (HeroPage), and goes back to it.
  private static rehearsed(pages: Map<string, Omit<SheetPage, 'rail'>>, member: string): void {
    const page = pages.get(SheetApart.page(SheetApart.rehearsal));
    if (page) { page.rows = [{ ...this.scene, label: 'Back', command: `view:hero:${member}` }]; }
  }
  private static rehearsal(page: SheetPage, dream: SheetPage['rehearsal'] = 'ready'): SheetPage {
    if (dream === 'ready') {
      return { ...page, ask: 'The company together', rehearsal: dream, rail: [],
        says: ['Bring a foe to mind and fight it as you would in the world, with today’s gear. Wounds, spent spells and '
          + 'things used up come back on waking. A new opponent leaves a lesson in Oneiromancy.'],
        rows: [RehearsalRows.row('memories', 'Choose a remembered opponent'), page.rows.at(-1)!] };
    }
    return { ...page, ask: dream.title, rehearsal: dream, rail: [], says: dream.lines, list: dream.list,
      rows: [...dream.rows, RehearsalRows.back('Back')] };
  }
  // The notes': each note one of a list (held up as a card where the client draws cards: PageHints.present), its own
  // page what is known of it and what can be done of it.
  static notes(notes: Notes | undefined, page?: string): SheetPage {
    const all = Notebook.all(notes), listed = all.map((n): Choice => ({ id: `note:${n.id}`, label: n.title,
      tone: 'company', note: n.kicker, command: `sheet:note:${n.id}` }));
    const pages = this.laid({ ask: Notebook.ask, says: notes ? [notes.line] : [], choices: listed,
      list: listed.length });
    for (const n of all) {
      this.lay(pages, `note:${n.id}`, { ask: n.title, of: n.id, choices: this.noted(n), says: this.known(n) }, '');
    }
    return this.found(pages, page, [])!;
  }
  // The log's, which is only read: its way back.
  static log(): SheetPage { return this.found(this.laid({ ask: 'The log', choices: [] }), '', [])!; }
  // What a note's page says of it: the word it stands under, each thing known of it, and its parts.
  private static known(n: Note): string[] {
    return [n.kicker, ...n.facts.map(f => f.how ? `${f.text} (${f.how})` : f.text),
      ...(n.parts ?? []).map(p => `${Words.upper(p.text)}${p.done ? ': done' : ''}.`)];
  }
  // What can be done of a note: followed, where it is not already, and seen on the map; its way back is the page's.
  private static noted(n: Note): Choice[] {
    return n.rows.flatMap((r): Choice[] => r.shut || r.act.kind === 'back' ? [] : [{ id: r.id, label: r.label,
      tone: 'company', command: r.act.kind === 'follow' ? r.act.command : `view:map:${r.act.place}` }]);
  }
  private static of(sections: Section[], id: string): Choice[] {
    return sections.find(s => s.id === id)?.choices ?? [];
  }
  // What waits to be decided of them: a development to spend, a spell to prepare, what they can do now.
  private static deciding(m: MemberRow, sections: Section[]): Door[] {
    const spend = this.of(sections, 'development'), prepare = this.of(sections, 'prepare'), acts = this.of(sections, 'acts')
      .filter(c => !Services.orders.has(c.does ?? ''));
    const left = m.development?.left ?? 1, waits = SheetFacts.waiting(m);
    return [...spend.length ? [{ id: 'spend', study: 'development' as const,
      label: left === 1 ? 'Spend a development' : `Spend ${left} developments`,
      tone: 'member' as const, about: 'Taken at once, and for good.', children: spend,
      ...m.made ? { says: [m.made, 'Taken at once, and for good.'] } : {} }] : [],
    ...prepare.length ? [{ id: 'prepare', study: 'abilities' as const, label: 'Prepare another spell',
      tone: 'spell' as const, children: prepare }] : [],
    ...acts.length === 1 && !acts[0]!.children && !waits.length ? acts
      : acts.length ? [{ id: 'acts', label: `What ${m.name} can do now`, tone: 'member' as const,
        says: waits, children: acts }] : []];
  }
  // What the first page leads to, in the order it is wanted: the first thing to decide, then what they carry; the rest
  // after.
  private static doors(screen: Screen, m: MemberRow, sections: Section[], notes?: Notes): Door[] {
    const things = this.things(screen, this.of(sections, `pack:${m.id}`)), deciding = this.deciding(m, sections);
    const kept = !Surfaces.has(screen, 'the_journal');
    const aims = kept ? Notebook.all(notes).filter(n => n.kind === 'matter') : [];
    const asked = kept ? Notebook.all(notes).filter(n => n.kind === 'asked') : [];
    // And those ended, so that none goes from the page without a word (SeenThrough.aims).
    const ended = kept ? (screen.ended ?? []).map(e => `${e.how === 'met' ? 'Met' : 'Past doing'}: ${e.text}`) : [];
    const floors = kept ? (screen.floors ?? []).toReversed().map(f => Floors.line(f)) : [];
    return [...deciding.slice(0, 1),
      ...m.sheet || things.length ? [{ id: 'carries', inventory: {}, label: `What ${m.name} carries`,
        tone: 'item' as const, children: things }] : [],
      ...deciding.slice(1),
      ...m.sheet ? [{ id: 'read', study: 'abilities' as const, label: 'Abilities and qualities', tone: 'member' as const, children: this.read(m) }] : [],
      ...m.sheet && screen.party.some(p => p.hp > 0) ? [{ id: 'rehearsal', label: HeroPage.rehearse,
        tone: 'company' as const, children: [] }] : [],
      ...aims.length || ended.length || asked.length || floors.length ? [{ id: this.aims, label: Notebook.titles.matter,
        tone: 'company' as const, says: aims.flatMap(n => this.aimed(n)), ...ended.length ? { ended } : {},
        ...floors.length ? { floors } : {}, ...this.after(asked, aims.flatMap(n => this.noted(n))) }] : []];
  }
  // What the company asked after, under the aims and by a heading of its own: four at most, the last asked first, and
  // the rest a page on (DR-541). over: the rows that stand before theirs.
  private static after(asked: Note[], over: Choice[]): Pick<Door, 'children' | 'asked'> {
    const [here, rest] = [asked.slice(0, this.told), asked.slice(this.told)];
    const more: Door[] = rest.length ? [{ id: 'asked', label: 'More of what you asked after…', tone: 'company', says: [],
      ...this.after(rest, []) }] : [];
    return { ...here.length ? { asked: here.map(n => n.facts[0]!.text) } : {},
      children: [...over, ...here.flatMap(n => this.noted(n)), ...more] };
  }
  // An aim on the one page they share: whether it is followed, its whole words, and each of its parts.
  private static aimed(n: Note): string[] {
    const [kicker = '', words = '', ...rest] = this.known(n);
    return [`${kicker}: ${words}`, ...rest];
  }
  // Each thing carried, a page of its own: what it is, what is done with it, a card's whole picture (OR-8188), and its
  // entry once the encyclopedia is earned (OR-1243). A flame borne is no item (PackAlight): the body plan's light, and
  // a page of its own here where it can be put out.
  private static things(screen: Screen, carried: Choice[]): Door[] {
    const read = Surfaces.has(screen, 'the_encyclopedia');
    return carried.flatMap(c => {
      const item = screen.items.find(i => i.id === c.id);
      if (!item) { return c.children ? [{ ...c, inventory: { item: c.id } }] : []; }
      return [{ ...c, inventory: { item: item.id }, about: [c.about, item.packed].filter(Boolean).join(' '), children: [...c.children ?? [],
        ...item.plate?.card ? [{ id: `whole:${c.id}`, label: 'See the whole picture', tone: 'item' as const,
          command: `whole:${c.id}` }] : [],
        ...read ? [{ id: `entry:${item.kind}`, label: 'Its entry in the encyclopedia', tone: 'item' as const,
          command: `read:${this.entry(item.kind)}` }] : []] }];
    });
  }
  // Its kind's entry, found there by its id (EncyclopediaHtml.script); a kind with none opens the search for its name.
  static entry(kind: string): string { return `encyclopedia/index.html?id=item-${kind.replace(/_/g, '-')}`; }
  // Each act they can choose and each quality, by its rule: read, with nothing done.
  private static read(m: MemberRow): Choice[] {
    const sheet = m.sheet!;
    return [...sheet.does.filter(d => !d.yet).map(d => ({ id: `act:${d.id}`, label: Words.upper(d.name),
      tone: 'ability' as const, note: d.kind, about: d.text, children: [] })),
    ...sheet.qualities.map(q => ({ id: `quality:${q.id}`, label: q.name, tone: 'member' as const, note: `score ${q.score}`,
      about: `It bears on ${q.rests}.`, children: [] }))];
  }
  // More than a page holds: the first of them, and the rest a page on.
  private static folded(doors: Door[], most = this.most): Door[] {
    return doors.length <= most ? doors : [...doors.slice(0, most - 1),
      { id: 'else', label: 'Something else…', tone: 'way', children: this.folded(doors.slice(most - 1)) }];
  }
  // Every page under a choice that opens others, by the way to it from the first; one with nothing under it is read.
  private static laid(first: SheetAsk): Map<string, Omit<SheetPage, 'rail'>> {
    const pages = new Map<string, Omit<SheetPage, 'rail'>>();
    this.lay(pages, '', first);
    return pages;
  }
  private static lay(pages: Map<string, Omit<SheetPage, 'rail'>>, id: string, p: SheetAsk, back?: string) {
    const rows = p.choices.map(c => this.turning(c, this.under(id, c)));
    const pack = p.inventory && !p.inventory.item;
    const list = p.list ?? (pack || rows.length > this.most ? rows.length : 0);
    pages.set(id, { id, ask: p.ask, says: p.says ?? [], ...p.of && { of: p.of },
      ...p.inventory && { inventory: p.inventory }, ...p.study && { study: p.study }, ...p.asked && { asked: p.asked },
      ...p.floors && { floors: p.floors }, ...p.ended && { ended: p.ended },
      ...back === undefined ? {} : { back }, ...list ? { list } : {},
      rows: [...rows, back === undefined ? this.scene : { ...this.scene, label: 'Back', command: `sheet:${back}` }] });
    for (const c of p.choices.filter(x => x.children)) {
      this.lay(pages, this.under(id, c), this.opened(c, p), id);
    }
  }
  // What the page a choice opens asks, and the choices on it; over: the page it is on.
  private static opened(c: Door, over?: SheetAsk): SheetAsk {
    return { inventory: c.inventory ?? over?.inventory, study: c.study ?? over?.study,
      ask: c.label.replace(/…$/, ''), of: c.id, choices: c.children!, ...c.asked && { asked: c.asked }, ...c.floors && { floors: c.floors },
      ...c.ended && { ended: c.ended },
      says: c.says ?? [c.note, c.about].flatMap(s => s ? [Words.upper(s)] : []) };
  }
  // The page of a choice on a page: the way to it from the first.
  private static under(page: string, c: Choice): string { return page ? `${page}>${c.id}` : c.id; }
  // A choice that opens others, as the row that turns to them.
  private static turning(c: Door, page: string): Choice {
    if (!c.children) { return c; }
    const row: Door = { ...c, command: `sheet:${page}` };
    delete row.children; delete row.about; delete row.says; delete row.inventory; delete row.study; delete row.asked;
    delete row.ended; delete row.floors;
    return row;
  }
  // The page asked for, a door by its name alone wherever it is folded (Something else…); one no longer there (the
  // thing on it given away, the last development spent), the nearest over it that is.
  private static found(pages: Map<string, Omit<SheetPage, 'rail'>>, page = '', rail: Choice[]): SheetPage | undefined {
    const door = pages.has(page) || !page ? page : [...pages.keys()].find(id => id.split('>').at(-1) === page) ?? page;
    for (let id = door; ; id = id.includes('>') ? id.slice(0, id.lastIndexOf('>')) : '') {
      const at = pages.get(id);
      if (at || !id) { return at && { ...at, rail }; }
    }
  }
}

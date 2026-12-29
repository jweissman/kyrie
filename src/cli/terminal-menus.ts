import { Signs } from '../presentation/signs';
import { ConditionMarks } from '../presentation/condition-marks';
import type { Fighter } from '../model';
import { Hurt, type Bodied } from '../presentation/hurt';
import { Typography } from '../presentation/typography';
import { TerminalColour } from './terminal-colour';
import type { Instrument } from '../presentation/instruments';
import type { Lens, Rail } from '../presentation/glance-types';
import { Surfaces } from '../presentation/surfaces';
import type { RailMark, RailPart } from '../frame/rail-marks';
import { Earned, type Surface } from 'kyr-lang';
import type { ActType } from '../presentation/offer';
import type { Menu, Row } from './terminal-picker';
import type { Signed } from './terminal-signs';
import { TerminalMarks, type Marked } from './terminal-marks';

// Which of the map's journeys an act is, by where the screen keeps it: a place known the way to, another place of the
// town, a town the known roads go to, the next stretch of country led with, a crossing of the open country.
export type Journeyed = 'known' | 'town' | 'roads' | 'onward' | 'across';
// A choice as the terminal lists it (see Terminal): its id, words, minutes, and what the page draws on it; told: what
// a question does, in a word or two (see Terminal.topic).
// intent, look: what it is called where that is shorter than its name, and its whole on asking (its title and why it
// bears its colours: TerminalDepths, OR-2223).
export interface Listing extends Marked { id: string; name: string; time: number; signed?: Signed;
  journey?: Journeyed; type?: ActType; told?: string[]; intent?: string; look?: string[] }
// What a scene's picker is made of: the few led with and every legal act, the lens looked through (or the talk), the
// instruments that bear on the moment, and the row the focus was on.
// with: whom the company is speaking with, by name; back: what the page is gone back from by, where no row does
// it (WayOut).
// surfaces: what the company has earned (Screen.surfaces): a lens's key and the map's only once earned (OR-1241).
// rail: the engine's rail (Glance.rail, OR-1880), where the scene has one: a lens's key where it stands on it, the
// compass's (the places lens) from the start. marks: the rail as every client lists it (RailMarks, OR-8296), whose
// lenses and tools are the keys where it is given, the person lens among them.
export interface Scene {
  first: Listing[]; all: Listing[]; lens?: Lens; with?: string; back?: string;
  instruments?: Instrument[]; focus?: string;
  surfaces?: Surface[]; rail?: Rail; marks?: RailMark[];
}

// The human mode's menus (TP-01), made from what the terminal already lists: a scene's four and the rest of the legal
// acts behind More, an aim to follow, a fight's moves. Nothing is chosen or ranked here: the order and the four are the
// engine's (Glance.offer), and a row says only what the act's own fields say.
export class TerminalMenus {
  // The keys that are commands at rest: the lenses by the page's names for them (GRAMMAR.md: Talk, Go, Look, Wait),
  // the place looked at whole, the map, the company, the aims, a save.
  static readonly lenses: Record<string, Lens> = { t: 'people', g: 'places', l: 'things', w: 'time' };
  private static readonly earns: Record<Lens, Surface> = { people: 'lens_talk', places: 'lens_go', things: 'lens_look',
    time: 'lens_wait' };
  private static readonly lensSaid: Record<Lens, string> = { people: 'talk', places: 'go', things: 'look',
    time: 'wait' };
  static scene(s: Scene): Menu {
    const shown = new Set(s.first.map(c => c.id));
    const keys = s.marks ? this.marked(s) : Object.fromEntries(Object.entries(this.lenses)
      .filter(([, lens]) => (s.rail ? Surfaces.lens(s.rail, Surfaces.railed[lens])
        : Earned.has(s.surfaces, this.earns[lens])))
      .map(([k, lens]) => [k, { command: s.lens === lens ? 'here' : lens, said: this.lensSaid[lens] }]));
    const map: Record<string, { command: string; said: string }> = !s.marks && Earned.has(s.surfaces, 'the_map')
      ? { m: { command: 'map', said: 'map' } } : {};
    return { rows: s.first.map(c => this.row(c)), rest: this.grouped(s.all.filter(c => !shown.has(c.id))), fold: true,
      info: (s.instruments ?? []).filter(i => i.relevant).map(i => this.instrument(i)),
      ...s.lens ? { title: `${this.lensSaid[s.lens][0]!.toUpperCase()}${this.lensSaid[s.lens].slice(1)}`, back: 'here' }
        : { ...s.with ? { title: `With ${Typography.plain(s.with)}` } : {}, ...s.back ? { back: s.back } : {} },
      keys: { ...keys, o: { command: 'look', said: 'look about' }, ...map,
        p: { command: 'party', said: 'party' }, c: { command: 'character', said: 'company' }, a: { command: 'aims', said: 'aims' },
        s: { command: 'save', said: 'save' } },
      ...s.focus ? { focus: s.focus } : {} };
  }
  // The rail's marks as keys, in its order (RailMarks): each lens and tool by its key, the person lens's page by y.
  private static readonly railKeys: Partial<Record<RailPart, [string, Lens | 'map' | 'you']>> = { talk: ['t', 'people'],
    compass: ['g', 'places'], look: ['l', 'things'], wait: ['w', 'time'], map: ['m', 'map'], person: ['y', 'you'] };
  private static marked(s: Scene): Record<string, { command: string; said: string }> {
    return Object.fromEntries((s.marks ?? []).flatMap(m => {
      const key = this.railKeys[m.part];
      if (!key) { return []; }
      // Its key says the kind of thing it marks (RailMark.covers), as a hover does on the page (OR-8537).
      const [k, does] = key;
      const said = does === 'map' ? 'map' : does === 'you' ? 'yourself' : `${this.lensSaid[does]}: ${m.covers}`;
      return [[k, { command: s.lens === does ? 'here' : does, said: m.on ? `${said} (on)` : said }]];
    }));
  }
  // The map's kinds of journey, each under its heading, in the order the map's own lists come.
  private static readonly headings: Record<Journeyed, string> = { onward: 'Onward', town: 'About the town',
    known: 'Places you know the way to', roads: 'Where the roads go', across: 'Across the country' };
  // What is done here, by Offers' kinds of act, in the order the kinds are told (Offers.types).
  private static readonly kinds: Record<ActType, string> = { talk: 'Speak', fight: 'Fight', act: 'Do', search: 'Search',
    go: 'Ways', journey: 'Journeys', light: 'Light', wait: 'Wait', care: 'Care for the company', study: 'Study',
    other: 'Other' };
  // The rest as rows, each under its heading: what is done here by its kind of act, then the journeys by the map's
  // kinds (the camp at Millholm's 117 had been one list, 36 journeys and sixty-odd acts). Grouped, never ranked: the
  // order within a group is the engine's, until Offers ranks the rest itself (the lead's, TP-06).
  static grouped(listed: Listing[]): Row[] {
    const kinds = Object.keys(this.kinds) as ActType[], ways = Object.keys(this.headings) as Journeyed[];
    return [...kinds.flatMap(kind => listed.filter(c => !c.journey && (c.type ?? 'other') === kind)
      .map(c => ({ ...this.row(c), group: this.kinds[kind] }))), ...ways.flatMap(kind => listed
      .filter(c => c.journey === kind).map(c => ({ ...this.row(c), group: this.headings[kind] })))];
  }
  // One act as a row: its words, its indicator, and under it what it costs and risks; its whole on asking: what it is
  // to the company (each aspect's word, its colour's first), what it risks, and how it is done.
  static row(c: Listing): Row {
    const signed = c.signed ?? {}, mark = TerminalMarks.mark(c), words = mark?.words;
    // Its price once, as the page says it: in its note, not run into its words too ("Buy a ten-foot pole for Disa ·
    // 1 coin", then "1 coin · 3 min" under it).
    const priced = signed.note ? [Typography.plain(signed.note)] : c.time ? [`${c.time} min`] : [];
    const note = [...c.told ?? [], ...priced, ...signed.tags ?? [],
      ...signed.perceived?.said ? [signed.perceived.said] : [], ...signed.idle ? [Signs.idle] : []];
    const about = (c.look ?? []).map(l => Typography.plain(l));
    const icon = Signs.acts[c.journey ? 'journey' : c.type ?? 'other'];
    return { id: c.id, label: Typography.plain(c.intent ?? signed.shown ?? c.name), ...mark ? { mark } : {}, signed,
      icon, ...words ? { kinds: words } : {},
      ...note.length ? { note: note.join(' · ') } : {}, about,
      ...signed.asks ? { ask: Typography.plain(signed.asks) } : {} };
  }
  // An instrument as a row to read, not choose: its emblem, its label and what it reads; its gloss on asking.
  static instrument(i: Instrument): Row {
    const sign = i.emblem ? Signs.emblem(i.emblem) : undefined;
    return { id: `instrument:${i.id}`, label: `${i.label}: ${Typography.plain(i.said)}`, icon: sign ?? '◌',
      info: true, about: [Typography.plain(i.gloss)] };
  }
  // The aims held, as the Notes list them, quiet (a note is never an opportunity's colour: the owner, 25 November):
  // one followed by choosing it, the one followed let go by choosing it again, and said so.
  static aims(aims: { text: string; followed?: boolean }[]): Menu {
    return { title: 'Aims', back: 'here', quiet: true, rows: aims.map((a, i) => ({ icon: Signs.aspect('undertaking').sign,
      id: a.followed ? 'unfollow' : `follow ${i + 1}`, label: Typography.plain(a.text),
      note: a.followed ? 'Followed. Choose it to let it go.' : 'Choose it to follow it.' })) };
  }
  static health(f: Bodied, foe = false): string {
    const left = foe ? Hurt.seen(f) : Hurt.left(f), n = Math.ceil((left ?? 0) / 100 * TerminalMenus.cells);
    return left === undefined ? '' : `${'█'.repeat(n)}${'░'.repeat(TerminalMenus.cells - n)} ${Hurt.word(f)!}`;
  }
  private static readonly cells = 8;
  // The company's state in a fight, in one quiet line each: who, their hurts, what holds them; and, of whoever is hurt,
  // a bar of what is left with the word for it (Hurt, OR-13517).
  static fighters(state: { combatants: { name: string; hp: number; maxHp: number; team: string;
    statuses: Fighter['statuses'] }[] }, depth: Parameters<typeof TerminalColour.dim>[1]): string[] {
    return state.combatants.map(f => {
      const line = [f.name, TerminalMenus.health(f, f.team !== 'fighters'), ConditionMarks.of(f.statuses).map(s => ConditionMarks.signed(s)).join(', ')]
        .filter(Boolean).join(' · ');
      const placed = f.team === 'fighters' ? line : `  ${line}`;
      return f.hp <= 0 ? TerminalColour.dim(placed, depth) : placed;
    });
  }
}

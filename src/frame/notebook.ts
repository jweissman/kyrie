import type { Named, Screen } from '../presentation/screen-types';
import { AimSaid } from '../presentation/aim-said';
import { Floors } from '../presentation/floors';
import { HeldActs } from '../presentation/held-acts';
import { Surfaces } from '../presentation/surfaces';
import { Words } from '../presentation/words';

// Your notes as your own encyclopedia (the owner's play, 1 December, OR-5141: "Notes is incomprehensible. The first
// action is 'Follow this' but — follow what? … really they should 'be' encyclopedia pages, ie queries over the full
// running world db that are styled with the encyclopedia's equipment … at some level they are 'your' encyclopedia
// pages"). The engine composes them from what the company has truly learned, as the world holds it (Screen: its aims,
// its knowledge with whom and where each thing names, what it has seen through): a page for each matter it means to
// see to, each person and each place its knowledge names, and each word heard of nothing in particular; held up as the
// encyclopedia's cards are (PageHints.present: the folio's cards), a page a card deep. Every row says what it acts on:
// "Follow your aim to find the goat", never "Follow this"; each page's way back is its own row.
export type NoteKind = 'matter' | 'asked' | 'floor' | 'person' | 'place' | 'word' | 'done';
// What a row of a note's page does: follow the matter (its command, as the act is taken), see its place on the map,
// or go back to the notes' cards.
export type NoteAct = { kind: 'follow'; command: string } | { kind: 'chart'; place: string } | { kind: 'back' };
export interface NoteRow { id: string; label: string; act: NoteAct; shut?: true; chosen?: true }
export interface NoteFact { text: string; how?: string }
// A note: its page's heading, the word it stands under (its card's kicker and its page's running head), the card's
// line, what is known of it (each with how), the parts of a matter, and what can be done with it.
export interface Note {
  id: string; kind: NoteKind; title: string; kicker: string; say?: string; facts: NoteFact[];
  parts?: { text: string; done: boolean }[]; rows: NoteRow[]; followed?: true;
}
export interface NoteGroup { kind: NoteKind; title: string; notes: Note[] }
// The notes as a page of the encyclopedia: its heading, its line, its groups of cards, and the hints the frame reads
// (the folio, its cards).
export interface Notes { ask: string; line: string; groups: NoteGroup[]; hints: { theme: 'folio'; present: 'cards' } }

export class Notebook {
  static readonly ask = 'Notes';
  static readonly back: NoteRow = { id: 'notes:back', label: 'Back to your notes', act: { kind: 'back' } };
  static readonly titles: Record<NoteKind, string> = { matter: 'What you mean to do',
    asked: 'What you asked after', floor: 'Floors you have come to', person: 'People',
    place: 'Places', word: 'What you have heard and seen', done: 'Seen through' };
  static of(screen: Screen): Notes {
    const named = new Map<string, Note>(), words: Note[] = [];
    for (const k of screen.knowledge.filter(k => !screen.objectives.includes(k.text))) {
      const fact = { text: k.text, ...k.how ? { how: Words.upper(k.how) } : {} };
      const about = k.about ?? [];
      if (!about.length) { words.push(this.word(k, fact, words.length)); continue; }
      for (const n of about) { (named.get(n.id) ?? this.named(named, n)).facts.push(fact); }
    }
    const kinds: [NoteKind, Note[]][] = [['matter', this.matters(screen)], ['asked', this.asked(screen)],
      ['floor', this.floors(screen)],
      ['person', [...named.values()].filter(n => n.kind === 'person')],
      ['place', [...named.values()].filter(n => n.kind === 'place').map(n => this.charted(screen, n))],
      ['word', words], ['done', this.done(screen)]];
    const groups = kinds.filter(([, notes]) => notes.length).map(([kind, notes]) => ({ kind, title: this.titles[kind],
      notes }));
    return { ask: this.ask, line: this.line(groups), groups, hints: { theme: 'folio', present: 'cards' } };
  }
  // Every note, in the order its cards stand.
  static all(notes: Notes | undefined): Note[] { return notes?.groups.flatMap(g => g.notes) ?? []; }
  // What the page says under its heading: how much there is, plainly, or that there is nothing yet.
  private static line(groups: NoteGroup[]): string {
    const n = groups.reduce((sum, g) => sum + g.notes.length, 0);
    return n ? 'What you have learned, and what you mean to do. Each a page of your own.'
      : 'Nothing yet: what you learn and mean to do is set down here.';
  }
  // Whether there is anything the company means to do, for the page of it to hold.
  static meaning(screen: Screen): boolean {
    return !!(screen.deadlines.length || (screen.aims ?? screen.objectives).length || screen.askedAfter?.length);
  }
  // What the company asked after and has not been to see (Undertakings; DR-541), the last asked first: who told it and
  // what they said, and the row that makes it an aim.
  private static asked(screen: Screen): Note[] {
    return (screen.askedAfter ?? []).map(a => ({ id: a.id, kind: 'asked', title: AimSaid.title(a.text), kicker: 'Asked after',
      facts: [{ text: a.told }], rows: [...a.follow ? [{ id: `notes:follow:${a.id}`,
        label: `Make it ${HeldActs.aimNamed(screen, a)}`, act: { kind: 'follow' as const, command: a.follow } }] : [],
      this.back] }));
  }
  // The floors of the dungeons come to, the lowest first: which it is and its name, and what is known of it.
  private static floors(screen: Screen): Note[] {
    return (screen.floors ?? []).toReversed().map(f => ({ id: `floor:${f.id}`, kind: 'floor', title: f.title,
      kicker: f.here ? 'You are here' : 'A floor you have been on',
      say: Floors.told(f), facts: f.facts.map(([k, v]) => ({ text: `${k}: ${v}` })),
      rows: [this.back] }));
  }
  // Each aim held, the followed first: its title its heading, its whole words its first fact, its parts, the story it
  // is part of its kicker; followed or to follow by name, and where it names a place the map shows, that place on it.
  private static matters(screen: Screen): Note[] {
    // Never one it was only told of unasked: a mill nobody had asked about stood first (returner-v3-3, P191).
    const held = screen.aims?.filter(a => !a.unasked) ?? screen.objectives.map((text, i) => ({ id: `objective:${i}`, text }));
    const deadlines: Note[] = screen.deadlines.map((text, i) => ({ id: `deadline:${i}`, kind: 'matter', title:
      AimSaid.title(text), kicker: 'A deadline', facts: [{ text }], rows: [this.back] }));
    return [...deadlines, ...held.map(a => this.matter(screen, a))];
  }
  private static matter(screen: Screen, aim: NonNullable<Screen['aims']>[number] | { id: string; text: string }): Note {
    const a = aim as NonNullable<Screen['aims']>[number], named = HeldActs.aimNamed(screen, a), title = AimSaid.title(a.text);
    const rest = this.rest(a.text, title), place = a.places?.map(id => screen.map.find(p => p.id === id))
      .find(p => !!p);
    const follow: NoteRow[] = a.followed ? [{ id: `notes:follow:${a.id}`, label: `Following ${named}`,
      act: { kind: 'follow', command: '' }, shut: true, chosen: true }]
      : a.follow ? [{ id: `notes:follow:${a.id}`, label: `Follow ${named}`, act: { kind: 'follow', command: a.follow } }]
        : [];
    const map: NoteRow[] = place && Surfaces.has(screen, 'the_map')
      ? [{ id: `notes:chart:${place.id}`, label: `${Words.upper(place.name)}, on the map`, act: { kind: 'chart', place: place.id } }]
      : [];
    return { id: a.id, kind: 'matter', title, kicker: a.followed ? 'Followed' : a.story?.title ?? 'An aim',
      ...rest ? { say: rest } : {}, facts: [{ text: a.text }, ...a.tally
        ? [{ text: `So far, ${AimSaid.along({ tally: a.tally })}.` }] : [], ...(a.about ?? []).map(t => ({ text: t }))],
      ...a.parts?.length ? { parts: a.parts } : {}, rows: [...follow, ...map, this.back],
      ...a.followed ? { followed: true as const } : {} };
  }
  // Someone or somewhere the company's knowledge names: a page of their own, what is known of them on it.
  private static named(into: Map<string, Note>, n: Named): Note {
    const note: Note = { id: n.id, kind: n.kind, title: Words.upper(n.name.split(', ')[0]!), kicker: n.kind === 'person'
      ? 'Someone you know of' : 'Somewhere you know of', ...n.name.includes(', ')
      ? { say: Words.upper(n.name.split(', ').slice(1).join(', ')) } : {}, facts: [], rows: [this.back] };
    into.set(n.id, note);
    return note;
  }
  // A place the map shows, to see on it once the map is earned.
  private static charted(screen: Screen, note: Note): Note {
    const shown = Surfaces.has(screen, 'the_map') && screen.map.some(p => p.id === note.id);
    return shown ? { ...note, rows: [{ id: `notes:chart:${note.id}`, label: `${note.title}, on the map`,
      act: { kind: 'chart', place: note.id } }, ...note.rows] } : note;
  }
  // A word of nothing in particular: headed by its first clause, how it is known its kicker.
  private static word(k: Screen['knowledge'][number], fact: NoteFact, n: number): Note {
    const title = AimSaid.title(k.text), rest = this.rest(k.text, title);
    return { id: `word:${n}`, kind: 'word', title, kicker: this.how[k.kind], ...rest ? { say: rest } : {},
      facts: [fact], rows: [this.back] };
  }
  private static readonly how: Record<Screen['knowledge'][number]['kind'], string> = { seen: 'Seen for yourself',
    confirmed: 'Heard, and since seen', mistaken: 'Heard, and since found wrong', reported: 'Heard, not yet seen', known: 'Known before you came' };
  // What the company has seen through and what it has done that is remembered.
  private static done(screen: Screen): Note[] {
    return [...(screen.deeds ?? []).map(d => ({ id: `deed:${d.id}`, kind: 'done' as const, title: d.title,
      kicker: 'A deed', say: d.text, facts: [{ text: d.text }], rows: [this.back] })),
    ...screen.done.map((d, i) => ({ id: `done:${i}`, kind: 'done' as const, title: AimSaid.title(d), kicker: 'Seen through',
      facts: [{ text: d }], rows: [this.back] }))];
  }
  // The words after a title, as a line under it: "At the inn at Lowmouth" heads "Cyril, a pedlar, is looking…".
  private static rest(text: string, title: string): string | undefined {
    const rest = text.slice(title.length).replace(/^[\s.!?,;:—–-]+/, '').trim();
    return rest ? Words.upper(rest) : undefined;
  }
}

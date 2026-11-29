import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ModuleParser, type Entity, type VocabularyContext } from 'kyr-lang';
import type { Handbooks } from './handbooks';
import type { Book, Entry, Section, Status } from './model';
import { EncyclopediaLore } from './encyclopedia-lore';
import { Canon } from '../canon/canon';
import { EncyclopediaOrigins } from './encyclopedia-origins';
import { EncyclopediaGroups } from './encyclopedia-groups';
import { BestiaryOrders } from './bestiary-orders';
import { CompanyChapters } from './phb-company';

export interface Chapter { id: string; title: string; lede: string[]; sections: Section[] }
// A land an adventure lies in, as its own folk and its neighbours speak of it (countries.json): never what is found
// there.
export interface Where { chapter: string; title: string; kind?: string }
// A tongue of Imbar (the languages package): who speaks it, what it is like, and a few of its words.
export interface Tongue { id: string; name: string; family: string; description: string; speakers: string;
  words: [string, string][] }
// A plane of the canon (data/imbar), as one who came to its threshold would see it.
export interface Plane { id: string; name: string; kind: string; seen?: string }
export interface Land { id: string; name: string; heard: string; terrain?: string; skyline?: string }
// Where a people came from, as the world holds it (data/imbar/origins.kyr): the plane it came out of, or the time it
// fell from (the catfolk's), and its own legend of its coming, framed as told (the owner, 29 November: "everyone comes
// from somewhere").
export interface Origin { people: string; plane?: string; when?: string; legend?: string; loathes?: string[];
  disregards?: string[]; name?: string; ref?: string }

// The Encyclopedia of Imbar (Mission 19, Priority Eight): the reader's sourcebook, opened from the title, made from
// the same entries as the authors' handbooks so that what it says a spell or a creature does is what the game does
// with it. Only what the game plays is in it (a definition the game never offers is the handbooks' business, with how
// far each is played and where it came from); no company formations (a protagonist begins alone); and of the lands
// the adventures lie in, only what is said of them, not what is found. The character's journal is the other book:
// what one protagonist knows and has undertaken.
export class Encyclopedia {
  static readonly played = new Set<Status>(['faithful', 'adapted', 'represented', 'kyr']);
  // Words that belong to the making of the game, not to Imbar: an intro saying them is the handbooks', not this.
  static readonly making =
    /\b(Orsino|Kyr|catalog|definitions?|module|engine|status|this book|Handbook|Guide|Manual)\b/i;
  readonly chapters: Chapter[];
  // told: the world's tongues, and where its peoples come from (EncyclopediaOrigins).
  constructor(handbooks: Handbooks, lands: Land[], planes: Plane[] = [],
    { tongues = [], origins = [] }: { tongues?: Tongue[]; origins?: Origin[] } = {}) {
    const phb = handbooks.books.find(b => b.id === 'phb')!, mm = handbooks.books.find(b => b.id === 'mm')!;
    const peoples = Encyclopedia.peoples(phb, mm), told = EncyclopediaOrigins.named(origins, peoples);
    this.chapters = [
      // The four the encyclopedia opens on (the owner, 29 November: "Four big cards: wonders, ancestries, classes,
      // perks"; OR-2514), then the rest.
      { id: 'wonders', title: 'Wonders', sections: [...EncyclopediaLore.wonders(handbooks.items),
        ...Encyclopedia.take(phb, ['stones'])], lede: [
        'The things of power that are found in Imbar: rings and amulets, staves and blades, and the wands and scrolls '
        + 'that are spent in the using. What each does, worn or wielded, and what it is worth to a dealer in rare things.'] },
      { id: 'peoples', title: 'Peoples', sections: peoples.map(x => EncyclopediaOrigins.peoples(x, told, planes)), lede: [
        'Who lives in Imbar, and what each people is like to be born among: what they are good at, what they are slow '
        + 'to, and which lives they most often take up.'] },
      { id: 'callings', title: 'Callings', sections: Encyclopedia.take(phb, ['callings']), lede: [
        'What a person is trained to: the calling they fight and travel by. Each is set out as the reference sets it, its '
        + 'statbox and its levels, and then as Imbar knows it, who takes it up and what folk make of them.'] },
      { id: 'perks', title: 'Perks', sections: Encyclopedia.take(phb, ['traits-perk', 'feats']), lede: [
        'What sets a person apart: the gift a life begins with, and the feats a calling offers as it goes on. Each says '
        + 'what it does in play.'] },
      { id: 'lives', title: 'Lives and skills', sections: Encyclopedia.take(phb, ['backgrounds', 'skills', 'traits-lineage',
        'traits-character', 'traits-sign', 'traits-calling', 'advancement']), lede: ['What a person did before they set '
          + 'out, what they know how to do, what they are born with, and what comes to them as they go on.'] },
      { id: 'magic', title: 'Magic and prayer', sections: Encyclopedia.take(phb, ['magic', 'techniques']), lede: [
        'The spells learnt by study and the prayers granted by the gods, level by level, and the techniques of those '
        + 'who fight without them. Each says what it does when it is used.'] },
      { id: 'arms', title: 'Arms and gear', sections: [...Encyclopedia.take(phb, ['equipment'])
        .map(x => Encyclopedia.without(Encyclopedia.without(x, 'stones'), CompanyChapters.particulars)),
        ...EncyclopediaLore.making(handbooks.vocabulary.fork(), handbooks.items)], lede: [
        'What can be carried, bought and sold: weapons and armour, the gear an expedition lives by, and the things '
        + 'worth bringing back.'] },
      { id: 'creatures', title: 'Creatures', sections: mm.sections.filter(x => x.id !== 'plants')
        .map(x => x.id === 'species' ? BestiaryOrders.order(x) : x), lede: [
        'The beasts, monsters and strange folk of Imbar: what each is, how it fights, and what it is born with.'] },
      { id: 'plants', title: 'Plants', sections: mm.sections.filter(x => x.id === 'plants'), lede: [
        'What grows wild in Imbar, and where to look for it: by the water, on the heath, in the woods and the gardens.'] },
      { id: 'conditions', title: 'Conditions', sections: Encyclopedia.take(phb, ['conditions']), lede: [
        'What can come over a body in a fight or after it: wounds, poisons, curses, blessings, and how long each lasts.'] },
      { id: 'history', title: 'The old makers, and after', sections: EncyclopediaLore.history(), lede: [
        'Before the folk who live in Imbar now, other peoples made things in its land, each by its own art, and were '
        + 'gone; kingdoms came after them and used what they left. Their works are still there to be found.'] },
      { id: 'gods', title: 'The gods', sections: EncyclopediaLore.gods(), lede: [
        'The gods of Imbar, each by the domains it answers in: what a priest prays to, and what a shrine is kept for.'] },
      { id: 'tongues', title: 'Tongues', sections: [Encyclopedia.tongues(tongues)], lede: [
        'The languages of Imbar, who speaks each, and a few of their words: the names of its towns and hills are in '
        + 'them, worn down by the folk who live there.'] },
      { id: 'planes', title: 'Imbar and the planes',
        sections: [EncyclopediaOrigins.planes(Encyclopedia.planes(planes), told)], lede: [
        'Imbar is the world under the sky; beyond it lie the planes, inner and outer, each with a threshold where doors '
        + 'from elsewhere open. What is seen there is all that most travellers ever tell of them.'] },
      { id: 'lands', title: 'Lands of rumour', sections: [Encyclopedia.lands(lands)], lede: [
        'Countries spoken of in the inns of Imbar, as the people who live near them tell it. What is true of them is '
        + 'for whoever goes.'] },
    ].map(c => ({ ...c, sections: c.sections.flatMap(s => Encyclopedia.kept(s) ?? []) })).filter(c => c.sections.length)
      .sort(Encyclopedia.ranked);
  }
  // In the library's nine groups, by the owner's emblems (EncyclopediaGroups), each group's chapters in its order.
  private static ranked(this: void, a: Chapter, b: Chapter): number {
    return EncyclopediaGroups.rank(a.id) - EncyclopediaGroups.rank(b.id);
  }
  // The peoples: the ancestries, and the species who can take up a calling (BestiaryOrders.people).
  private static peoples(phb: Book, mm: Book): Section[] {
    return [...Encyclopedia.take(phb, ['ancestries']),
      ...mm.sections.filter(x => x.id === 'species').map(x => BestiaryOrders.people(x))];
  }
  // A section without one of its own (the arms without the stones, which are the wonders' treasure).
  private static without(s: Section, id: string): Section {
    return { ...s, sections: (s.sections ?? []).filter(x => x.id !== id).map(x => Encyclopedia.without(x, id)) };
  }
  private static take(book: Book, ids: string[]): Section[] {
    return ids.flatMap(id => this.find(book.sections, id) ?? []);
  }
  private static find(sections: Section[], id: string): Section | undefined {
    for (const s of sections) {
      if (s.id === id) { return s; }
      const found = this.find(s.sections ?? [], id);
      if (found) { return found; }
    }
    return undefined;
  }
  // How many of the catalog's kinds have each ability and trait.
  private static counted?: Map<string, number>;
  private static get shared(): Map<string, number> {
    if (this.counted) { return this.counted; }
    const counts = new Map<string, number>();
    this.counted = counts;
    for (const id of Canon.catalogued) {
      const s = Canon.creature(id);
      for (const ref of [...(s.abilities ?? []).map(a => `ability:${a}`), ...(s.traits ?? []).map(t => `trait:${t}`)]) {
        counts.set(ref, (counts.get(ref) ?? 0) + 1);
      }
    }
    return counts;
  }
  // A section as the reader sees it: only what is played, nothing of how it was made; none, when nothing is left.
  static kept(s: Section): Section | undefined {
    if (this.making.test(s.title)) { return undefined; }
    const entries = (s.entries ?? []).filter(e => this.played.has(e.status)).map(e => this.entry(e));
    const t = s.table, rows = t ? t.rows.map((r, i) => [r, t.statuses?.[i], t.ids?.[i]] as const)
      .filter(([, st]) => !st || this.played.has(st)) : [];
    // Nor a column of how far each is played, or where it came from.
    const cols = t ? t.head.map((h, i) => [h, i] as const).filter(([h]) => !/status|source|fidelity/i.test(h)
      && !this.making.test(h)).map(([, i]) => i) : [];
    const table = t && rows.length ? { head: cols.map(i => t.head[i]!), rows: rows.map(([r]) => cols.map(i => r[i] ?? '')),
      ...t.ids ? { ids: rows.map(([, , id]) => id!) } : {}, ...t.refs ? { refs: t.refs } : {} } : undefined;
    const sections = (s.sections ?? []).flatMap(x => this.kept(x) ?? []);
    const intro = (s.intro ?? []).filter(p => !this.making.test(p));
    if (!entries.length && !table && !sections.length) { return undefined; }
    return { id: s.id, title: s.title, ...s.emblem ? { emblem: s.emblem } : {}, ...intro.length ? { intro } : {},
      ...entries.length ? { entries } : {},
      ...table ? { table } : {}, ...sections.length ? { sections } : {} };
  }
  // An entry without the making of it: its notes (why it was adapted) are the handbooks'. A creature's is brief (the
  // owner, 6 November): what it does that is its own is told there, and what others do too (a bite, a fear, what the
  // dead are) is a link to where that is told once.
  private static entry(e: Entry): Entry {
    const rules = (e.rules ?? []).filter((_, i) => !e.rulesOf?.[i]
      || (Encyclopedia.shared.get(e.rulesOf[i]!) ?? 0) < 2);
    return { id: e.id, title: e.title, status: e.status, ...e.kind ? { kind: e.kind } : {},
      ...e.facts?.length ? { facts: e.facts } : {}, ...e.abilities ? { abilities: e.abilities } : {},
      ...rules.length ? { rules } : {},
      ...e.text?.length ? { text: e.text.filter(p => !this.making.test(p)) } : {}, ...e.parts ? { parts: e.parts } : {},
      // What it names: its own refs, and the abilities and traits its rules tell of (told once where they are shared,
      // and linked from here).
      ...e.refs || e.rulesOf ? { refs: [...new Set([...e.refs ?? [],
        ...(e.rulesOf ?? []).filter(Boolean) as string[]])] } : {},
      ...e.painting ? { painting: e.painting } : {},
      ...e.levels ? { levels: e.levels } : {}, ...e.ways?.length ? { ways: e.ways } : {},
      ...e.acts?.length ? { acts: e.acts } : {}, ...e.plate?.length ? { plate: e.plate } : {},
      ...e.figure ? { figure: e.figure } : {} };
  }
  private static tongues(tongues: Tongue[]): Section {
    return { id: 'tongues-all', title: 'The tongues', entries: tongues.map(t => ({ id: `tongue:${t.id}`, title: t.name,
      status: 'kyr' as const, kind: `${t.family} · ${t.speakers}`, text: [t.description],
      facts: t.words.map(([en, w]) => [en, w] as [string, string]) })) };
  }
  private static planes(planes: Plane[]): Section {
    return { id: 'planes-all', title: 'The planes', entries: planes.map(p => ({ id: `plane:${p.id}`, title: p.name
      .replace(/^the /, m => m.toUpperCase().slice(0, 1) + m.slice(1)), status: 'kyr' as const, kind: p.kind,
      ...p.seen ? { text: [p.seen] } : {} })) };
  }
  private static lands(lands: Land[]): Section {
    return { id: 'lands-heard', title: 'What is said of them', entries: lands.map(l => ({ id: `land:${l.id}`,
      title: l.name, status: 'kyr' as const, ...l.terrain ? { kind: `${l.terrain} country` } : {},
      text: [l.heard], ...l.skyline ? { facts: [['Seen from afar', l.skyline]] as [string, string][] } : {} })) };
  }
  // The planes of Imbar's canon, read by the Kyr parser (never by matching its text): each plane, whether it is the
  // world, an inner plane or an outer one (by the file it is written in), and what is seen at its threshold.
  static canon(root: string, vocabulary: VocabularyContext): Plane[] {
    return [['planes.kyr', 'an inner plane'], ['outer.kyr', 'an outer plane']].flatMap(([file, kind]) => {
      const m = ModuleParser.parseWithin(vocabulary.fork(), readFileSync(join(root, 'data/imbar', file!), 'utf8'));
      const byId = new Map(m.entities.map(e => [e.id, e]));
      const seen = new Map((m.observations ?? []).flatMap(o => {
        const p = Encyclopedia.planeOf(byId, o.place);
        return p ? [[p, o.text] as const] : [];
      }));
      return m.entities.filter(e => e.space?.kind === 'plane').map(e => ({ id: e.id, name: e.name,
        kind: e.id === 'imbar' ? 'the material world' : kind!, ...seen.has(e.id) ? { seen: seen.get(e.id)! } : {} }));
    });
  }
  private static planeOf(byId: Map<string, Entity>, id: string): string | undefined {
    for (let e = byId.get(id); e; e = e.space?.parent ? byId.get(e.space.parent) : undefined) {
      if (e.space?.kind === 'plane') { return e.id; }
    }
    return undefined;
  }
  // Every entry, for the search across the whole book and for cross-references: the chapter it is in.
  where(): Map<string, Where> {
    const out = new Map<string, Where>();
    for (const c of this.chapters) { Encyclopedia.walk(c.id, c.sections, out); }
    return out;
  }
  private static walk(chapter: string, sections: Section[], out: Map<string, Where>) {
    for (const s of sections) {
      for (const e of s.entries ?? []) {
        if (!out.has(e.id)) { out.set(e.id, { chapter, title: e.title, ...e.kind ? { kind: e.kind } : {} }); }
      }
      (s.table?.ids ?? []).forEach((id, i) => {
        if (!out.has(id)) { out.set(id, { chapter, title: s.table!.rows[i]![0]! }); }
      });
      this.walk(chapter, s.sections ?? [], out);
    }
  }
}

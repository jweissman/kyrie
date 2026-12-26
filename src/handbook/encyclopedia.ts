import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ModuleParser, type Entity, type VocabularyContext } from 'kyr-lang';
import type { Handbooks } from './handbooks';
import type { Book, Entry, Section, Status } from './model';
import { EncyclopediaLore } from './encyclopedia-lore';
import { EncyclopediaParts } from './encyclopedia-parts';
import { EncyclopediaKinds } from './encyclopedia-kinds';
import { EncyclopediaBooks } from './encyclopedia-books';
import { EncyclopediaEmblems } from './encyclopedia-emblems';
import { EncyclopediaMagic } from './encyclopedia-magic';
import { EncyclopediaSpells } from './encyclopedia-spells';
import { EncyclopediaProse } from './encyclopedia-prose';
import { HandbookHtml } from './render-html';
import { EncyclopediaWords } from './encyclopedia-words';
import { EncyclopediaHeads } from './encyclopedia-heads';
import { EncyclopediaLinks } from './encyclopedia-links';
import { Canon } from '../canon/canon';
import { CharacterFacts } from '../rules/character-facts';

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

// The Encyclopedia of Imbar (Mission 19, Priority Eight): the reader's sourcebook, opened from the title, made from
// the same entries as the authors' handbooks so that what it says a spell or a creature does is what the game does
// with it. Only what the game plays is in it (a definition the game never offers is the handbooks' business, with how
// far each is played and where it came from); no company formations (a protagonist begins alone); and of the lands
// the adventures lie in, only what is said of them, not what is found. The character's journal is the other book:
// what one protagonist knows and has undertaken.
export class Encyclopedia {
  static readonly played = new Set<Status>(['faithful', 'adapted', 'represented', 'kyr']);
  // Words that belong to the making of the game, not to Imbar: an intro saying them is the handbooks', not this.
  static readonly making = new RegExp(
    '\\b(?:Orsino|Kyr|catalog|definitions?|module|this book|Handbook|Dungeon Master\'?s Guide|'
      + 'Player\'?s Handbook|Monster\\s+Manual)\\b', 'i');
  readonly chapters: Chapter[];
  constructor(handbooks: Handbooks, lands: Land[], planes: Plane[] = [], tongues: Tongue[] = []) {
    const phb = handbooks.books.find(b => b.id === 'phb')!, mm = handbooks.books.find(b => b.id === 'mm')!;
    this.chapters = [
      // The four the encyclopedia opens on (the owner, 29 November: "Four big cards: wonders, ancestries, classes,
      // perks"; OR-2514), then the rest.
      // Wonders by kind, never by worth (the owner, 5 December; OR-7782): singular things pointing past the story.
      { id: 'wonders', title: EncyclopediaBooks.title('wonders'), sections: EncyclopediaKinds.wonders(handbooks.items), lede: [
        'The singular things of Imbar, met once and never forgotten: instruments and engines the old makers left, '
        + 'lights and weathers that keep to one place, and the few relics told of by name. What each looks like, and '
        + 'what befalls whoever meets it.'] },
      { id: 'peoples', title: EncyclopediaBooks.title('peoples'), sections: Encyclopedia.take(phb, ['ancestries']), lede: [
        'Who lives in Imbar, and what each people is like to be born among: what they are good at, what they are slow '
        + 'to, and which lives they most often take up.'] },
      { id: 'callings', title: EncyclopediaBooks.title('callings'), sections: Encyclopedia.take(phb, ['callings']), lede: [
        'What a person is trained to: the calling they fight and travel by. Each is set out as the reference sets it, its '
        + 'statbox and its levels, and then as Imbar knows it, who takes it up and what folk make of them.'] },
      { id: 'perks', title: EncyclopediaBooks.title('perks'), sections: Encyclopedia.take(phb, ['traits-perk', 'feats']), lede: [
        'What sets a person apart: the gift a life begins with, and the feats a calling offers as it goes on. Each says '
        + 'what it does.'] },
      { id: 'lives', title: EncyclopediaBooks.title('lives'), sections: Encyclopedia.take(phb, ['backgrounds', 'skills', 'traits-lineage',
        'traits-character', 'traits-sign', 'traits-calling', 'advancement']), lede: ['What a person did before they set '
          + 'out, what they know how to do, what they are born with, and what comes to them as they go on.'] },
      { id: 'magic', title: EncyclopediaBooks.title('magic'), sections: Encyclopedia.take(phb, ['magic', 'techniques']), lede: [
        'The spells learnt by study and the prayers granted by the gods, level by level, and the techniques of those '
        + 'who fight without them. Each says what it does when it is used.'] },
      { id: 'arms', title: EncyclopediaBooks.title('arms'), sections: [...Encyclopedia.take(phb, ['equipment']),
        ...EncyclopediaKinds.treasure(handbooks.items),
        ...EncyclopediaLore.making(handbooks.vocabulary.fork(), handbooks.items)], lede: [
        'What can be carried, bought and sold: weapons and armour, the gear an expedition lives by, and the things '
        + 'of power worth bringing back.'] },
      { id: 'creatures', title: EncyclopediaBooks.title('creatures'), sections: mm.sections.filter(x => x.id !== 'plants'), lede: [
        'The beasts, monsters and strange folk of Imbar: what each is, how it fights, and what it is born with.'] },
      { id: 'plants', title: EncyclopediaBooks.title('plants'), sections: mm.sections.filter(x => x.id === 'plants'), lede: [
        'What grows wild in Imbar, and where to look for it: by the water, on the heath, in the woods and the gardens.'] },
      { id: 'conditions', title: EncyclopediaBooks.title('conditions'), sections: Encyclopedia.take(phb, ['conditions']), lede: [
        'What can come over a body in a fight or after it: wounds, poisons, curses, blessings, and how long each lasts.'] },
      { id: 'history', title: EncyclopediaBooks.title('history'), sections: EncyclopediaLore.history(), lede: [
        'Before the folk who live in Imbar now, other peoples made things in its land, each by its own art, and were '
        + 'gone; kingdoms came after them and used what they left. Their works are still there to be found.'] },
      { id: 'gods', title: EncyclopediaBooks.title('gods'), sections: EncyclopediaLore.gods(), lede: [
        'The gods of Imbar, each by the domains it answers in: what a priest prays to, and what a shrine is kept for.'] },
      { id: 'tongues', title: EncyclopediaBooks.title('tongues'), sections: [Encyclopedia.tongues(tongues)], lede: [
        'The languages of Imbar, who speaks each, and a few of their words: the names of its towns and hills are in '
        + 'them, worn down by the folk who live there.'] },
      { id: 'planes', title: EncyclopediaBooks.title('planes'), sections: [Encyclopedia.planes(planes)], lede: [
        'Imbar is the world under the sky; beyond it lie the planes, inner and outer, each with a threshold where doors '
        + 'from elsewhere open. What is seen there is all that most travellers ever tell of them.'] },
      { id: 'lands', title: EncyclopediaBooks.title('lands'), sections: [Encyclopedia.lands(lands)], lede: [
        'Countries spoken of in the inns of Imbar, as the people who live near them tell it. What is true of them is '
        + 'for whoever goes.'] },
    ].map(c => ({ ...c, sections: c.sections.flatMap(s => Encyclopedia.kept(s) ?? []).map(s => Encyclopedia.filed(s))
      // Each section and entry named its category by the owner's emblems, the wonders worn grouped by kind (OR-7171).
      .map(s => EncyclopediaParts.named(s.id === 'wonders-kept' ? EncyclopediaParts.grouped(s) : s))
      // And every entry left without one its emblem by what it is, where it stands (OR-8505).
      .map(s => EncyclopediaEmblems.named(s, c.id)) }))
      .filter(c => c.sections.length);
    this.chapters = Encyclopedia.finished(this.chapters);
  }
  // The book's words made: the magic opened, the prose slimmed, the spells cast and the peoples met moved; then every
  // section saying what it describes and holds (OR-9998), and every entry named in the books linked (OR-9992).
  private static finished(chapters: Chapter[]): Chapter[] {
    const magic = chapters.find(c => c.id === 'magic');
    if (magic) { magic.sections = EncyclopediaMagic.open(magic.sections); }
    Encyclopedia.peoples(EncyclopediaSpells.cast(EncyclopediaProse.slim(chapters)));
    const headed = EncyclopediaHeads.head(chapters);
    for (const c of headed) {
      const entries = new Set([...this.whereOf([c]).keys()].map(HandbookHtml.anchor));
      EncyclopediaWords.address(c.sections, entries);
    }
    return EncyclopediaLinks.weave(headed, Encyclopedia.whereOf(headed));
  }
  // A section with its weapons as base weapons and their variants (OR-7783), all the way down.
  private static filed(s: Section): Section {
    const t = s.id === 'weapons' ? EncyclopediaKinds.weapons(s) : s.id === 'skills' || s.id === 'means'
      ? Encyclopedia.tabled(s) : s;
    return t.sections ? { ...t, sections: t.sections.map(x => this.filed(x)) } : t;
  }
  // The skills as one table (the owner, 24 December: under SKILLS "should be the global skill table"; OR-9991): each
  // skill a row, what it is for, who brings it and the tools that help, each row still its own entry to link to.
  private static tabled(s: Section): Section {
    const entries = s.entries ?? [];
    if (!entries.length) { return s; }
    const cols = ['Brought by', 'Tools of the trade'].filter(k => entries.some(e => Encyclopedia.fact(e, k)));
    return { id: s.id, title: s.title, ...s.intro ? { intro: s.intro } : {},
      ...s.category ? { category: s.category } : {}, ...s.sections ? { sections: s.sections } : {}, table: { head: ['Skill', 'What it is for', ...cols],
        rows: entries.map(e => [e.title, e.rules?.join(' ') ?? '', ...cols.map(k => Encyclopedia.fact(e, k))]),
        ids: entries.map(e => e.id), statuses: entries.map(e => e.status) } };
  }
  private static fact(e: Entry, key: string): string { return e.facts?.find(([k]) => k === key)?.[1] ?? ''; }
  private static strip(s: Section, met: Entry[]): Section {
    return { ...s, ...s.entries ? { entries: s.entries.filter(e =>
      !EncyclopediaKinds.people(e) || !met.push(Encyclopedia.person(e))) } : {},
    // A group the peoples leave empty (the humanoids) is gone with them.
    ...s.sections ? { sections: s.sections.map(x => this.strip(x, met)).filter(x => x.entries?.length || x.table
      || x.sections?.length) } : {} };
  }
  // A creature that is a people, said as one: of the ancestry it is (a people, of the fishfolk), else in its own words
  // (an extraplanar people), never a beast.
  private static person(e: Entry): Entry {
    const people = EncyclopediaKinds.people(e)!, kind = CharacterFacts.given.ancestries()[people]
      ? `a people, of the ${people.replaceAll('_', ' ')}` : people;
    return { ...e, category: 'ontology:life', kind,
      ...e.facts ? { facts: e.facts.map(([k, v]) => k === 'Type' ? [k, kind] : [k, v]) } : {} };
  }
  // The bestiary's peoples moved from the creatures to the ancestries (OR-7784), as met abroad.
  private static peoples(chapters: Chapter[]) {
    const creatures = chapters.find(c => c.id === 'creatures'), peoples = chapters.find(c => c.id === 'peoples');
    if (!creatures || !peoples) { return; }
    const met: Entry[] = [];
    creatures.sections = creatures.sections.map(s => this.strip(s, met));
    if (met.length) { peoples.sections.push({ id: 'peoples-met', title: 'Peoples met abroad', category: 'ontology:life',
      intro: ['Folk who keep apart from the towns: no one is born among them who sets out, but they are met, and '
        + 'they are people, not beasts.'], entries: met }); }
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
  private static kinds = 0;
  private static get shared(): Map<string, number> {
    if (this.counted) { return this.counted; }
    const counts = new Map<string, number>();
    this.counted = counts;
    for (const id of Canon.catalogued) {
      this.kinds++;
      const s = Canon.creature(id);
      for (const ref of [...(s.abilities ?? []).map(a => `ability:${a}`), ...(s.traits ?? []).map(t => `trait:${t}`)]) {
        counts.set(ref, (counts.get(ref) ?? 0) + 1);
      }
    }
    return counts;
  }
  // A section as the reader sees it: only what is played, nothing of how it was made; none, when nothing is left.
  static kept(s: Section, equipment = false): Section | undefined {
    equipment ||= s.id === 'equipment';
    if (this.making.test(s.title)) { return undefined; }
    const entries = (s.entries ?? [])
      .filter(e => this.played.has(e.status) && EncyclopediaKinds.shelved(e.id, equipment))
      .map(e => this.entry(e));
    const t = s.table, rows = t ? t.rows.map((r, i) => [r, t.statuses?.[i], t.ids?.[i], t.refs?.[i]] as const)
      .filter(([, st, id]) => (!st || this.played.has(st)) && EncyclopediaKinds.shelved(id, equipment)) : [];
    // Nor a column of how far each is played, or where it came from.
    const cols = t ? t.head.map((h, i) => [h, i] as const).filter(([h]) => !/status|source|fidelity/i.test(h)
      && !this.making.test(h)).map(([, i]) => i) : [];
    const table = t && rows.length ? { head: cols.map(i => t.head[i]!), rows: rows.map(([r]) => cols.map(i => r[i] ?? '')),
      ...t.refs ? { refs: rows.map(([, , , refs]) => refs ?? []) } : {},
      ...t.ids ? { ids: rows.map(([, , id]) => id!) } : {} } : undefined;
    const sections = (s.sections ?? []).flatMap(x => this.kept(x, equipment) ?? []);
    const intro = (s.intro ?? []).filter(p => !this.making.test(p));
    if (!entries.length && !table && !sections.length) { return undefined; }
    return { id: s.id, title: s.title, ...intro.length ? { intro } : {}, ...entries.length ? { entries } : {},
      ...table ? { table } : {}, ...sections.length ? { sections } : {} };
  }
  // An entry without the making of it: its notes (why it was adapted) are the handbooks'. A creature's is brief (the
  // owner, 6 November): what it does that is its own is told there, and what others do too (a bite, a fear, what the
  // dead are) is a link to where that is told once.
  // Since the owner's browse of 5 December (OR-7785): a creature's abilities are told in its body, every one, but those
  // nearly every kind has (flee, defend), which need not be said; its see-also keeps only what is not told.
  private static entry(e: Entry): Entry {
    const told = (e.rulesOf ?? []).filter(r => r.startsWith('ability:'));
    const kept = (e.rules ?? []).map((_, i) => i).filter(i => !e.rulesOf?.[i] || (e.rulesOf[i]!.startsWith('ability:')
      ? !Encyclopedia.universal(e.rulesOf[i]!) : (Encyclopedia.shared.get(e.rulesOf[i]!) ?? 0) < 2));
    const rules = kept.map(i => e.rules![i]!), refs = e.refs?.filter(r => !told.includes(r));
    // What each rule kept tells of, until a creature's spells are linked (EncyclopediaSpells), which lets it go.
    const rulesOf = e.rulesOf && kept.map(i => e.rulesOf![i] ?? '');
    return { id: e.id, title: e.title, status: e.status, ...e.kind ? { kind: e.kind } : {},
      ...e.facts?.length ? { facts: e.facts } : {}, ...e.abilities ? { abilities: e.abilities } : {},
      ...rules.length ? { rules } : {}, ...rules.length && rulesOf ? { rulesOf } : {},
      ...e.seen?.length ? { seen: Encyclopedia.unmade(e.seen) } : {},
      ...e.text?.length ? { text: Encyclopedia.unmade(e.text) } : {}, ...e.parts ? { parts: e.parts } : {},
      ...refs?.length ? { refs } : {},
      ...e.painting ? { painting: e.painting } : {},
      ...e.levels ? { levels: e.levels } : {}, ...e.ways?.length ? { ways: e.ways } : {},
      ...e.figure ? { figure: e.figure } : {}, ...e.category ? { category: e.category } : {} };
  }
  // An action nearly every kind has (a third or more of the catalog's): flee, defend.
  static universal(ref: string): boolean {
    return (this.shared.get(ref) ?? 0) * 3 >= this.kinds;
  }
  // Paragraphs without the sentences that tell of the making of the game, never the whole paragraph lost for one.
  private static unmade(text: string[]): string[] {
    return text.map(p => p.split(/(?<=\.)\s+/).filter(x => !this.making.test(x)).join(' ')).filter(Boolean);
  }
  private static tongues(tongues: Tongue[]): Section {
    return { id: 'tongues-all', title: 'The tongues', entries: tongues.map(t => ({ id: `tongue:${t.id}`, title: t.name,
      status: 'kyr' as const, kind: `${t.family} · ${t.speakers}`, text: [t.description],
      facts: t.words.map(([en, w]) => [en, w] as [string, string]) })) };
  }
  private static planes(planes: Plane[]): Section {
    return { id: 'planes-all', title: 'The planes', entries: planes.map(p => ({ id: `plane:${p.id}`, title: p.name
      .replace(/^the /, m => m.toUpperCase().slice(0, 1) + m.slice(1)), status: 'kyr' as const, kind: p.kind,
      seen: [p.seen ?? 'The world under the sky: the material ground from which every road into the planes begins.'] })) };
  }
  private static lands(lands: Land[]): Section {
    return { id: 'lands-heard', title: 'What is said of them', entries: lands.map(l => ({ id: `land:${l.id}`,
      title: l.name, status: 'kyr' as const, ...l.terrain ? { kind: `${l.terrain} country` } : {},
      seen: [l.heard], ...l.skyline ? { facts: [['Seen from afar', l.skyline]] as [string, string][] } : {} })) };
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
  where(): Map<string, Where> { return Encyclopedia.whereOf(this.chapters); }
  private static whereOf(chapters: readonly Chapter[]): Map<string, Where> {
    const out = new Map<string, Where>();
    for (const c of chapters) { Encyclopedia.walk(c.id, c.sections, out); }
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

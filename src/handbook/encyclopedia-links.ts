import { Wikilinks } from 'kyr-lang';
import { SpellVersions } from '../canon/spell-versions';
import type { Entry, Section } from './model';
import type { Chapter, Where } from './encyclopedia';

// A place in the books where words are read: a chapter's lede, a section's head, an entry's account, rules, parts and
// facts (each fact by its label), and whose words they are (the entry's own id, which never links to itself).
interface Unit { self?: string; chapter: string; refs: readonly string[]; key?: string }
// A name of an entry met in words, where it stands, and the entry it names where that is known.
interface Mention { at: number; name: string; to?: string }
// A name left unlinked: its chapter, the entry or section whose words name it, and the name.
export interface Left { chapter: string; at: string; name: string }

// Everything that can be a wikilink is one (the owner, 24 December: "Almost anything that _can_ be a wikilink should
// be. 'Quenya' reference under Elves? Link to Tongues page for Quenya."; OR-9992). The books' words are read for the
// names of their entries, and the first time a place names one it is linked to it, in the model both books are drawn
// from (the book apart and the book in the frame), never by hand. A name is an entry's title as the book sets it (a
// capital first: Quenya, Hide Armor, Fast Learner; a weapon's plain name, a dagger, only in a list of facts), matched
// whole and as it is written. A name several entries share is the one its entry already names (its refs: the gnome's
// Tinker is its gift, not the background), else the one its fact's label is of (Callings: a calling); a name neither
// settles is left, and counted (EncyclopediaLinks.census), for its author to link by hand. A word alone at the head
// of a sentence ("Light falls…"), or inside a longer capitalised name ("Hit Dice", "the Tern Light"), is not a name.
export class EncyclopediaLinks {
  // Words that are some entry's title but, said in the books, are nearly always something else: the six qualities, a
  // size, a save's kind, a word of the sentence ("Nobody throws it"); linked only where the entry names that entry.
  static readonly common = new Set(['Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma',
    'Tiny', 'Small', 'Medium', 'Large', 'Huge', 'Gargantuan', 'Magic', 'Nobody', 'Common', 'None']);
  // Facts that are not names of entries: a people's names, a size, a save, a blow.
  static readonly unnamed = new Set(['Names', 'Size', 'Saving throw', 'Attack', 'Build', 'Ages']);
  // The families of entry a fact's label lists, its names matched however they are cased (Can learn: mending).
  static readonly families: Record<string, readonly string[]> = { Callings: ['class:'], Calling: ['class:'],
    'Brought by': ['class:', 'background-kind:', 'item:'], For: ['class:'], Ancestry: ['ancestry:'],
    'Born with': ['trait:'], Gifts: ['trait:'], 'May not take': ['trait:'], 'Rules out': ['trait:'],
    Skills: ['skill:'], 'Can learn': ['skill:'], Brings: ['skill:', 'item:', 'ability:'], Compels: ['ability:'],
    Tongue: ['tongue:'], Tongues: ['tongue:'], Languages: ['tongue:'], Wears: ['item:'], Carries: ['item:'],
    Weapons: ['item:'], 'Tools of the trade': ['item:'], Trades: ['background:'], 'Taught by': ['domain:'] };
  // Families whose one-word names are common nouns in running words, a title rather than the trade (the Reeve, the
  // Warden of the Dark) or a thing rather than its entry (Time runs here): linked there only where the entry names
  // them.
  static readonly nouns = ['background:', 'item:', 'wonder:', 'recipe:'];
  private readonly named = new Map<string, string[]>();
  private readonly cased = new Map<string, string[]>();
  private readonly prose: RegExp;
  private readonly listed: RegExp;
  constructor(where: ReadonlyMap<string, Where>) {
    for (const [id, w] of where) {
      if (w.title.length < 3 || /^The /.test(w.title)) { continue; }
      for (const [map, key] of [[this.named, w.title], [this.cased, w.title.toLowerCase()]] as const) {
        (map.get(key) ?? map.set(key, []).get(key)!).push(id);
      }
    }
    const names = [...this.named.keys()].sort((a, b) => b.length - a.length);
    this.prose = EncyclopediaLinks.pattern(names.filter(n => /^\p{Lu}/u.test(n)), 'gu');
    this.listed = EncyclopediaLinks.pattern(names, 'giu');
  }
  private static pattern(names: string[], flags: string): RegExp {
    const escaped = names.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return new RegExp(`(?<![\\p{L}\\p{N}'’-])(?:${escaped.join('|') || '(?!)'})(?![\\p{L}\\p{N}'’-])`, flags);
  }
  // The chapters with the first naming of each entry in each place linked.
  static weave(chapters: Chapter[], where: ReadonlyMap<string, Where>): Chapter[] {
    const links = new EncyclopediaLinks(where);
    return chapters.map(c => ({ ...c, lede: c.lede.map(p => links.link(p, { chapter: c.id, refs: [] })),
      sections: c.sections.map(s => links.section(s, c.id)) }));
  }
  // How many places name an entry they do not link to, by chapter (each place and entry once).
  static census(chapters: readonly Chapter[], where: ReadonlyMap<string, Where>): Record<string, number> {
    const out: Record<string, number> = Object.fromEntries(chapters.map(c => [c.id, 0]));
    for (const l of this.left(chapters, where)) { out[l.chapter] = (out[l.chapter] ?? 0) + 1; }
    return out;
  }
  // Each place that names an entry and does not link to it: its chapter, whose words they are, and the name.
  static left(chapters: readonly Chapter[], where: ReadonlyMap<string, Where>): Left[] {
    const links = new EncyclopediaLinks(where);
    return chapters.flatMap(c => [...links.unlinkedAll(c.lede.map(p => [p, { chapter: c.id, refs: [] }]))
      .map(m => ({ chapter: c.id, at: c.id, name: m.name })), ...c.sections.flatMap(s => links.counted(s, c.id))]);
  }
  // Across an entry's places, each name once: a name linked in one of them is linked for all.
  private unlinkedAll(places: [string, Unit][]): Mention[] {
    const linked = new Set(places.flatMap(([text]) => Wikilinks.spans(text).flatMap(s => s.link ? [s.link] : [])));
    const seen = new Set<string>();
    return places.flatMap(([text, unit]) => this.mentions(text, unit)).filter(m => {
      const key = m.to ?? `?${m.name}`;
      if (seen.has(key) || (m.to && linked.has(m.to))) { return false; }
      seen.add(key);
      return true;
    });
  }
  private counted(s: Section, chapter: string): Left[] {
    return [...this.leftIn(chapter, s.id, (s.intro ?? []).map(p => [p, { chapter, refs: [] }])),
      ...(s.entries ?? []).flatMap(e => this.leftIn(chapter, e.id, this.places(e, chapter))),
      ...this.cells(s, chapter).flatMap((places, i) => this.leftIn(chapter, s.table?.ids?.[i] ?? s.id, places)),
      ...(s.sections ?? []).flatMap(x => this.counted(x, chapter))];
  }
  private leftIn(chapter: string, at: string, places: [string, Unit][]): Left[] {
    return this.unlinkedAll(places).map(m => ({ chapter, at, name: m.name }));
  }
  // A table's rows, each a place of its own: its cells past its name, each by its column's head.
  private cells(s: Section, chapter: string): [string, Unit][][] {
    const t = s.table;
    return t ? t.rows.map((r, i) => r.slice(1).map((cell, j) => [cell, { chapter, refs: t.refs?.[i] ?? [],
      key: t.head[j + 1] ?? '',
      ...t.ids?.[i] ? { self: t.ids[i] } : {} }] as [string, Unit])) : [];
  }
  // An entry's places: its account, its parts, its rules, and each fact by its label.
  private places(e: Entry, chapter: string): [string, Unit][] {
    const unit: Unit = { self: e.id, chapter, refs: e.refs ?? [] };
    const told = [...e.seen ?? [], ...e.text ?? [], ...(e.parts ?? []).map(([, p]) => p), ...e.rules ?? []];
    return [...told.map(p => [p, unit] as [string, Unit]),
      ...(e.facts ?? []).map(([k, v]) => [v, { ...unit, key: k }] as [string, Unit])];
  }
  private section(s: Section, chapter: string): Section {
    return { ...s, ...s.intro ? { intro: s.intro.map(p => this.link(p, { chapter, refs: [] })) } : {},
      ...s.entries ? { entries: s.entries.map(e => this.entry(e, chapter)) } : {},
      ...s.table ? { table: { ...s.table, rows: this.cells(s, chapter).map((places, i) => {
        const done = new Set<string>();
        return [s.table!.rows[i]![0] ?? '', ...places.map(([cell, unit]) => this.link(cell, unit, done))];
      }) } } : {},
      ...s.sections ? { sections: s.sections.map(x => this.section(x, chapter)) } : {} };
  }
  // An entry with each entry it names linked the first time it is named, in whichever of its places that is.
  private entry(e: Entry, chapter: string): Entry {
    const unit: Unit = { self: e.id, chapter, refs: e.refs ?? [] };
    const done = new Set(this.places(e, chapter)
      .flatMap(([p]) => Wikilinks.spans(p).flatMap(x => x.link ? [x.link] : [])));
    return { ...e, ...e.seen ? { seen: e.seen.map(p => this.link(p, unit, done)) } : {},
      ...e.text ? { text: e.text.map(p => this.link(p, unit, done)) } : {},
      ...e.parts ? { parts: e.parts.map(([h, p]) => [h, this.link(p, unit, done)] as [string, string]) } : {},
      ...e.rules ? { rules: e.rules.map(p => this.link(p, unit, done)) } : {},
      ...e.facts ? { facts: e.facts.map(([k, v]) => [k, this.link(v, { ...unit, key: k }, done)] as [string, string]) }
        : {} };
  }
  // A paragraph with each entry it names, not yet linked in its place, linked where it is first named.
  link(text: string, unit: Unit, done = new Set<string>()): string {
    for (const s of Wikilinks.spans(text)) { if (s.link) { done.add(s.link); } }
    let out = '', at = 0;
    for (const m of this.mentions(text, unit)) {
      if (!m.to || done.has(m.to)) { continue; }
      done.add(m.to);
      out += `${text.slice(at, m.at)}[[${m.name}|${m.to}]]`;
      at = m.at + m.name.length;
    }
    return out + text.slice(at);
  }
  // Every name of an entry a paragraph says outside its links, in order.
  private mentions(text: string, unit: Unit): Mention[] {
    if (unit.key && EncyclopediaLinks.unnamed.has(unit.key)) { return []; }
    const masked = text.replace(Wikilinks.pattern, m => ' '.repeat(m.length));
    const out: Mention[] = [];
    const list = !!unit.key && !!EncyclopediaLinks.families[unit.key];
    for (const m of masked.matchAll(list ? this.listed : this.prose)) {
      const name = m[0], before = masked.slice(0, m.index), after = masked.slice(m.index + name.length);
      if (this.alone(name, before, after, list)) { continue; }
      const to = this.target(name, unit, list);
      if (to === null) { continue; }
      out.push({ at: m.index, name, ...to ? { to } : {} });
    }
    return out;
  }
  // A word that is not a name where it stands: a run-in head ("Prepare Charge: …"), a word alone at the head of a
  // sentence, or one inside a longer capitalised name.
  private alone(name: string, before: string, after: string, listed: boolean): boolean {
    if (!before.trim() && after.startsWith(':')) { return true; }
    if (/\p{Lu}[\p{L}'’-]*\s$/u.test(before) || /^\s\p{Lu}/u.test(after)) { return true; }
    return !listed && !name.includes(' ') && (!before.trim() || /[.!?:;]\s*$/.test(before));
  }
  // The entry a name stands for in its place: undefined where several might and none is settled; null where it is not
  // to be read as a name at all (its own, or a common word no entry of its names).
  private target(name: string, unit: Unit, list: boolean): string | null | undefined {
    const all = (list ? this.cased.get(name.toLowerCase()) : this.named.get(name)) ?? [];
    const own = all.filter(id => unit.refs.includes(id));
    if (own.length === 1) { return own[0]!; }
    if (EncyclopediaLinks.common.has(name) || all.includes(unit.self ?? '')) { return null; }
    const ids = list || name.includes(' ') ? all
      : all.filter(id => !EncyclopediaLinks.nouns.some(f => id.startsWith(f)));
    if (!ids.length) { return null; }
    // A fact that lists one family names only that family's entries (a gift born with is never a background).
    const family = unit.key ? EncyclopediaLinks.families[unit.key] : undefined;
    const of = family ? ids.filter(id => family.some(f => id.startsWith(f))) : ids;
    if (family && !of.length) { return null; }
    // A perk or feat has the name of the technique it gives (Second Wind, a calling's and a perk's), a condition that
    // of the spell that lays it (Slow): the technique's, the spell's.
    const techniques = of.filter(id => id.startsWith('ability:'));
    const gifts = of.filter(id => id.startsWith('trait:') || id.startsWith('condition:'));
    // A gift helps with a skill (Confessor: "+2 on Insight and Persuasion checks"), sooner than with what shares its name.
    const skills = unit.self?.startsWith('trait:') ? of.filter(id => id.startsWith('skill:')) : [];
    if (skills.length === 1 && of.length > 1) { return skills[0]!; }
    const one = techniques.length && techniques.length + gifts.length === of.length ? techniques : of;
    return one.length === 1 ? one[0]! : EncyclopediaLinks.sameSpell(one);
  }
  // One spell on more lists than one (dispel_magic, dispel_magic_divine) is one spell: the entry its versions are made
  // from. Anything else of one name is not settled.
  private static sameSpell(ids: string[]): string | undefined {
    const from = new Set(ids.map(id => `ability:${SpellVersions.from(id.replace(/^ability:/, ''))}`));
    return from.size === 1 ? [...from].find(id => ids.includes(id)) : undefined;
  }
}

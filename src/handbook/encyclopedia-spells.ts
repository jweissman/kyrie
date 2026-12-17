import type { Entry, Section } from './model';
import type { Chapter } from './encyclopedia';
import { Abilities } from '../ports/abilities';
import { RuleConstants } from '../ports/rule-constants';
import { HandbookText } from './text';

// A creature's spells as a reference's stat block gives them (the owner, 24 December: "the monster pages [need not]
// spell out the definitions of common spells; they can just cross-link … how often they're able to cast the spell";
// OR-9724): each a link to its own entry in Magic, under how often it is cast, never its definition again; only what is
// the creature's own (a bite, a breath, a spell no book of magic holds) told whole. How often is the game's: a creature
// with no calling casts every spell of its kind, a cantrip too, from its castings a day (DailyUses, the "Spells a day"
// of its facts), and one that names its own uses no more often than that.
export class EncyclopediaSpells {
  static readonly daily = 'Spells a day';
  // Every creature's page (the peoples met abroad among them, before they move), each spell told in Magic a link
  // there; and every entry without what its rules told of, which was the making of it.
  static cast(chapters: Chapter[]): Chapter[] {
    const magic = new Set<string>();
    for (const c of chapters.filter(x => x.id === 'magic')) { this.walk(c.sections, magic); }
    for (const c of chapters) { c.sections = c.sections.map(s => this.section(s, magic)); }
    return chapters;
  }
  private static walk(sections: Section[], into: Set<string>) {
    for (const s of sections) {
      for (const e of s.entries ?? []) { into.add(e.id); }
      for (const id of s.table?.ids ?? []) { into.add(id); }
      this.walk(s.sections ?? [], into);
    }
  }
  private static section(s: Section, magic: Set<string>): Section {
    return { ...s, ...s.entries ? { entries: s.entries.map(e => this.entry(e, magic)) } : {},
      ...s.sections ? { sections: s.sections.map(x => this.section(x, magic)) } : {} };
  }
  // Its rules with every spell Magic tells of let go, and one line in their place: the spells it casts, each linked.
  static entry(e: Entry, magic: ReadonlySet<string>): Entry {
    const { rulesOf, ...rest } = e;
    if (!e.id.startsWith('species:') || !rulesOf || !e.rules) { return e; }
    const linked = rulesOf.flatMap((of, i) => this.spell(of, magic) ? [i] : []);
    if (!linked.length) { return e; }
    const spells = linked.map(i => this.link(rulesOf[i]!));
    const rules = e.rules.filter((_, i) => !linked.includes(i));
    // The count is said once, here, never again among its facts.
    const facts = e.facts?.filter(([k]) => k !== this.daily);
    // Each rule still knows the entry it tells of (the spells' line none), for where it is read from (OR-9994).
    return { ...rest, ...facts ? { facts } : {}, rules: [`${this.daily}: ${this.castings()}, from among `
      + `${spells.join(', ')}.`, ...rules], rulesOf: ['', ...rulesOf.filter((_, i) => !linked.includes(i))] };
  }
  // How many it casts a day, all told, and what gives them back.
  static castings(): string {
    const { base, perLevel } = RuleConstants.combat.castings;
    return `${base} + ${perLevel === 1 ? '' : `${perLevel} × `}its level, back after a night's rest`;
  }
  // A spell of the catalog's that Magic holds an entry for.
  private static spell(of: string, magic: ReadonlySet<string>): boolean {
    return of.startsWith('ability:') && !!Abilities.of(of.slice('ability:'.length))?.spell && magic.has(of);
  }
  // A spell by its name, a link to its entry, and its own uses a day where it names fewer than the castings allow.
  private static link(of: string): string {
    const id = of.slice('ability:'.length), uses = Abilities.of(id)?.uses;
    return `[[${HandbookText.ability(id)}|${of}]]${uses ? ` (${uses === 1 ? 'once' : `${uses} times`} a day at most)` : ''}`;
  }
}

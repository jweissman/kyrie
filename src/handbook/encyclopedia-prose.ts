import type { Entry, Section } from './model';
import type { Chapter } from './encyclopedia';
import { Abilities } from '../ports/abilities';
import { MechanicsText, type Told } from '../presentation/mechanics-text';
import { HandbookText } from './text';

// The books slim and honest (the owner, 24 December: "we don't need to explain every condition every time in every
// spell; conditions can just be a wikilink … I'd prefer slim/honest than repetitious"; OR-9870): what an ability does
// is told again for the book, each condition it names a link to the condition's own entry (which tells what it does,
// and what sets it off), never its definition again; and what an entry's kind line and stat line say already (a spell's
// level and slot, how soon a technique comes again, a save's difficulty, how long it lasts) not said a second time in
// its account. The handbooks, the authors' audit, keep the whole telling.
export class EncyclopediaProse {
  static slim(chapters: Chapter[]): Chapter[] {
    const held = new Set<string>();
    for (const c of chapters.filter(x => x.id === 'conditions')) { this.walk(c.sections, held); }
    const link = EncyclopediaProse.link.bind(EncyclopediaProse, held);
    for (const c of chapters) { c.sections = c.sections.map(s => this.section(s, link)); }
    return chapters;
  }
  // A condition by its link, where the book holds its entry.
  private static link(held: ReadonlySet<string>, status: string): string | undefined {
    return held.has(`condition:${status}`) ? `[[${MechanicsText.conditionName(status)}|condition:${status}]]` : undefined;
  }
  private static walk(sections: Section[], into: Set<string>) {
    for (const s of sections) {
      for (const e of s.entries ?? []) { into.add(e.id); }
      this.walk(s.sections ?? [], into);
    }
  }
  private static section(s: Section, link: Told['link']): Section {
    return { ...s, ...s.entries ? { entries: s.entries.map(e => this.entry(e, link)) } : {},
      ...s.sections ? { sections: s.sections.map(x => this.section(x, link)) } : {} };
  }
  static entry(e: Entry, link: Told['link']): Entry {
    if (e.id.startsWith('ability:') && e.rules?.length) {
      const id = e.id.slice('ability:'.length);
      const told = HandbookText.twin(id) ?? HandbookText.mechanics(id, { link, elsewhere: this.elsewhere(e) });
      return told ? { ...e, rules: [told] } : e;
    }
    if (!e.id.startsWith('species:') || !e.rulesOf) { return e; }
    // A creature's abilities, each told as its own line was (its name, then what it does), the conditions linked.
    const rules = e.rules?.map((line, i) => {
      const of = e.rulesOf![i] ?? '';
      if (!of.startsWith('ability:')) { return line; }
      const id = of.slice('ability:'.length), told = HandbookText.mechanics(id, { link });
      // A heavy blow (HeavyBlow), which many kinds have, is told once, on its own page.
      if (Abilities.of(id)?.windup) { return `${HandbookText.ability(id)}, gathered first.`; }
      return told ? `${HandbookText.ability(id)}: ${told}` : line;
    });
    return { ...e, ...rules ? { rules } : {}, ...e.seen ? { seen: this.untemplated(e, e.seen) } : {},
      ...e.text ? { text: this.untemplated(e, e.text) } : {} };
  }
  // What the entry's kind line and stat line say already.
  private static elsewhere(e: Entry): NonNullable<Told['elsewhere']> {
    const spell = !!Abilities.of(e.id.slice('ability:'.length))?.spell, save = this.fact(e, 'Saving throw');
    const lasting = this.fact(e, 'Duration');
    return { kind: spell || !!this.fact(e, 'Cost'), touch: !!this.fact(e, 'Touch attack'), again: !!this.fact(e, 'Again after'),
      dc: !!save && save !== 'None' && !save.includes(';'), lasting: !!lasting && !lasting.includes(';') };
  }
  private static fact(e: Entry, key: string): string | undefined { return e.facts?.find(([k]) => k === key)?.[1]; }
  // A creature's description without the generator's sentence of what it fights with and knows ("It fights with
  // claws, armoured in clothing, and knows Curse …"), which its stat line and its rules say already.
  private static untemplated(e: Entry, told: string[]): string[] {
    if (!e.facts?.some(([k]) => k === 'Attack')) { return told; }
    return told.map(p => p.split(/(?<=\.)\s+/).filter(x => !/^It fights with /.test(x)).join(' ')).filter(Boolean);
  }
}

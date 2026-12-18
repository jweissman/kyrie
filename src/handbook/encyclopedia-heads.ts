import type { Section } from './model';
import type { Chapter } from './encyclopedia';

// Every section says at its head what it describes and what it holds (the owner, 24 December: "it would be great to
// have more content describing what a given section describes or includes"; OR-9998). What it holds is counted from
// its own entries and groups, the first few by name, each a link to its entry; what it describes is its own intro,
// else a line said here, terse (the owner: "slim/honest than repetitious"), only where no intro survives for the
// reader. A section's head may say what its title says already; it never says what its entries do not.
export class EncyclopediaHeads {
  // What a section describes, where nothing it is built with says so for the reader.
  static readonly said: Record<string, string> = {
    backgrounds: 'What a companion did before setting out: each kind of life and what it brings, then its trades, with '
      + 'their qualities, coin and gear.',
    skills: 'What a companion knows how to do: each skill, what it is for, who brings it and the tools that help.',
    'traits-lineage': 'The gifts a people is born with, each by the ancestry that has it.',
    'traits-character': 'Gifts of temperament: courage, compassion and the like.',
    'traits-sign': 'The gifts of the twelve signs of the sky: whoever is born under a sign has both of its gifts.',
    'traits-calling': 'What a calling brings at its later levels.',
    'spells-by-calling': 'Which spells each calling may learn, by level.',
    magic: 'Every spell, arcane and divine, by its level.',
    'spells-arcane': 'The spells learnt by study: a mage\'s or a bard\'s.',
    'spells-divine': 'The prayers granted by the gods: a cleric\'s.',
    weapons: 'Every weapon a hand can hold: its harm, its kind and its weight.',
    armour: 'Every armour, by the class it gives, its weight and its type.',
    gear: 'What else a company carries, uses up or sells.',
    'wonders-kept': 'Things of power that are worn or wielded, by where they are worn.',
    'wonders-spent': 'Things of power spent in the using: scrolls and wands.',
  };
  // Said of every section of a kind, by its title: a calling's levels, its spell slots.
  private static kind(s: Section): string | undefined {
    if (s.id.startsWith('progression-')) { return `What a ${s.title.toLowerCase()} gains, level by level.`; }
    const slots = /^(.+): spell slots$/.exec(s.title)?.[1];
    return slots ? `How many spells of each level a ${slots.toLowerCase()} casts, at each of its own levels.` : undefined;
  }
  static readonly shown = 3;
  static readonly numbers = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
    'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
  static head(chapters: Chapter[]): Chapter[] {
    return chapters.map(c => ({ ...c, sections: c.sections.map(s => this.section(s)) }));
  }
  private static section(s: Section): Section {
    const sections = s.sections?.map(x => this.section(x));
    const described = s.intro?.length ? s.intro : [this.said[s.id] ?? this.kind(s)].filter((x): x is string => !!x);
    const holds = this.holds(s);
    const intro = [...described, ...holds ? [holds] : []];
    return { ...s, ...intro.length ? { intro } : {}, ...sections ? { sections } : {} };
  }
  // What a section holds: the first few of its own entries by name, then its groups; or, where it is only groups, how
  // many entries in how many groups, and which.
  static holds(s: Section): string | undefined {
    const n = this.count(s), groups = (s.sections ?? []).map(g => g.title);
    if (!n) { return undefined; }
    const own = [...(s.entries ?? []).map(e => `[[${e.title}|${e.id}]]`),
      ...(s.table?.ids ?? []).map((id, i) => `[[${s.table!.rows[i]![0] ?? id}|${id}]]`)];
    // Groups that are its own entries again (each kind of life, then its trades) are not said twice.
    const titled = new Set([...s.entries ?? []].map(e => e.title));
    const apart = groups.some(g => !titled.has(g));
    const grouped = groups.length && (apart || !own.length)
      ? `${groups.length === 1 ? 'a group' : `${this.number(groups.length)} groups`}` : '';
    if (!own.length) {
      return `${this.entries(n)}${grouped ? ` in ${grouped}: ${this.few(groups)}` : ''}.`;
    }
    return `${this.entries(own.length)}: ${this.few(own)}${grouped ? `; and ${grouped} besides: ${this.few(groups)}` : ''}.`;
  }
  private static entries(n: number): string { return `${this.number(n, true)} ${n === 1 ? 'entry' : 'entries'}`; }
  // The first few of a run by name, and how many more; the whole run where it is short.
  private static few(names: string[]): string {
    const shown = names.slice(0, names.length > this.shown + 1 ? this.shown : names.length);
    return this.list(shown, names.length - shown.length);
  }
  private static count(s: Section): number {
    return (s.entries?.length ?? 0) + (s.table?.ids?.length ?? 0)
      + (s.sections ?? []).reduce((n, x) => n + this.count(x), 0);
  }
  private static number(n: number, head = false): string {
    const word = this.numbers[n] ?? String(n);
    return head ? word.charAt(0).toUpperCase() + word.slice(1) : word;
  }
  // Names in a run, the last after "and"; or the few named, then how many more.
  private static list(names: string[], more = 0): string {
    if (more) { return `${names.join(', ')} and ${this.number(more)} more`; }
    return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0] ?? '';
  }
}

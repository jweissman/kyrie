import { Draw } from './land/draw';
import { ModuleSource, type Authored } from './kyr-values';

// A template of Kyr in data (data/generation/…/*.kyrt), for content that a generator places but an author writes:
// a heading ("# id: what it is"), comments ("//"), then sections. A section is "--- group" (always written) or
// "--- group option [weight]" (one option of the group drawn for each place it is written for, by weight). Its lines
// are Kyr with placeholders ("{t}", "{town}") filled from the values given; "{{t}_merchant}" is written
// "{s2_merchant}", Kyr's own reference to a name; "{!x}" is a piece of Kyr put in as it is. A line beginning ">>"
// is not Kyr but something the section says of itself for the generator to gather (the undertown's notice). The
// generator chooses and fills; what is written is the author's (the owner, 2 November: world content authorable, not
// emitted from engine code).
// A section may be written only for places whose values have a name ("--- road station 1 if station") or lack it.
// What more than one of its declarations says is written once, above the sections: ":: along "Ask {{id}} whether she
// would come along"", and "{!along}" wherever it is said, as a value put in as it is (which any other "{!…}" is).
export interface KyrSection { group: string; option: string; weight: number; lines: string[]; said: string[];
  when?: string; unless?: string }
export interface KyrTemplate { id: string; about: string; sections: KyrSection[] }
// Where the lines of templates were written, for an author's tool (src/cli/template-places.ts): at, a line's file and
// line, by the list it is in; joined, a list made of several.
export interface TemplateLines {
  at(lines: readonly string[], line: number): Authored | undefined;
  joined(lines: readonly string[], parts: readonly (readonly string[])[]): void;
}

export class KyrTemplates {
  // Set by the tool that asks where things were written, and in no play: what is declared then carries its template's
  // file and line (Provenance.authored), which it otherwise holds nothing of.
  static places?: TemplateLines;
  // The lines of several sections, as one's.
  static lines(sections: readonly KyrSection[]): string[] {
    const lines = sections.flatMap(s => s.lines);
    this.places?.joined(lines, sections.map(s => s.lines));
    return lines;
  }
  // The text with what is written once above its sections put in wherever it is said, line for line.
  static whole(text: string): string {
    const once = new Map([...text.matchAll(/^:: ([a-z]+) (".*")$/gm)].map(m => [`{!${m[1]!}}`, m[2]!]));
    return once.size ? text.replace(/^:: .*$/gm, '//').replace(/\{![a-z]+\}/g, x => once.get(x) ?? x) : text;
  }
  static parse(text: string): KyrTemplate {
    let id = '', about = '', section: KyrSection | undefined;
    const sections: KyrSection[] = [];
    for (const line of this.whole(text).split('\n')) {
      const head = /^#\s*([\w-]+):\s*(.*)$/.exec(line);
      const start = /^---\s+(\w+)(?:\s+(\w+))?(?:\s+(\d+))?(?:\s+(if|unless)\s+(\w+))?\s*$/.exec(line);
      if (head && !section) { id = head[1]!; about = head[2]!; }
      else if (start) {
        section = { group: start[1]!, option: start[2] ?? start[1]!, weight: Number(start[3] ?? 1), lines: [],
          said: [], ...start[4] === 'if' ? { when: start[5] } : start[4] === 'unless' ? { unless: start[5] } : {} };
        sections.push(section);
      } else if (section && line.startsWith('>>')) { section.said.push(line.slice(2).trim()); }
      else if (section && line.trim() && !line.trim().startsWith('//')) { section.lines.push(line); }
    }
    if (!id) { throw new Error(`A Kyr template needs a heading: ${text.slice(0, 40)}`); }
    return { id, about, sections };
  }
  // The sections written for one place: every section that is its own group, and one drawn option of each other; of
  // those whose condition the place's values meet (a group left with no option writes nothing). An option fixed for
  // its group (fix: group to option, as a kit's author fixes a dimension) is written in place of the one drawn.
  // Each group draws by its own name under the place's key (the owner, 19 November, MT-14: keyed draws), never from
  // one stream taken in file order: a group added, moved or emptied draws no other group again, and only a group's
  // own options or weights change what it draws.
  static choose(template: KyrTemplate, key: string, values: Record<string, string> = {},
    fix: Record<string, string> = {}): KyrSection[] {
    const groups = [...new Set(template.sections.map(s => s.group))];
    return groups.flatMap(group => {
      const options = template.sections.filter(s => s.group === group && (!s.when || values[s.when])
        && (!s.unless || !values[s.unless]));
      if (!options.length) { return []; }
      const always = options.filter(s => s.option === s.group);
      if (always.length) { return [this.joined(always)]; }
      const drawn = new Draw(`${key}:${group}`).weighted(options.map(o => [o, o.weight] as const));
      return [options.find(o => o.option === fix[group]) ?? drawn];
    });
  }
  // The sections of a group that are all written, as one, so that a declaration may run on from one into the next (a
  // person, with what they say at a place only some countries have: "--- keeper", "--- keeper if station").
  private static joined(all: readonly KyrSection[]): KyrSection {
    const [first, more] = all;
    return more ? { ...first!, lines: this.lines(all), said: all.flatMap(s => s.said) } : first!;
  }
  // What some sections say of themselves under one word (">> comes ranger": comes), each with the word taken off.
  static said(sections: readonly KyrSection[], word: string): string[] {
    return sections.flatMap(x => x.said).filter(l => l.startsWith(`${word} `)).map(l => l.slice(word.length + 1));
  }
  // Lines with their placeholders filled; a brace round anything not a value given is left for Kyr. A value is made
  // safe to stand in a Kyr string; "{!name}" puts a value in as it is, a piece of Kyr the generator wrote (a
  // likeness, what someone sells), outside any string.
  static fill(lines: string[], values: Record<string, string>): string[] {
    return lines.map(line => line.replace(/\{(!?)([a-z]+)\}/g, (whole, raw: string, name: string) =>
      (raw ? values[name] : values[name]?.replace(/["\\{}]/g, '\\$&')) ?? whole));
  }
  // The same lines as the country's declarations: each made as a value, filled from the template's own Kyr read once
  // with its placeholders as holes (ModuleSource.filled; OR-1900), where it can be; its text where not. For lines that
  // go into a region's files as they are (RegionWriter.files), never for lines read again as text.
  // of: the list they are a run of, and where in it they begin, where they are not the whole of one (places).
  static declared(lines: string[], values: Record<string, string>, generator: string,
    of: { lines: readonly string[]; from: number } = { lines, from: 0 }): string[] {
    const by = { generator, construct: 'template' };
    return ModuleSource.filled(lines, values, this.fill(lines, values),
      this.places ? this.authored.bind(this, by, of) : by);
  }
  private static authored(by: { generator: string; construct: string }, of: { lines: readonly string[]; from: number },
    line: number): { generator: string; construct: string; authored?: Authored } {
    const authored = this.places?.at(of.lines, of.from + line);
    return authored ? { ...by, authored } : by;
  }
  // Lines declared so in runs (an author's whole module: an origin's, its prologue's): each run of declarations
  // declared, the comments and blank lines between them kept as they are, so that every line keeps its number.
  static runs(lines: string[], values: Record<string, string>, generator: string): string[] {
    const runs: string[][] = [];
    for (const l of lines) {
      const last = runs.at(-1);
      if (last && this.apart(last[0]!) === this.apart(l)) { last.push(l); } else { runs.push([l]); }
    }
    let next = 0;
    return runs.flatMap(run => {
      const from = next;
      next += run.length;
      return this.apart(run[0]!) ? this.fill(run, values) : this.declared(run, values, generator, { lines, from });
    });
  }
  private static apart(line: string): boolean { return /^\s*(\/\/.*)?$/.test(line); }
  // A group's lines in the order written, of the sections whose condition the values meet.
  static met(template: KyrTemplate, group: string, values: Record<string, string>): string[] {
    return this.lines(template.sections.filter(s => s.group === group && (!s.when || values[s.when])
      && (!s.unless || !values[s.unless])));
  }
  // Those lines as a module's own (or a part of one: its head, its rooms), for a file it is written in whole
  // (WrittenModule): declared as a generator's are, but the line that opens it and the brace that closes it, which
  // are its text.
  static module(template: KyrTemplate, group: string, values: Record<string, string>, generator: string): string[] {
    const lines = this.met(template, group, values);
    const head = /^Module /.test(lines[0] ?? '') ? 1 : 0, end = lines.length - (lines.at(-1)?.trim() === '}' ? 1 : 0);
    return [...this.fill(lines.slice(0, head), values),
      ...this.declared(lines.slice(head, end), values, generator, { lines, from: head }),
      ...lines.slice(end)];
  }
  // Those lines filled, as text to be read or put into another's (an origin's pieces: DebtShapes).
  static written(template: KyrTemplate, group: string, values: Record<string, string>): string {
    return [...this.fill(this.met(template, group, values), values), ''].join('\n');
  }
  // Those lines declared, as a generator writes them into a country (a thing to look at: Features).
  static declaredWhere(template: KyrTemplate, group: string, values: Record<string, string>, generator: string):
    string[] {
    return this.declared(this.met(template, group, values), values, `${generator} ${group}`);
  }
  // A group's sections of a template, all of them, declared so (a generator's Kyr moved into data: OR-2155).
  static group(template: KyrTemplate, group: string, values: Record<string, string>, generator: string): string[] {
    return this.declared(this.lines(template.sections.filter(s => s.group === group)), values,
      `${generator} ${group}`);
  }
}

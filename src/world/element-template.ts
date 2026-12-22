import { ElementDeclarations, type Being, type ElementOption, type ElementStory, type HoledLine, type Holes,
  type Written } from './element-declarations';
import { ElementLowering } from './element-lowering';

// What the chain grows from (root, the first of its groups), the holes its land gives every element and those a person
// among them has.
export interface ElementGround { file: string; root: string; holes: Holes; person: Holes }
interface Section { kind: string; name: string; weight?: number; story: boolean; line: number;
  kyr: { line: number; text: string }[]; said: { line: number; word: string; rest: string }[] }

// A chain of generated elements as its author writes it (data/generation/wild/zones.kyrt, from its lake on), read whole
// into what each kind is, may grow, declares and may have for a story, as plain data with typed holes
// (ElementDeclarations). What is wrong in it
// is said at its own line before a world is drawn: a hole of no such name or out of its place, a kind nothing grows or
// that grows itself, a word of the generator's it does not know, a story that binds a role its situation has not,
// leaves one unbound, or gives one what is not of its type.
export class ElementTemplate {
  private readonly options = new Map<string, ElementOption[]>();
  private readonly told = new Map<string, ElementStory[]>();
  // Of each kind, the kinds every element of it grew from, and itself.
  private readonly above = new Map<string, readonly string[]>();
  private constructor(private readonly ground: ElementGround, sections: readonly Section[]) {
    const kinds = sections.filter(s => !s.story);
    for (const s of kinds) {
      this.unique(this.options.get(s.kind) ?? [], s);
      this.options.set(s.kind, [...this.options.get(s.kind) ?? [], this.option(s)]);
    }
    this.reach(ground.root, [], sections[0]?.line ?? 1);
    for (const s of sections) {
      if (!this.above.has(s.kind)) { throw this.fault(s.line, `nothing grows a ${s.kind}, from the ${ground.root} on`); }
    }
    this.declare(sections);
    for (const s of sections) { this.settle(s); }
  }
  // The template's chain: its text from the root's group on.
  static read(text: string, ground: ElementGround): ElementTemplate {
    return new ElementTemplate(ground, this.sections(text, ground));
  }
  of(kind: string): readonly ElementOption[] { return this.options.get(kind) ?? []; }
  stories(kind: string): readonly ElementStory[] { return this.told.get(kind) ?? []; }

  private static sections(text: string, { root, file }: ElementGround): Section[] {
    const sections: Section[] = [];
    let begun = false;
    text.split('\n').forEach((written, i) => {
      const line = i + 1, group = /^---/.test(written);
      begun ||= new RegExp(`^---\\s+${root}\\b`).test(written);
      if (!begun || !written.trim() || written.trim().startsWith('//')) { return; }
      if (group) { sections.push(this.section(written, line, file)); return; }
      const said = /^>>\s*(\w+)\s*(.*?)\s*$/.exec(written);
      if (said) { sections.at(-1)!.said.push({ line, word: said[1]!, rest: said[2]! }); return; }
      if (written.startsWith('>>')) { throw ElementDeclarations.fault(file, line, 'nothing is said here'); }
      sections.at(-1)!.kyr.push({ line, text: written });
    });
    if (!sections.length) { throw new Error(`${file} has no ${root} for its elements to grow from`); }
    return sections;
  }
  private static section(written: string, line: number, file: string): Section {
    const m = /^---\s+(\w+?)(_story)?(?:\s+(\w+))?(?:\s+(\d+))?\s*$/.exec(written);
    if (!m) {
      throw ElementDeclarations.fault(file, line, 'a group is "--- <kind> [<option> [<weight>]]" or "--- <kind>_story <name>"');
    }
    const [, kind, story, name, weight] = m;
    if (story && weight) { throw ElementDeclarations.fault(file, line, 'a story is dealt, not weighed'); }
    return { kind: kind!, name: name ?? kind!, story: !!story, line, kyr: [], said: [],
      ...weight === undefined ? {} : { weight: Number(weight) } };
  }
  private fault(line: number, message: string): Error {
    return ElementDeclarations.fault(this.ground.file, line, message);
  }
  private unique(had: readonly { name: string }[], s: Section): void {
    if (had.some(h => h.name === s.name)) { throw this.fault(s.line, `another ${s.kind} is called ${s.name}`); }
  }
  // What an option says of itself for the generator.
  private option(s: Section): ElementOption {
    const { kind, name, line, weight = 1 } = s;
    const o: ElementOption = { kind, name, weight, line, declares: [], spawns: [], storied: 0 };
    if (!weight) { throw this.fault(line, `a ${kind} of no weight is never drawn`); }
    const words = new Set<string>();
    for (const { line: at, word, rest } of s.said) {
      const [grown = '', odds] = word === 'spawns' ? rest.split(/\s+/) : ['', rest], said = `${word} ${grown}`.trim();
      if (words.has(said)) { throw this.fault(at, `${said} is said twice`); }
      words.add(said);
      switch (word) {
        case 'spawns': o.spawns.push({ kind: grown, odds: this.odds(at, odds), line: at }); break;
        case 'storied': o.storied = this.odds(at, odds); break;
        case 'sign': o.sign = this.worded(at, word, rest, /^\w+$/); break;
        case 'afar': o.afar = this.worded(at, word, rest, /^[^{}]+$/); break;
        default: throw this.fault(at, `${word} is nothing an element says: spawns, storied, sign or afar`);
      }
    }
    return o;
  }
  private odds(line: number, said = ''): number {
    if (!/^\d+$/.test(said) || Number(said) > 100) {
      throw this.fault(line, `${said || 'nothing'} is no odds: a whole number to 100`);
    }
    return Number(said);
  }
  private worded(line: number, word: string, rest: string, as: RegExp): string {
    if (!as.test(rest)) { throw this.fault(line, `${word} says ${rest ? `"${rest}"` : 'nothing'}`); }
    return rest;
  }
  // Each kind grown from the root, by every way it is, with the kinds it always grew from.
  private reach(kind: string, above: readonly string[], line: number): void {
    if (above.includes(kind)) { throw this.fault(line, `a ${kind} would grow from a ${kind}, without end`); }
    if (!this.options.has(kind)) { throw this.fault(line, `${kind} is no kind of element here`); }
    const way = [...above, kind], had = this.above.get(kind);
    this.above.set(kind, had ? had.filter(k => way.includes(k)) : way);
    for (const s of this.of(kind).flatMap(o => o.spawns)) { this.reach(s.kind, way, s.line); }
  }
  // Every section's Kyr read together, and each declaration given to its section.
  private declare(sections: readonly Section[]): void {
    const lines = sections.flatMap(({ kind, kyr }) => kyr.map((k): HoledLine =>
      ({ ...k, of: `a ${kind}`, holes: this.holes(kind) })));
    const all = lines.length ? ElementLowering.read(this.ground.file, lines) : [];
    sections.forEach((s, i) => {
      const next = sections[i + 1]?.line ?? Infinity, declares = all.filter(d => d.line > s.line && d.line < next);
      if (s.story) {
        this.unique(this.stories(s.kind), s);
        this.told.set(s.kind, [...this.stories(s.kind), { kind: s.kind, name: s.name, line: s.line, declares }]);
        return;
      }
      const o = this.of(s.kind).find(x => x.name === s.name)!, is = this.itself(declares);
      o.declares = declares;
      if (is) { o.is = is; }
    });
  }
  private holes(kind: string): Holes {
    return { e: 'id', ...Object.fromEntries(this.above.get(kind)!.map(k => [k, 'id' as const])), ...this.ground.holes,
      ...this.ground.person };
  }
  // What an option's element is, where it declares one by its own id.
  private itself(declares: readonly Written[]): Being | undefined {
    return declares.flatMap(({ says: { is, id } }) => id === '{e}' && (is === 'place' || is === 'person') ? [is] : [])[0];
  }
  // What every element of a kind is.
  private is(kind: string): Being | undefined {
    const all = new Set(this.of(kind).map(o => o.is));
    return all.size === 1 ? [...all][0] : undefined;
  }
  // A section's declarations checked against what the elements are, and a story's staging against its situation.
  private settle(s: Section): void {
    if (s.story) {
      const story = this.stories(s.kind).find(x => x.name === s.name)!;
      for (const d of story.declares) { this.whole(d, s.kind, this.is(s.kind)); }
      this.staged(story);
      return;
    }
    const option = this.of(s.kind).find(x => x.name === s.name)!;
    for (const d of option.declares) { this.whole(d, s.kind, option.is); }
    if (option.storied && !this.stories(s.kind).length) {
      throw this.fault(s.line, `a ${s.kind} is storied, and there is no story of its kind`);
    }
  }
  // A declaration named apart for each element, and its holes each what they say: a person's only for a person, and
  // an element named alone one that declares itself.
  private whole(d: Written, own: string, is?: Being): void {
    const id = d.says.id;
    if (!id.includes('{e}')) { throw this.fault(d.line, `every ${own} would declare ${id}: its name holds {e}`); }
    for (const h of d.holes) {
      const kind = h.name === 'e' ? own : h.name;
      if (h.name in this.ground.person && is !== 'person') {
        throw this.fault(h.line, `{${h.name}} is a person's, and a ${own} is none`);
      }
      if (h.alone && this.options.has(kind) && !(h.name === 'e' ? is : this.is(kind))) {
        throw this.fault(h.line, `{${h.name}} names nothing: not every ${kind} declares itself, a place or a person`);
      }
    }
  }
  // A story is one staging, its situation known, each of the situation's roles bound to an element of the role's type.
  private staged(story: ElementStory): void {
    const [d, more] = story.declares;
    if (d?.says.is !== 'staging' || more) {
      throw this.fault(more?.line ?? d?.line ?? story.line, `a ${story.kind}'s story is one Stage`);
    }
    const known = new Map<string, Being>();
    for (const [hole, kind] of [['e', story.kind], ...this.above.get(story.kind)!.map(k => [k, k])]) {
      const is = this.is(kind!);
      if (is) { known.set(`{${hole}}`, is); }
    }
    const wrong = ElementLowering.wrong(d.says, known);
    if (!wrong) { return; }
    const at = d.lines.find(l => wrong.role && new RegExp(`^\\s*${wrong.role}\\b`).test(l.text))?.line ?? d.line;
    throw this.fault(at, wrong.said);
  }
}

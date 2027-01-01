import { ElementDeclarations, type Being, type ElementOption, type ElementStory, type HoledLine, type Holes, type Root,
  type Stages, type Stands, type Written } from './element-declarations';
import { ElementLowering } from './element-lowering';

// What the land gives a chain: where on it a root may stand (grounds), the holes every element has and those a person
// among them has, and the situations its stories may stage.
// (near: the holes an element has where a town is near enough to know of it: its people, by their ids, and its name;
// beside: those it has by the first town alone, its neighbours there, each a place or a person.)
export interface ElementGround { file: string; grounds: readonly string[]; holes: Holes; person: Holes; near: Holes;
  beside?: Readonly<Record<string, Being>>; stages: Stages }
interface Section { kind: string; name: string; weight?: number; story: boolean; line: number;
  kyr: { line: number; text: string }[]; said: { line: number; word: string; rest: string }[] }

// The chains of generated elements as their author writes them (data/generation/wild/chains.kyrt), read whole into what
// each kind is, may grow, declares and may have for a story, as plain data with typed holes (ElementDeclarations). A
// chain is whatever grows from a root, a kind that says where on the land it stands; its root, its kinds and what the
// ground's own name is called in it are the file's to say, and nothing here knows a lake from a mill. What is wrong is
// said at its own line before a world is drawn: a hole of no such name or out of its place, a kind nothing grows or
// that grows itself, a word of the generator's it does not know, a story that binds a role its situation has not,
// leaves one unbound, or gives one what is not of its type.
export class ElementTemplate {
  private readonly options = new Map<string, ElementOption[]>();
  private readonly told = new Map<string, ElementStory[]>();
  // Of each kind, the holes every element of it has by what it grew from, whichever way it did: the id of each kind
  // above it, and itself, and the name of the ground its root stands on.
  private readonly given = new Map<string, Holes>();
  private constructor(private readonly ground: ElementGround, sections: readonly Section[]) {
    const kinds = sections.filter(s => !s.story);
    for (const s of kinds) {
      this.unique(this.options.get(s.kind) ?? [], s);
      this.options.set(s.kind, [...this.options.get(s.kind) ?? [], this.option(s)]);
    }
    for (const root of this.roots()) { this.reach(root.kind, {}, root.stands.line); }
    for (const s of sections) {
      if (!this.given.has(s.kind)) { throw this.fault(s.line, `nothing grows a ${s.kind}, and it stands nowhere itself`); }
    }
    this.declare(sections);
    for (const s of sections) { this.settle(s); }
  }
  static read(text: string, ground: ElementGround): ElementTemplate {
    return new ElementTemplate(ground, this.sections(text, ground.file));
  }
  // The kinds that stand on the land of themselves, each what a chain grows from, in the order written.
  roots(): Root[] {
    return this.kinds().flatMap(kind => {
      const stands = this.of(kind).find(o => o.stands)?.stands;
      return stands ? [{ kind, stands }] : [];
    });
  }
  kinds(): string[] { return [...this.options.keys()]; }
  of(kind: string): readonly ElementOption[] { return this.options.get(kind) ?? []; }
  stories(kind: string): readonly ElementStory[] { return this.told.get(kind) ?? []; }

  private static sections(text: string, file: string): Section[] {
    const sections: Section[] = [];
    text.split('\n').forEach((written, i) => {
      const line = i + 1, group = /^---/.test(written);
      if (!written.trim() || written.trim().startsWith('//') || !i && written.startsWith('#')) { return; }
      if (group) { sections.push(this.section(written, line, file)); return; }
      if (!sections.length) { throw ElementDeclarations.fault(file, line, 'this is before the first group ("--- <kind>")'); }
      const said = /^>>\s*(\w+)\s*(.*?)\s*$/.exec(written);
      if (said) { sections.at(-1)!.said.push({ line, word: said[1]!, rest: said[2]! }); return; }
      if (written.startsWith('>>')) { throw ElementDeclarations.fault(file, line, 'nothing is said here'); }
      sections.at(-1)!.kyr.push({ line, text: written });
    });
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
    let home: { line: number; name: string; how: string } | undefined;
    for (const { line: at, word, rest } of s.said) {
      const [grown = '', odds] = word === 'spawns' ? rest.split(/\s+/) : ['', rest], said = `${word} ${grown}`.trim();
      if (words.has(said)) { throw this.fault(at, `${said} is said twice`); }
      words.add(said);
      switch (word) {
        case 'spawns': o.spawns.push({ kind: grown, odds: this.odds(at, odds), line: at }); break;
        case 'stands': o.stands = this.stands(at, rest); break;
        case 'home': home = { line: at, name: this.worded(at, word, rest, /^[A-Z][a-z]+( always| only)?$/).split(' ')[0]!,
          how: rest.split(' ')[1] ?? '' }; break;
        case 'storied': o.storied = this.odds(at, odds); break;
        case 'sign': o.sign = this.worded(at, word, rest, /^\w+$/); break;
        case 'afar': case 'glimpsed': o[word] = this.worded(at, word, rest, /^[^{}]+$/); break;
        default: throw this.fault(at, `${word} is nothing an element says: stands, home, spawns, storied, sign, afar `
          + 'or glimpsed');
      }
    }
    if (home && !o.stands) { throw this.fault(home.line, `a ${kind} stands on no ground, to be called ${home.name}`); }
    if (home) { Object.assign(o.stands!, { home: home.name }, home.how ? { always: true } : {}, home.how === 'only' ? { only: true } : {}); }
    return o;
  }
  // Where a root stands, how often of a hundred, and what the name of the ground it stands on is called in its chain.
  private stands(line: number, rest: string): Stands {
    const [on = '', odds, named = ''] = rest.split(/\s+/), { grounds, holes, person } = this.ground;
    if (!grounds.includes(on)) {
      throw this.fault(line, `${on || 'nothing'} is no ground an element stands on: ${grounds.join(', ')}`);
    }
    const of = this.odds(line, odds);
    if (!/^[a-z]+$/.test(named) || named === 'e' || named in holes || named in person) {
      throw this.fault(line, `the ${on}'s name is called ${named || 'nothing'}: say a hole of its own for it, as "${
        `stands ${on} ${of} water`}"`);
    }
    return { on, odds: of, named, line };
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
  // Each kind grown from a root, by every way it is, with the holes it has by all of them.
  private reach(kind: string, above: Holes, line: number): void {
    if (above[kind] === 'id') { throw this.fault(line, `a ${kind} would grow from a ${kind}, without end`); }
    if (!this.options.has(kind)) { throw this.fault(line, `${kind} is no kind of element here`); }
    const [, more] = this.of(kind), stands = this.of(kind).find(o => o.stands)?.stands;
    if (more && stands) {
      throw this.fault(more.line, `a ${kind} stands on the land, and is of one kind: let it grow what differs`);
    }
    if (stands && this.options.has(stands.named)) {
      throw this.fault(stands.line, `{${stands.named}} is the id of a ${stands.named} already: call the name another hole`);
    }
    const way: Holes = { ...above, [kind]: 'id', ...stands ? { [stands.named]: 'text' } : {} }, had = this.given.get(kind);
    this.given.set(kind, had ? Object.fromEntries(Object.entries(had).filter(([h, t]) => way[h] === t)) : way);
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
    const given = Object.entries(this.given.get(kind)!), ids = given.filter(([, t]) => t === 'id');
    return { e: 'id', ...Object.fromEntries([...ids, ...given]), ...this.ground.holes, ...this.ground.person,
      ...this.ground.near, ...this.neighbours };
  }
  private get neighbours(): Holes {
    return Object.fromEntries(Object.keys(this.ground.beside ?? {}).map(h => [h, 'id' as const]));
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
  // A story is one staging, its situation known, each of the situation's roles bound to an element of the role's type;
  // and beside it only what is heard of it. A role given to somebody of the town near by is one it may go without.
  private static readonly heard: readonly string[] = ['fact', 'lead', 'teller', 'word', 'reminder', 'aim'];
  private staged(story: ElementStory): void {
    const [d, more] = story.declares.filter(x => !ElementTemplate.heard.includes(x.says.is));
    if (d?.says.is !== 'staging' || more) {
      throw this.fault(more?.line ?? d?.line ?? story.line, `a ${story.kind}'s story is one Stage`);
    }
    const { situation, roles } = d.says, { near, holes, beside = {} } = this.ground;
    const known = new Map<string, Being>();
    for (const [hole, kind] of [['e', story.kind], ...Object.keys(this.given.get(story.kind)!).map(k => [k, k])]) {
      const is = this.is(kind!);
      if (is) { known.set(`{${hole}}`, is); }
    }
    // The country an element stands in is a place to bind to, as what it grew from is.
    for (const id of Object.keys(holes).filter(h => holes[h] === 'id')) { known.set(`{${id}}`, 'place'); }
    for (const id of Object.keys(near).filter(h => near[h] === 'id')) { known.set(`{${id}}`, 'person'); }
    for (const [id, is] of Object.entries(beside)) { known.set(`{${id}}`, is); }
    const needed = Object.keys(roles).find(r => roles[r]!.replace(/[{}]/g, '') in { ...near, ...beside }
      && !this.ground.stages[situation]?.optional?.includes(r));
    const wrong = ElementLowering.wrong(d.says, known, this.ground.stages) ?? (needed ? { role: needed,
      said: `Stage ${d.says.id} gives ${needed} to somebody of the town, and there may be none near: ${
        situation} has to be able to go without` } : undefined);
    if (!wrong) { return; }
    const at = d.lines.find(l => wrong.role && new RegExp(`^\\s*${wrong.role}\\b`).test(l.text))?.line ?? d.line;
    throw this.fault(at, wrong.said);
  }
}

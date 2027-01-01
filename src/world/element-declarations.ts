// What a generated element says of the world, as plain data: places, ways, sights, people and what they answer, and
// the small story staged on it. Nothing here is of the language or its parser (it imports nothing): the author's Kyr
// is read into these, and these made into a country's module, in one place (ElementLowering), so that what they are
// made into can change and they stay.
// Where a value differs from element to element, a declaration has a typed hole: "{e}_scene" and "the {water}" in its
// strings, { hole: "x" } for a number.
//   id      a name of a thing: alone, or part of a name ({e}, {e}_scene); never in words
//   word    a word of the catalog's (an ancestry), or he or she: alone, or in words
//   number  a whole number: alone, or in words
//   text    words: only in a string
export type HoleType = 'id' | 'word' | 'number' | 'text';
export type Holes = Readonly<Record<string, HoleType>>;
export type Values = Readonly<Record<string, string | number>>;
export type Numeral = number | { hole: string };
// What an element is to what names it.
export type Being = 'place' | 'person';

// A place under the sky, within a stretch of country.
export interface PlaceDeclared { is: 'place'; id: string; name: string; within: string }
// A path between two places, walked in so many minutes.
export interface WayDeclared { is: 'way'; id: string; name: string; between: [string, string]; minutes: Numeral }
// What is seen at a place whenever it is looked at: a fixture of it, or a feature.
export interface SightDeclared { is: 'sight'; id: string; place: string; as: string; text: string }
// Somebody peaceable who lives at a place, and what they carry.
export interface PersonDeclared { is: 'person'; id: string; name: string; at: string; role: string; folk: string;
  background: string; carries?: string[]; pronouns: string; manner: string }
// What somebody is asked, once, and answers: always, or while something is so (when).
export interface AnswerDeclared { is: 'answer'; id: string; of: string; asked: string; says: string; when?: object }
// What can be heard of an element; the place it leads to, on the map of whoever has heard it (id: the fact's own); who
// of a town brings it up, and in what words of theirs ({?who} says them); and what it gives them to do while something
// is so.
export interface FactDeclared { is: 'fact'; id: string; says: string }
export interface LeadDeclared { is: 'lead'; id: string; to: string }
export interface TellerDeclared { is: 'teller'; id: string; by: string }
export interface WordDeclared { is: 'word'; id: string; says: string; teaches: string }
// And in what words they bring it up once more, to a company that put it off.
export interface ReminderDeclared { is: 'reminder'; id: string; says: string; of: string }
export interface AimDeclared { is: 'aim'; id: string; when: object; text: string; toward: string }
// A situation of the library staged at a place, each of its other roles bound to one of the elements; when: what
// brings it into the world, as its reader has it, where it is not there from the start.
export interface StagingDeclared { is: 'staging'; id: string; title: string; situation: string; at: string;
  when?: object; roles: Readonly<Record<string, string>> }
export type ElementDeclaration = PlaceDeclared | WayDeclared | SightDeclared | PersonDeclared | AnswerDeclared
  | FactDeclared | LeadDeclared | TellerDeclared | WordDeclared | ReminderDeclared | AimDeclared | StagingDeclared;

// A line of a template as it is written, where it is in its file, whose it is ("a hut") and the holes it may have.
export interface HoledLine { line: number; text: string; of: string; holes: Holes }
// A hole where a line has it; alone, where it is a whole name and not a part of one.
export interface Hole { name: string; type: HoleType; line: number; alone: boolean }
// A declaration as its author wrote it: the line it begins on, what it says, and its own lines and their holes.
export interface Written { line: number; says: ElementDeclaration; lines: readonly HoledLine[]; holes: readonly Hole[] }

// Where on the land a root stands (a ground of the country's: a lake, a river, a kind of wild country), how often of a
// hundred, and what the ground's name is called in the chain that grows from it; and what such a ground is called after
// the reference game's town, where one of them may stand in the town's own hex (home: Mere, for the Brookland Mere).
// always: one does in every such country, beside the one drawn, and none elsewhere in it.
export interface Stands { on: string; odds: number; named: string; line: number; home?: string; always?: true;
  only?: true }
export interface Root { kind: string; stands: Stands }
// The situations of the library an element's story may stage: each one's roles by their types, and its place's role.
// (optional: the roles it may go without.)
export type Stages = Readonly<Record<string, { at: string; roles: Readonly<Record<string, string>>;
  optional?: readonly string[] }>>;
// What an element may grow: a kind, and how often of a hundred.
export interface Spawn { kind: string; odds: number; line: number }
// One option of a kind of element: how often it is drawn beside the others, what it declares, what it grows, how often
// of a hundred it has a story, where on the land it stands if it grows from nothing, what the map shows it as, what
// of it is seen from afar, and what of it is seen from the edge of the first town's wild, of one in that town's hex.
// is: what it is, where it declares itself.
export interface ElementOption { kind: string; name: string; weight: number; line: number; declares: Written[];
  spawns: Spawn[]; storied: number; stands?: Stands; sign?: string; afar?: string; glimpsed?: string; is?: Being }
// A small story elements of a kind may have: one staging, bound to the element, and what is heard of it.
export interface ElementStory { kind: string; name: string; line: number; declares: Written[] }

export class ElementDeclarations {
  // A declaration with its holes filled for one element.
  static filled(w: Written, values: Values): ElementDeclaration {
    return this.put(w.says, values, new Set(w.holes.map(h => h.name))) as ElementDeclaration;
  }
  // An element's declarations and its story's, as they stand where a town is near enough to know of it, or none is
  // (near: the holes of the town's people): with none, nothing of the story is heard, and nobody of a town is named.
  // Nor is a neighbour by the first town (beside), anywhere else.
  static heard(own: readonly Written[], story: readonly Written[], values: Values,
    { near, beside = [] }: { near: Holes; beside?: readonly string[] }): Written[] {
    const alone = this.ungiven(Object.keys(near), values), gone = new Set([...alone, ...this.ungiven(beside, values)]);
    const told = alone.length ? story.filter(d => d.says.is === 'staging') : story;
    return gone.size ? [...own, ...told].flatMap(d => this.without(d, gone)) : [...own, ...told];
  }
  private static ungiven(holes: readonly string[], values: Values): string[] {
    return holes.filter(h => !(h in values));
  }
  // A declaration without some holes: a staging without the roles given to them, and nothing else that names them.
  private static without(w: Written, gone: ReadonlySet<string>): Written[] {
    if (!w.holes.some(h => gone.has(h.name))) { return [w]; }
    if (w.says.is !== 'staging') { return []; }
    const kept = Object.entries(w.says.roles).filter(([, to]) => !gone.has(to.replace(/[{}]/g, '')));
    const bound = new RegExp(`\\s*\\w+ bound to \\{(${[...gone].join('|')})\\}\\.`, 'g');
    return [{ ...w, says: { ...w.says, roles: Object.fromEntries(kept) }, holes: w.holes.filter(h => !gone.has(h.name)),
      lines: w.lines.map(l => ({ ...l, text: l.text.replace(bound, '') })).filter(l => l.text.trim()) }];
  }
  private static put(v: unknown, values: Values, holes: ReadonlySet<string>): unknown {
    if (typeof v === 'string') {
      return v.includes('{') ? v.replace(/\{(\w+)\}/g, (whole, name: string) =>
        holes.has(name) ? this.value(values, name) : whole) : v;
    }
    if (Array.isArray(v)) { return v.map(x => this.put(x, values, holes)); }
    if (!v || typeof v !== 'object') { return v; }
    if ('hole' in v) { return Number(this.value(values, v.hole as string)); }
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, this.put(x, values, holes)]));
  }
  static value(values: Values, name: string): string {
    const v = values[name];
    if (v === undefined || /[{}\n]/.test(String(v))) { throw new Error(`{${name}} is given ${v ?? 'nothing'}`); }
    return String(v);
  }
  static fault(file: string, line: number, message: string): Error { return new Error(`${file}:${line}: ${message}`); }
}

import { buildSetting, Generator, Template } from 'deem';
import type { DeemFunc, DeemValue } from 'deem';
import { Expressions } from '../rules/expressions';
import { PlaceChecks, type Promised } from './place-checks';
import { PlaceForms, type FormWay, type Going, type PlaceForm } from './place-forms';
import type { GraphWay, PlaceGraph } from './place-graph';
import type { Cell } from './graph-solver';
import { PlaceLaying } from './place-laying';
import { NestedTemplate } from './nested-template';
import { PlaceInheriting, type Tables, type Templates } from './place-inheriting';
import { PlaceTraditions, type TraditionTable } from './place-traditions';
import { PlaceWords } from './place-words';

// A place as it was drawn: the graph of it; where its places stand, floor by floor, unless it is not to be laid, and
// how many cells across and down each room takes that takes more than one; what else its template says, by name; why
// each draw before this one was refused; and whether they all were, and this is the template's plain one.
export interface PlaceDrawn { graph: PlaceGraph; cells: ReadonlyMap<string, Cell>; spans: ReadonlyMap<string, Cell>;
  told: Record<string, DeemValue>; refused: string[]; plain?: true }
// depth: how deep its first floor lies; up: whether what leaves a floor's run is laid above it first, or below.
// counted: only whether it can be drawn is asked, so that a large floor, which always can be laid, is not.
export interface Drawing { given?: Record<string, DeemValue>; depth?: number; up?: boolean; counted?: true }
// goings: how ways go besides PlaceForms' own; laid: false for places that are never given positions; traditions: what
// each people's rooms give and want, for what is built in one.
export interface PlaceMaking { goings?: Record<string, Going>; laid?: boolean; traditions?: TraditionTable }

// Places drawn as shapes by Deem's templates (OR-13782): tables and templates of an author's, in which a template's
// `shape` is a form of the functions PlaceForms gives; and from it the PlaceGraph there is, with nothing beside it.
// What must hold of every draw (PlaceChecks, and that it can be laid) is held here: a draw of which it does not is
// refused, and another made by the same key and how many times. When all are refused a life gets the template's
// `plain`, one shape with no chance in it, proved sound as the templates are read; an author is told why.
export class PlaceTemplates {
  static readonly key = 'shape';
  static readonly plain = 'plain';
  // How many draws are refused before it is the template that is wrong.
  static readonly tries = 24;
  private readonly setting: ReturnType<typeof buildSetting>;
  private readonly plains: ReadonlyMap<string, PlaceForm>;
  private readonly words: Record<string, DeemFunc>;
  constructor(tables: Tables, templates: Templates, private readonly making: PlaceMaking = {}) {
    const wrong = PlaceInheriting.wrong(tables, templates);
    if (wrong.length) { throw new Error(wrong.join('\n')); }
    this.words = { ...PlaceForms.functions, ...new PlaceWords(new PlaceTraditions(making.traditions)).functions };
    this.setting = PlaceTemplates.nested(tables, Object.fromEntries(Object.entries(templates)
      .map(([name, { [PlaceTemplates.plain]: _plain, ...rest }]) => [name, rest])));
    this.plains = new Map(Object.entries(templates).filter(([, props]) => PlaceTemplates.plain in props)
      .map(([name, props]) => [name, this.proved(name, props[PlaceTemplates.plain])]));
  }
  private static nested(tables: Tables, templates: Templates): ReturnType<typeof buildSetting> {
    const setting = buildSetting(tables as Parameters<typeof buildSetting>[0],
      templates as Parameters<typeof buildSetting>[1]);
    return Object.fromEntries(Object.entries(setting).map(([name, made]) =>
      [name, made instanceof Template ? new NestedTemplate(made.type, made.props) : made]));
  }
  // A template's plain shape, worked out once from the forms alone: what is not sound of it is said now, and never when
  // it is wanted.
  private proved(name: string, plain: unknown): PlaceForm {
    const of = `${name}.${PlaceTemplates.plain}`;
    const alone = PlaceTemplates.nested({}, { [name]: { __no_id: true, shape: plain } });
    const { shape } = this.generated(of, name, alone), form = PlaceForms.read(shape, of);
    for (const up of [true, false]) {
      const { wrong } = this.made(of, form, { up });
      if (wrong) { throw new Error(`${of}: ${wrong}`); }
    }
    return form;
  }
  // For a life: never refused, whatever the draws come to.
  draw(key: string, template: string, drawing: Drawing = {}): PlaceDrawn {
    const plain = this.plains.get(template);
    if (!plain) { throw new Error(`${template} has no plain shape, for a life whose every draw of it is refused`); }
    const { drawn, refused, told } = this.tried(key, template, drawing);
    return drawn ?? { ...this.made(key, plain, drawing), told, refused, plain: true };
  }
  // For its author: refused with every reason, where no draw of it will do.
  strict(key: string, template: string, drawing: Drawing = {}): PlaceDrawn {
    const { drawn, refused } = this.tried(key, template, drawing);
    if (drawn) { return drawn; }
    throw new Error(`${template}, drawn by ${key} ${refused.length} times over: ${[...new Set(refused)].join(' | ')}`);
  }
  // As a life has it, where it has a plain shape; else as its author does.
  shown(key: string, template: string, drawing: Drawing = {}): PlaceDrawn {
    return this.plains.has(template) ? this.draw(key, template, drawing) : this.strict(key, template, drawing);
  }
  // A place drawn, if any draw of it will do, and why each before it would not.
  tried(key: string, template: string, drawing: Drawing):
    { drawn?: PlaceDrawn; refused: string[]; told: Record<string, DeemValue> } {
    const refused: string[] = [];
    let told: Record<string, DeemValue> = {};
    while (refused.length < PlaceTemplates.tries) {
      const again = refused.length ? `${key}:again:${refused.length}` : key;
      try {
        const made = this.generated(again, template, this.setting, drawing.given);
        const { [PlaceTemplates.key]: shape, ...rest } = made;
        told = rest;
        const { wrong, ...place } = this.made(again, PlaceForms.read(shape, `${template}.${PlaceTemplates.key}`),
          drawing);
        if (!wrong) { return { drawn: { ...place, told, refused }, refused, told }; }
        refused.push(wrong);
      } catch (e) { refused.push(this.cause(e as Error)); }
    }
    return { refused, told };
  }
  // What went wrong of an expression, without every expression it went out through, each of which Deem has written
  // before it: only the one it went wrong in.
  private cause({ message }: Error): string {
    const lines = message.split('\n'), n = lines.findLastIndex(l => l.startsWith('Error evaluating expression: '));
    if (n < 0) { return message; }
    const said = lines.slice(n + 1).join(' '), odd = /^Unknown function: (\w+)$/.exec(said)?.[1];
    const why = odd ? `There is no word ${odd}: those of a place are ${Object.keys(this.words).join(', ')}` : said;
    return `${why} in ${lines[n]!.replace('Error evaluating expression: ', '')}`;
  }
  // A form as a place, and what is wrong with it.
  private made(key: string, form: PlaceForm, { depth, up, counted }: Drawing):
    Pick<PlaceDrawn, 'graph' | 'cells' | 'spans'> & { wrong?: string } {
    const graph = PlaceLaying.sized(PlaceTemplates.graph(form, { depth, goings: this.making.goings }), key);
    const wrong = PlaceChecks.wrong(graph, PlaceTemplates.promised(form));
    const unlaid = { graph, cells: new Map<string, Cell>(), spans: new Map<string, Cell>() };
    if (wrong.length) { return { ...unlaid, wrong: wrong.join('; ') }; }
    if (this.making.laid === false) { return unlaid; }
    try { return { graph, ...PlaceLaying.laid(graph, up, counted) }; } catch (e) {
      return { ...unlaid, wrong: (e as Error).message };
    }
  }
  // Drawn by the key's own stream, with the forms beside the rules' functions (the rules import nothing above them, and
  // cannot give them: OR-7212). Deem says each expression that failed as it goes out through it; it is said once, by
  // what is thrown.
  private generated(key: string, template: string, setting: ReturnType<typeof buildSetting>,
    given?: Record<string, DeemValue>): Record<string, DeemValue> {
    const { error, warn } = console;
    const runtime = Template.bootstrapDeem({ seed: Expressions.seed(key) }, setting);
    Object.assign(runtime.stdlib, Expressions.stdlib, this.words);
    NestedTemplate.begin();
    console.error = console.warn = PlaceTemplates.quiet;
    try {
      const made = Generator.gen(template, { ...given, __setting: setting, __deemRuntime: runtime });
      if (Array.isArray(made)) { throw new Error(`${template} draws a list`); }
      return made;
    } finally { Object.assign(console, { error, warn }); }
  }
  private static quiet(): void { /* said by what is thrown */ }
  // A form as the graph there is: its places by where they stand, their depth from the first floor's; its ways in the
  // order they are walked, the short way through before what is off it.
  static graph(form: PlaceForm, { depth = 0, goings }: Pick<Drawing, 'depth'> & PlaceMaking = {}): PlaceGraph {
    const all = { ...PlaceForms.goings, ...goings };
    const places = form.places.map(({ ports: _ports, ...p }) => ({ ...p, id: PlaceForms.id(p.id, form.name),
      depth: p.depth + depth, part: p.id || form.name,
      ...p.realms ? { realms: p.realms.map(r => ({ ...r, id: PlaceForms.id(r.id, form.name) })) } : {} }));
    const lost = new Map(form.places.filter(p => p.now === 'lost').map(p => [p.id, p.since?.at(-1)]));
    const ways = [...form.run, ...form.off].map(w => this.way(form, this.stopped(w, lost), all));
    const twice = ways.find((w, i) => ways.findIndex(x => x.id === w.id) < i);
    if (twice) { throw new Error(`Two ways from ${twice.a} to ${twice.b}`); }
    return { entry: form.name, places, ways };
  }
  // A way to a lost room is to be made, whatever shut it before; and is as it was once that is dug out.
  private static stopped(way: FormWay, lost: ReadonlyMap<string, string | undefined>): FormWay {
    const of = [way.a, way.b].find(id => lost.has(id));
    if (of === undefined) { return way; }
    const { a, b, goes } = way, past = lost.get(of);
    return { a, b, goes, opens: 'made', ...past ? { past } : {} };
  }
  private static way(form: PlaceForm, way: FormWay, all: Record<string, Going>): GraphWay {
    const going = all[way.goes], [a, b] = [way.a, way.b].map(id => PlaceForms.id(id, form.name)) as [string, string];
    const { opens, key, past } = way;
    if (!going) { throw new Error(`No way goes "${way.goes}" (${a} to ${b}): ${Object.keys(all).join(', ')}`); }
    return { id: `${a}__${b}`, a, b, ...going, ...opens ? { opens } : {},
      ...way.back && !going.oneWay ? { opens: 'made' as const, openedAt: a } : {},
      ...key && key !== PlaceForms.outside ? { key: this.nearest(form, key, way.a) } : {}, ...past ? { past } : {} };
  }
  // Of the places of a role, the nearest by where they stand: of those in one part of the whole with the door, as small
  // a part as may be, the first. The role itself, which is no place, where there is none.
  private static nearest(form: PlaceForm, role: string, door: string): string {
    const near = form.places.filter(p => p.role === role).map(p => ({ id: p.id, shared: this.shared(p.id, door) }))
      .sort((a, b) => b.shared - a.shared)[0];
    return near ? PlaceForms.id(near.id, form.name) : role;
  }
  private static shared(id: string, other: string): number {
    const [a, b] = [id.split('.'), other.split('.')], n = a.findIndex((part, i) => part !== b[i]);
    return n < 0 ? a.length : n;
  }
  // What its author says of it, by the ids of the whole, and what each part it is said of goes on to: never what it
  // goes back to.
  static promised(form: PlaceForm): Promised[] {
    const ways = [...form.run, ...form.off].filter(w => !w.back);
    return form.vows.map(v => ({ ...v, out: PlaceForms.id(v.out, form.name),
      places: v.places.map(id => PlaceForms.id(id, form.name)),
      beyond: ways.filter(w => w.a === v.out && !v.places.includes(w.b)).map(w => PlaceForms.id(w.b, form.name)) }));
  }
}

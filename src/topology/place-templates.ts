import { buildSetting, Generator, Template } from 'deem';
import type { DeemValue } from 'deem';
import { Expressions } from '../rules/expressions';
import { PlaceChecks, type Promised } from './place-checks';
import { PlaceForms, type FormWay, type Going, type PlaceForm } from './place-forms';
import type { GraphWay, PlaceGraph } from './place-graph';
import { NestedTemplate } from './nested-template';
import { PlaceInheriting, type Tables, type Templates } from './place-inheriting';

// A place as it was drawn: the graph of it; whatever else its template says, by name; and why each draw before this one
// was refused.
export interface PlaceDrawn { graph: PlaceGraph; told: Record<string, DeemValue>; refused: string[] }
// depth: how deep its first floor lies; goings: how ways go besides PlaceForms' own.
export interface Drawing { given?: Record<string, DeemValue>; depth?: number; goings?: Record<string, Going> }

// Places drawn as shapes by Deem's templates (OR-13782): tables and templates of an author's, in which a template's
// `shape` is a form of the functions PlaceForms gives; and from it the PlaceGraph there is, with nothing beside it.
// What must hold of every draw (PlaceChecks) is held here: a draw of which it does not is refused, and another made by
// the same key and how many times; and a template no draw of which will do is refused itself, in words.
export class PlaceTemplates {
  static readonly key = 'shape';
  // How many draws are refused before it is the template that is wrong.
  static readonly tries = 24;
  private readonly setting: ReturnType<typeof buildSetting>;
  constructor(tables: Tables, templates: Templates) {
    const wrong = PlaceInheriting.wrong(tables, templates);
    if (wrong.length) { throw new Error(wrong.join('\n')); }
    const setting = buildSetting(tables as Parameters<typeof buildSetting>[0],
      templates as Parameters<typeof buildSetting>[1]);
    this.setting = Object.fromEntries(Object.entries(setting).map(([name, made]) =>
      [name, made instanceof Template ? new NestedTemplate(made.type, made.props) : made]));
  }
  draw(key: string, template: string, drawing: Drawing = {}): PlaceDrawn {
    const refused: string[] = [];
    while (refused.length < PlaceTemplates.tries) {
      const again = refused.length ? `${key}:again:${refused.length}` : key;
      const { [PlaceTemplates.key]: shape, ...told } = this.generated(again, template, drawing.given);
      const form = PlaceForms.read(shape, `${template}.${PlaceTemplates.key}`);
      const graph = PlaceTemplates.graph(form, drawing);
      const wrong = PlaceChecks.wrong(graph, PlaceTemplates.promised(form));
      if (!wrong.length) { return { graph, told, refused }; }
      refused.push(wrong.join('; '));
    }
    throw new Error(`${template}, drawn by ${key} ${refused.length} times over: ${[...new Set(refused)].join(' | ')}`);
  }
  // Drawn by the key's own stream, with the forms beside the rules' functions (the rules import nothing above them, and
  // cannot give them: OR-7212). Deem says each expression that failed as it goes out through it; it is said once, by
  // what is thrown.
  private generated(key: string, template: string, given?: Record<string, DeemValue>): Record<string, DeemValue> {
    const { error } = console, { setting } = this;
    const runtime = Template.bootstrapDeem({ seed: Expressions.seed(key) }, setting);
    Object.assign(runtime.stdlib, Expressions.stdlib, PlaceForms.functions);
    NestedTemplate.begin();
    console.error = PlaceTemplates.quiet;
    try {
      const made = Generator.gen(template, { ...given, __setting: setting, __deemRuntime: runtime });
      if (Array.isArray(made)) { throw new Error(`${template} draws a list`); }
      return made;
    } finally { console.error = error; }
  }
  private static quiet(): void { /* said by what is thrown */ }
  // A form as the graph there is: its places by where they stand, their depth from the first floor's; its ways in the
  // order they are walked, the short way through before what is off it.
  static graph(form: PlaceForm, { depth = 0, goings }: Drawing = {}): PlaceGraph {
    const all = { ...PlaceForms.goings, ...goings };
    const places = form.places.map(p => ({ id: p.id || form.name, depth: p.depth + depth, role: p.role }));
    const ways = [...form.run, ...form.off].map(w => this.way(form.name, places, w, all));
    const twice = ways.find((w, i) => ways.findIndex(x => x.id === w.id) < i);
    if (twice) { throw new Error(`Two ways from ${twice.a} to ${twice.b}`); }
    return { entry: form.name, places, ways };
  }
  private static way(entry: string, places: PlaceGraph['places'], way: FormWay, all: Record<string, Going>): GraphWay {
    const going = all[way.goes], a = way.a || entry, b = way.b || entry, { opens, key } = way;
    if (!going) { throw new Error(`No way goes "${way.goes}" (${a} to ${b}): ${Object.keys(all).join(', ')}`); }
    return { id: `${a}__${b}`, a, b, ...going, ...opens ? { opens } : {},
      ...way.back && !going.oneWay ? { opens: 'made' as const, openedAt: a } : {},
      ...key && key !== PlaceForms.outside ? { key: this.nearest(places, key, a) } : {} };
  }
  // Of the places of a role, the nearest by where they stand: of those in one part of the whole with the door, as small
  // a part as may be, the first. The role itself, which is no place, where there is none.
  private static nearest(places: PlaceGraph['places'], role: string, door: string): string {
    const near = places.filter(p => p.role === role).map(p => ({ id: p.id, shared: this.shared(p.id, door) }));
    return near.sort((a, b) => b.shared - a.shared)[0]?.id ?? role;
  }
  private static shared(id: string, other: string): number {
    const [a, b] = [id.split('.'), other.split('.')], n = a.findIndex((part, i) => part !== b[i]);
    return n < 0 ? a.length : n;
  }
  // What its author says of it, by the ids of the whole, and what each part it is said of goes on to: never what it
  // goes back to.
  static promised(form: PlaceForm): Promised[] {
    const ways = [...form.run, ...form.off].filter(w => !w.back);
    return form.vows.map(v => ({ ...v, out: v.out || form.name, places: v.places.map(id => id || form.name),
      beyond: ways.filter(w => w.a === v.out && !v.places.includes(w.b)).map(w => w.b || form.name) }));
  }
}

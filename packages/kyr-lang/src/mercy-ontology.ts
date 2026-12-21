import * as ohm from 'ohm-js';
import mercy from './Mercy.recipe.json';

// An ontology as Mercy reads it (OR-2461;
// packages/kyr-lang/doc/design/direction-2026-11-29-mercy.md (archived: docs-prune-2026-12-28)): a setting's
// forms of declaration, each with typed fields, and the instances a text writes of them, checked against their forms at
// their lines. The language knows only the meta-model (a form, its fields, their types: a string, an integer, or an
// instance of another form); every word of the setting is the ontology's. Its first reader is the Atlas (a setting's
// data/rules/atlas.mercy), which the player's Emphasis draws by (test/small/mercy-ontology).
export interface MercyField { name: string; type: string; optional: boolean }
export interface MercyForm { name: string; fields: MercyField[]; named: boolean; ordered: boolean }
export type MercyValue = string | number;
export interface MercyInstance {
  form: string; id: string; name?: string; fields: Record<string, MercyValue>; line: number;
}
export interface MercyOntology {
  id: string; name: string; forms: Record<string, MercyForm>;
  // Each form's instances, in the order they are written.
  instances: Record<string, MercyInstance[]>;
}
type Node = ohm.Node;
// A field as written: its name, its value, its line, and whether it was words (a string) rather than a name.
type RawField = [name: string, value: MercyValue, line: number, words: boolean];
interface Raw { form: string; id: string; name?: string; fields: RawField[]; line: number }
export class MercyOntologies {
  private static made?: { grammar: ohm.Grammar; semantics: ohm.Semantics };
  private static get mercy() {
    if (this.made) { return this.made; }
    const grammar = (ohm as unknown as { makeRecipe(recipe: unknown): ohm.Grammar }).makeRecipe(mercy);
    const semantics = grammar.createSemantics().addOperation<unknown>('value', {
      OntologyText: MercyOntologies.text, Ontology: MercyOntologies.ontology, OntologyForms: MercyOntologies.forms,
      Form: MercyOntologies.form, FormFields: MercyOntologies.fieldList, FormField: MercyOntologies.field,
      Instance: MercyOntologies.instance, InstanceField: MercyOntologies.given });
    return this.made = { grammar, semantics };
  }
  private static text(this: void, ontology: Node, instances: Node) {
    return { ontology: MercyOntologies.value(ontology), raw: instances.children.map(MercyOntologies.value) };
  }
  private static ontology(this: void, _word: Node, id: Node, name: Node, forms: Node) {
    return { id: id.sourceString, name: JSON.parse(name.sourceString) as string, forms: MercyOntologies.value(forms) };
  }
  private static forms(this: void, _open: Node, forms: Node, _close: Node) {
    return forms.children.map(MercyOntologies.value);
  }
  private static form(this: void, _word: Node, name: Node, fields: Node, tail: Node): MercyForm {
    const [named, ordered] = tail.children.slice(0, 2).map(n => n.numChildren > 0);
    return { name: name.sourceString, fields: MercyOntologies.value(fields) as MercyField[], named: !!named,
      ordered: !!ordered };
  }
  private static fieldList(this: void, _open: Node, fields: Node, _close: Node) {
    return fields.asIteration().children.map(MercyOntologies.value);
  }
  private static field(this: void, name: Node, _colon: Node, type: Node, optional: Node): MercyField {
    return { name: name.sourceString, type: type.sourceString, optional: optional.numChildren > 0 };
  }
  private static instance(this: void, head: Node, fields: Node, _dot: Node): Raw {
    const [form, id, name] = head.children as [Node, Node, Node];
    return { form: form.sourceString, id: id.sourceString,
      ...name.numChildren ? { name: JSON.parse(name.sourceString) as string } : {},
      fields: fields.children.map(MercyOntologies.value) as RawField[], line: MercyOntologies.line(form) };
  }
  private static given(this: void, name: Node, value: Node): RawField {
    return [name.sourceString, MercyOntologies.literal(value), MercyOntologies.line(name),
      value.sourceString.startsWith('"')];
  }
  private static value(n: Node): unknown { return (n as Node & { value(): unknown }).value(); }
  private static line(n: Node): number {
    return (n.source as unknown as { getLineAndColumn(): { lineNum: number } }).getLineAndColumn().lineNum;
  }
  private static literal(n: Node): MercyValue {
    const text = n.sourceString;
    return text.startsWith('"') ? JSON.parse(text) as string : /^\d+$/.test(text) ? Number(text) : text;
  }
  // The ontology a text declares and the instances it writes, each checked against its form; or why it is not one,
  // at its line.
  static read(text: string): MercyOntology {
    const { grammar, semantics } = this.mercy, match = grammar.match(text, 'OntologyText');
    if (match.failed()) { throw new Error(`Not a Mercy ontology: ${match.shortMessage}`); }
    const read = (semantics(match) as unknown as { value(): { ontology: Omit<MercyOntology, 'forms' | 'instances'>
      & { forms: MercyForm[] }; raw: Raw[] } }).value();
    const forms = Object.fromEntries(read.ontology.forms.map(f => [f.name, f]));
    const instances: Record<string, MercyInstance[]> = Object.fromEntries(Object.keys(forms).map(f => [f, []]));
    for (const f of Object.values(forms)) { this.typed(forms, f); }
    const ids = new Set<string>();
    for (const raw of read.raw) { this.written({ forms, instances, ids, ontology: read.ontology.id }, raw); }
    for (const list of Object.values(instances)) { list.forEach(i => this.references(forms, ids, i)); }
    return { id: read.ontology.id, name: read.ontology.name, forms, instances };
  }
  // A field is typed by a word of the language or by a form of the ontology.
  private static typed(forms: Record<string, MercyForm>, form: MercyForm) {
    const unknown = form.fields.find(f => f.type !== 'integer' && f.type !== 'string' && !forms[f.type]);
    if (unknown) { throw new Error(`${form.name}'s ${unknown.name}: no type ${unknown.type}`); }
  }
  // An instance, checked against its form and kept with the form's others.
  private static written({ forms, instances, ids, ontology }: { forms: Record<string, MercyForm>;
    instances: Record<string, MercyInstance[]>; ids: Set<string>; ontology: string }, raw: Raw) {
    const form = forms[raw.form], at = `line ${raw.line}: ${raw.form} ${raw.id}`;
    if (!form) { throw new Error(`${at}: no form ${raw.form} in the ontology ${ontology}`); }
    if (ids.has(`${raw.form}:${raw.id}`)) { throw new Error(`${at}: written twice`); }
    if (form.named && raw.name === undefined) { throw new Error(`${at}: each ${raw.form} has its name, in words`); }
    ids.add(`${raw.form}:${raw.id}`);
    instances[raw.form]!.push({ form: raw.form, id: raw.id, ...raw.name === undefined ? {} : { name: raw.name },
      fields: this.fields(form, raw, at), line: raw.line });
  }
  private static readonly said: Record<string, string> = { integer: 'a figure', string: 'words, in quotes',
    name: 'a name' };
  private static fields(form: MercyForm, raw: Raw, at: string): Record<string, MercyValue> {
    const out: Record<string, MercyValue> = {};
    for (const [name, value, line, words] of raw.fields) {
      const field = form.fields.find(f => f.name === name);
      if (!field) { throw new Error(`line ${line}: ${raw.form} has no field ${name}`); }
      if (name in out) { throw new Error(`line ${line}: ${name} given twice`); }
      const is = typeof value === 'number' ? 'integer' : words ? 'string' : 'name';
      const wants = field.type === 'integer' || field.type === 'string' ? field.type : 'name';
      if (is !== wants) { throw new Error(`line ${line}: ${raw.form}'s ${name} is ${MercyOntologies.said[wants]}`); }
      out[name] = value;
    }
    const missing = form.fields.filter(f => !f.optional && !(f.name in out)).map(f => f.name);
    if (missing.length) { throw new Error(`${at}: wants ${missing.join(', ')}`); }
    return out;
  }
  // A field typed by a form names one of its instances.
  private static references(forms: Record<string, MercyForm>, ids: Set<string>, i: MercyInstance) {
    for (const field of forms[i.form]!.fields.filter(f => forms[f.type] && f.name in i.fields)) {
      const to = i.fields[field.name]!;
      if (typeof to !== 'string' || !ids.has(`${field.type}:${to}`)) {
        throw new Error(`line ${i.line}: ${i.form} ${i.id}'s ${field.name} names no ${field.type} (${String(to)})`);
      }
    }
  }
}

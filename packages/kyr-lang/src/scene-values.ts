import type { Change, Operator, Predicate, Value } from './module';
import { ModuleParser } from './module-parser';
import { ModuleSource, type Provenance } from './module-source';
import { ModuleWriter } from './module-writer';
import { TemplatedPredicates } from './templated-predicates';
import { DeclaredLines } from './declared-lines';
import { PersonParser } from './person-parser';
import { Guards } from './guards';

// The scene lowering's head declarations handed to the compiler as values (OR-8360, its first cut; the census of
// generated Kyr, doc/architecture/mission-22/beta/generated-kyr-census.md): a difficulty, its easing, a counter, a
// claim and a fact, a flag the glossary declares, the open and done flags a page's links make. Each is the parser's
// own field for the line it stands for (ModuleSource.field, .initially), declared where its line is (DeclaredLines),
// never written as Kyr to be parsed back. Its Kyr is written beside it only for inspection (`kyrie scene lower`) and
// for the differential harness (ModuleSource.asText), from the value: the twins of ModuleSource's own, never parsed in
// play.
export class SceneValues {
  private static readonly by: Provenance = { generator: 'scene', construct: 'head' };
  private static of(construct: string): Provenance { return { ...this.by, construct }; }
  static entity(id: string, type: string, name: string): string {
    const value = { id, type, name };
    return ModuleSource.field({ field: 'entity', value }, `Entity ${id}: ${type} ${JSON.stringify(name)}.`,
      this.of('Entity'));
  }
  static relation(name: string, types: string[], own = false): string {
    const value = { name, types, exclusive: false, ...own ? { private: true } : {} };
    return ModuleSource.field({ field: 'relation', value },
      `Relation ${name}(${types.join(', ')})${own ? ' private' : ''}.`, this.of('Relation'));
  }
  static measure(name: string, types: string[]): string {
    const value = { name, types, exclusive: false };
    return ModuleSource.field({ field: 'measure', value }, `Measure ${name}(${types.join(', ')}).`,
      this.of('Measure'));
  }
  // `Initially …`: the change as the parser makes it.
  static initially(change: Change): string {
    return ModuleSource.initially(change, `Initially ${ModuleWriter.change(change)}`, this.of('Initially'));
  }
  static set(name: string, args: string[], n: number): Change {
    return { kind: 'set', call: ModuleWriter.call(name, ...args), value: ModuleWriter.number(n) };
  }
  static assert(name: string, ...args: string[]): Change {
    return { kind: 'assert', call: ModuleWriter.call(name, ...args) };
  }
  // What is told where it holds (Observe): the parser's own field for its line, its condition the author's words as
  // the dialect said them in Kyr (read as a predicate is where it is written). Its spans are its twin's: a fault in its
  // condition is placed by its Kyr read again (SceneMap.placing, OR-8391).
  static observe(o: { id: string; place: string; when: string; text: string; aspect?: string; sense?: string;
    teaches?: string }): string {
    const kyr = `Observe ${o.id} at ${o.place}${o.aspect ? ` as ${o.aspect}` : ''}${o.sense ? ` by ${o.sense}` : ''}`
      + ` when ${o.when} ${JSON.stringify(o.text)}${o.teaches ? ` teaches ${o.teaches}` : ''}.`;
    // A slot the world fills before it is compiled (`{held_lying}`) is no condition yet: its line stays its Kyr.
    if (/\{\w+\}/.test(o.when)) { return kyr; }
    const value = { id: o.id, place: o.place, when: this.condition(o.when), text: o.text,
      ...o.aspect ? { aspect: o.aspect } : {}, ...o.sense ? { sense: o.sense } : {},
      ...o.teaches ? { teaches: o.teaches } : {} };
    return ModuleSource.field({ field: 'observation', value }, kyr, this.of('Observe'));
  }
  // A beat a page plays itself (SceneOptions' beat): an Event where words are told, said by whoever speaks, else a
  // Rule of the world's; each the parser's own field for its line (its Kyr given whole, kyr, as its twin's words).
  // then: what it does as Kyr, its twin's words; effects, the same as values, where all of it is (else its Kyr).
  static beat(b: { id: string; when: string; then: string; effects?: Change[]; at?: string; text?: string; by?: string;
    teaches?: string }): string {
    const kyr = b.text !== undefined ? `Event ${b.id}${b.at ? ` at ${b.at}` : ''} when ${b.when} `
      + `${JSON.stringify(b.text)}${b.by ? ` said by ${b.by}` : ''}${b.teaches ? ` teaches ${b.teaches}` : ''} then { ${b.then} }`
      : `Rule ${b.id} when ${b.when} { ${b.then} }`;
    if (!b.effects || /\{\w+\}/.test(b.when)) { return kyr; }
    const when = this.condition(b.when);
    if (b.text === undefined) {
      return ModuleSource.field({ field: 'rule', value: { id: b.id, when, effects: b.effects } }, kyr,
        this.of('Rule'));
    }
    const value = { id: b.id, ...b.by ? { by: b.by } : {}, ...b.at ? { anchor: { kind: 'at', id: b.at } } : {}, when,
      text: b.text, ...b.teaches ? { teaches: b.teaches } : {}, effects: b.effects };
    return ModuleSource.field({ field: 'event', value }, kyr, this.of('Event'));
  }
  // A talk's row (Topic): put to whom it is with, where they can be talked to (TemplatedPredicates.topic, as a
  // generator's topic is: ModuleSource.topic), its words said, what discussing it does; put once, its latch declared
  // as the parser's own field. Its Kyr, written here from the same, is its twin's words; a row that puts a check
  // (resolve: the dialect's own part) or does what is not all values (success: none) is its Kyr.
  static topic(t: { id: string; with: string; label: string; when: string; says: string; discuss: string[];
    success?: Change[]; resolve?: string[]; once?: boolean; only?: boolean; otherwise?: string }): string {
    const kyr = [`Topic ${t.id} with ${t.with} ${JSON.stringify(t.label)} when ${t.when}${t.once ? ' once' : ''}`
      + `${t.only ? ' only' : ''} {`, ...(t.resolve ?? []).map(r => `  ${r}`), `  Says ${JSON.stringify(t.says)}.`,
    ...t.otherwise ? [`  Otherwise ${JSON.stringify(t.otherwise)}.`] : [],
    ...t.discuss.length ? [`  On discuss { ${t.discuss.join(' ')} }`] : [], '}'].join('\n');
    if (!t.success || t.resolve?.length || /\{\w+\}/.test(t.when)) { return kyr; }
    const value = { id: t.id, name: t.label, description: '', speaker: t.with, topic: true, report: t.says,
      ...t.once ? { once: true } : {}, ...t.only ? { only: true } : {},
      ...t.otherwise ? { otherwise: t.otherwise } : {}, parameters: [{ name: 'actor', type: 'group' }, { name: 'site', type: 'place' }],
      requires: { kind: 'and', left: TemplatedPredicates.topic(t.with, false, ModuleParser.predicate),
        right: this.condition(t.when) },
      // What is learnt by asking is told by whom it was asked of (PersonParser.told), its guards read, as the parser
      // lowers a Topic's discussing (ModuleParser.Topic).
      success: PersonParser.told(Guards.read(`Topic ${t.id}`, t.success, new Set(['actor', 'site'])), t.with),
      failure: [], cost: 1, time: 0 } as unknown as Operator & { once: true };
    return DeclaredLines.padded(ModuleSource.value({ ...t.once ? { field: { field: 'action' as const, value } }
      : { action: value }, kyr, provenance: this.of('Topic') }), kyr);
  }
  // A change as Kyr, for a twin's words (ModuleWriter.change).
  static said(change: Change): string { return ModuleWriter.change(change); }
  // A rule of the world's: when its condition holds, its changes made.
  static rule(id: string, when: Predicate, effects: Change[]): string {
    const value = { id, when, effects };
    return ModuleSource.field({ field: 'rule', value },
      `Rule ${id} when ${ModuleWriter.predicate(when)} { ${effects.map(e => ModuleWriter.change(e)).join(' ')} }`,
      this.of('Rule'));
  }
  // A fact asserted or retracted as the dialect writes one (`Assert unlit(pit).`, a glossary's phrase made so, a link's
  // page opened), as the parser makes it; none where it is anything else.
  static fact(statement: string): Change | undefined {
    const m = /^(Assert|Retract) (\w+)\(([\w, ]*)\)\.$/.exec(statement.trim());
    if (!m) { return undefined; }
    const args = m[3]!.split(',').map(a => a.trim()).filter(Boolean);
    return { kind: m[1] === 'Assert' ? 'assert' : 'retract', call: ModuleWriter.call(m[2]!, ...args) };
  }
  // An author's condition, as the parser reads a predicate where it is written (the glossary's words already said as
  // its conditions: SceneGlossary).
  static condition(text: string): Predicate { return ModuleParser.predicate(text); }
  static above(name: string, args: string[], n: number): Predicate {
    return { kind: 'compare', left: ModuleWriter.call(name, ...args), right: ModuleWriter.number(n), operator: '>' };
  }
  static both(left: Predicate, right: Predicate): Predicate { return { kind: 'and', left, right }; }
  static number(n: number): Value { return ModuleWriter.number(n); }
}

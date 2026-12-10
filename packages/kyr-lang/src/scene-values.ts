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
  // A choice of a page's (SceneOptions' act): the parser's own Action, its parts assigned in the order its Kyr writes
  // them, as ModuleParser.Action assigns them (OR-8394); its Kyr, written here from the same, is its twin's words. Its
  // Kyr alone where any of it is not values: a part the dialect's phrases give (parts), a time in hours, or what it
  // does (values: none).
  static action(a: { id: string; label: string; once: boolean; requires: string; parts: string[]; success: string[];
    failure: string[]; speaker?: string; about?: string; press?: string; time?: string; resolve?: string;
    result?: string; otherwise?: string; values?: { success: Change[]; failure: Change[] };
    // A predicament's choice (ScenePages' situation, OR-8395): at the place it stands, and what it does said always.
    site?: boolean }): string {
    const kyr = [`Action ${a.id}(actor: group${a.site ? ', site: place' : ''}) ${JSON.stringify(a.label)}`
      + `${a.once ? ' once' : ''} {`,
    ...a.speaker ? [`  Speaker ${a.speaker}.`] : [], ...a.about ? [`  Description ${JSON.stringify(a.about)}.`] : [],
    ...a.press ? [`  ${a.press}`] : [], `  Requires ${a.requires}.`, ...a.time ? [`  ${a.time}`] : [],
    ...a.resolve ? [`  ${a.resolve}`] : [], ...a.parts.map(x => `  ${x}`),
    ...a.success.length || a.site ? [`  On success { ${a.success.join(' ')} }`] : [],
    ...a.failure.length ? [`  On failure { ${a.failure.join(' ')} }`] : [],
    ...a.result ? [`  Result ${JSON.stringify(a.result)}.`] : [],
    ...a.otherwise ? [`  Otherwise ${JSON.stringify(a.otherwise)}.`] : [], '}'].join('\n');
    const parts = [...a.time ? [a.time] : [], ...a.resolve ? [a.resolve] : [], ...a.parts].map(p => this.part(p));
    const press = a.press ? /^Press (long|hold)\.$/.exec(a.press)?.[1] : undefined;
    const fields = parts.map(p => p?.[0]);
    if (!a.values || parts.some(p => !p) || new Set(fields).size !== fields.length || /\{\w+\}/.test(a.requires)
      || (a.press && !press)) { return kyr; }
    const action: Record<string, unknown> = { id: a.id, name: a.label, description: '', requires: { kind: 'boolean',
      value: true }, success: [], failure: [], cost: 1, time: 1 };
    action.parameters = [{ name: 'actor', type: 'group' }, ...a.site ? [{ name: 'site', type: 'place' }] : []];
    if (a.speaker) { action.speaker = a.speaker; }
    if (a.about) { action.description = a.about; }
    if (press) { action.press = press; }
    action.requires = this.condition(a.requires);
    for (const [field, value] of parts as [string, unknown][]) { action[field] = value; }
    const bound = new Set(['actor', ...a.site ? ['site'] : []]);
    if (a.values.success.length || a.site) { action.success = Guards.read(`Action ${a.id}`, a.values.success, bound); }
    if (a.values.failure.length) { action.failure = Guards.read(`Action ${a.id}`, a.values.failure, bound); }
    if (a.result) { action.report = a.result; }
    if (a.otherwise) { action.otherwise = a.otherwise; }
    if (a.once) { action.done = true; }
    return DeclaredLines.padded(ModuleSource.value({ field: { field: 'action', value: action as unknown as Operator & {
      once: true } }, kyr, provenance: this.of('Action') }), kyr);
  }
  // A part of an act as the parser's field for its line: its minutes (`Time 10 minutes.`), or a call it resolves
  // (`Resolve check(actor, woodcraft, dc_draught).`, a phrase's `Resolve enlist(wenna, actor).`), the call as its line
  // reads it: a call the dialect writes, not a name the engine reads (test/engine-names). None for any other.
  private static part(text: string): [string, unknown] | undefined {
    const minutes = /^Time (\d+) minutes?\.$/.exec(text)?.[1], hours = /^Time (\d+) hours?\.$/.exec(text)?.[1];
    if (minutes) { return ['minutes', Number(minutes)]; }
    // An hour is six watches, as the parser counts one (`Time 1 hour.`: LATER. in a predicament).
    if (hours) { return ['time', Number(hours) * 6]; }
    const resolve = /^Resolve (\w+)\(([\w, ]*)\)\.$/.exec(text);
    return resolve ? ['resolve', { kind: 'call', name: resolve[1]!, args: resolve[2]!.split(',').map(x => x.trim())
      .filter(Boolean) }] : undefined;
  }
  // A rule a page tells by (an EVENT page, a talk's opening: OR-8396), the parser's own field: heard at its place or
  // within its region, once, what it says, what it does. Its Kyr, written here from the same, is its twin's words;
  // one that does what is not all values (effects: none) is its Kyr.
  static told(r: { id: string; when: string; once: boolean; discuss: string[]; heard?: string; say?: string;
    effects?: Change[] }): string {
    const kyr = `Rule ${r.id}${r.heard ? ` ${r.heard}` : ''} when ${r.when}${r.once ? ' once' : ''}`
      + `${r.say !== undefined ? ` says ${JSON.stringify(r.say)}` : ''} { ${r.discuss.join(' ')} }`;
    const heard = r.heard ? /^heard (at|within) (\w+)$/.exec(r.heard) : undefined;
    if (!r.effects || (r.heard && !heard) || /\{\w+\}/.test(r.when)) { return kyr; }
    const value = { id: r.id, when: this.condition(r.when), effects: Guards.read(`Rule ${r.id}`, r.effects),
      ...heard ? { place: heard[2]!, anchor: heard[1]!, heard: true } : {},
      ...r.say !== undefined ? { say: r.say } : {},
      ...r.once ? { once: true } : {} };
    return ModuleSource.field({ field: 'rule', value }, kyr, this.of('Rule'));
  }
  // A place of the script's sets (## Places), the parser's own field for its line (OR-8395).
  static place(id: string, name: string): string {
    return ModuleSource.field({ field: 'place', value: { id, name, type: 'place', space: { kind: 'room' } } },
      `Place ${id} ${JSON.stringify(name)} is room.`, this.of('Place'));
  }
  // A thing of the script's sets (## Things): its states, the parser's own field; one that changes from state to state
  // (its changes, the dialect's `* … [taut to cut]`) is its Kyr, its parts written as they are.
  static thing(t: { id: string; name: string; at: string; states: { id: string; text: string }[]; parts: string[] })
    : string {
    const kyr = [`Thing ${t.id} ${JSON.stringify(t.name)} at ${t.at} {`, ...t.states.map(st =>
      `  State ${st.id} ${JSON.stringify(st.text)}.`), ...t.parts.map(p => `  ${p}`), '}'].join('\n');
    if (t.parts.length) { return kyr; }
    const value = { id: t.id, name: t.name, type: 'thing', site: { anchor: 'at', id: t.at },
      states: t.states.map(st => ({ id: st.id, flags: [], text: st.text })), changes: [] };
    return DeclaredLines.padded(ModuleSource.field({ field: 'thing', value }, kyr, this.of('Thing')), kyr);
  }
  // A counter spent either way (`Decrease matches(actor) by 1.`), as the parser makes it.
  static spent(statement: string): Change | undefined {
    const m = /^Decrease (\w+)\((\w+)\) by (\d+)\.$/.exec(statement);
    return m ? { kind: 'decrease', call: ModuleWriter.call(m[1]!, m[2]!), value: ModuleWriter.number(Number(m[3])) }
      : undefined;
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

import type { Change, Operator, Predicate, Value } from './module';
import { ModuleParser } from './module-parser';
import { ModuleSource, type DeclaredField, type Provenance } from './module-source';
import { ModuleWriter } from './module-writer';
import { TemplatedPredicates } from './templated-predicates';
import { DeclaredLines } from './declared-lines';
import { PersonParser } from './person-parser';
import { Guards } from './guards';
import { SceneConditions } from './scene-conditions';
import { SceneSockets } from './scene-sockets';
import { ObjectParser } from './object-parser';
import { StatementsInPlace } from './statements-in-place';
import type { ThingSpec } from './world-constructs';

// A line's conditions: as Kyr, or each as said, for the line to join (SceneConditions).
export type When = string | readonly string[];
// A thing's parts as the parser's own (ObjectParser.thingPart's fields), its site, kind and concealment.
export interface ThingValues { site: ThingSpec['site']; type?: string; hidden?: string;
  parts: { field: string; value: unknown }[] }

// The scene lowering's head declarations handed to the compiler as values (OR-8360, its first cut; the census of
// generated Kyr, doc/architecture/mission-22/beta/generated-kyr-census.md (archived: docs-prune-2026-12-28)): a
// difficulty, its easing, a counter, a
// claim and a fact, a flag the glossary declares, the open and done flags a page's links make. Each is the parser's
// own field for the line it stands for (ModuleSource.field, .initially), declared where its line is (DeclaredLines),
// never written as Kyr to be parsed back. Its Kyr is written beside it only for inspection (`kyrie scene lower`) and
// for the differential harness (ModuleSource.asText), from the value: the twins of ModuleSource's own, never parsed in
// play.
export class SceneValues {
  private static readonly by: Provenance = { generator: 'scene', construct: 'head' };
  private static of(construct: string): Provenance { return { ...this.by, construct }; }
  // What the front matter binds the script to (SceneSockets), each declared as its installation binds it: whoever or
  // whatever it is, a mark of its host's as the relation it is, and a brick as the staging that fills its socket.
  static bound(words: string | undefined): { id: string; kyr: string }[] {
    const sockets = SceneSockets.of(words), place = SceneSockets.place(sockets);
    return sockets.map(s => ({ id: s.id, kyr: s.any ? SceneSockets.staging(s, place!)
      : s.type === 'relation' ? this.relation(s.id, ['group']) : s.type === 'place' ? this.place(s.id, s.name)
        : this.entity(s.id, s.type, s.name) }));
  }
  static entity(id: string, type: string, name: string): string {
    const value = { id, type, name };
    return ModuleSource.field({ field: 'entity', value }, `Entity ${id}: ${type} ${JSON.stringify(name)}.`,
      this.of('Entity'));
  }
  // A query of the glossary's (SceneGlossary: a condition defined of whoever it asks of, you), the parser's own field:
  // its condition read as written, whom it asks of named as a query's own argument (a), never `you`, which the engine
  // reads as the company where it stands in a query (a talk's grounds had read `you` so).
  static query(name: string, condition: string): string {
    const body = ModuleWriter.conditionCalls(this.condition(condition),
      c => ({ ...c, args: c.args.map(x => x === 'you' ? 'a' : x) }));
    const value = { name, parameters: [{ name: 'a', type: 'group' }], body };
    return ModuleSource.field({ field: 'query', value }, ModuleWriter.query(value), this.of('Query'));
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
  // A measure made what a condition says it is (`arrivedAt(captain) == watch(clock)`).
  static so(condition: string): Change {
    const is = this.condition(condition);
    if (is.kind !== 'compare' || is.left.kind !== 'call') { throw new Error(`${condition}: says no measure is so much`); }
    return { kind: 'set', call: is.left, value: is.right };
  }
  static assert(name: string, ...args: string[]): Change {
    return { kind: 'assert', call: ModuleWriter.call(name, ...args) };
  }
  // What is told where it holds (Observe): the parser's own field for its line, its condition the author's words as
  // the dialect said them in Kyr (read as a predicate is where it is written). Its spans are its twin's: a fault in its
  // condition is placed by its Kyr read again (SceneMap.placing, OR-8391).
  // near: told near someone, wherever they are, of them (about), as the cast's `seen:` lines are (OR-8436).
  static observe(o: { id: string; place: string; when: When; text: string; aspect?: string; sense?: string;
    teaches?: string; near?: boolean; about?: string }): string {
    const about = o.near ? o.place : o.about;
    const kyr = `Observe ${o.id} ${o.near ? 'near' : 'at'} ${o.place}${about ? ` of ${about}` : ''}`
      + `${o.aspect ? ` as ${o.aspect}` : ''}${o.sense ? ` by ${o.sense}` : ''}`
      + ` when ${this.words(o.when)} ${JSON.stringify(o.text)}${o.teaches ? ` teaches ${o.teaches}` : ''}.`;
    // A slot the world fills before it is compiled (`{held_lying}`) is no condition yet: its line stays its Kyr.
    if (/\{\w+\}/.test(this.words(o.when))) { return kyr; }
    // In the parser's order (ModuleGrammar.Observation): where, when, what is told, of whom, how.
    const value = { id: o.id, place: o.place, ...o.near ? { anchor: 'near' } : {}, when: this.condition(o.when),
      text: o.text, ...about ? { about } : {}, ...o.aspect ? { aspect: o.aspect } : {},
      ...o.sense ? { sense: o.sense } : {},
      ...o.teaches ? { teaches: o.teaches } : {} };
    return ModuleSource.field({ field: 'observation', value }, kyr, this.of('Observe'));
  }
  // A beat a page plays itself (SceneOptions' beat): an Event where words are told, said by whoever speaks, else a
  // Rule of the world's; each the parser's own field for its line (its Kyr given whole, kyr, as its twin's words).
  // then: what it does as Kyr, its twin's words; effects, the same as values, where all of it is (else its Kyr).
  static beat(b: { id: string; when: When; then: string; effects?: Change[]; at?: string; text?: string;
    lines: import('./module').EventLine[];
    teaches?: string }): string {
    const by = b.lines.find(l => l.by)?.by;
    const words = by ? ModuleWriter.passage(b.lines)
      : JSON.stringify(b.text);
    const kyr = b.text !== undefined ? `Event ${b.id}${b.at ? ` at ${b.at}` : ''} when ${this.words(b.when)} `
      + `${words}${b.teaches ? ` teaches ${b.teaches}` : ''} then { ${b.then} }`
      : `Rule ${b.id} when ${this.words(b.when)} { ${b.then} }`;
    if (!b.effects || /\{\w+\}/.test(this.words(b.when))) { return kyr; }
    const when = this.condition(b.when);
    if (b.text === undefined) {
      return ModuleSource.field({ field: 'rule', value: { id: b.id, when, effects: b.effects } }, kyr,
        this.of('Rule'));
    }
    const value = { id: b.id, ...by ? { by, lines: b.lines } : {}, ...b.at ? { anchor: { kind: 'at', id: b.at } } : {}, when,
      text: b.text, ...b.teaches ? { teaches: b.teaches } : {}, effects: b.effects };
    return ModuleSource.field({ field: 'event', value }, kyr, this.of('Event'));
  }
  // A talk's row (Topic): put to whom it is with, where they can be talked to (TemplatedPredicates.topic, as a
  // generator's topic is: ModuleSource.topic), its words said, what discussing it does; put once, its latch declared
  // as the parser's own field. Its Kyr, written here from the same, is its twin's words; a row that puts a check
  // (resolve: the dialect's own part) or does what is not all values (success: none) is its Kyr.
  static topic(t: { id: string; with: string; label: string; when: When; says: string; discuss: string[];
    success?: Change[]; resolve?: string[]; once?: boolean; only?: boolean; otherwise?: string;
    answers?: string; grave?: string }): string {
    const kyr = [`Topic ${t.id} with ${t.with} ${JSON.stringify(t.label)}${t.answers ? ` answering ${t.answers}` : ''} when ${this.words(t.when)}${t.once ? ' once' : ''}`
      + `${t.only ? ' only' : ''} {`, ...t.grave ? [`  Grave ${JSON.stringify(t.grave)}.`] : [], ...(t.resolve ?? []).map(r => `  ${r}`), `  Says ${JSON.stringify(t.says)}.`,
    ...t.otherwise ? [`  Otherwise ${JSON.stringify(t.otherwise)}.`] : [],
    ...t.discuss.length ? [`  On discuss { ${t.discuss.join(' ')} }`] : [], '}'].join('\n');
    if (!t.success || t.resolve?.length || /\{\w+\}/.test(this.words(t.when))) { return kyr; }
    const value = { id: t.id, name: t.label, description: '', speaker: t.with, topic: true, report: t.says,
      ...t.grave ? { grave: t.grave } : {}, ...t.once ? { once: true } : {}, ...t.only ? { only: true } : {},
      ...t.answers ? { answers: t.answers } : {},
      ...t.otherwise ? { otherwise: t.otherwise } : {}, parameters: [{ name: 'actor', type: 'group' }, { name: 'site', type: 'place' }],
      requires: { kind: 'and', left: TemplatedPredicates.topic(t.with, false, ModuleParser.predicate),
        right: this.condition(t.when) },
      // What is learnt by asking is told by whom it was asked of (PersonParser.told), its guards read, as the parser
      // lowers a Topic's discussing (ModuleGrammar.Topic).
      success: PersonParser.told(Guards.read(`Topic ${t.id}`, t.success, new Set(['actor', 'site'])), t.with),
      failure: [], cost: 1, time: 0 } as unknown as Operator & { once: true };
    // Put once, or an answer, it keeps a latch, which the module's declaring of it adds.
    return DeclaredLines.padded(ModuleSource.value({ ...t.once || t.answers ? { field: { field: 'action' as const, value } }
      : { action: value }, kyr, provenance: this.of('Topic') }), kyr);
  }
  // A choice of a page's (SceneOptions' act): the parser's own Action, its parts assigned in the order its Kyr writes
  // them, as ModuleGrammar.Action assigns them (OR-8394); its Kyr, written here from the same, is its twin's words. Its
  // Kyr alone where any of it is not values: a part the dialect's phrases give (parts), a time in hours, or what it
  // does (values: none).
  static action(a: { id: string; label: string; once: boolean; requires: When; parts: string[]; success: string[];
    failure: string[]; speaker?: string; about?: string; press?: string; grave?: string;
    time?: string; resolve?: string;
    result?: string; otherwise?: string; values?: { success: Change[]; failure: Change[] };
    // A predicament's choice (ScenePages' situation, OR-8395): at the place it stands, and what it does said always.
    // member: one of the company the act takes, the player choosing whom (a risk's, SceneRisks).
    site?: boolean; member?: string }): string {
    const kyr = [`Action ${a.id}(actor: group${a.site ? ', site: place' : ''}${a.member ? `, ${a.member}: member` : ''}) `
      + `${JSON.stringify(a.label)}`
      + `${a.once ? ' once' : ''} {`,
    ...a.speaker ? [`  Speaker ${a.speaker}.`] : [], ...a.about ? [`  Description ${JSON.stringify(a.about)}.`] : [],
    ...a.press ? [`  ${a.press}`] : [], ...a.grave ? [`  Grave ${JSON.stringify(a.grave)}.`] : [], `  Requires ${this.words(a.requires)}.`, ...a.time ? [`  ${a.time}`] : [],
    ...a.resolve ? [`  ${a.resolve}`] : [], ...a.parts.map(x => `  ${x}`),
    ...a.success.length || a.site ? [`  On success { ${a.success.join(' ')} }`] : [],
    ...a.failure.length ? [`  On failure { ${a.failure.join(' ')} }`] : [],
    ...a.result ? [`  Result ${JSON.stringify(a.result)}.`] : [],
    ...a.otherwise ? [`  Otherwise ${JSON.stringify(a.otherwise)}.`] : [], '}'].join('\n');
    const parts = [...a.time ? [a.time] : [], ...a.resolve ? [a.resolve] : [], ...a.parts].map(p => this.part(p));
    const press = a.press ? /^Press (long|hold)\.$/.exec(a.press)?.[1] : undefined;
    const fields = parts.map(p => p?.[0]);
    if (!a.values || parts.some(p => !p) || new Set(fields).size !== fields.length
      || /\{\w+\}/.test(this.words(a.requires))
      || (a.press && !press)) { return kyr; }
    const action: Record<string, unknown> = { id: a.id, name: a.label, description: '', requires: { kind: 'boolean',
      value: true }, success: [], failure: [], cost: 1, time: 1 };
    action.parameters = [{ name: 'actor', type: 'group' }, ...a.site ? [{ name: 'site', type: 'place' }] : [],
      ...a.member ? [{ name: a.member, type: 'member' }] : []];
    if (a.speaker) { action.speaker = a.speaker; }
    if (a.about) { action.description = a.about; }
    if (press) { action.press = press; }
    if (a.grave) { action.grave = a.grave; }
    action.requires = this.condition(a.requires);
    for (const [field, value] of parts as [string, unknown][]) { action[field] = value; }
    const bound = new Set(['actor', ...a.site ? ['site'] : [], ...a.member ? [a.member] : []]);
    if (a.values.success.length || a.site) { action.success = Guards.read(`Action ${a.id}`, a.values.success, bound); }
    if (a.values.failure.length) { action.failure = Guards.read(`Action ${a.id}`, a.values.failure, bound); }
    if (a.result) { action.report = a.result; }
    if (a.otherwise) { action.otherwise = a.otherwise; }
    if (a.once) { action.done = true; }
    return DeclaredLines.padded(ModuleSource.value({ field: { field: 'action', value: action as unknown as Operator & {
      once: true } }, kyr, provenance: this.of('Action') }), kyr);
  }
  // What an act resolves by (a check, a hazard exposed: `Resolve expose(knock, whoever).`), as the line its part is
  // read from (part, below): the twin of the call the parser makes of it.
  static resolved(name: string, ...args: string[]): string { return `Resolve ${name}(${args.join(', ')}).`; }
  // A part of an act as the parser's field for its line: its minutes (`Time 10 minutes.`), or a call it resolves
  // (`Resolve check(actor, woodcraft, dc_draught).`, a phrase's `Resolve enlist(wenna, actor).`), the call as its line
  // reads it: a call the dialect writes, not a name the engine reads (test/engine-names). None for any other.
  // A wait watched as it runs (`watchful` in a choice's bracket): broken off by what comes or happens, as Wait and
  // watch is (careful-reader-v3-5, OR-10200: sat in the straw of the pit, an hour had gone by untold, nothing changed).
  static readonly watchful = 'Watchful.';
  private static part(text: string): [string, unknown] | undefined {
    if (text === this.watchful) { return ['watchful', true]; }
    const minutes = /^Time (\d+) minutes?\.$/.exec(text)?.[1], hours = /^Time (\d+) hours?\.$/.exec(text)?.[1];
    if (minutes) { return ['minutes', Number(minutes)]; }
    // An hour is six watches, as the parser counts one (`Time 1 hour.`: LATER. in a predicament).
    if (hours) { return ['time', Number(hours) * 6]; }
    // Watches said bare (`Time 2.`: a phrase's or an author's), as the parser reads them (OR-8399).
    const watches = /^Time (\d+)\.$/.exec(text)?.[1];
    if (watches) { return ['time', Number(watches)]; }
    // Until an hour of the clock, or of a day (`Time until hour 22.`), as the parser reads it (ActionParts.at).
    const until = /^Time until (?:day ([1-9]\d*) )?hour (\d|1\d|2[0-3])\.$/.exec(text);
    if (until) { return ['until', { hour: Number(until[2]), ...until[1] ? { day: Number(until[1]) } : {} }]; }
    // What breaks it off (`Interrupted when threatened(actor).`), as the parser reads it.
    const broken = /^Interrupted when (.+)\.$/.exec(text)?.[1];
    if (broken) { return ['interrupt', this.condition(broken)]; }
    const resolve = /^Resolve (\w+)\(([\w, ]*)\)\.$/.exec(text);
    return resolve ? ['resolve', { kind: 'call', name: resolve[1]!, args: resolve[2]!.split(',').map(x => x.trim())
      .filter(Boolean) }] : undefined;
  }
  // A rule a page tells by (an EVENT page, a talk's opening: OR-8396), the parser's own field: heard at its place or
  // within its region, once, what it says, what it does. Its Kyr, written here from the same, is its twin's words;
  // one that does what is not all values (effects: none) is its Kyr.
  static told(r: { id: string; when: When; once: boolean; discuss: string[]; heard?: string; say?: string;
    teaches?: string; effects?: Change[] }): string {
    const kyr = `Rule ${r.id}${r.heard ? ` ${r.heard}` : ''} when ${this.words(r.when)}${r.once ? ' once' : ''}`
      + `${r.say !== undefined ? ` says ${JSON.stringify(r.say)}` : ''}${r.teaches ? ` teaches ${r.teaches}` : ''} `
      + `{ ${r.discuss.join(' ')} }`;
    const heard = r.heard ? /^heard (at|within) (\w+)$/.exec(r.heard) : undefined;
    if (!r.effects || (r.heard && !heard) || /\{\w+\}/.test(this.words(r.when))) { return kyr; }
    const value = { id: r.id, when: this.condition(r.when), effects: Guards.read(`Rule ${r.id}`, r.effects),
      ...heard ? { place: heard[2]!, anchor: heard[1]!, heard: true } : {},
      ...r.say !== undefined ? { say: r.say } : {},
      ...r.once ? { once: true } : {}, ...r.teaches ? { teaches: r.teaches } : {} };
    return ModuleSource.field({ field: 'rule', value }, kyr, this.of('Rule'));
  }
  // A place of the script's sets (## Places), the parser's own field for its line (OR-8395).
  static place(id: string, name: string): string {
    return ModuleSource.field({ field: 'place', value: { id, name, type: 'place', space: { kind: 'room' } } },
      `Place ${id} ${JSON.stringify(name)} is room.`, this.of('Place'));
  }
  // A thing (a THING page, or one of the script's sets: ## Things), the parser's own field where every part of it is
  // one (OR-8410): its site, kind and concealment as its head reads, each state, and each of its own lines as the
  // grammar reads a ThingPart. Its Kyr, written beside it from the same words, is its twin; one with a part that is
  // not a value is its Kyr.
  static thing(t: { id: string; name: string; head: string; lines: string[]; values?: ThingValues }): string {
    const kyr = [`Thing ${t.id} ${JSON.stringify(t.name)} ${t.head} {`, ...t.lines.map(l => `  ${l}`), '}'].join('\n');
    if (!t.values) { return kyr; }
    const spec = { id: t.id, name: t.name, type: t.values.type ?? 'thing', site: t.values.site, states: [], changes: [],
      ...t.values.hidden ? { hidden: t.values.hidden } : {} } as unknown as ThingSpec;
    for (const part of t.values.parts) { ObjectParser.thingPart(spec, part); }
    return DeclaredLines.padded(ModuleSource.field({ field: 'thing', value: spec }, kyr, this.of('Thing')), kyr);
  }
  // A Person (the cast's, a PERSON page's, a persona's), the parser's own field where every part of it is one
  // (OR-8413): made as the parser makes it of its parts (PersonParser.made), what the vocabulary holds of them read
  // where it is declared, as for a parse. Its Kyr, from the same words, its twin; one with a part that is not a value,
  // its Kyr.
  static person(p: { id: string; name: string; where: string; lines: string[];
    values?: { place: string | undefined; parts: { field: string; value: unknown }[] } }): string {
    const kyr = [`Person ${p.id} ${JSON.stringify(p.name)} ${p.where} {`, ...p.lines.map(l => `  ${l}`), '}'].join('\n');
    if (!p.values) { return kyr; }
    const field = PersonParser.made(p.id, p.name, p.values.place, p.values.parts);
    return DeclaredLines.padded(ModuleSource.field(field as DeclaredField, kyr, this.of('Person')), kyr);
  }
  // A thing's head as the grammar reads it (`at deck`, `on lip_ladder from ledge is rope hidden until heart_seen`):
  // its site read as a ThingSite, its kind and the fact it is hidden until; none where the site is not one.
  static head(words: string): Omit<ThingValues, 'parts'> | undefined {
    const m = /^(.+?)(?:\s+is\s+(\w+))?(?:\s+hidden\s+until\s+(\w+))?$/.exec(words.trim());
    const site = m ? StatementsInPlace.as(m[1]!, 'ThingSite') : undefined;
    return site && { site: site.value as ThingSpec['site'], ...m![2] ? { type: m![2] } : {},
      ...m![3] ? { hidden: m![3] } : {} };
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
  // A fact asserted or retracted, or a measure set, as the dialect writes one (`Assert unlit(pit).`, a glossary's
  // phrase made so, a link's page opened), as the parser makes it; none where it is anything else.
  static fact(statement: string): Change | undefined {
    if (/^Set |\?/.test(statement)) { return StatementsInPlace.read(statement.trim())?.[0]; }
    const m = /^(Assert|Retract) (\w+)\(([\w, ]*)\)\.$/.exec(statement.trim());
    if (!m) { return undefined; }
    const args = m[3]!.split(',').map(a => a.trim()).filter(Boolean);
    return { kind: m[1] === 'Assert' ? 'assert' : 'retract', call: ModuleWriter.call(m[2]!, ...args) };
  }
  // An author's condition, as the parser reads a predicate where it is written (the glossary's words already said as
  // its conditions: SceneGlossary); or the conditions a line joins, each read once (SceneConditions: OR-8403).
  static condition(text: When): Predicate {
    return typeof text === 'string' ? SceneConditions.piece(text) : SceneConditions.read(text);
  }
  // A line's conditions as its Kyr says them: joined, `true` where there are none.
  static words(when: When): string { return typeof when === 'string' ? when : SceneConditions.join(when) || 'true'; }
  static above(name: string, args: string[], n: number): Predicate {
    return { kind: 'compare', left: ModuleWriter.call(name, ...args), right: ModuleWriter.number(n), operator: '>' };
  }
  static both(left: Predicate, right: Predicate): Predicate { return { kind: 'and', left, right }; }
  static number(n: number): Value { return ModuleWriter.number(n); }
}

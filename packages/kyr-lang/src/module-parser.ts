import { AbilityParser } from './parse'; import type { DiscoveryDefinition } from './discovery';
import type { Declared } from './module-source'; import * as ohm from 'ohm-js';
import { Grammars } from './grammars'; import { ModuleActions } from './module-actions';
import type { Call, Change, Operator, Predicate } from './module'; import type { PassageSpec } from './world-constructs';
import { PersonParser } from './person-parser';
import { ObjectParser } from './object-parser'; import { InformationParser } from './information-parser';
import { VocabularyContext } from './vocabulary'; import { type Parts } from './declaration-parses';
import { ObjectiveParser } from './objective-parser'; import { TemplatedPredicates } from './templated-predicates';
import { ModuleReads } from './module-reads';
import { ReferenceSpans } from './reference-spans'; import { SceneMap } from './scene-map';
import { Guards } from './guards'; import { ActPlace } from './act-place';
import type { ConformedModule } from './module-phases'; import { DeclaredLines } from './declared-lines';

type Node = ohm.Node; type AstNode = ohm.Node & { ast(): unknown }; type Field = { field: string; value: unknown };
interface UnmadeModule { id: string; name: string; fields: Field[]; starts: number[] }
export class ModuleParser {
  static readonly grammar = Grammars.quick;
  // Built on first use, not as the module loads: its actions are the other parsers', which import this one, so read
  // at load they could be half-made, as Kyr's entry loaded first met them (c006d2d13; OR-542).
  private static made?: ohm.Semantics;
  static get semantics(): ohm.Semantics {
    return ModuleParser.made ??= ModuleParser.grammar.createSemantics()
      .addOperation<unknown>('ast', ModuleActions.of(ModuleParser))
      .addOperation<unknown>('parts', { Module: ModuleParser.Parts });
  }
  // A text parsed before comes back as it was, and declares its own kinds again, as its parse did: a start meanwhile
  // may have put other kinds in their place, and the files read after it place things of these kinds. Kept by the
  // text and what it read of the kinds it was read among (the review's H7; 26 November's review, §1).
  // declared: what a generator declared for the text as values, each declared where its line was (ModuleSource,
  // AX-04), and kept with the text (the same text with other values is another module).
  // A lowered script's (SceneMap) is said at the script's line where it fails.
  // A text holding values made by a writer (DeclaredLines) is parted first: the values declared, the Kyr parsed.
  static parse(text: string, declared: readonly Declared[] = []): ConformedModule {
    const p = DeclaredLines.within(text, declared); SceneMap.alias(text, p.text);
    return SceneMap.located(text, () => ModuleReads.syntax(this, p.text, p.declared));
  }
  static parseWithin(context: VocabularyContext, text: string, declared: readonly Declared[] = []): ConformedModule {
    SceneMap.within(text, context);
    const p = DeclaredLines.within(text, declared); SceneMap.alias(text, p.text);
    return SceneMap.located(text, () => ModuleReads.parse(this, context, p.text, p.declared));
  }
  static whole(text: string, declared: readonly Declared[] = []): ConformedModule {
    const p = DeclaredLines.within(text, declared); SceneMap.alias(text, p.text);
    return SceneMap.located(text, () => ModuleReads.wholeSyntax(this, p.text, p.declared));
  }
  // A kept script's Kyr read again for its records (SceneMap.placed), within a fork of the vocabulary it was read in.
  static reread(text: string, context?: VocabularyContext): ConformedModule {
    return context ? this.parseWithin(context.fork(), text) : this.parse(text);
  }
  static wholeWithin(context: VocabularyContext, text: string, declared: readonly Declared[] = []): ConformedModule {
    SceneMap.within(text, context);
    const p = DeclaredLines.within(text, declared); SceneMap.alias(text, p.text);
    return SceneMap.located(text, () => ModuleReads.whole(this, context, p.text, p.declared));
  }
  // The text's declarations, each its kept field where it was parsed before, the rest matched (DeclarationParses),
  // read as its header and each declaration's field and text.
  static chunked(text: string, declared: readonly Declared[] = []): ConformedModule | undefined {
    const p = DeclaredLines.within(text, declared); SceneMap.alias(text, p.text);
    return ModuleReads.chunkedSyntax(this, p.text, p.declared);
  }
  static chunkedWithin(context: VocabularyContext, text: string, declared: readonly Declared[] = []):
    ConformedModule | undefined {
    const p = DeclaredLines.within(text, declared); SceneMap.alias(text, p.text);
    return ModuleReads.chunked(this, context, p.text, p.declared);
  }
  static Parts(_m: Node, id: Node, name: Node, _o: Node, declarations: Node, _c: Node): Parts {
    const c = declarations.children;
    const fields = c.map(x => ReferenceSpans.declaration(x, () => ModuleParser.ast(x) as Field));
    return { id: id.sourceString, name: ModuleParser.ast(name) as string, fields, sources: c.map(x => x.sourceString) };
  }
  static predicate(text: string): Predicate {
    const match = ModuleParser.grammar.match(text, 'Predicate');
    if (match.failed()) { throw new Error(`Invalid predicate: ${Grammars.why(text, 'Predicate')}`); }
    return ModuleParser.semantics(match).ast() as Predicate;
  }
  static list(node: ohm.Node): unknown[] {
    const values: unknown[] = [];
    for (const child of node.asIteration().children) { values.push(ModuleParser.ast(child)); }
    return values;
  }
  // Consequence*: a change, a guarded one, or a block of several under one guard, as the changes they are.
  static consequences(node: ohm.Node): Change[] {
    return ModuleParser.list(node).flatMap(c => Array.isArray(c) ? c as Change[] : [c as Change]);
  }
  // "If not lit(lamp) { Assert lit(lamp). Increase oil_burnt(party) by 1. }": each change with the one guard, read
  // once before them all (see Guards.read: changes under one guard, written together, are one).
  static Block(_if: Node, when: Node, _open: Node, changes: Node, _close: Node): Change[] {
    const guard = ModuleParser.ast(when) as Predicate;
    return (ModuleParser.list(changes) as Change[]).map(c => ({ ...c, when: guard }));
  }
  // Ohm calls an action with one node per element of its rule; these take the elements that matter to PersonParser.
  static Person(_p: Node, id: Node, name: Node, where: Node, _open: Node, parts: Node, _close: Node) {
    return PersonParser.person(id, name, where, parts);
  }
  static OffersPart(_o: Node, kind: Node, text: Node, _for: Node, fee: Node, _coin: Node, _dot: Node) {
    return PersonParser.offers(kind, text, fee);
  }
  static SellsPart(_s: Node, what: Node, _for: Node, fee: Node, _coin: Node, _from: Node, stock: Node, _dot: Node) {
    return PersonParser.sells(what, fee, stock);
  }
  static BuysPart(_b: Node, what: Node, _for: Node, fee: Node, _coin: Node, _dot: Node) {
    return { field: 'buys', value: { what: what.sourceString, fee: Number(fee.sourceString) } };
  }
  static Module(_module: Node, id: Node, name: Node, _open: Node, declarations: Node, _close: Node): UnmadeModule {
    // Ohm builds a node's children afresh each time they are asked for: asked once per declaration, a module of N
    // declarations took N² to read (scripts/scale-costs).
    const children = declarations.children;
    const fields = children.map(child => ModuleParser.located(child,
      () => ReferenceSpans.declaration(child, () => ModuleParser.ast(child) as Field)));
    return { id: id.sourceString, name: ModuleParser.ast(name) as string, fields,
      starts: children.map(c => c.source.startIdx) };
  }
  static locatedByStart<T>(start: number, text: string, run: () => T): T {
    const before = text.slice(0, start).split('\n');
    try { return run(); } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (/^Line \d+, col \d+: /.test(message)) { throw error; }
      throw new Error(`Line ${before.length}, col ${before.at(-1)!.length + 1}: ${message}`);
    }
  }
  // An error in a declaration, said with the line and column it begins at.
  static located<T>(node: Node, run: () => T): T {
    try { return run(); } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (/^Line \d+, col \d+: /.test(message)) { throw error; }
      const at = node.source.getLineAndColumn();
      throw new Error(`Line ${at.lineNum}, col ${at.colNum}: ${message}`);
    }
  }
  static Place(_p: Node, id: Node, name: Node, _is: Node, kind: Node, parent: Node, grid: Node, shelter: Node,
    depth: Node, alias: Node, _dot: Node): Field {
    const space = { kind: kind.sourceString,
      ...(parent.children.length ? { parent: ModuleParser.ast(parent.children[0]!) } : {}),
      ...(grid.children.length ? { grid: ModuleParser.ast(grid.children[0]!) } : {}),
      ...(shelter.children.length ? { shelter: ModuleParser.ast(shelter.children[0]!) } : {}),
      ...(depth.children.length ? { depth: ModuleParser.ast(depth.children[0]!) } : {}) };
    return { field: 'place', value: { id: id.sourceString, name: ModuleParser.ast(name), type: 'place', space,
      ...(alias.children.length ? { alias: ModuleParser.ast(alias.children[0]!) } : {}) } };
  }
  // What a place is called by those who do not know its name, until they learn a fact: "a lone tower".
  static PlaceAlias(_seen: Node, _as: Node, name: Node, _until: Node, fact: Node): { name: string; until: string } {
    return { name: ModuleParser.ast(name) as string, until: fact.sourceString };
  }
  static PlaceParent(_within: Node, parent: Node): string { return parent.sourceString; }
  static PlaceDepth(n: Node, _down: Node): number { return Number(n.sourceString); }
  static PlaceGrid(_at: Node, x: Node, _c: Node, y: Node): number[] { return [x, y].map(n => Number(n.sourceString)); }
  static Passage(_p: Node, id: Node, name: Node, kind: Node, _between: Node, a: Node, _and: Node, b: Node, parts: Node,
    _dot: Node): Field {
    const spec: PassageSpec = { id: id.sourceString, name: ModuleParser.ast(name) as string,
      sides: [a.sourceString, b.sourceString], oneWay: false,
      ...(kind.children.length ? { kind: ModuleParser.ast(kind.children[0]!) as string } : {}) };
    // Each opening clause is one more thing it waits on, with its own words while that one fails (WPC-05).
    for (const v of parts.children.map(p => ModuleParser.ast(p) as Partial<PassageSpec>)) {
      Object.assign(spec, v, v.openings ? { openings: [...spec.openings ?? [], ...v.openings] } : {}); }
    return { field: 'passage', value: spec };
  }
  static OneWay(_one: Node, _way: Node) { return { oneWay: true }; }
  // "opening when dark() \"By day the gate is a wall.\"": crossed only while it holds, and how it looks shut.
  static Opening(_opening: Node, _when: Node, predicate: Node, shut: Node) {
    return { openings: [{ when: ModuleParser.ast(predicate) as Predicate,
      ...shut.children.length ? { shut: ModuleParser.ast(shut.children[0]!) as string } : {} }] };
  }
  static Hidden(_hidden: Node, _until: Node, fact: Node) { return { hidden: fact.sourceString }; }
  // "needing rope or climbing": any one of them will do; "… going to whelm" or "… from whelm", that way only.
  static Needs(_needing: Node, kind: Node, _ors: Node, more: Node, end: Node) {
    const needs = [kind.sourceString, ...more.children.map(n => n.sourceString)];
    return end.children.length ? { into: { needs, ...ModuleParser.ast(end.children[0]!) as object } } : { needs };
  }
  static NeedsTo(_going: Node, _to: Node, place: Node) { return { to: place.sourceString }; }
  static ChangeNeeds(_needing: Node, kind: Node, _ors: Node, more: Node) {
    return [kind.sourceString, ...more.children.map(n => n.sourceString)];
  }
  // Ohm calls an action with one node per element of its rule; these take the elements that matter to ObjectParser.
  static ItemDecl(_i: Node, id: Node, name: Node, _is: Node, kind: Node, place: Node, concealed: Node, owner: Node,
    end: Node) {
    return ObjectParser.item(id, name, kind, { place, concealed, owner, end });
  }
  static Thing(_t: Node, id: Node, name: Node, site: Node, kind: Node, concealed: Node, _open: Node, parts: Node,
    _close: Node) {
    return ObjectParser.thing(id, name, { site, kind, concealed }, parts);
  }
  static FoundBy(_found: Node, _by: Node, _searching: Node, place: Node, skill: Node, text: Node, _dot: Node) {
    return ObjectParser.found(place, skill, text);
  }
  static Site(word: Node, id: Node) { return { anchor: word.sourceString, id: id.sourceString }; }
  static ThingKind(_is: Node, kind: Node) { return kind.sourceString; }
  static StatePart(_s: Node, id: Node, flags: Node, text: Node, _dot: Node): Field {
    return { field: 'state', value: { id: id.sourceString, flags: flags.children.map(ModuleParser.text),
      text: ModuleParser.ast(text) } };
  }
  static ChangePart(_c: Node, id: Node, label: Node, _from: Node, from: Node, _to: Node, to: Node, needs: Node,
    after: Node, consumes: Node, at: Node, when: Node, _dot: Node): Field {
    const [a, c, p] = [after, consumes, at].map(node => node.children.length ?
      ModuleParser.ast(node.children[0]!) as string : undefined);
    const n = needs.children.length ? ModuleParser.ast(needs.children[0]!) as unknown as string[] : undefined;
    return { field: 'change', value: { id: id.sourceString, label: ModuleParser.ast(label), from: from.sourceString,
      to: to.sourceString, ...(n ? { needs: n } : {}), ...(a ? { after: a } : {}), ...(c ? { consumes: c } : {}),
      ...(p ? { at: p } : {}), ...when.children.length ? ObjectParser.withheld(when.children[0]!) : {} } };
  }
  static Second(_word: Node, value: Node) { return value.ctorName === 'string' ? ModuleParser.ast(value) : value.sourceString; }
  static Third(_a: Node, _b: Node, value: Node) { return value.sourceString; }
  static HurtsPart(_h: Node, _with: Node, ability: Node, _when: Node, when: Node, _then: Node, then: Node,
    _dot: Node): Field {
    return { field: 'hurts', value: { ability: ability.sourceString, when: when.sourceString, then: then.sourceString } };
  }
  static GuardsPart(_g: Node, way: Node, _dot: Node): Field { return { field: 'guards', value: way.sourceString }; }
  static TriesPart(_t: Node, first: Node, _commas: Node, more: Node, _dot: Node): Field {
    return { field: 'tries', value: [first.sourceString, ...more.children.map(n => n.sourceString)] };
  }
  static Anchor(word: Node, id: Node) { return { kind: word.sourceString, id: id.sourceString }; }
  static Heard(_heard: Node, anchor: Node) { return { ...ModuleParser.ast(anchor) as object, heard: true }; }
  // `said by <person>`: whose words the line's quoted speech is (OR-7919), recorded as their speech, not narration.
  static Event(_e: Node, id: Node, anchor: Node, _when: Node, when: Node, text: Node, by: Node, taught: Node,
    tail: Node): Field {
    return { field: 'event', value: { id: id.sourceString,
      ...(by.children.length ? { by: by.children[0]!.children[2]!.sourceString } : {}),
      ...(anchor.children.length ? { anchor: ModuleParser.ast(anchor.children[0]!) } : {}),
      when: ModuleParser.ast(when), text: ModuleParser.ast(text), ...InformationParser.teaching(taught),
      effects: Guards.read(`Event ${id.sourceString}`, ModuleParser.ast(tail) as Change[]) } };
  }
  static EventEffects(_then: Node, _open: Node, changes: Node, _close: Node) {
    return ModuleParser.consequences(changes);
  }
  static EventPlain(_dot: Node) { return []; }
  static Objective(_o: Node, id: Node, _when: Node, when: Node, toward: Node, text: Node, _dot: Node): Field {
    return ObjectiveParser.of(id, when, toward, text);
  }
  static Seen(_s: Node, text: Node, _dot: Node): Field { return { field: 'seen', value: ModuleParser.ast(text) }; }
  static Perceived(_p: Node, _by: Node, senses: Node, _dot: Node): Field {
    return { field: 'perceived', value: senses.asIteration().children.map(s => s.sourceString) };
  }
  static Exit(_e: Node, id: Node, name: Node, _from: Node, origin: Node, _to: Node, destination: Node,
    _by: Node, mode: Node, door: Node, knowledge: Node, _dot: Node): Field {
    return { field: 'exit', value: { id: id.sourceString, name: ModuleParser.ast(name), type: 'passage',
      exit: { origin: origin.sourceString, destination: destination.sourceString, mode: mode.sourceString,
        ...(door.children.length ? { door: ModuleParser.ast(door.children[0]!) } : {}),
        ...(knowledge.children.length ? { knowledge: ModuleParser.ast(knowledge.children[0]!) } : {}) } } };
  }
  static ExitDoor(_through: Node, door: Node): string { return door.sourceString; }
  static ExitKnowledge(_known: Node, _by: Node, knowledge: Node): string { return knowledge.sourceString; }
  // An effect written in place (`{ Deal (1d6) fire damage to ally. }`): read by KyrEffect's Program as the module is
  // read, and kept as the sentence it is, as the string had held it (OR-2231); or a string, where a generator
  // writes it.
  static EffectWritten(_open: Node, program: Node, _close: Node): string { return program.sourceString; }
  static EffectQuoted(text: Node, _dot: Node): string { return ModuleParser.ast(text) as string; }
  // A mechanism of this place: its effect is written in the Kyr effect language and belongs to this module only.
  static HazardDecl(_h: Node, id: Node, name: Node, _means: Node, effect: Node): Field {
    const text = ModuleParser.ast(effect) as string;
    // Refused where it is written in the module: the effect's own line and column are its sentence's.
    try { AbilityParser.syntax(id.sourceString, text); } catch (error) {
      const at = effect.source.getLineAndColumn();
      throw new Error(`Line ${at.lineNum}, col ${at.colNum}: Hazard ${id.sourceString}: ${(error as Error).message}`);
    }
    return { field: 'hazard', value: { id: id.sourceString, type: 'hazard', name: ModuleParser.ast(name), effect: text } };
  }
  static Company(_c: Node, id: Node, name: Node, _of: Node, size: Node, most: Node, _at: Node, place: Node,
    _dot: Node): Field {
    const upto = most.children.length ? Number(most.children[0]!.children[1]!.sourceString) : undefined;
    if (upto !== undefined && upto < Number(size.sourceString)) { throw new Error(`A company of ${size.sourceString} to ${upto}?`); }
    return { field: 'company', value: { id: id.sourceString, name: ModuleParser.ast(name), size: Number(size.sourceString),
      place: place.sourceString, ...upto !== undefined ? { most: upto } : {} } };
  }
  // A way under ten minutes is walked in minutes (they add up to watches); a longer one in whole watches.
  static Taking(_t: Node, amount: Node, unit: Node) {
    const n = Number(amount.sourceString), u = unit.sourceString;
    return { ticks: Math.max(1, u.startsWith('minute') ? Math.ceil(n / 10) : u.startsWith('hour') ? n * 6 : n * 144),
      ...u.startsWith('minute') && n < 10 ? { minutes: n } : {} };
  }
  static TopicEffects(_on: Node, _discuss: Node, _open: Node, changes: Node, _close: Node): Change[] {
    return ModuleParser.consequences(changes);
  }
  // A topic is put to someone where they are; one "travelling" to someone who has joined the company, wherever it is.
  // One that cannot be undone (a hand shaken on a bargain) says so before or after its words, and the page asks first
  // (Liberty of the Ice's 13: every handshake had to be an action to be asked about).
  // A question put in conversation may be a check (Resolve …), its Says told when it comes off and its Otherwise when
  // not (OB-11).
  static Topic(_t: Node, id: Node, _with: Node, speaker: Node, travelling: Node, title: Node, answering: Node,
    _when: Node, condition: Node, once: Node, _open: Node, before: Node, resolve: Node, _says: Node, response: Node,
    again: Node, _dot: Node, otherwise: Node, after: Node, effects: Node, _close: Node): Field {
    const who = speaker.sourceString;
    const check = resolve.children.map(r => ModuleParser.ast(r) as Field & { once?: true })[0];
    const failed = otherwise.children.map(o => ModuleParser.ast(o) as Field);
    const told = failed.filter(f => f.field === 'told').map(f => f.value as NonNullable<Operator['told']>[number]);
    const plain = failed.find(f => f.field === 'otherwise')?.value as string | undefined;
    return { field: 'action', value: { id: id.sourceString, name: ModuleParser.ast(title), description: '', speaker: who,
      topic: true, report: ModuleParser.ast(response), ...PersonParser.topic(once, [before, after], answering, again),
      ...check ? { resolve: check.value as Call, ...check.once ? { tried: true } : {} } : {},
      ...plain === undefined ? {} : { otherwise: plain }, ...told.length ? { told } : {},
      parameters: [{ name: 'actor', type: 'group' }, { name: 'site', type: 'place' }],
      requires: { kind: 'and', left: TemplatedPredicates.topic(who, travelling.children.length > 0,
        ModuleParser.predicate), right: ModuleParser.ast(condition) },
      success: PersonParser.told(Guards.read(`Topic ${id.sourceString}`, effects.children.length
        ? ModuleParser.ast(effects.children[0]!) as Change[] : [], new Set(['actor', 'site'])), who),
      failure: [], cost: 1, time: 0 } };
  }
  // A discovery with nothing to say of where it is learnt: something people know, or a scene teaches.
  static Information(_discovery: Node, id: Node, text: Node, _open: Node, parts: Node, _close: Node): Field {
    const definition: DiscoveryDefinition = { id: id.sourceString,
      text: ModuleParser.ast(text) as string, sources: [] };
    const seen = new Set<string>();
    for (const node of parts.children) {
      const part = ModuleParser.ast(node) as Field;
      if (part.field === 'source') {
        definition.sources.push(part.value as DiscoveryDefinition['sources'][number]);
      }
      else if (part.field === 'found') { (definition.found ??= []).push(part.value as NonNullable<DiscoveryDefinition['found']>[number]); }
      else {
        if (seen.has(part.field)) { throw new Error(`Duplicate discovery field ${part.field}`); }
        seen.add(part.field); Object.assign(definition, { [part.field]: part.value });
      }
    }
    return { field: 'information', value: definition };
  }
  static InformationSource(_source: Node, id: Node, text: Node, _at: Node, place: Node, _readable: Node,
    _by: Node, readers: Node, speakers: Node, destructible: Node, _dot: Node): Field {
    return { field: 'source', value: { id: id.sourceString, text: ModuleParser.ast(text), place: place.sourceString,
      readers: readers.asIteration().children.map(ModuleParser.text),
      ...(speakers.children.length ? { speakers: ModuleParser.ast(speakers.children[0]!) } : {}),
      ...(destructible.children.length ? { destructible: true } : {}) } };
  }
  // A pursuit may name the actions its actor uses for it, and may be given to someone another module declared.
  static Pursuit(_pursuit: Node, id: Node, _for: Node, actor: Node, label: Node, _priority: Node, priority: Node,
    _when: Node, when: Node, _seeks: Node, target: Node, using: Node, _dot: Node): Field {
    return { field: 'pursuit', value: { id: id.sourceString, actor: actor.sourceString,
      ...(label.children.length ? { label: ModuleParser.ast(label.children[0]!) } : {}),
      priority: Number(priority.sourceString), when: ModuleParser.ast(when), target: ModuleParser.ast(target),
      ...(using.children.length ? ModuleParser.ast(using.children[0]!) as object : {}) } };
  }
  static PursuitUsing(_using: Node, ids: Node, plan: Node) { return PersonParser.using(ids, plan); }
  static WorldRule(_rule: Node, id: Node, anchor: Node, _when: Node, predicate: Node, once: Node, says: Node,
    teaches: Node, _open: Node, changes: Node, _close: Node): Field {
    const where = anchor.children.length ?
      ModuleParser.ast(anchor.children[0]!) as { kind: string; id: string; heard?: true } : undefined;
    return { field: 'rule', value: { id: id.sourceString, when: ModuleParser.ast(predicate),
      effects: Guards.read(`Rule ${id.sourceString}`, ModuleParser.consequences(changes)), ...(where ? { place: where.id, anchor: where.kind } : {}),
      ...where?.heard ? { heard: true } : {},
      ...(says.children.length ? ModuleParser.ast(says.children[0]!) as object : {}),
      ...once.children.length ? { once: true } : {}, ...InformationParser.teaching(teaches) } };
  }
  // An observation may teach a fact: what the company sees here, it knows from then on. One "of" an entity is not
  // perceived while the company has not noticed that entity.
  static Observation(_observe: Node, id: Node, anchor: Node, instead: Node, about: Node, aspect: Node, sense: Node,
    by: Node, against: Node, view: Node, _when: Node, predicate: Node, text: Node, teaches: Node, _dot: Node): Field {
    const where = ModuleParser.ast(anchor) as { kind: string; id: string; from?: string };
    return { field: 'observation', value: { id: id.sourceString, place: where.id, ...where.from ? { from: where.from } : {},
      ...(where.kind === 'at' ? {} : { anchor: where.kind }), when: ModuleParser.ast(predicate), text: ModuleParser.ast(text),
      ...(about.children.length ? { about: about.children[0]!.children[1]!.sourceString } : {}),
      ...(aspect.children.length ? { aspect: ModuleParser.ast(aspect.children[0]!) } : {}),
      ...(sense.children.length ? { sense: sense.children[0]!.children[1]!.sourceString } : {}),
      ...(by.children.length ? { by: ModuleParser.ast(by.children[0]!) } : {}),
      ...(against.children.length ? { against: against.children[0]!.children[1]!.sourceString } : {}),
      ...instead.children.length ? { instead: ModuleParser.ast(instead.children[0]!) } : {}, ...ObjectParser.view(view),
      ...(teaches.children.length ? { teaches: teaches.children[0]!.children[1]!.sourceString } : {}) } };
  }
  // A relation's arguments may each be named for the part it plays (`Relation addressed(person: group, company:
  // group)`): two of one kind are told apart by their names, in the handbook and in what is refused (WPC-07: written
  // the other way round, the circus's metCircus never held, and nothing said so).
  static Relation(this: Node, _relation: Node, name: Node, _open: Node, types: Node,
    _close: Node, exclusive: Node, kept: Node, _dot: Node): Field {
    const children = types.asIteration().children;
    const parameters = children.map(p => p.children[0]!.ctorName === 'Parameter'
      ? ModuleParser.ast(p.children[0]!) as { name: string; type: string } : { name: '', type: p.sourceString });
    const roles = parameters.some(p => p.name) ? { roles: parameters.map(p => p.name) } : {};
    return { field: 'relation', value: { name: name.sourceString, types: parameters.map(p => p.type), ...roles,
     exclusive: exclusive.children.length > 0, ...kept.children.length ? { private: true } : {} },
     typeSpans: children.map(p => {
       const node = p.children[0]!.ctorName === 'Parameter' ? p.children[0]!.children[2]! : p.children[0]!;
       return { at: node.source.startIdx - this.source.startIdx, end: node.source.endIdx - this.source.startIdx };
     }) } as Field;
  }
  static Measure(_measure: Node, name: Node, _open: Node, types: Node, _close: Node, most: Node, kept: Node,
    _dot: Node): Field {
    return { field: 'measure', value: { name: name.sourceString,
      types: types.asIteration().children.map(ModuleParser.text), exclusive: false,
      ...kept.children.length ? { private: true } : {},
      ...most.children.length ? { most: Number(most.children[0]!.children[2]!.sourceString) } : {} } };
  }
  static Query(_query: Node, name: Node, _open: Node, parameters: Node, _close: Node,
    _means: Node, predicate: Node, _dot: Node): Field {
    return { field: 'query', value: { name: name.sourceString, parameters: ModuleParser.list(parameters),
      body: ModuleParser.ast(predicate) } };
  }
  static Verb(_verb: Node, name: Node, _open: Node, parameters: Node, _close: Node, phrase: Node,
    _lowers: Node, _to: Node, change: Node, _dot: Node): Field {
    return { field: 'verb', value: { name: name.sourceString, parameters: ModuleParser.list(parameters),
     phrase: ModuleParser.ast(phrase), lowering: ModuleParser.ast(change) } };
  }
  static Entity(_entity: Node, id: Node, _colon: Node, type: Node, name: Node, binding: Node, _dot: Node): Field {
    return { field: 'entity', value: { id: id.sourceString, type: type.sourceString, name: ModuleParser.ast(name),
      ...(binding.children.length ? { creatureId: ModuleParser.ast(binding.children[0]!) } : {}) } };
  }
  static Action(_action: Node, id: Node, parameters: Node, name: Node, once: Node, place: Node, along: Node,
    price: Node, _open: Node, parts: Node, _close: Node): Field {
    const action: Operator = { id: id.sourceString, name: ModuleParser.ast(name) as string, description: '',
      requires: { kind: 'boolean', value: true }, success: [], failure: [], cost: 1, time: 1 };
    const at = place.children[0]?.children[1]?.sourceString;
    if (parameters.children.length) {
      action.parameters = ModuleParser.ast(parameters.children[0]!) as Operator['parameters'];
    } else if (at || along.children.length) { action.parameters = ActPlace.parameters.map(p => ({ ...p })); }
    const seen = new Set<string>();
    for (const child of parts.children) {
      const { field, value, once } = ModuleParser.ast(child) as Field & { once?: true };
      // Words for a moment may be several, each with its own condition (see ActionParts.told).
      if (field === 'told') { (action.told ??= []).push(value as NonNullable<Operator['told']>[number]); continue; }
      if (field === 'called') { (action.called ??= []).push(value as NonNullable<Operator['called']>[number]); continue; }
      if (seen.has(field)) { throw new Error(`Duplicate ${field} in action ${action.id}`); }
      seen.add(field);
      // A resolve tried once (`… once.`) is latched on its action: WorldConstructs.tried.
      Object.assign(action, { [field]: value }, once ? { tried: true } : {});
    }
    // `before <X>` (OR-8662) is `with <X>` but spoken with no one: neither its Speaker nor the one its price is paid to.
    const before = along.children[0]?.children[0]?.sourceString === 'before';
    ActPlace.placed(action, at, seen.has('requires'), { ...before ? { present: ObjectParser.word(along) }
      : { payee: ObjectParser.word(along) }, gold: ObjectParser.word(price) });
    if (once.children.length) { Object.assign(action, { done: true }); }
    const bound = new Set((action.parameters ?? []).map(p => p.name));
    for (const c of [action.success, action.failure]) { Guards.read(`Action ${action.id}`, c, bound); }
    return { field: 'action', value: action };
  }
  static Success(_on: Node, _success: Node, _open: Node, changes: Node, _close: Node): Field {
    return { field: 'success', value: ModuleParser.consequences(changes) };
  }
  static Failure(_on: Node, _failure: Node, _open: Node, changes: Node, _close: Node): Field {
    return { field: 'failure', value: ModuleParser.consequences(changes) };
  }
  static ast(node: Node): unknown { return (node as AstNode).ast(); }
  static text(node: ohm.Node): string { return node.sourceString; }
}
SceneMap.reread = ModuleParser.reread.bind(ModuleParser);

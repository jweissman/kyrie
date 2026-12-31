import type { Change, Entity, Observation, Operator, Predicate } from './module';
import type { PassageSpec } from './world-constructs';
import { ModuleParser } from './module-parser';
import { ModuleWriter } from './module-writer';
import { TemplatedPredicates } from './templated-predicates';
import { TemplateShapes } from './template-shapes';
import { DeclaredLines } from './declared-lines';
import { FileValues } from './file-values';
import type { Field } from './module-made';
import { PersonParser } from './person-parser';
import { PersonParts, type PersonPart } from './person-parts';
import { KyrText } from './kyr-text';
import type { Authored } from './declaration-sites';

// What a generator declares as typed values rather than Kyr text (AX-04;
// doc/architecture/mission-22/generated-ir.md (archived: docs-prune-2026-12-28),
// the review of generated parsing's §1): lowered into the same Module elements the parser makes of the text, before
// the module's files are joined, so that binding, declaring, validation, compiling and installing run on both alike,
// downstream of one point. The settlement writer's Observe first; then, by bytes, a Topic of the lands beyond (each
// town's keeper asked of a province or a country over the march: a fifth of a drawn country's Kyr).
// A generator still writes lines (the country's other declarations): a declaration made here is a line marked as
// such, carrying its value and the Kyr it stands for (written apart, for inspection), never parsed; then, of its
// RegionTracts, each stretch's Passage and Observe (the next by bytes, an eighth of a country between them). Then, by
// the declarations the grammar still matched on a fresh world (scripts/performance/fresh-start.ts --shapes: Initially
// Assert 1 683, Observe 1 126 on s0), the facts a country begins with (Initially, the design's second construct).
// provenance: which generator made it, of which construct (diagnostics name it where no source line does); authored:
// the template's file and line it was filled from, only where an author's tool asks for them (never in play).
export interface Provenance { generator: string; construct: string; authored?: Authored }
// at: where its line was in the file's text, by the character (see parted); a passage is the parser's own field for
// it, declared as the line would be, an observation and a topic the Module elements their lines make.
// An initial, the Change its Initially line makes (a fact a generator asserts with no Kyr of its own: its Kyr, kyr,
// written only when asked, DeclaredLines.kyr); a field, a declaration's as the parser makes it of its line (a
// Topic put once, a Place), declared as the line's is (ModuleDeclarations.declare: a topic's latch, its asking again);
// or any declaration of a template's, its field filled from the template's holes (TemplateShapes).
export type DeclaredField = { field: 'action'; value: Operator & { once: true } } | { field: 'place'; value: Entity }
  | Field;
export type Declared = ({ observation: Observation } | { action: Operator } | { passage: PassageSpec }
  | { initial: Change } | { field: DeclaredField })
  & { kyr?: string; provenance: Provenance; at?: number; joined?: true; pad?: number; follows?: true };
// pad: the characters its writer's line held besides its Kyr's own (the newlines of one line that stood for several),
// counted in its width, so that a country's files part where they did when it was that text (RegionWriter.files);
// follows: it was written on the line after the one before it, in one line of its writer's, and so is never where a
// file is parted (see follows).
// One file's declarations made here. Each keeps its place among the file's own by where its line was (at): a file's
// observations and actions are made by many of its declarations (a thing's states, a discovery's finds, a thing's
// changes), in the order they are written, so the parser declares each value as it comes to that place, between the
// text's declarations (ModuleParser.parse), and the text holds nothing for it. (It had held a stub declaration for
// each, which kept the order and the parse's cost, which goes by declarations: generated-ir.md.)
export interface FileSource { file: string; declared: Declared[] }
// A topic as a generator says it: the parser's Topic, without its optional parts (travelling, answering, grave). when:
// its condition as Kyr (read once for each text) or made; once: put once; then: what discussing it does, where that
// is not to teach what it knows (each fact known, and told by its keeper).
export interface TopicSpec {
  id: string; keeper: string; title: string; when: string | Predicate; says: string; knows: string[]; once?: boolean;
  then?: Change[];
}
export class ModuleSource {
  private static readonly mark = DeclaredLines.mark;
  // Written as their Kyr instead, to be parsed as before: the text the values stand for, for the differential
  // harness that holds the two to one module (test/generated-ir), and for nothing in play.
  static asText = false;
  // Lines filled from a template are made values only while a module's files are written so (written: RegionWriter.
  // files), where each file is parted and its values written beside it; anywhere else (a fixture, a tool that reads the
  // lines as words) they are their text.
  private static writing = 0;
  // How many of a template family's declarations have been made as values (by its generator's first word: what
  // test/generated-ir reads).
  static readonly templated = new Map<string, number>();
  // How lines are written now (as their Kyr, as values, or as text), for what keeps lines written (RegionWriter.own).
  static get mode(): string { return ModuleSource.asText ? 'text' : ModuleSource.writing ? 'values' : 'lines'; }
  static written<T>(run: () => T): T {
    ModuleSource.writing++;
    try { return run(); } finally { ModuleSource.writing--; }
  }
  // A line standing for an Observe made as a value.
  static observe(observation: Observation, kyr: string, provenance: Provenance): string {
    return ModuleSource.asText ? kyr : ModuleSource.line({ observation, kyr, provenance });
  }
  // A line standing for a Passage made as a value: the parser's field for its line.
  static passage(passage: PassageSpec, kyr: string, provenance: Provenance): string {
    return ModuleSource.asText ? kyr : ModuleSource.line({ passage, kyr, provenance });
  }
  // A line standing for a declaration made as the parser's field for its line.
  static field(field: DeclaredField, kyr: string, provenance: Provenance, pad = 0): string {
    return ModuleSource.asText ? kyr : ModuleSource.line({ field, kyr, provenance, ...pad ? { pad } : {} });
  }
  // A line standing for an Initially made as a value: the Change its line makes.
  static initially(initial: Change, kyr: string, provenance: Provenance): string {
    return ModuleSource.asText ? kyr : ModuleSource.line({ initial, kyr, provenance });
  }
  // Lines a generator filled from a template (filled: KyrTemplates.fill's, line for line), each declaration in them
  // made as the field its text parses to, from the template's own Kyr read once with its placeholders as holes
  // (TemplateShapes; OR-1900), where it is one; the rest as their text.
  // provenance: of them all, or of each by the line it begins on (where its author's place is asked for).
  static filled(lines: readonly string[], values: Record<string, string>, filled: string[],
    provenance: Provenance | ((line: number) => Provenance)): string[] {
    const held = ModuleSource.asText || !ModuleSource.writing ? undefined : TemplateShapes.declared(lines, values);
    if (!held) { return filled; }
    const each = typeof provenance === 'function', family = (each ? provenance(0) : provenance).generator.split(' ')[0]!, made = held.filter(h => h.field).length;
    ModuleSource.templated.set(family, (ModuleSource.templated.get(family) ?? 0) + made);
    // Declarations that share a line (TemplateShapes) are its one line: its values where each is one, else its text.
    return TemplateShapes.grouped(held).flatMap(group => {
      const from = group[0]!.from, to = Math.max(...group.map(h => h.to)), kyr = filled.slice(from, to + 1);
      const by = each ? provenance(from) : provenance;
      return group.every(h => h.field) ? [DeclaredLines.several(group.map((h, i) => ({ field: h.field!,
        kyr: i ? '' : kyr.join('\n'), provenance: by, ...i ? { joined: true as const } : {} })))] : kyr;
    });
  }
  // `Initially Assert <name>(<args>).`, made as the fact its line asserts.
  // Its own line, its value in so many words, never JSON and with no Kyr written beside it (DeclaredLines.fact,
  // OR-8067); as its Kyr where values are written so (asText).
  static asserted(provenance: Provenance, name: string, ...args: string[]): string {
    return ModuleSource.asText ? `  Initially Assert ${name}(${args.join(', ')}).`
      : DeclaredLines.asserted(provenance.generator, name, args);
  }
  // An Observe made as a value with its Kyr written from it (`Observe <id> at <place>[ as <aspect>] when <condition>
  // "<text>"[ teaches <fact>].`): a generator that says only the value writes no Kyr of its own (OR-2155).
  static observed(o: Observation, provenance: Provenance): string {
    const kyr = `  Observe ${o.id} at ${o.place}${o.aspect ? ` as ${o.aspect}` : ''} when ${ModuleSource.condition(o.when)} `
      + `${JSON.stringify(o.text)}${o.teaches ? ` teaches ${o.teaches}` : ''}.`;
    return ModuleSource.observe(o, kyr, provenance);
  }
  // A condition as it is written, in brackets only where they are needed (a and (b or c)): not as ModuleWriter
  // brackets every part.
  static condition(p: Predicate): string {
    if (p.kind === 'and' || p.kind === 'or') {
      return `${ModuleSource.part(p.left, p.kind, true)} ${p.kind} ${ModuleSource.part(p.right, p.kind, false)}`;
    }
    if (p.kind === 'not') {
      const v = p.value, bare = v.kind === 'call' || v.kind === 'boolean' || v.kind === 'not';
      return `not ${bare ? ModuleSource.condition(v) : `(${ModuleSource.condition(v)})`}`;
    }
    return ModuleWriter.predicate(p);
  }
  // One side of an and or an or: bare unless it is another (the right of a like one, as the parser groups it, bare).
  private static part(p: Predicate, kind: 'and' | 'or', left: boolean): string {
    const bare = (p.kind !== 'and' && p.kind !== 'or') || (!left && p.kind === kind);
    return bare ? ModuleSource.condition(p) : `(${ModuleSource.condition(p)})`;
  }
  // `Entity <id>: <type> "<name>".`, made as the field its line is (a town's quarter: RegionQuarters).
  static entity(provenance: Provenance, id: string, type: string, name: string): string {
    return ModuleSource.field({ field: 'entity', value: { id, type, name } },
      `  Entity ${id}: ${type} ${JSON.stringify(name)}.`, provenance);
  }
  // `Place <id> "<name>" is <kind>[ within <parent>][ <shelter>].`, made as the field its line is (a town's rooms,
  // a country's own place: OR-8067; a building's rooms: BuildingRecords).
  static place(provenance: Provenance, p: { id: string; name: string; kind: string; parent?: string;
    shelter?: string }): string {
    const space = { kind: p.kind, ...p.parent ? { parent: p.parent } : {}, ...p.shelter ? { shelter: p.shelter } : {} };
    return ModuleSource.field({ field: 'place', value: { id: p.id, name: p.name, type: 'place', space } as Entity },
      `  Place ${p.id} ${JSON.stringify(p.name)} is ${p.kind}${p.parent ? ` within ${p.parent}` : ''}`
      + `${p.shelter ? ` ${p.shelter}` : ''}.`, provenance);
  }
  // `Passage <id> "<name>" is <kind> between <a> and <b>[ hidden until <fact>].`, made as the parser's field for its
  // line (a door).
  static door(provenance: Provenance, d: { id: string; name: string; kind: string; sides: [string, string];
    hidden?: string }): string {
    const [a, b] = d.sides, { hidden } = d;
    return ModuleSource.passage({ id: d.id, name: d.name, sides: [a, b], oneWay: false, kind: d.kind,
      ...hidden ? { hidden } : {} }, `  Passage ${d.id} ${JSON.stringify(d.name)} is ${d.kind} between ${a} and ${b}`
      + `${hidden ? ` hidden until ${hidden}` : ''}.`, provenance);
  }
  // `Item <id> "<name>" is <kind> at|in <place>[ hidden until <fact>].`, made as the field its line is (a cache's
  // find, a band's carried things: OR-8067).
  static item(provenance: Provenance, i: { id: string; name: string; kind: string; place: string; inside?: boolean;
    hidden?: string }): string {
    const value = { id: i.id, kind: i.kind, place: i.place, ...i.inside ? { inside: true } : {},
      ...i.hidden ? { hidden: i.hidden } : {}, name: i.name };
    return ModuleSource.field({ field: 'item', value }, `  Item ${i.id} ${JSON.stringify(i.name)} is ${i.kind} `
      + `${i.inside ? 'in' : 'at'} ${i.place}${i.hidden ? ` hidden until ${i.hidden}` : ''}.`, provenance);
  }
  // `Discovery <id> "<text>"[ { Source <id> "<text>" at <place> readable by <readers>. … Found by searching <place>
  // "<text>". … }]`, made as the field its lines are; as its Kyr, each of its lines its own, as a writer's lines are
  // (a country's files part where they did). A source: a notice nailed up where it is read (RegionBorders).
  static discovery(provenance: Provenance, d: { id: string; text: string; found?: { place: string; text: string }[];
    sources?: { id: string; text: string; place: string; readers: string[] }[] }): string[] {
    const q = JSON.stringify, found = d.found?.length ? d.found : undefined;
    const sources = d.sources?.length ? d.sources : undefined;
    const kyr = found || sources ? [`  Discovery ${d.id} ${q(d.text)} {`,
      ...(sources ?? []).map(s => `    Source ${s.id} ${q(s.text)} at ${s.place} readable by ${s.readers.join(', ')}.`),
      ...(found ?? []).map(f => `    Found by searching ${f.place} ${q(f.text)}.`), '  }'].join('\n')
      : `  Discovery ${d.id} ${q(d.text)}.`;
    if (ModuleSource.asText) { return kyr.split('\n'); }
    return [ModuleSource.field({ field: 'information', value: { id: d.id, text: d.text,
      sources: (sources ?? []).map(s => ({ ...s, readers: [...s.readers] })),
      ...found ? { found: found.map(f => ({ ...f })) } : {} } }, kyr, provenance)];
  }
  // `Person <id> "<name>" at <place> { <parts> }`, made as the field its line is (PersonParser.made of each part's
  // field, PersonParts): on one line, or in a block of three (its parts on the line between); as its Kyr, each of its
  // lines its own (a townsperson, a denned beast: OR-8067).
  static person(provenance: Provenance, p: { id: string; name: string; at: string; parts: readonly PersonPart[];
    block?: true }): string[] {
    const head = `  Person ${p.id} ${JSON.stringify(p.name)} at ${p.at} {`, said = PersonParts.said(p.parts);
    const kyr = p.block ? [head, `    ${said}`, '  }'].join('\n') : `${head} ${said} }`;
    if (ModuleSource.asText) { return kyr.split('\n'); }
    const field = PersonParser.made(p.id, p.name, p.at, p.parts.map(w => PersonParts.field(w)));
    return [ModuleSource.field(field as DeclaredField, kyr, provenance)];
  }
  // `Milestone <id> "<title>" worth <n> when <condition>.`, made as the field its line is (a site found: OR-8067).
  static milestone(provenance: Provenance, m: { id: string; title: string; worth: number; when: Predicate }): string {
    return ModuleSource.field({ field: 'milestone', value: { id: m.id, title: m.title, worth: m.worth, when: m.when } },
      `  Milestone ${m.id} ${JSON.stringify(m.title)} worth ${m.worth} when ${ModuleSource.condition(m.when)}.`,
      provenance);
  }
  // `Thing <id> "<name>" at|on <place or way>[ is <kind>] { State <id>[ blocking] "<text>". … Change <id> "<label>"
  // from <state> to <state> needing <kind>. … }`, made as the field its lines are (the country's sky: OR-8067; what
  // shuts a building's way: BuildingRecords). Its words written as a template fills a string (a brace escaped,
  // KyrTemplates.fill), and read as the parser reads them (an escaped brace one that names nothing: KyrText.brace).
  static thing(provenance: Provenance, t: { id: string; name: string; at: string; kind?: string; on?: true;
    states: { id: string; text: string; flags?: string[] }[];
    changes?: { id: string; label: string; from: string; to: string; needs: string[] }[] }): string[] {
    // (Its states were its writer's one line, and their newlines that line's: its pad.)
    const said = ModuleSource.filledString, read = ModuleSource.filledRead;
    const anchor = t.on ? 'on' : 'at';
    const lines = [`  Thing ${t.id} ${said(t.name)} ${anchor} ${t.at}${t.kind ? ` is ${t.kind}` : ''} {`,
      t.states.map(x => `    State ${[x.id, ...x.flags ?? []].join(' ')} ${said(x.text)}.`).join('\n'),
      ...(t.changes ?? []).map(c => `    Change ${c.id} ${said(c.label)} from ${c.from} to ${c.to} needing `
        + `${c.needs.join(' or ')}.`), '  }'], kyr = lines.join('\n');
    if (ModuleSource.asText) { return lines; }
    return [ModuleSource.field({ field: 'thing', value: { id: t.id, name: read(t.name), type: t.kind ?? 'thing',
      site: { anchor, id: t.at }, states: t.states.map(x => ({ id: x.id, flags: x.flags ?? [], text: read(x.text) })),
      changes: (t.changes ?? []).map(c => ({ ...c, label: read(c.label) })) } }, kyr, provenance,
    Math.max(0, t.states.length - 1))];
  }
  // Words as a template fills them into a string (a quote, a backslash and a brace escaped: KyrTemplates.fill), and
  // as the parser reads that string back (an escaped brace one that names nothing: KyrText.brace).
  private static filledString(text: string): string { return `"${text.replace(/["\\{}]/g, '\\$&')}"`; }
  private static filledRead(text: string): string {
    return text.replace(/\{/g, KyrText.brace[0]).replace(/\}/g, KyrText.brace[1]);
  }
  // `Description "<words>".`, made as the field its line is.
  static description(provenance: Provenance, words: string): string {
    return ModuleSource.field({ field: 'description', value: words }, `  Description ${JSON.stringify(words)}.`,
      provenance);
  }
  // The lines standing for a Topic made as a value: its condition is the generator's few words, read as the parser
  // reads a predicate, once for each text (each keeper of the country asked of one land beyond has the same: fifteen
  // parses of each had put a cold set-out over its predicate budget, 1072 of 1000); its words and what it teaches
  // given whole (the bytes were its words).
  static topic(t: TopicSpec, kyr: string[], provenance: Provenance): string[] {
    if (ModuleSource.asText) { return kyr; }
    const told: Change[] = t.then ?? t.knows.flatMap(k => [ModuleSource.assert('knows', 'actor', k),
      ModuleSource.assert('toldBy', 'actor', t.keeper, k)]);
    const when = typeof t.when === 'string' ? TemplatedPredicates.of(t.when, '', ModuleParser.predicate) : t.when;
    const action = { id: t.id, name: t.title, description: '', speaker: t.keeper, topic: true, report: t.says,
      ...t.once ? { once: true } : {}, parameters: [{ name: 'actor', type: 'group' }, { name: 'site', type: 'place' }],
      requires: { kind: 'and', left: TemplatedPredicates.topic(t.keeper, false, ModuleParser.predicate), right: when },
      success: told, failure: [], cost: 1, time: 0 } as unknown as Operator & { once: true };
    // (Where a writer's one line held its several, their newlines are its pad.)
    const pad = kyr.reduce((n, k) => n + k.split('\n').length - 1, 0);
    return [ModuleSource.line({ ...t.once ? { field: { field: 'action' as const, value: action } } : { action },
      kyr: kyr.join('\n'), provenance, ...pad ? { pad } : {} })];
  }
  // Declarations a generator writes on one line (`Initially Assert a(x). Initially Set b(x) to 3.`), as that one line
  // (DeclaredLines.several): each its value, the first carrying the line's Kyr, so every line after keeps its number.
  // follows: on the line after another's in one line of its writer's (the newline between them its pad).
  static sharing(ds: readonly Declared[], follows = false): string {
    const kyr = ds.map((d, i) => i ? DeclaredLines.kyr(d).trim() : DeclaredLines.kyr(d)).join(' ');
    return ModuleSource.asText ? kyr : DeclaredLines.several(ds.map((d, i) => i ? { ...d, kyr: '', joined: true as const }
      : { ...d, kyr, ...follows ? { pad: 1, follows: true as const } : {} }));
  }
  // Whether a writer's line is a value written on the line after the one before it (see Declared's follows).
  static follows(line: string): boolean { return ModuleSource.is(line) && line.includes('"follows":true'); }
  // An initial value, as the parser makes `Initially Set <name>(<args>) to <n>.`
  static set(name: string, args: string[], n: number): Change {
    return { kind: 'set', call: { kind: 'call', name, args }, value: { kind: 'number', value: n } } as Change;
  }
  // A change of one fact, as the parser makes `Assert <name>(<args>).` (or Retract).
  static change(kind: 'assert' | 'retract', name: string, ...args: string[]): Change {
    return { kind, call: { kind: 'call', name, args } };
  }
  // Conditions all to hold, as the parser makes `a and b and c` (to the right: a and (b and c)).
  static all(...conditions: Predicate[]): Predicate {
    return conditions.reduceRight((right, left) => ({ kind: 'and', left, right }));
  }
  private static assert(name: string, ...args: string[]): Change { return ModuleSource.change('assert', name, ...args); }
  // A declaration as its line, read back from its words each time: a memo of the lines met lately held 40 MB and saved
  // no measurable time (cache-spike.md, 7 December).
  private static line(d: Declared): string { return `${ModuleSource.mark}${JSON.stringify(d)}`; }
  // A declaration's line as it is made: its value, or its Kyr where values are written as their Kyr (asText).
  static value(d: Declared): string { return ModuleSource.asText ? DeclaredLines.kyr(d) : ModuleSource.line(d); }
  static is(line: string): boolean { return DeclaredLines.is(line); }
  // A writer's line that declares a kind of its module's own (`Kind delver_token "a Delver's token" is …`, `Species
  // …`), as its Kyr or as a value (OR-8067): what a country's first file holds first (RegionWriter.files).
  static ownKind(line: string): boolean {
    if (!line.startsWith(DeclaredLines.mark)) { return /^\s*(Kind|Species) [A-Za-z_][\w]* "/.test(line); }
    // (Of several on one line, the first, as the line's Kyr begins with it.)
    return /^\{("several":\[\{)?"field":\{"field":"local(kind|species)"/.test(line.slice(DeclaredLines.mark.length));
  }
  static read(line: string): Declared { return DeclaredLines.read(line); }
  // A value's line as the Kyr it stands for (written now, for a fact: DeclaredLines.kyr).
  static twin(line: string): string { return DeclaredLines.twin(line); }
  // How wide a value's line is as its Kyr (a file is parted by its size), without writing a fact's Kyr.
  static width(line: string): number { return DeclaredLines.wide(line); }
  // A writer's lines as Kyr, each value written as its line (for inspection, and for what reads a writer's words).
  static text(lines: readonly string[]): string[] {
    return lines.map(l => ModuleSource.is(l) ? ModuleSource.twin(l) : l);
  }
  // A file's lines parted: the text to be parsed, and what was declared, each at the character where its line would
  // have begun (start: where the first line begins in the file, after its head). A declaration's lines are kept in the
  // text as empty ones, so that what follows it keeps its line (a situation's record says the line it was written on:
  // SemanticRecords), and the grammar has only white space to pass over for it.
  static parted(file: string, lines: string[], start = 0): { text: string[]; source: FileSource } {
    const { text, ir } = ModuleSource.filed(file, lines, start);
    return { text, source: ir ? JSON.parse(ir) as FileSource : { file, declared: [] } };
  }
  // The same as what is written of it: beside the text, what was declared (ir, the FileSource as JSON, each value as
  // its line has it, never read to be written again) and the Kyr it stands for; neither where nothing was.
  static filed(file: string, lines: readonly string[], start = 0): { text: string[]; ir?: string; kyr?: string } {
    const text: string[] = [], declared: string[] = [], kyr: string[] = [];
    let at = start;
    for (const line of lines) {
      if (!ModuleSource.is(line)) { text.push(line); at += line.length + 1; continue; }
      const twin = ModuleSource.twin(line);
      declared.push(DeclaredLines.placed(line, at)); kyr.push(twin);
      for (let i = twin.indexOf('\n'); i >= 0; i = twin.indexOf('\n', i + 1)) { text.push(''); at++; }
      text.push(''); at++;
    }
    return { text, ...declared.length ? { ir: `{"file":${JSON.stringify(file)},"declared":[${declared.join(',')}]}`,
      kyr: kyr.join('\n') } : {} };
  }
  // What was declared for each of a module's own files as values, in their order (none where nothing was), read from
  // beside them as its manifest names them (ir): for its loading, and for the composer reading its places and ways.
  // (A memo of the files read held 49 MB, and was never hit under a budget with no time lost: cache-spike.md, 7
  // December.)
  static sources(manifest: { source: string | string[]; ir?: Record<string, string> }, path: string,
    source: { read(path: string): Promise<string>; resolve(relative: string, from?: string): string }):
    Promise<(FileValues | undefined)[]> {
    const files = typeof manifest.source === 'string' ? [manifest.source] : manifest.source;
    return Promise.all(files.map(async f => manifest.ir?.[f]
      ? new FileValues(await source.read(source.resolve(manifest.ir[f], path))) : undefined));
  }
  // A file's text with what was declared beside it put back where its lines were (see parted): the file as its writer
  // wrote it, for what reads a file's words (who the country's people are, as they come).
  // In one pass from the start, each declaration's Kyr in place of its empty lines (put back from the end, each into
  // the whole text made so far, a country's files had cost some 0.15 s of an s0 start); from the end, as before,
  // where two declarations' lines overlap (no file parted so: see parted).
  static whole(text: string, source: FileSource | undefined): string {
    const declared = [...source?.declared ?? []].sort((a, b) => (a.at ?? 0) - (b.at ?? 0)), parts: string[] = [];
    let from = 0;
    for (const d of declared) {
      const at = d.at ?? 0;
      if (d.joined) { continue; }
      if (at < from) { return ModuleSource.backward(text, declared); }
      parts.push(text.slice(from, at), DeclaredLines.kyr(d), '\n'); from = at + DeclaredLines.lines(d);
    }
    parts.push(text.slice(from));
    return parts.join('');
  }
  private static backward(text: string, declared: readonly Declared[]): string {
    let out = text;
    for (const d of [...declared].filter(x => !x.joined).sort((a, b) => (b.at ?? 0) - (a.at ?? 0))) {
      const at = d.at ?? 0;
      out = `${out.slice(0, at)}${DeclaredLines.kyr(d)}\n${out.slice(at + DeclaredLines.lines(d))}`;
    }
    return out;
  }
}

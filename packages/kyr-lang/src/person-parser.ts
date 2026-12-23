import type * as ohm from 'ohm-js';
import { WorldReceipts } from './world-receipts';
import { ModuleParser } from './module-parser'; import { ModuleGrammar } from './module-grammar';
import { InformationParser } from './information-parser';
import { PersonFields } from './person-fields';
import { WorldConstructs, type ThingSpec } from './world-constructs';
import type { VocabularyContext } from './vocabulary';
import { ModuleWriter } from './module-writer';
import type { Change, Module, Person, Predicate } from './module';
import { ObjectParser } from './object-parser';

type Node = ohm.Node;
type Field = { field: string; value: unknown };
// A person's words, and when they are said, if not always (Leaves "…" when …).
interface Manner { lines?: import('./module').EventLine[]; kind: string; text: string; when?: Predicate; place?: string }
// The Person declaration of the Kyr grammar: who someone is (a role, an ancestry and calling or a species, how many
// and what each is called, what they carry, offer and sell), and how they enter a module.
export class PersonParser {
  // A topic raised once, or only while the speaker travels with the company; an action spoken by someone.
  static TopicOnce(_once: Node) { return true; }
  // How a topic is put: once (asked again for the same answer), or once only (never asked again).
  static TopicPut(_once: Node, only: Node): 'once' | 'only' { return only.children.length ? 'only' : 'once'; }
  static Speaker(_s: Node, id: Node, _dot: Node): Field { return { field: 'speaker', value: id.sourceString }; }
  // How the act is taken, where not by a tap (Press hold. Press long.: OR-1975's presses, taught by the oubliette's
  // matches): a hold of 650 ms, or the long one of four seconds.
  static Press(_p: Node, how: Node, _dot: Node): Field { return { field: 'press', value: how.sourceString }; }
  // What cannot be undone, said before it is done (Grave "Hightown comes down where it is."): the page asks first.
  static Grave(_g: Node, text: Node, _dot: Node): Field {
    return { field: 'grave', value: (text as unknown as { ast(): unknown }).ast() as string };
  }
  // What a topic is beside its words: put once, or once only (never asked again, whatever it did: The Third Night's
  // friction 6, a question whose subject had gone was offered again); grave, as written before its Says or after; the
  // answer to a question the company has been put (`answering ask_bound`).
  // And what it says when asked again, where it says otherwise (Says "…" again "…": R60).
  static topic(once: Node, graves: Node[], answering: Node, again: Node): { once?: true; only?: true; grave?: string;
    answers?: string; again?: string } {
    const otherwise = again.children.map(a => ModuleGrammar.ast(a.children[1]!) as string)[0];
    const grave = graves.flatMap(o => o.children).map(g => (ModuleGrammar.ast(g) as Field).value as string)[0];
    const answers = answering.children.map(a => ModuleGrammar.ast(a) as string)[0];
    const put = once.children.map(o => ModuleGrammar.ast(o) as 'once' | 'only')[0];
    return { ...put ? { once: true } : {}, ...put === 'only' ? { only: true } : {}, ...grave ? { grave } : {},
      ...answers ? { answers } : {}, ...otherwise === undefined ? {} : { again: otherwise } };
  }
  static readonly actions = {
    PersonTemperament: PersonParser.PersonTemperament, PersonWords: PersonParser.PersonWords,
    PersonCry: PersonParser.PersonCry,
    PersonWhere_at: PersonParser.PersonAt, PersonWhere_nowhere: PersonParser.PersonNowhere,
    PersonArrival: PersonParser.PersonArrival, ArrivalAt: PersonParser.PersonAt,
  };
  // Person = "Person" ident string PersonWhere "{" PersonPart* "}"
  static person(id: Node, name: Node, where: Node, parts: Node): Field {
    return PersonParser.made(id.sourceString, ModuleGrammar.ast(name) as string, ModuleGrammar.ast(where) as
      string | undefined, parts.children.map(n => ModuleGrammar.ast(n) as Field));
  }
  // A Person of its parts, each the parser's own field (PersonFields: a scene's cast hands them over so, OR-8413).
  static made(id: string, name: string, place: string | undefined, parts: Field[]): Field {
    const p: Person = { id, name, ...place ? { place } : {},
      raceId: 'human', classId: 'commoner', level: 1, actions: [] };
    const spec: ThingSpec = { id: p.id, name: p.name, type: 'group', states: [], changes: [] };
    const seen = new Set<string>(), authored: string[] = [], manner: Manner[] = [];
    for (const original of parts) {
      const part = { ...original };
      if (['state', 'change', 'hurts', 'guards'].includes(part.field)) { ObjectParser.thingPart(spec, part); continue; }
      if (part.field === 'offers' || part.field === 'sells' || part.field === 'buys') {
        ((p as unknown as Record<string, unknown[]>)[part.field] ??= []).push(part.value); continue;
      }
      if (part.field === 'persona') { p.persona = PersonParser.graded(p.id, p.persona, part.value as [string, number][]); continue; }
      if (part.field === 'wants') { (p.wants ??= []).push(part.value as string); continue; }
      if (part.field === 'roles') { (p.roles ??= []).push(part.value as NonNullable<Person['roles']>[number]); continue; }
      if (part.field === 'words' || part.field === 'haunt') { manner.push(part.value as Manner); continue; }
      if (part.field === 'arrival') { p.arrives = part.value as NonNullable<Person['arrives']>; continue; }
      if (part.field === 'traits' || part.field === 'gear' || part.field === 'variations') {
        const list = ((p as unknown as Record<string, string[]>)[part.field] ??= []);
        list.push(part.value as string);
        if (!authored.includes(part.field)) { authored.push(part.field); }
        continue;
      }
      if (part.field === 'device') { p.device = true; part.field = 'species'; }
      if (part.field === 'species' || part.field === 'creature') {
        if (seen.has('raceId') || seen.has('classId')) { throw new Error(`${p.id}: a species has no ancestry or calling`); }
        if (part.field === 'creature') {
          p.creature = part.value as Record<string, string | number>;
          delete p.raceId; delete p.classId;
          seen.add('raceId'); seen.add('classId'); continue;
        }
        p.raceId = part.value as string; delete p.classId;
        authored.push('raceId'); seen.add('raceId'); seen.add('classId');
        continue;
      }
      if (['raceId', 'classId'].includes(part.field) && seen.has(part.field)) {
        throw new Error(`${p.id}: a species has no ancestry or calling`);
      }
      if (['raceId', 'classId', 'level', 'professionId', 'backgroundId', 'aspect', 'template'].includes(part.field)) {
        authored.push(part.field);
      }
      if (seen.has(part.field)) { throw new Error(`Duplicate Person field ${part.field} for ${p.id}`); }
      seen.add(part.field); Object.assign(p, { [part.field]: part.value });
    }
    return { field: 'person', value: { ...p, ...(authored.length ? { authored } : {}), spec, manner } };
  }
  // How a creature meets a company, said with it: its temperament, its words (a warning, an onslaught, a flinch, a
  // plea, and what it says on seeing what is its own, or its master's, in the company's hands) and its haunts (where
  // its lair and refuge are, what it fears), for the inhabitants and belongings rules.
  static PersonAt(_at: Node, place: Node): string { return place.sourceString; }
  // Nowhere: not yet come into the story, or gone from it. Not at any place, they cannot be met, spoken to or seen
  // from the road (Madame Sallow had stood in a hedge before her entrance: Wapshott's Circus's 4, WPC-04).
  static PersonNowhere(_nowhere: Node): undefined { return undefined; }
  // Where and when they come into the story (`Arrives at phoenix_house when hour(clock) >= 17.`): until then nowhere,
  // and warning no one (the Phoenix's wardens, sat in their house from the first minute: Quittance's 29, QTC-29).
  static PersonArrival(_a: Node, at: Node, when: Node, _dot: Node): Field {
    return PersonFields.arrival(ModuleGrammar.ast(at) as string, ModuleGrammar.ast(when) as Predicate);
  }
  static PersonTemperament(_t: Node, id: Node, _dot: Node): Field { return PersonFields.temperament(id.sourceString); }
  // How they carry themselves (proud, grim, cheerful…), and the words they are spoken of in (he, she, they, it).
  static PersonManner(_m: Node, id: Node, _dot: Node): Field { return PersonFields.manner(id.sourceString); }
  static PersonPronouns(_p: Node, id: Node, _dot: Node): Field { return PersonFields.pronouns(id.sourceString); }
  static PersonCry(word: Node, passage: Node, when: Node, _dot: Node): Field {
    const { text, lines } = InformationParser.told(passage);
    return PersonFields.words(word.sourceString, text,
      when.children[0] ? ModuleGrammar.ast(when.children[0]) as Predicate : undefined, lines);
  }
  static PersonWords(word: Node, text: Node, when: Node, _dot: Node): Field {
    return PersonFields.words(word.sourceString, ModuleGrammar.ast(text) as string,
      when.children[0] ? ModuleGrammar.ast(when.children[0]) as Predicate : undefined);
  }
  // What someone says to a company that comes back (What Tessary Owes' W18); of several, each with its when, the first
  // that holds (R57: "Raistrick has opened the book, now that you have found the ash").
  static PersonAgain(words: Node, when: Node, _dot: Node): Field {
    return PersonFields.words('GreetsAgain', ModuleGrammar.ast(words) as string,
      when.children[0] ? ModuleGrammar.ast(when.children[0]) as Predicate : undefined);
  }
  static GreetsAgain(_greets: Node, _again: Node, text: Node): string { return ModuleGrammar.ast(text) as string; }
  // What a rule says, and what it says each time after the first the company hears it, where that is shorter: a
  // nightly show told in full every night unless the author kept a fact of having seen it, and two rules (Wapshott's
  // Circus friction 26, WPC-26).
  // Each written after `then` is said in its turn after that, and round again (a parrot's repertoire, said in order:
  // Quittance's wk 2, QTC-A35, whose parrot took twenty rules and six measures).
  static RuleSays(_says: Node, text: Node, again: Node): { say: string; by?: string; again?: string; then?: string[] } {
    const after = again.children[0];
    const then = after?.children[2]?.children.map(t => ModuleGrammar.ast(t.children[1]!) as string);
    const line = ModuleGrammar.ast(text) as import('./module').EventLine;
    return { say: line.text, ...line.by ? { by: line.by } : {},
      ...after ? { again: ModuleGrammar.ast(after.children[1]!) as string } : {}, ...then?.length ? { then } : {} };
  }
  // What someone with the company says on coming somewhere that matters to them, once (A Winter in Carth's friction
  // 21: Hern came into the fold his whole story points at, and the page said only that he was there).
  static PersonRemarks(_r: Node, place: Node, text: Node, _dot: Node): Field {
    return { field: 'words', value: { kind: 'Remarks', place: place.sourceString, text: ModuleGrammar.ast(text) as string } };
  }
  // Where someone goes on leaving the company, said with their parting (the Grand Tour's Ha'penny, "gone into the
  // green", was still among those here: its friction X07).
  static PersonLeavesTo(_l: Node, words: Node, when: Node, _dot: Node): Field {
    const holds = when.children[0] ? { when: ModuleGrammar.ast(when.children[0]) as Predicate } : {};
    return { field: 'words', value: { kind: 'Leaves', ...ModuleGrammar.ast(words) as { text: string; place: string },
      ...holds } };
  }
  static LeavesTo(text: Node, _to: Node, place: Node) {
    return { text: ModuleGrammar.ast(text) as string, place: place.sourceString };
  }
  static PersonHaunt(word: Node, id: Node, _dot: Node): Field {
    return PersonFields.haunt(word.sourceString, id.sourceString);
  }
  static readonly manners: Record<string, string> = { Warns: 'warning', Arrives: 'arrival', Comes: 'onslaught',
    Flinches: 'flinch', Pleads: 'plea', Objects: 'objection', Resents: 'resentment', Joins: 'joining',
    Leaves: 'parting', Greets: 'greeting', GreetsAgain: 'regreeting', Farewell: 'farewelling', Likeness: 'likeness', Lair: 'lair',
    Refuge: 'refuge', Fears: 'fears', Manner: 'manner', Pronouns: 'pronouns' };
  private static manner(module: Module, id: string, temperament: string | undefined, manner: Manner[]) {
    if (temperament) { PersonParser.fact(module, 'temperament', id, `temper_${temperament}`); }
    for (const m of manner) {
      if (m.kind === 'Remarks') { PersonParser.remark(module, id, m); continue; }
      const relation = PersonParser.manners[m.kind]!;
      if (['Lair', 'Refuge', 'Fears', 'Manner', 'Pronouns'].includes(m.kind)) {
        PersonParser.fact(module, relation, id, m.text); continue;
      }
      // A second of the same (two Greets, each with its when) is words of its own (the Book of Faces' BOF-03).
      const first = `${id}_${relation}`, n = module.entities.filter(e => e.id === first || e.id.startsWith(`${first}_`)
        && /^\d+$/.test(e.id.slice(first.length + 1))).length, words = n ? `${first}_${n + 1}` : first;
      module.entities.push({ id: words, type: 'fact', name: m.text, ...m.lines ? { lines: m.lines } : {} });
      PersonParser.fact(module, relation, id, words);
      // Said only while it holds: a gaol door shutting on someone is no parting (A Winter in Carth's friction 8).
      if (m.when) { (module.queries ??= []).push({ name: `${words}_when`, parameters: [], body: m.when }); }
      if (m.kind === 'Leaves' && m.place) { PersonParser.goes(module, id, m.place, m.when ? `${words}_when()` : ''); }
    }
  }
  // One who has been with the company, and is with it no longer, goes where their parting says.
  private static goes(module: Module, id: string, place: string, when: string) {
    const been = `${id}_was_with`, call = ModuleWriter.call;
    module.relations.push({ name: been, types: [], exclusive: false, private: true });
    (module.rules ??= []).push({ id: been, effects: [{ kind: 'assert', call: call(been) }],
      when: ModuleParser.predicate(`company(?c) and (travelsWith(${id}, ?c) or following(${id}, ?c)) and not ${been}()`) },
    { id: `${id}_goes`, effects: [{ kind: 'retract', call: call(been) }, { kind: 'retract', call: call('at', id, '?p') },
      { kind: 'assert', call: call('at', id, place) }],
    when: ModuleParser.predicate(`${been}() and company(?c) and at(${id}, ?p) and not travelsWith(${id}, ?c)`
      + ` and not following(${id}, ?c)${when ? ` and ${when}` : ''}`) });
  }
  // Their coming, once, when its condition first holds: from wherever they were, or from nowhere, but not from among
  // the company. The shared rules say it as they come, in their own words, if the company is there (Arrives "…").
  private static arrives(module: Module, id: string, arrival: NonNullable<Person['arrives']>) {
    const rule = `${id}_arrives`, receipt = WorldReceipts.rule(module, rule), call = ModuleWriter.call;
    const first = this.and(arrival.when, { kind: 'not', value: receipt });
    const come = [{ kind: 'assert' as const, call: receipt }, { kind: 'assert' as const, call: call('at', id, arrival.place) }];
    (module.rules ??= []).push({ id: rule, effects: [come[0]!, { kind: 'retract', call: call('at', id, '?p') }, come[1]!],
      when: this.and(first, ModuleParser.predicate(`at(${id}, ?p)`)) },
    { id: `${rule}_from_nowhere`, effects: come,
      when: this.and(first, ModuleParser.predicate(
        `not at(${id}, ?q) and not travelsWith(${id}, ?c) and not following(${id}, ?c)`)) });
  }
  private static and(left: Predicate, right: Predicate): Predicate { return { kind: 'and', left, right }; }
  // Said when the company comes to the place with them, travelling with it or following it, once.
  private static remark(module: Module, id: string, m: Manner) {
    const latch = `${id}_remarks_${m.place}`;
    module.relations.push({ name: `${latch}_once`, types: [], exclusive: false, private: true });
    (module.rules ??= []).push({ id: latch, say: m.text,
      effects: [{ kind: 'assert', call: { kind: 'call', name: `${latch}_once`, args: [] } }],
      // One who has joined is able as a member, not as their own group, which is empty (The House That Grows' 4).
      when: ModuleParser.predicate(`company(?c) and at(?c, ${m.place}) and (travelsWith(${id}, ?c) or (following(${id}, ?c)`
        + ` and able(${id}))) and not ${latch}_once()`) });
  }
  private static fact(module: Module, name: string, ...args: string[]) {
    module.initial.push({ kind: 'assert', call: { kind: 'call', name, args } });
  }
  // Who someone is, said after their name; or who they are while something holds (Role "a goose, let out" when
  // freed(goose)), said instead while it does: What Tessary Owes' W20, a goose still "in a crate" once let out.
  static PersonRole(_r: Node, text: Node, when: Node, _dot: Node): Field {
    return PersonFields.role(ModuleGrammar.ast(text) as string,
      when.children.length ? ModuleGrammar.ast(when.children[0]!) as Predicate : undefined);
  }
  // What someone is called while something holds, in place of their name and role: "a woman in a grey shawl" until
  // she has said who she is, "the masked lady" while the mask is on (the Liberty of the Ice's friction 12; A Winter in
  // Carth's 5, which wrote the masked Lady as a second person).
  // It is one name, commas and all: the page tells a name from a role at its first comma ("Hob, the miller"), so a
  // comma in it is joined to what follows by a space that does not break, which reads the same (the Book of Faces'
  // BOF-02: "a woman in a grey half-mask, plaster to the elbows" had been two people).
  static PersonKnown(_k: Node, text: Node, when: Node, _dot: Node): Field {
    const role = (ModuleGrammar.ast(text) as string).replaceAll(', ', ',\u00a0');
    return { field: 'roles', value: { role, when: ModuleGrammar.ast(when) as Predicate, whole: true } };
  }
  static RoleWhen(_w: Node, p: Node) { return ModuleGrammar.ast(p); }
  static PersonRace(_r: Node, id: Node, _dot: Node): Field { return PersonFields.race(id.sourceString); }
  static PersonClass(_c: Node, id: Node, _dot: Node): Field { return PersonFields.calling(id.sourceString); }
  static PersonLevel(_l: Node, n: Node, _dot: Node): Field { return PersonFields.level(Number(n.sourceString)); }
  // A creature's kind (Species wolf), or a device set where it stands (Device turret): one body, made the same way.
  static PersonSpecies(word: Node, id: Node, _dot: Node): Field {
    return PersonFields.species(id.sourceString, word.sourceString === 'Device');
  }
  // Whom they are seen by: only a viewer for whom the condition holds (viewer is whoever is looking).
  static PersonSeen(_s: Node, _w: Node, predicate: Node, _dot: Node): Field {
    return { field: 'seen', value: PersonParser.viewer(ModuleGrammar.ast(predicate) as Predicate) };
  }
  private static viewer(p: Predicate): Predicate {
    switch (p.kind) {
      case 'call': return { ...p, args: p.args.map(a => a === 'viewer' ? '?viewer' : a) };
      case 'not': return { ...p, value: this.viewer(p.value) };
      case 'and': case 'or': return { ...p, left: this.viewer(p.left), right: this.viewer(p.right) };
      default: return p;
    }
  }
  // What makes this creature other than its kind: an aspect (an agile wolf), the dead of its kind (skeletal), or a
  // variation, any of them, one of each axis (Variant elder. Variant great.: data/catalog/variations.json).
  static PersonVariant(word: Node, id: Node, _dot: Node): Field {
    return PersonFields.variant(word.sourceString, id.sourceString);
  }
  static PersonCreature(_c: Node, list: Node, _dot: Node): Field {
    const params = list.asIteration().children.map(c => {
      const [name, value] = c.children as [Node, Node];
      const text = value.sourceString;
      return [name.sourceString, /^\d+$/.test(text) ? Number(text) : text] as const;
    });
    return { field: 'creature', value: Object.fromEntries(params) };
  }
  static PersonCount(_n: Node, n: Node, _dot: Node): Field { return PersonFields.count(Number(n.sourceString)); }
  // What each member of a numbered group is called, in order: "the sow", "her cub".
  static PersonCalled(_c: Node, list: Node, _dot: Node): Field {
    return { field: 'names', value: list.asIteration().children.map(c => ModuleGrammar.ast(c) as string) };
  }
  static PersonTrait(_t: Node, id: Node, _dot: Node): Field { return { field: 'traits', value: id.sourceString }; }
  // A kind of thing the person will take when it is given to them (a lost register, a dead ewe).
  static PersonWants(_w: Node, id: Node, _dot: Node): Field { return { field: 'wants', value: id.sourceString }; }
  static PersonCarries(_c: Node, id: Node, _dot: Node): Field { return PersonFields.carries(id.sourceString); }
  static PersonHorizon(_p: Node, n: Node, _steps: Node, _dot: Node): Field {
    return { field: 'horizon', value: Number(n.sourceString) };
  }
  static PersonPeaceable(_p: Node, _dot: Node): Field { return PersonFields.peaceable(); }
  static PersonPersona(_p: Node, list: Node, _dot: Node): Field {
    return PersonFields.persona(list.asIteration().children.map(g =>
      [g.children[0]!.sourceString, Number(g.children[1]!.sourceString)]));
  }
  // Each word once, each of 1 to 6 (a persona's scale: src/ports/persona.ts); which words there are is the symbol
  // table's to say (each a personaword of the shared rules: SymbolReferences).
  static graded(id: string, had: Record<string, number> | undefined,
    grades: [string, number][]): Record<string, number> {
    const out = { ...had };
    for (const [word, grade] of grades) {
      if (word in out) { throw new Error(`${id}: Persona ${word} given twice`); }
      if (!Number.isSafeInteger(grade) || grade < 1 || grade > 6) { throw new Error(`${id}: Persona ${word} ${grade}: a word is graded 1 to 6`); }
      out[word] = grade;
    }
    return out;
  }
  static PersonProfession(_p: Node, id: Node, _dot: Node): Field { return { field: 'professionId', value: id.sourceString }; }
  static PersonBackground(_p: Node, id: Node, _dot: Node): Field { return { field: 'backgroundId', value: id.sourceString }; }
  // OffersPart = "Offers" ident string "for" integer "coin" "."
  static offers(kind: Node, text: Node, fee: Node): Field {
    return { field: 'offers', value: { kind: kind.sourceString, text: ModuleGrammar.ast(text), fee: Number(fee.sourceString) } };
  }
  // SellsPart = "Sells" ident "for" integer "coin" "from" integer "."
  static sells(what: Node, fee: Node, stock: Node): Field {
    return { field: 'sells', value: { what: what.sourceString, fee: Number(fee.sourceString), stock: Number(stock.sourceString) } };
  }
  // What a pursuit's actor goes by, and how far ahead they plan, written with the errand for someone declared in a file
  // another author keeps (Quittance's sd 1, QTC-A31: `Uses go. Plans 14 steps.` could be written only in the person's
  // own declaration, and the lovers' schedules became teleporting rules).
  static using(ids: Node, plan: Node): { using: string[]; planning?: number } {
    const steps = plan.children[0]?.children[1]?.sourceString;
    return { using: ids.asIteration().children.map(ModuleGrammar.text), ...steps ? { planning: Number(steps) } : {} };
  }
  static PersonUses(_u: Node, ids: Node, _dot: Node): Field {
    return { field: 'actions', value: ids.asIteration().children.map(ModuleGrammar.text) };
  }
  // A person enters a module as a group where they stand, named for their role, with their states told near them.
  static declare(context: VocabularyContext, module: Module, value: unknown) {
    const { spec, peaceable, manner, temperament, ...p } = value as Person & { spec: ThingSpec; peaceable?: boolean;
      manner: Manner[]; temperament?: string };
    (module.people ??= []).push(p);
    PersonParser.manner(module, p.id, temperament, manner);
    // One nowhere who comes somewhere sets out their stock where they come.
    WorldConstructs.offers(module, { ...p, place: p.place ?? p.arrives?.place },
      kind => context.kind(kind));
    // A person's role follows their name ("Garth, shepherd"), unless it only repeats it, or it is what each
    // of a numbered group is ("a cave spider") rather than the group ("a sow bear and her grown cub").
    const each = (p.count ?? 1) > 1 && !/ and |,/.test(p.role ?? '');
    const said = !each && p.role?.toLowerCase() !== p.name.toLowerCase() ? p.role : undefined;
    // What they are called while something holds comes before who they are while something else does.
    const roles = p.roles?.toSorted((a, b) => Number(!!b.whole) - Number(!!a.whole));
    module.entities.push({ id: p.id, name: said ? `${p.name}, ${said}` : p.name, type: 'group',
      ...said ? { role: said } : {},
      ...roles ? { roles: roles.map(r => r.whole ? { name: r.role, when: r.when }
        : { name: `${p.name}, ${r.role}`, when: r.when, role: r.role }) } : {} });
    if (p.place) { module.initial.push({ kind: 'assert', call: { kind: 'call', name: 'at', args: [p.id, p.place] } }); }
    if (p.arrives) { PersonParser.arrives(module, p.id, p.arrives); }
    if (peaceable) { module.initial.push({ kind: 'assert', call: { kind: 'call', name: 'peaceable', args: [p.id] } }); }
    for (const kind of p.wants ?? []) {
      module.initial.push({ kind: 'assert', call: { kind: 'call', name: 'wants', args: [p.id, kind] } });
    }
    WorldConstructs.states(context, module, spec, { kind: 'near', id: p.id });
  }
  static company(module: Module, c: NonNullable<Module['company']>) {
    if (module.company) { throw new Error('A module declares at most one company'); }
    module.company = c;
    module.entities.push({ id: c.id, type: 'group', name: c.name });
    module.initial.push({ kind: 'assert', call: { kind: 'call', name: 'at', args: [c.id, c.place] } });
  }
  // What a topic teaches the company it learns from the speaker: each fact it comes to know is also told by them.
  static told(changes: Change[], speaker: string): Change[] {
    // Told only where it is known: a guarded one's teller under its guard (Change.when).
    return changes.flatMap(c => c.kind === 'assert' && c.call.name === 'knows' && c.call.args[0] === 'actor'
      ? [c, { kind: 'assert' as const, ...c.when ? { when: c.when } : {},
        call: { kind: 'call' as const, name: 'toldBy', args: ['actor', speaker, c.call.args[1]!] } }]
      : [c]);
  }
}

import { ModuleParser, ModuleSource, StagingRoles, TemplatedPredicates, type DeclaredField, type Module } from 'kyr-lang';
import { ElementDeclarations, type Being, type ElementDeclaration, type HoledLine, type Numeral,
  type Stages, type StagingDeclared, type Values, type Written } from './element-declarations';
import { HoledKyr, type HoledField } from './holed-kyr';

// What the parser's fields for the chain's constructs say, each where its own field has it.
interface Fielded { id: string; name: string; space: { parent: string };
  sides: [string, string]; minutes: Numeral; place: string; aspect: string; text: string; role: string; raceId: string;
  backgroundId: string; gear?: string[]; manner?: { text: string }[]; speaker: string; report: string; title: string;
  of: string; at: string; when?: object & { args?: string[] }; bindings: Record<string, string>; type: string;
  toward: string[]; call: { name: string; args: string[] }; requires: { right: { value?: unknown } }; say: string;
  teaches: string }

// The one place an element's declarations meet the language: its author's Kyr read into them (read), and each made
// into the field of today's Module that the parser makes of the same Kyr (field), which a country's files carry as a
// value (line). Whatever a declaration would lose of what was written is refused at its line, so that the two never
// differ: a construct here is only as wide as the chain uses it.
export class ElementLowering {
  static read(file: string, written: readonly HoledLine[]): Written[] {
    return HoledKyr.read(file, written).map(f => {
      const says = this.raised(f), whole = says && Object.values(says).every(x => x !== undefined);
      if (!whole || JSON.stringify(this.field(says)) !== JSON.stringify({ field: f.field, value: f.value })) {
        throw ElementDeclarations.fault(file, f.line, `${says ? `more is said of this ${says.is} than an element's has`
          : 'no element declares this'}: ${this.shapes}`);
      }
      return { line: f.line, says, lines: f.lines, holes: f.holes };
    });
  }
  private static readonly shapes = 'a Place (a room within, outdoors), a Passage (a path, taking minutes), an '
    + 'Observe (when true), a Person (Role, Ancestry, Background, Carries, Peaceable, Pronouns, Manner), a Topic '
    + '(when, once, that Says), a fact, an Initially Assert leadsTo or bringsUp of one, a Rule '
    + '(when it is brought up, that says and teaches it, or again, that says it), an Objective (when, toward) or a Stage';

  // A country's line for a declaration of an element's, its holes filled: its value, with the Kyr it stands for.
  static line(kind: string, w: Written, values: Values): string[] {
    const kyr = w.lines.map(l => l.text.replace(HoledKyr.token, (whole, _raw, name?: string) =>
      name && name in l.holes ? ElementDeclarations.value(values, name).replace(/["\\]/g, '\\$&') : whole)).join('\n');
    return ModuleSource.asText ? kyr.split('\n') : [ModuleSource.field(
      this.field(ElementDeclarations.filled(w, values)), kyr, { generator: `elements ${kind}`, construct: 'template' })];
  }

  // What a declaration is in a Module, as the parser makes it.
  static field(d: ElementDeclaration): DeclaredField {
    const [field, value] = this.lowered(d);
    return { field, value } as DeclaredField;
  }
  private static lowered(d: ElementDeclaration): [string, object] {
    switch (d.is) {
      case 'place': return ['place', { id: d.id, name: d.name, type: 'place',
        space: { kind: 'room', parent: d.within, shelter: 'outdoors' } }];
      case 'way': return ['passage', { id: d.id, name: d.name, sides: d.between, oneWay: false, kind: 'path',
        ticks: Math.max(1, Math.ceil(Number(d.minutes) / 10)), minutes: d.minutes }];
      case 'sight': return ['observation', { id: d.id, place: d.place, when: { kind: 'boolean', value: true },
        text: d.text, aspect: d.as }];
      case 'person': return ['person', { id: d.id, name: d.name, place: d.at, raceId: d.folk, classId: 'commoner',
        level: 1, actions: [], role: d.role, backgroundId: d.background,
        ...d.carries ? { gear: d.carries } : {}, peaceable: true,
        authored: ['raceId', 'backgroundId', ...d.carries ? ['gear'] : []],
        spec: { id: d.id, name: d.name, type: 'group', states: [], changes: [] },
        manner: [{ kind: 'Pronouns', text: `pron_${d.pronouns}` }, { kind: 'Manner', text: `manner_${d.manner}` }] }];
      case 'answer': return ['action', { id: d.id, name: d.asked, description: '', speaker: d.of, topic: true,
        report: d.says, once: true, parameters: [{ name: 'actor', type: 'group' }, { name: 'site', type: 'place' }],
        requires: { kind: 'and', left: TemplatedPredicates.topic(d.of, false, ModuleParser.predicate),
          right: d.when ?? this.always }, success: [], failure: [], cost: 1, time: 0 }];
      case 'fact': return ['entity', { id: d.id, type: 'fact', name: d.says }];
      case 'lead': return ['initial', this.asserted('leadsTo', d.id, d.to)];
      case 'teller': return ['initial', this.asserted('bringsUp', d.by, d.id)];
      case 'word': return ['rule', { id: d.id, when: this.bringing(d.teaches).call, effects: [
        this.asserted('toldBy', 'party', '?who', d.teaches), { ...this.bringing(d.teaches), kind: 'retract' }],
      say: d.says, teaches: d.teaches }];
      case 'reminder': return ['rule', { id: d.id, when: this.asserted('remindingOf', '?who', d.of).call,
        effects: [{ ...this.asserted('remindingOf', '?who', d.of), kind: 'retract' }], say: d.says }];
      case 'aim': return ['objective', { id: d.id, when: d.when, text: d.text, toward: [d.toward] }];
      case 'staging': return ['stage', { id: d.id, title: d.title, of: d.situation, at: d.at,
        ...d.when ? { when: d.when } : {}, bindings: d.roles, given: {} }];
    }
  }
  private static readonly always = { kind: 'boolean', value: true };
  private static bringing(fact: string) { return this.asserted('bringingUp', '?who', fact); }
  private static asserted(name: string, ...args: string[]) {
    return { kind: 'assert', call: { kind: 'call', name, args } };
  }
  // The declaration a field is, by its own words; what it does not say is found out by lowering it again (read).
  private static raised({ field, value }: HoledField): ElementDeclaration | undefined {
    const v = value as Fielded, { id, name } = v;
    const [pronouns, manner] = (v.manner ?? []).map(m => m.text.replace(/^\w+?_/, '')) as [string, string];
    switch (field) {
      case 'place': return { is: 'place', id, name, within: v.space.parent };
      case 'passage': return { is: 'way', id, name, between: v.sides, minutes: v.minutes };
      case 'observation': return { is: 'sight', id, place: v.place, as: v.aspect, text: v.text };
      case 'person': return { is: 'person', id, name, at: v.place, role: v.role, folk: v.raceId,
        background: v.backgroundId, ...v.gear ? { carries: v.gear } : {}, pronouns, manner };
      case 'action': return { is: 'answer', id, of: v.speaker, asked: name, says: v.report,
        ...v.requires.right.value === true ? {} : { when: v.requires.right } };
      case 'entity': return v.type === 'fact' ? { is: 'fact', id, says: name } : undefined;
      case 'initial': return this.known(v.call);
      case 'rule': return v.teaches ? { is: 'word', id, says: v.say, teaches: v.teaches }
        : { is: 'reminder', id, says: v.say, of: v.when?.args?.[1] as string };
      case 'objective': return { is: 'aim', id, when: v.when!, text: v.text, toward: v.toward?.[0] as string };
      case 'stage': return { is: 'staging', id, title: v.title, situation: v.of, at: v.at,
        ...v.when ? { when: v.when } : {}, roles: v.bindings };
      default: return undefined;
    }
  }

  // What the world begins with of a fact: where it leads, or who brings it up.
  private static known({ name, args: [a, b] }: Fielded['call']): ElementDeclaration | undefined {
    switch (name) {
      case 'leadsTo': return { is: 'lead', id: a!, to: b! };
      case 'bringsUp': return { is: 'teller', id: b!, by: a! };
      default: return undefined;
    }
  }

  // The first thing wrong with a story's staging, among elements that are what they are (known, by their holes), and
  // the role it is about: a situation no story may stage, a role it has not, one left unbound or bound to another
  // kind of thing (StagingRoles).
  static wrong(d: StagingDeclared, known: ReadonlyMap<string, Being>, stages: Stages):
    { said: string; role?: string } | undefined {
    const of = stages[d.situation];
    if (!of) {
      return { said: `Stage ${d.id} stages ${d.situation}, which no element's story may: `
        + Object.keys(stages).join(', ') };
    }
    const entities = [{ id: 'party', type: 'group' }, ...[...known].map(([id, is]) =>
      ({ id, type: is === 'person' ? 'group' : 'place' }))];
    const said = StagingRoles.wrong({ entities, relations: [], measures: [], queries: [] } as unknown as Module,
      { id: d.id, title: d.title, of: d.situation, at: d.at, bindings: { ...d.roles }, given: {} },
      { imports: ['party', ...Object.keys(of.roles)], types: { party: 'group', ...of.roles }, at: of.at,
        optional: of.optional ?? [], drawn: [] });
    const role = said && / binds (\w+)/.exec(said)?.[1];
    return said ? { said, ...role ? { role } : {} } : undefined;
  }
}
